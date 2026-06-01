import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_card.dart';
import 'property_detail_screen.dart';

final propertyListProvider = FutureProvider.family<List<dynamic>, Map<String, String>>((ref, filters) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/properties', query: filters);
});

class PropertyListScreen extends ConsumerStatefulWidget {
  const PropertyListScreen({super.key});

  @override
  ConsumerState<PropertyListScreen> createState() => _PropertyListScreenState();
}

class _PropertyListScreenState extends ConsumerState<PropertyListScreen> {
  final _searchController = TextEditingController();
  String _city = '';
  String _type = '';
  String _sortBy = 'createdAt';

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Map<String, String> get _filters {
    final map = <String, String>{'sortBy': _sortBy, 'sortOrder': 'desc'};
    if (_searchController.text.isNotEmpty) map['search'] = _searchController.text;
    if (_city.isNotEmpty) map['city'] = _city;
    if (_type.isNotEmpty) map['type'] = _type;
    return map;
  }

  @override
  Widget build(BuildContext context) {
    final properties = ref.watch(propertyListProvider(_filters));

    return Scaffold(
      appBar: AppBar(title: const Text('Properties')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                hintText: 'Search properties...',
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchController.text.isNotEmpty
                    ? IconButton(icon: const Icon(Icons.clear), onPressed: () { _searchController.clear(); setState(() {}); })
                    : null,
              ),
              onChanged: (_) => setState(() {}),
            ),
          ),
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _filterChip('All', _city.isEmpty && _type.isEmpty, () => setState(() { _city = ''; _type = ''; })),
                _filterChip('Mumbai', _city == 'mumbai', () => setState(() => _city = 'mumbai')),
                _filterChip('Delhi', _city == 'delhi', () => setState(() => _city = 'delhi')),
                _filterChip('Apartment', _type == 'apartment', () => setState(() => _type = 'apartment')),
                _filterChip('Villa', _type == 'villa', () => setState(() => _type = 'villa')),
                _filterChip('Land', _type == 'land', () => setState(() => _type = 'land')),
              ],
            ),
          ),
          Expanded(
            child: properties.when(
              loading: () => const LoadingState(message: 'Loading properties...'),
              error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(propertyListProvider(_filters))),
              data: (data) {
                if (data.isEmpty) return const EmptyState(icon: Icons.home_work_outlined, title: 'No properties found', subtitle: 'Try adjusting your filters');
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(propertyListProvider(_filters)),
                  child: ListView.builder(
                    itemCount: data.length,
                    itemBuilder: (_, i) {
                      final p = data[i] as Map<String, dynamic>;
                      return AppCard(
                        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => PropertyDetailScreen(propertyId: p['propertyId'] as String? ?? p['id'] as String))),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(children: [
                              Expanded(child: Text(p['title'] as String? ?? '', style: Theme.of(context).textTheme.titleMedium)),
                              if (p['hasVerificationBadge'] == true) Icon(Icons.verified, color: Colors.green, size: 20),
                            ]),
                            const SizedBox(height: 4),
                            Text('${p['city'] ?? ''}, ${p['state'] ?? ''}', style: Theme.of(context).textTheme.bodySmall),
                            const SizedBox(height: 8),
                            Text('₹ ${_formatPrice(p['price'])}', style: Theme.of(context).textTheme.titleMedium?.copyWith(color: Theme.of(context).colorScheme.primary)),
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

  Widget _filterChip(String label, bool selected, VoidCallback onTap) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(label: Text(label), selected: selected, onSelected: (_) => onTap()),
    );
  }

  String _formatPrice(dynamic price) {
    if (price == null) return 'N/A';
    final num priceNum = price is num ? price : double.tryParse(price.toString()) ?? 0;
    return '${(priceNum / 100000).toStringAsFixed(1)}L';
  }
}
