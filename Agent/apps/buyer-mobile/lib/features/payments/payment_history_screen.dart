import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';

final paymentHistoryProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/payments/history');
});

class PaymentHistoryScreen extends ConsumerWidget {
  const PaymentHistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final payments = ref.watch(paymentHistoryProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Payment History')),
      body: payments.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(paymentHistoryProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.receipt_long, title: 'No payment history');
          return ListView.builder(
            itemCount: data.length,
            itemBuilder: (_, i) {
              final p = data[i] as Map<String, dynamic>;
              return AppCard(
                child: Row(children: [
                  Icon(_paymentIcon(p['type'] as String? ?? ''), color: _paymentColor(p['status'] as String? ?? '')),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(p['type'] as String? ?? '', style: Theme.of(context).textTheme.titleSmall),
                        Text(p['status'] as String? ?? '', style: TextStyle(color: _paymentColor(p['status'] as String? ?? ''))),
                      ],
                    ),
                  ),
                  Text('₹${_formatPrice(p['amount'])}', style: Theme.of(context).textTheme.titleMedium),
                ]),
              );
            },
          );
        },
      ),
    );
  }

  IconData _paymentIcon(String type) {
    switch (type) {
      case 'deposit': return Icons.account_balance;
      case 'payout': return Icons.payments;
      case 'refund': return Icons.replay;
      default: return Icons.receipt;
    }
  }

  Color _paymentColor(String status) {
    switch (status) {
      case 'captured': return Colors.green;
      case 'pending': return Colors.orange;
      case 'failed': return Colors.red;
      case 'refunded': return Colors.blue;
      default: return Colors.grey;
    }
  }

  String _formatPrice(dynamic price) {
    if (price == null) return '0';
    final num priceNum = price is num ? price : double.tryParse(price.toString()) ?? 0;
    return '${(priceNum / 100000).toStringAsFixed(1)}L';
  }
}
