import 'package:flutter/material.dart';
import '../features/properties/property_list_screen.dart';
import '../features/auctions/auction_list_screen.dart';
import '../features/bids/bid_history_screen.dart';
import '../features/payments/payment_history_screen.dart';
import '../features/payments/payment_screen.dart';
import '../features/certificates/certificate_list_screen.dart';
import '../features/kyc/kyc_screen.dart';
import '../features/watchlist/watchlist_screen.dart';
import '../features/notifications/notification_screen.dart';
import '../features/profile/profile_screen.dart';
import '../features/disputes/dispute_list_screen.dart';
import '../features/disputes/dispute_detail_screen.dart';
import '../features/disputes/create_dispute_screen.dart';
import '../features/auctions/live_auction_screen.dart';
import '../features/properties/property_detail_screen.dart';

class AppRouter {
  static const String home = '/home';

  static Route<dynamic> generateRoute(RouteSettings settings) {
    switch (settings.name) {
      case '/home':
        return MaterialPageRoute(builder: (_) => const _HomeScreen());
      case '/properties':
        return MaterialPageRoute(builder: (_) => const PropertyListScreen());
      case '/auctions':
        return MaterialPageRoute(builder: (_) => const AuctionListScreen());
      case '/bids':
        return MaterialPageRoute(builder: (_) => const BidHistoryScreen());
      case '/payments':
        return MaterialPageRoute(builder: (_) => const PaymentHistoryScreen());
      case '/payment':
        final args = settings.arguments as Map<String, dynamic>?;
        return MaterialPageRoute(builder: (_) => PaymentScreen(auctionId: args?['auctionId'] as String?, type: args?['type'] as String?));
      case '/certificates':
        return MaterialPageRoute(builder: (_) => const CertificateListScreen());
      case '/kyc':
        return MaterialPageRoute(builder: (_) => const KycScreen());
      case '/watchlist':
        return MaterialPageRoute(builder: (_) => const WatchlistScreen());
      case '/notifications':
        return MaterialPageRoute(builder: (_) => const NotificationScreen());
      case '/profile':
        return MaterialPageRoute(builder: (_) => const ProfileScreen());
      case '/disputes':
        return MaterialPageRoute(builder: (_) => const DisputeListScreen());
      case '/disputes/new':
        return MaterialPageRoute(builder: (_) => const CreateDisputeScreen());
      default:
        return MaterialPageRoute(builder: (_) => Scaffold(body: Center(child: Text('No route defined for ${settings.name}'))));
    }
  }
}

class _HomeScreen extends StatelessWidget {
  const _HomeScreen();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Auction Platform')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _navCard(context, Icons.search, 'Browse Properties', '/properties'),
          _navCard(context, Icons.gavel, 'Active Auctions', '/auctions'),
          _navCard(context, Icons.list_alt, 'My Bids', '/bids'),
          _navCard(context, Icons.favorite, 'Watchlist', '/watchlist'),
          _navCard(context, Icons.verified_user, 'KYC', '/kyc'),
          _navCard(context, Icons.payments, 'Payments', '/payments'),
          _navCard(context, Icons.video_label, 'Certificates', '/certificates'),
          _navCard(context, Icons.notifications, 'Notifications', '/notifications'),
          _navCard(context, Icons.report, 'Disputes', '/disputes'),
          _navCard(context, Icons.person, 'Profile', '/profile'),
        ],
      ),
    );
  }

  Widget _navCard(BuildContext context, IconData icon, String title, String route) {
    return Card(
      child: ListTile(
        leading: Icon(icon, color: Theme.of(context).colorScheme.primary),
        title: Text(title),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => Navigator.of(context).pushNamed(route),
      ),
    );
  }
}
