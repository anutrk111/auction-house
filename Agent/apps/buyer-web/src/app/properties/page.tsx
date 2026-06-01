import Link from 'next/link';

async function getProperties(searchParams: any) {
  const params = new URLSearchParams(searchParams);
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/properties?${params}`, { cache: 'no-store' });
  if (!res.ok) return { data: [], total: 0, page: 1, limit: 20 };
  return res.json();
}

export default async function PropertiesPage({ searchParams }: { searchParams: any }) {
  const { data, total, page, limit } = await getProperties(searchParams);
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/properties" className="text-sm text-blue-600 font-medium">Properties</Link>
            <Link href="/auctions" className="text-sm text-gray-600 hover:text-gray-900">Auctions</Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign In</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Properties</h1>
        {data.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500">No properties listed yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.map((p: any) => (
              <Link key={p.id} href={`/properties/${p.id}`} className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
                <div className="h-48 bg-gray-100 flex items-center justify-center text-gray-400">Image</div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900">{p.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{p.city}, {p.state}</p>
                  <p className="text-lg font-bold text-blue-600 mt-2">₹{Number(p.reservePrice).toLocaleString('en-IN')}</p>
                  <span className="inline-block mt-2 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">{p.type}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
