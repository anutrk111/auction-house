import Link from 'next/link';

async function getProperty(id: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/properties/${id}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

export default async function PropertyDetailPage({ params }: { params: { id: string } }) {
  const property = await getProperty(params.id);
  if (!property) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">Property not found</h2>
          <Link href="/properties" className="mt-4 inline-block text-blue-600 hover:underline">Back to properties</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/auctions" className="text-sm text-gray-600 hover:text-gray-900">Auctions</Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign In</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <Link href="/properties" className="text-sm text-blue-600 hover:underline">&larr; Back to properties</Link>
        <div className="mt-4 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="h-64 bg-gray-100 flex items-center justify-center text-gray-400">Property Image</div>
          <div className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{property.title}</h1>
                <p className="text-gray-500 mt-1">{property.address}, {property.city}, {property.state} - {property.pincode}</p>
              </div>
              <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">{property.status}</span>
            </div>
            {property.description && <p className="mt-4 text-gray-600">{property.description}</p>}
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div><span className="text-sm text-gray-500">Type</span><p className="font-medium">{property.type}</p></div>
              <div><span className="text-sm text-gray-500">Reserve Price</span><p className="font-medium">₹{Number(property.reservePrice).toLocaleString('en-IN')}</p></div>
              {property.carpetArea && <div><span className="text-sm text-gray-500">Carpet Area</span><p className="font-medium">{property.carpetArea} sq.ft</p></div>}
              {property.plotArea && <div><span className="text-sm text-gray-500">Plot Area</span><p className="font-medium">{property.plotArea} sq.ft</p></div>}
              {property.reraNumber && <div><span className="text-sm text-gray-500">RERA</span><p className="font-medium">{property.reraNumber}</p></div>}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
