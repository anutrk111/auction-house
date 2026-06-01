import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/auth/auth_provider.dart';
import '../../core/widgets/app_text_field.dart';
import '../../core/widgets/app_button.dart';
import 'login_screen.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authStateProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          CircleAvatar(radius: 40, child: Icon(Icons.person, size: 40, color: Colors.white)),
          const SizedBox(height: 16),
          Text(auth.role?.toUpperCase() ?? 'USER', textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 24),
          _menuItem(Icons.gavel, 'My Bids', () => Navigator.of(context).pushNamed('/bids')),
          _menuItem(Icons.favorite, 'Watchlist', () => Navigator.of(context).pushNamed('/watchlist')),
          _menuItem(Icons.verified_user, 'KYC', () => Navigator.of(context).pushNamed('/kyc')),
          _menuItem(Icons.video_label, 'Certificates', () => Navigator.of(context).pushNamed('/certificates')),
          _menuItem(Icons.receipt_long, 'Payments', () => Navigator.of(context).pushNamed('/payments')),
          _menuItem(Icons.notifications, 'Notifications', () => Navigator.of(context).pushNamed('/notifications')),
          _menuItem(Icons.report, 'Disputes', () => Navigator.of(context).pushNamed('/disputes')),
          const SizedBox(height: 32),
          ElevatedButton.icon(
            onPressed: () async {
              await ref.read(authStateProvider.notifier).logout();
              if (context.mounted) {
                Navigator.of(context).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const LoginScreen()), (_) => false);
              }
            },
            icon: const Icon(Icons.logout),
            label: const Text('Logout'),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
          ),
        ],
      ),
    );
  }

  Widget _menuItem(IconData icon, String label, VoidCallback onTap) {
    return ListTile(
      leading: Icon(icon),
      title: Text(label),
      trailing: const Icon(Icons.chevron_right),
      onTap: onTap,
    );
  }
}
