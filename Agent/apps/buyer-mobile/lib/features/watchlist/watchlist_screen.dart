import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';

final watchlistProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/watchlists');
});

class WatchlistScreen extends ConsumerWidget {
  const WatchlistScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final watchlist = ref.watch(watchlistProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Watchlist')),
      body: watchlist.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(watchlistProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.favorite_border, title: 'Your watchlist is empty', subtitle: 'Add properties to track them');
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(watchlistProvider),
            child: ListView.builder(
              itemCount: data.length,
              itemBuilder: (_, i) {
                final w = data[i] as Map<String, dynamic>;
                return AppCard(
                  child: Row(children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(w['propertyTitle'] as String? ?? '', style: Theme.of(context).textTheme.titleMedium),
                          if (w['currentHighestBid'] != null) Text('Bid: ₹${w['currentHighestBid']}'),
                        ],
                      ),
                    ),
                    IconButton(
                      icon: const Icon(Icons.delete_outline, color: Colors.red),
                      onPressed: () async {
                        try {
                          await ref.read(apiClientProvider).delete('/watchlists/${w['watchlistId']}');
                          ref.invalidate(watchlistProvider);
                        } catch (_) {}
                      },
                    ),
                  ]),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
