import Link from 'next/link';

export default function BuyerDashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-blue-600">Auction House</h1>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-blue-600 font-medium">Dashboard</Link>
            <Link href="/watchlist" className="text-sm text-gray-600 hover:text-gray-900">Watchlist</Link>
            <Link href="/bids" className="text-sm text-gray-600 hover:text-gray-900">My Bids</Link>
            <Link href="/kyc" className="text-sm text-gray-600 hover:text-gray-900">KYC</Link>
            <Link href="/payments" className="text-sm text-gray-600 hover:text-gray-900">Payments</Link>
            <Link href="/notifications" className="text-sm text-gray-600 hover:text-gray-900">Notifications</Link>
            <button className="text-sm text-gray-600 hover:text-gray-900">Sign Out</button>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Buyer Dashboard</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-sm font-medium text-gray-500">Active Bids</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">0</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-sm font-medium text-gray-500">Won Auctions</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">0</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-sm font-medium text-gray-500">Watchlist</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">0</p>
          </div>
        </div>
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
          <p className="mt-4 text-gray-500 text-center py-8">No recent activity. Start bidding on properties to see your activity here.</p>
        </div>
      </main>
    </div>
  );
}
