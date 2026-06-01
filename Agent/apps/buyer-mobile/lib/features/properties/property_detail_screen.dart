import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/error_state.dart';
import '../auctions/live_auction_screen.dart';

final propertyDetailProvider = FutureProvider.family<Map<String, dynamic>, String>((ref, id) async {
  final api = ref.read(apiClientProvider);
  return api.get('/properties/$id');
});

class PropertyDetailScreen extends ConsumerWidget {
  final String propertyId;

  const PropertyDetailScreen({super.key, required this.propertyId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(propertyDetailProvider(propertyId));

    return Scaffold(
      appBar: AppBar(title: const Text('Property Detail')),
      body: detail.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(propertyDetailProvider(propertyId))),
        data: (p) {
          final activeAuction = p['auctions'] is List && (p['auctions'] as List).isNotEmpty ? (p['auctions'] as List).first as Map<String, dynamic> : null;
          return SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (p['media'] is List && (p['media'] as List).isNotEmpty)
                  Container(
                    height: 200,
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(12),
                      image: DecorationImage(image: NetworkImage((p['media'] as List).first['url'] as String? ?? ''), fit: BoxFit.cover),
                    ),
                  )
                else
                  Container(
                    height: 200,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), color: Colors.grey[200]),
                    child: const Center(child: Icon(Icons.image, size: 64, color: Colors.grey)),
                  ),
                const SizedBox(height: 16),
                Row(children: [
                  Expanded(child: Text(p['title'] as String? ?? '', style: Theme.of(context).textTheme.headlineSmall)),
                  if (p['hasVerificationBadge'] == true) const Icon(Icons.verified, color: Colors.green, size: 24),
                ]),
                const SizedBox(height: 8),
                Text('${p['city'] ?? ''}, ${p['state'] ?? ''}, ${p['pincode'] ?? ''}'),
                const SizedBox(height: 8),
                Text('₹ ${_formatPrice(p['price'])}', style: Theme.of(context).textTheme.titleLarge?.copyWith(color: Theme.of(context).colorScheme.primary)),
                const SizedBox(height: 16),
                if (p['description'] != null) Text(p['description'] as String),
                const SizedBox(height: 16),
                _infoRow(Icons.crop_square, 'Area', '${p['areaSqft'] ?? 'N/A'} sqft'),
                _infoRow(Icons.bed, 'Bedrooms', '${p['bedrooms'] ?? 'N/A'}'),
                _infoRow(Icons.bathtub, 'Bathrooms', '${p['bathrooms'] ?? 'N/A'}'),
                if (p['type'] != null) _infoRow(Icons.category, 'Type', p['type'] as String),
                if (p['reraNumber'] != null) _infoRow(Icons.description, 'RERA', p['reraNumber'] as String),
                const SizedBox(height: 24),
                if (activeAuction != null && activeAuction['status'] == 'active')
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => LiveAuctionScreen(auctionId: activeAuction['id'] as String))),
                      icon: const Icon(Icons.gavel),
                      label: const Text('View Live Auction'),
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(children: [
        Icon(icon, size: 18, color: Colors.grey[600]),
        const SizedBox(width: 8),
        Text('$label: ', style: const TextStyle(fontWeight: FontWeight.w500)),
        Text(value),
      ]),
    );
  }

  String _formatPrice(dynamic price) {
    if (price == null) return 'N/A';
    final num priceNum = price is num ? price : double.tryParse(price.toString()) ?? 0;
    return '${(priceNum / 100000).toStringAsFixed(1)}L';
  }
}
