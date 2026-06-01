import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';
import '../../core/widgets/app_badge.dart';

final myBidsProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/bids/mine');
});

class BidHistoryScreen extends ConsumerWidget {
  const BidHistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bids = ref.watch(myBidsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('My Bids')),
      body: bids.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(myBidsProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.gavel, title: 'No bids placed yet', subtitle: 'Start bidding on live auctions');
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(myBidsProvider),
            child: ListView.builder(
              itemCount: data.length,
              itemBuilder: (_, i) {
                final b = data[i] as Map<String, dynamic>;
                Color statusColor;
                switch (b['status'] as String? ?? '') {
                  case 'won': statusColor = Colors.green; break;
                  case 'active': case 'winning': statusColor = Colors.blue; break;
                  case 'outbid': statusColor = Colors.orange; break;
                  case 'lost': statusColor = Colors.red; break;
                  default: statusColor = Colors.grey;
                }
                return AppCard(
                  child: Row(children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(b['propertyTitle'] as String? ?? 'Property', style: Theme.of(context).textTheme.titleMedium),
                          const SizedBox(height: 4),
                          Text('Bid: ₹${_formatPrice(b['amount'])}', style: TextStyle(color: Theme.of(context).colorScheme.primary)),
                        ],
                      ),
                    ),
                    AppBadge(label: b['status'] as String? ?? '', color: statusColor),
                  ]),
                );
              },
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
