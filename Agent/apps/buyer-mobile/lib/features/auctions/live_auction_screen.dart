import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:web_socket_channel/web_socket_channel.dart';
import '../../core/config/app_config.dart';
import '../../core/network/api_client.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_button.dart';
import '../../core/widgets/app_text_field.dart';

final auctionDetailProvider = FutureProvider.family<Map<String, dynamic>, String>((ref, id) async {
  final api = ref.read(apiClientProvider);
  return api.get('/auctions/$id');
});

final bidHistoryProvider = FutureProvider.family<List<dynamic>, String>((ref, id) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/bids/history/$id');
});

class LiveAuctionScreen extends ConsumerStatefulWidget {
  final String auctionId;

  const LiveAuctionScreen({super.key, required this.auctionId});

  @override
  ConsumerState<LiveAuctionScreen> createState() => _LiveAuctionScreenState();
}

class _LiveAuctionScreenState extends ConsumerState<LiveAuctionScreen> {
  final _bidController = TextEditingController();
  WebSocketChannel? _channel;
  StreamSubscription? _subscription;
  Map<String, dynamic>? _liveBid;
  int _countdown = 0;

  @override
  void initState() {
    super.initState();
    _connectWebSocket();
  }

  void _connectWebSocket() {
    final wsUrl = '${AppConfig.wsBaseUrl}/ws/auctions/${widget.auctionId}';
    try {
      _channel = WebSocketChannel.connect(Uri.parse(wsUrl));
      _subscription = _channel!.stream.listen((data) {
        if (!mounted) return;
        final event = jsonDecode(data as String) as Map<String, dynamic>;
        setState(() {
          _liveBid = event['data'] as Map<String, dynamic>?;
          if (event['type'] == 'bid_placed' && _liveBid != null) {
            _countdown = _liveBid!['currentCountdown'] as int? ?? 120;
          }
        });
      }, onError: (_) {});
    } catch (_) {}
  }

  @override
  void dispose() {
    _bidController.dispose();
    _subscription?.cancel();
    _channel?.sink.close();
    super.dispose();
  }

  Future<void> _placeBid(double amount) async {
    try {
      final api = ref.read(apiClientProvider);
      await api.post('/bids/place', body: {
        'auctionId': widget.auctionId,
        'amount': (amount * 100).toInt(),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Bid placed!')));
        ref.invalidate(bidHistoryProvider(widget.auctionId));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Bid failed: $e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final detail = ref.watch(auctionDetailProvider(widget.auctionId));
    final history = ref.watch(bidHistoryProvider(widget.auctionId));
    final auth = ref.watch(authStateProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Live Auction')),
      body: detail.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(auctionDetailProvider(widget.auctionId))),
        data: (a) {
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(a['property']?['title'] as String? ?? 'Property', style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 8),
                Text('${a['property']?['city'] ?? ''}, ${a['property']?['state'] ?? ''}'),
                const SizedBox(height: 16),
                Row(children: [
                  Expanded(child: Column(children: [
                    Text('Current Bid', style: Theme.of(context).textTheme.bodySmall),
                    Text('₹${_formatPrice(a['currentHighestBid'])}', style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: Theme.of(context).colorScheme.primary)),
                  ])),
                  Expanded(child: Column(children: [
                    Text('Ending In', style: Theme.of(context).textTheme.bodySmall),
                    Text('${a['bidCountdown'] ?? 0}s', style: Theme.of(context).textTheme.headlineMedium),
                  ])),
                  Expanded(child: Column(children: [
                    Text('Total Bids', style: Theme.of(context).textTheme.bodySmall),
                    Text('${a['totalBids'] ?? 0}', style: Theme.of(context).textTheme.headlineMedium),
                  ])),
                ]),
                if (_liveBid != null) ...[
                  const SizedBox(height: 16),
                  Card(color: Colors.green[50], child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Text('New bid: ₹${_formatPrice(_liveBid!['amount'])}', style: const TextStyle(color: Colors.green)),
                  )),
                ],
                const SizedBox(height: 16),
                if (a['status'] == 'active' && auth.isAuthenticated) ...[
                  Row(children: [
                    Expanded(
                      child: AppTextField(
                        label: 'Your Bid (₹)',
                        controller: _bidController,
                        keyboardType: TextInputType.number,
                      ),
                    ),
                    const SizedBox(width: 8),
                    ElevatedButton(
                      onPressed: () {
                        final amount = double.tryParse(_bidController.text);
                        if (amount != null) _placeBid(amount);
                      },
                      child: const Text('Place Bid'),
                    ),
                  ]),
                  if (a['depositAmount'] != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 8),
                      child: Text('Deposit required: ₹${_formatPrice(a['depositAmount'])}', style: TextStyle(color: Colors.orange[700], fontSize: 12)),
                    ),
                ],
                if (!auth.isAuthenticated)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    child: Text('Login to place bids', textAlign: TextAlign.center, style: TextStyle(color: Colors.grey[600])),
                  ),
                const SizedBox(height: 24),
                Text('Bid History', style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 8),
                history.when(
                  loading: () => const LoadingState(),
                  error: (e, _) => ErrorState(message: e.toString()),
                  data: (bids) => bids.isEmpty
                      ? const Text('No bids yet')
                      : Column(children: bids.map((b) {
                          final bid = b as Map<String, dynamic>;
                          return ListTile(
                            dense: true,
                            title: Text('₹${_formatPrice(bid['amount'])}'),
                            subtitle: Text(bid['bidderLabel'] as String? ?? ''),
                            trailing: bid['isWinning'] == true ? const Icon(Icons.emoji_events, color: Colors.amber) : null,
                          );
                        }).toList()),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  String _formatPrice(dynamic price) {
    if (price == null) return '0';
    final num priceNum = price is num ? price : double.tryParse(price.toString()) ?? 0;
    return '${(priceNum / 100000).toStringAsFixed(1)}L';
  }
}
