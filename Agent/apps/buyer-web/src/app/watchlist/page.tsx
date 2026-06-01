import Link from 'next/link';

export default function WatchlistPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/watchlist" className="text-sm text-blue-600 font-medium">Watchlist</Link>
            <Link href="/bids" className="text-sm text-gray-600 hover:text-gray-900">My Bids</Link>
            <Link href="/kyc" className="text-sm text-gray-600 hover:text-gray-900">KYC</Link>
            <Link href="/notifications" className="text-sm text-gray-600 hover:text-gray-900">Notifications</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">My Watchlist</h2>
        <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
          <p className="text-gray-500">Your watchlist is empty. Browse properties and add them to your watchlist.</p>
          <Link href="/properties" className="mt-4 inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700">Browse Properties</Link>
        </div>
      </main>
    </div>
  );
}
