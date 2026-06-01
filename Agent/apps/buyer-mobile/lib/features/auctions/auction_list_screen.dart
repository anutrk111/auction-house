import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/app_badge.dart';
import 'live_auction_screen.dart';

final auctionListProvider = FutureProvider.family<List<dynamic>, Map<String, String>>((ref, filters) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/auctions', query: filters);
});

class AuctionListScreen extends ConsumerStatefulWidget {
  const AuctionListScreen({super.key});

  @override
  ConsumerState<AuctionListScreen> createState() => _AuctionListScreenState();
}

class _AuctionListScreenState extends ConsumerState<AuctionListScreen> {
  String _status = 'active';

  Map<String, String> get _filters => {'status': _status};

  @override
  Widget build(BuildContext context) {
    final auctions = ref.watch(auctionListProvider(_filters));

    return Scaffold(
      appBar: AppBar(title: const Text('Auctions')),
      body: Column(
        children: [
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _chip('Active', 'active'),
                _chip('Upcoming', 'scheduled'),
                _chip('Ended', 'ended'),
              ],
            ),
          ),
          Expanded(
            child: auctions.when(
              loading: () => const LoadingState(),
              error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(auctionListProvider(_filters))),
              data: (data) {
                if (data.isEmpty) return EmptyState(icon: Icons.gavel, title: _status == 'active' ? 'No active auctions' : 'No auctions found');
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(auctionListProvider(_filters)),
                  child: ListView.builder(
                    itemCount: data.length,
                    itemBuilder: (_, i) {
                      final a = data[i] as Map<String, dynamic>;
                      final prop = a['property'] as Map<String, dynamic>? ?? {};
                      return AppCard(
                        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => LiveAuctionScreen(auctionId: a['auctionId'] as String? ?? a['id'] as String))),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(children: [
                              Expanded(child: Text(prop['title'] as String? ?? 'Property', style: Theme.of(context).textTheme.titleMedium)),
                              AppBadge(label: a['status'] as String? ?? '', color: _statusColor(a['status'] as String? ?? '')),
                            ]),
                            const SizedBox(height: 4),
                            Text('${prop['city'] ?? ''}, ${prop['state'] ?? ''}'),
                            const SizedBox(height: 8),
                            Row(children: [
                              Text('Current: ₹${_formatPrice(a['currentHighestBid'])}', style: TextStyle(color: Theme.of(context).colorScheme.primary)),
                              const Spacer(),
                              Text('Bids: ${a['totalBids'] ?? 0}'),
                            ]),
                          ],
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _chip(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(label: Text(label), selected: _status == value, onSelected: (_) => setState(() => _status = value)),
    );
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'active': return Colors.green;
      case 'scheduled': return Colors.orange;
      case 'ended': return Colors.grey;
      case 'cancelled': return Colors.red;
      default: return Colors.grey;
    }
  }

  String _formatPrice(dynamic price) {
    if (price == null) return 'N/A';
    final num priceNum = price is num ? price : double.tryParse(price.toString()) ?? 0;
    return '${(priceNum / 100000).toStringAsFixed(1)}L';
  }
}
