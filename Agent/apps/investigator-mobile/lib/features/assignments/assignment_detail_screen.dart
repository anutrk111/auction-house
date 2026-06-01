import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/error_state.dart';
import '../../core/widgets/app_button.dart';
import '../visits/start_visit_screen.dart';

final assignmentDetailProvider = FutureProvider.family<Map<String, dynamic>, String>((ref, id) async {
  final api = ref.read(apiClientProvider);
  return api.get('/investigator/assignments/$id');
});

class AssignmentDetailScreen extends ConsumerWidget {
  final String assignmentId;

  const AssignmentDetailScreen({super.key, required this.assignmentId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final detail = ref.watch(assignmentDetailProvider(assignmentId));

    return Scaffold(
      appBar: AppBar(title: const Text('Assignment Detail')),
      body: detail.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(assignmentDetailProvider(assignmentId))),
        data: (a) {
          final hasVisit = a['visits'] is List && (a['visits'] as List).isNotEmpty;
          return SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text(a['propertyTitle'] as String? ?? '', style: Theme.of(context).textTheme.headlineSmall),
                const SizedBox(height: 8),
                Text(a['propertyAddress'] as String? ?? ''),
                const SizedBox(height: 16),
                _infoRow('Status', a['status'] as String? ?? ''),
                _infoRow('Deadline', a['deadline']?.toString() ?? 'N/A'),
                _infoRow('Payout', '₹${a['payoutAmount'] ?? 'N/A'}'),
                if (a['propertyLatitude'] != null && a['propertyLongitude'] != null) ...[
                  const SizedBox(height: 8),
                  _infoRow('Latitude', '${a['propertyLatitude']}'),
                  _infoRow('Longitude', '${a['propertyLongitude']}'),
                  const SizedBox(height: 16),
                  Row(children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          final lat = a['propertyLatitude'];
                          final lon = a['propertyLongitude'];
                          _openInMaps(context, lat, lon);
                        },
                        icon: const Icon(Icons.map),
                        label: const Text('Navigate'),
                      ),
                    ),
                  ]),
                ],
                const SizedBox(height: 32),
                if (a['status'] == 'pending')
                  ElevatedButton.icon(
                    onPressed: () async {
                      try {
                        await ref.read(apiClientProvider).post('/investigator/assignments/$assignmentId/accept');
                        ref.invalidate(assignmentDetailProvider(assignmentId));
                      } catch (e) {
                        if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
                      }
                    },
                    icon: const Icon(Icons.check_circle),
                    label: const Text('Accept Assignment'),
                    style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white),
                  ),
                if (a['status'] == 'accepted' || a['status'] == 'in_progress')
                  ElevatedButton.icon(
                    onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => StartVisitScreen(assignmentId: assignmentId))),
                    icon: const Icon(Icons.play_arrow),
                    label: const Text('Start Visit'),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(children: [
        Text('$label: ', style: const TextStyle(fontWeight: FontWeight.w500)),
        Text(value),
      ]),
    );
  }

  void _openInMaps(BuildContext context, dynamic lat, dynamic lon) {
    final latStr = lat.toString();
    final lonStr = lon.toString();
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Open in'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.map),
              title: const Text('Google Maps'),
              onTap: () {
                Navigator.of(context).pop();
                // url_launcher: https://maps.google.com/?q=lat,lon
              },
            ),
            ListTile(
              leading: const Icon(Icons.map),
              title: const Text('Ola Maps'),
              onTap: () {
                Navigator.of(context).pop();
                // url_launcher: ola://navigate?lat=&lon=
              },
            ),
          ],
        ),
      ),
    );
  }
}

class AppButton extends StatelessWidget {
  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;

  const AppButton({super.key, required this.label, this.onPressed, this.icon});

  @override
  Widget build(BuildContext context) {
    return ElevatedButton.icon(
      onPressed: onPressed,
      icon: icon != null ? Icon(icon!) : const SizedBox.shrink(),
      label: Text(label),
    );
  }
}
