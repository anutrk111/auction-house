import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/loading_state.dart';
import '../../core/widgets/empty_state.dart';
import '../../core/widgets/error_state.dart';
import 'assignment_detail_screen.dart';
import '../visits/visit_history_screen.dart';
import '../earnings/earnings_screen.dart';
import '../profile/profile_screen.dart';
import '../auth/login_screen.dart';

final assignmentListProvider = FutureProvider.family<List<dynamic>, String>((ref, status) async {
  final api = ref.read(apiClientProvider);
  return api.getList('/investigator/assignments', query: {'status': status});
});

class AssignmentListScreen extends ConsumerStatefulWidget {
  const AssignmentListScreen({super.key});

  @override
  ConsumerState<AssignmentListScreen> createState() => _AssignmentListScreenState();
}

class _AssignmentListScreenState extends ConsumerState<AssignmentListScreen> {
  String _status = 'pending';

  @override
  Widget build(BuildContext context) {
    final assignments = ref.watch(assignmentListProvider(_status));
    final auth = ref.watch(authStateProvider);
    final role = auth.role;

    if (role != null && role != 'investigator' && !auth.isLoading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Access Denied')),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.lock, size: 64, color: Colors.red),
              const SizedBox(height: 16),
              const Text('This app is for investigators only'),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: () async {
                  await ref.read(authStateProvider.notifier).logout();
                  if (mounted) Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
                },
                child: const Text('Logout'),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Assignments')),
      drawer: Drawer(
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            const DrawerHeader(child: Text('Investigator Menu', style: TextStyle(color: Colors.white, fontSize: 24))),
            ListTile(leading: const Icon(Icons.assignment), title: const Text('Assignments'), onTap: () => Navigator.of(context).pop()),
            ListTile(leading: const Icon(Icons.history), title: const Text('Visit History'), onTap: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const VisitHistoryScreen()));
            }),
            ListTile(leading: const Icon(Icons.payments), title: const Text('Earnings'), onTap: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const EarningsScreen()));
            }),
            ListTile(leading: const Icon(Icons.person), title: const Text('Profile'), onTap: () {
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const ProfileScreen()));
            }),
            const Divider(),
            ListTile(leading: const Icon(Icons.logout, color: Colors.red), title: const Text('Logout'), onTap: () async {
              await ref.read(authStateProvider.notifier).logout();
              if (mounted) Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
            }),
          ],
        ),
      ),
      body: Column(
        children: [
          SizedBox(
            height: 40,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              children: [
                _chip('Pending', 'pending'),
                _chip('Accepted', 'accepted'),
                _chip('In Progress', 'in_progress'),
                _chip('Completed', 'completed'),
              ],
            ),
          ),
          Expanded(
            child: assignments.when(
              loading: () => const LoadingState(),
              error: (e, _) => ErrorState(message: e.toString(), onRetry: () => ref.invalidate(assignmentListProvider(_status))),
              data: (data) {
                if (data.isEmpty) return EmptyState(icon: Icons.assignment, title: 'No $_status assignments');
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(assignmentListProvider(_status)),
                  child: ListView.builder(
                    itemCount: data.length,
                    itemBuilder: (_, i) {
                      final a = data[i] as Map<String, dynamic>;
                      return Card(
                        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                        child: ListTile(
                          title: Text(a['propertyTitle'] as String? ?? ''),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(a['propertyAddress'] as String? ?? ''),
                              if (a['payoutAmount'] != null) Text('Payout: ₹${a['payoutAmount']}'),
                            ],
                          ),
                          trailing: Chip(label: Text(a['status'] as String? ?? '', style: const TextStyle(fontSize: 12))),
                          onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => AssignmentDetailScreen(assignmentId: a['assignmentId'] as String))),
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

  Widget _chip(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: FilterChip(label: Text(label), selected: _status == value, onSelected: (_) => setState(() => _status = value)),
    );
  }
}
