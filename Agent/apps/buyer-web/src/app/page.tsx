import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-blue-600">Auction House</h1>
          <nav className="flex items-center gap-4">
            <Link href="/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/auctions" className="text-sm text-gray-600 hover:text-gray-900">Auctions</Link>
            <Link href="/login" className="text-sm text-blue-600 font-medium hover:text-blue-700">Sign In</Link>
            <Link href="/register" className="text-sm bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">Register</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-4xl font-bold text-gray-900 mb-4">Discover Premium Properties</h2>
        <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">India&apos;s first transparent property auction platform. Bid with confidence on verified properties across the country.</p>
        <div className="flex items-center justify-center gap-4">
          <Link href="/properties" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700">Browse Properties</Link>
          <Link href="/auctions" className="border border-gray-300 text-gray-700 px-8 py-3 rounded-lg font-medium hover:bg-gray-50">View Auctions</Link>
        </div>
      </main>
    </div>
  );
}
