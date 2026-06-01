import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';

final visitHistoryProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/investigator/visits');
});

class VisitHistoryScreen extends ConsumerWidget {
  const VisitHistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final visits = ref.watch(visitHistoryProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Visit History')),
      body: visits.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(visitHistoryProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.history, title: 'No visits yet');
          return ListView.builder(
            itemCount: data.length,
            itemBuilder: (_, i) {
              final v = data[i] as Map<String, dynamic>;
              return Card(
                margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                child: ListTile(
                  title: Text(v['propertyTitle'] as String? ?? ''),
                  subtitle: Text('Status: ${v['status'] ?? ''}'),
                  trailing: v['isVerified'] == true ? const Icon(Icons.check_circle, color: Colors.green) : null,
                ),
              );
            },
          );
        },
      ),
    );
  }
}
