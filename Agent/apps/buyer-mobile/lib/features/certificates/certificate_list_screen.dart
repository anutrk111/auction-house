import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';

final certificateListProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/auction-certificates/mine');
});

class CertificateListScreen extends ConsumerWidget {
  const CertificateListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final certs = ref.watch(certificateListProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('My Certificates')),
      body: certs.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(certificateListProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.video_label, title: 'No certificates yet', subtitle: 'Win an auction to earn a certificate');
          return ListView.builder(
            itemCount: data.length,
            itemBuilder: (_, i) {
              final c = data[i] as Map<String, dynamic>;
              return AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(children: [
                      const Icon(Icons.verified, color: Colors.green),
                      const SizedBox(width: 8),
                      Expanded(child: Text(c['certificateNumber'] as String? ?? '', style: Theme.of(context).textTheme.titleMedium)),
                    ]),
                    const SizedBox(height: 8),
                    Text('Property: ${c['propertyTitle'] ?? ''}'),
                    Text('Final Price: ₹${_formatPrice(c['finalPrice'])}'),
                    if (c['issuedAt'] != null) Text('Issued: ${c['issuedAt']}'),
                    const SizedBox(height: 8),
                    if (c['certificateUrl'] != null)
                      TextButton.icon(
                        onPressed: () {/* open URL */},
                        icon: const Icon(Icons.open_in_new),
                        label: const Text('View Certificate'),
                      ),
                  ],
                ),
              );
            },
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
