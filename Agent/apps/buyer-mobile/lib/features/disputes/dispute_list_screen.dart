import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';
import 'dispute_detail_screen.dart';
import 'create_dispute_screen.dart';

final disputeListProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/disputes');
});

class DisputeListScreen extends ConsumerWidget {
  const DisputeListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final disputes = ref.watch(disputeListProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Disputes')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const CreateDisputeScreen())),
        child: const Icon(Icons.add),
      ),
      body: disputes.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(disputeListProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.report, title: 'No disputes raised', subtitle: 'Tap + to raise a dispute');
          return ListView.builder(
            itemCount: data.length,
            itemBuilder: (_, i) {
              final d = data[i] as Map<String, dynamic>;
              return AppCard(
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => DisputeDetailScreen(disputeId: d['disputeId'] as String? ?? d['id'] as String))),
                child: Row(children: [
                  Icon(_disputeIcon(d['type'] as String? ?? ''), color: _disputeColor(d['status'] as String? ?? '')),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(d['ticketNumber'] as String? ?? '', style: Theme.of(context).textTheme.titleSmall),
                        Text(d['type'] as String? ?? '', style: Theme.of(context).textTheme.bodySmall),
                      ],
                    ),
                  ),
                  Chip(label: Text(d['status'] as String? ?? '', style: const TextStyle(fontSize: 12))),
                ]),
              );
            },
          );
        },
      ),
    );
  }

  IconData _disputeIcon(String type) {
    switch (type) {
      case 'property_mismatch': return Icons.home_work;
      case 'payment_issue': return Icons.payment;
      case 'auction_irregularity': return Icons.gavel;
      case 'fraud': return Icons.warning;
      default: return Icons.report;
    }
  }

  Color _disputeColor(String status) {
    switch (status) {
      case 'open': return Colors.red;
      case 'investigation': return Colors.orange;
      case 'resolved': return Colors.green;
      case 'closed': return Colors.grey;
      default: return Colors.grey;
    }
  }
}
