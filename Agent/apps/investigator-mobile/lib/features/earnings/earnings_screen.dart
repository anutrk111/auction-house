import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';

final earningsProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/payments/history', query: {'type': 'payout'});
});

class EarningsScreen extends ConsumerWidget {
  const EarningsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final earnings = ref.watch(earningsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Earnings')),
      body: earnings.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(earningsProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.payments, title: 'No earnings yet');
          double total = 0;
          for (final e in data) {
            final amount = e['amount'];
            if (amount is num) total += amount;
          }
          return Column(
            children: [
              Card(
                margin: const EdgeInsets.all(16),
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(children: [
                    Text('Total Earnings', style: Theme.of(context).textTheme.titleMedium),
                    Text('₹${total.toStringAsFixed(2)}', style: Theme.of(context).textTheme.headlineMedium?.copyWith(color: Colors.green)),
                  ]),
                ),
              ),
              Expanded(
                child: ListView.builder(
                  itemCount: data.length,
                  itemBuilder: (_, i) {
                    final p = data[i] as Map<String, dynamic>;
                    return ListTile(
                      title: Text('₹${p['amount'] ?? 0}'),
                      subtitle: Text(p['status'] as String? ?? ''),
                      trailing: Text(p['createdAt']?.toString() ?? ''),
                    );
                  },
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}
