import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';

final notificationsProvider = FutureProvider<List<dynamic>>((ref) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/notifications');
});

class NotificationScreen extends ConsumerWidget {
  const NotificationScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final notifications = ref.watch(notificationsProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Notifications')),
      body: notifications.when(
        loading: () => const LoadingState(),
        error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(notificationsProvider)),
        data: (data) {
          if (data.isEmpty) return const EmptyState(icon: Icons.notifications_none, title: 'No notifications');
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(notificationsProvider),
            child: ListView.builder(
              itemCount: data.length,
              itemBuilder: (_, i) {
                final n = data[i] as Map<String, dynamic>;
                return ListTile(
                  leading: Icon(_notificationIcon(n['type'] as String? ?? ''), color: n['isRead'] == true ? Colors.grey : Theme.of(context).colorScheme.primary),
                  title: Text(n['title'] as String? ?? '', style: TextStyle(fontWeight: n['isRead'] == true ? FontWeight.normal : FontWeight.bold)),
                  subtitle: Text(n['body'] as String? ?? ''),
                  trailing: n['isRead'] == true ? null : Container(width: 8, height: 8, decoration: const BoxDecoration(shape: BoxShape.circle, color: Colors.blue)),
                  onTap: () async {
                    try {
                      await ref.read(apiClientProvider).patch('/notifications/${n['notificationId']}/read');
                      ref.invalidate(notificationsProvider);
                    } catch (_) {}
                  },
                );
              },
            ),
          );
        },
      ),
    );
  }

  IconData _notificationIcon(String type) {
    switch (type) {
      case 'bid_update': return Icons.gavel;
      case 'auction_start': return Icons.play_circle;
      case 'auction_end': return Icons.stop_circle;
      case 'outbid': return Icons.trending_up;
      case 'won': return Icons.emoji_events;
      case 'payment': return Icons.payments;
      case 'kyc': return Icons.verified_user;
      case 'dispute_update': return Icons.report;
      default: return Icons.notifications;
    }
  }
}
