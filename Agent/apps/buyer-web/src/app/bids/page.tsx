'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function MyBidsPage() {
  const [bids, setBids] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/bids/mine`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(d => setBids(d.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/bids" className="text-sm text-blue-600 font-medium">My Bids</Link>
            <Link href="/payments" className="text-sm text-gray-600 hover:text-gray-900">Payments</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">My Bids</h2>
        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1,2,3].map(i => <div key={i} className="h-20 bg-gray-200 rounded-lg" />)}
          </div>
        ) : bids.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
            <p className="text-gray-500">You haven&apos;t placed any bids yet.</p>
            <Link href="/auctions" className="mt-4 inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700">View Auctions</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bids.map((b: any) => (
              <Link key={b.bidId} href={`/auctions/${b.auctionId}`} className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{b.propertyTitle || 'Auction'}</h3>
                    <p className="text-sm text-gray-500">Bid: ₹{Number(b.amount).toLocaleString('en-IN')}</p>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${b.status === 'won' ? 'bg-green-100 text-green-800' : b.status === 'active' ? 'bg-blue-100 text-blue-800' : b.status === 'lost' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}>{b.status}</span>
                    <p className="text-xs text-gray-400 mt-1">{new Date(b.timestamp).toLocaleDateString('en-IN')}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
