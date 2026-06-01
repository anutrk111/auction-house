import Link from 'next/link';

async function getAuctions(searchParams: any) {
  try {
    const params = new URLSearchParams(searchParams);
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auctions?${params}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const json = await res.json();
    // API may return { data: [...] } or { data: { auctions: [...] } } or [...]
    if (Array.isArray(json)) return json;
    if (Array.isArray(json.data)) return json.data;
    if (Array.isArray(json.data?.auctions)) return json.data.auctions;
    return [];
  } catch {
    return [];
  }
}

export default async function AuctionsPage({ searchParams }: { searchParams: any }) {
  const data = await getAuctions(searchParams);
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/auctions" className="text-sm text-blue-600 font-medium">Auctions</Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign In</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Live Auctions {data.length > 0 && <span className="text-base font-normal text-gray-500">({data.length} listed)</span>}</h1>
        {data.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500">No active auctions right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.map((a: any) => (
              <Link key={a.id} href={`/auctions/${a.id}`} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                <h3 className="font-semibold text-gray-900">{a.property?.title || 'Auction'}</h3>
                <p className="text-sm text-gray-500 mt-1">{a.property?.city}, {a.property?.state}</p>
                <p className="text-lg font-bold text-blue-600 mt-2">₹{Number(a.reservePrice || a.currentHighestBid || 0).toLocaleString('en-IN')}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className={`px-2 py-0.5 rounded-full text-xs ${a.status === 'active' ? 'bg-green-100 text-green-800' : a.status === 'scheduled' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}>{a.status}</span>
                  <span className="text-sm text-gray-500">{a.totalBids || 0} bids</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
