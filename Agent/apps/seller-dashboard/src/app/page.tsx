import Link from 'next/link';
export default function SellerHomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-blue-600">Seller Dashboard</h1>
          <nav className="flex items-center gap-4">
            <Link href="/seller/properties" className="text-sm text-gray-600 hover:text-gray-900">My Properties</Link>
            <Link href="/seller/auctions" className="text-sm text-gray-600 hover:text-gray-900">My Auctions</Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign In</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Seller Dashboard</h2>
        <p className="text-gray-600 mb-8">List and manage your properties for auction.</p>
        <Link href="/seller/properties" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700">Get Started</Link>
      </main>
    </div>
  );
}
