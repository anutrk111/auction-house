'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function SellerAuctionDetailPage({ params }: { params: { id: string } }) {
  const [auction, setAuction] = useState<any>(null);
  const [bidHistory, setBidHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    Promise.all([
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auctions/${params.id}`).then(r => r.json()),
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/bids/history/${params.id}`).then(r => r.json()),
    ]).then(([a, b]) => {
      setAuction(a);
      setBidHistory(b.data || []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  if (!auction) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><p>Auction not found</p></div>;

  async function cancelAuction() {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auctions/${params.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ reason: 'Seller request' }),
    });
    if (res.ok) { setAuction({...auction, status: 'cancelled'}); }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/seller" className="text-xl font-bold text-blue-600">Seller Dashboard</Link>
          <nav className="flex items-center gap-4">
            <Link href="/seller/auctions" className="text-sm text-blue-600 font-medium">Auctions</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">
        <Link href="/seller/auctions" className="text-sm text-blue-600 hover:underline">&larr; Back</Link>
        <div className="mt-4 bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold">{auction.property?.title || 'Auction'}</h1>
              <p className="text-gray-500">{auction.property?.city}, {auction.property?.state}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm ${auction.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{auction.status}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div><span className="text-sm text-gray-500">Current Highest</span><p className="font-semibold">₹{Number(auction.currentHighestBid || 0).toLocaleString('en-IN')}</p></div>
            <div><span className="text-sm text-gray-500">Total Bids</span><p className="font-semibold">{auction.totalBids || 0}</p></div>
            <div><span className="text-sm text-gray-500">Time Remaining</span><p className="font-semibold">{auction.endTime ? Math.max(0, Math.floor((new Date(auction.endTime).getTime() - Date.now()) / 1000 / 60)) + ' min' : 'N/A'}</p></div>
          </div>
          {(auction.status === 'scheduled' || auction.status === 'draft') && (
            <button onClick={cancelAuction} className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700">Cancel Auction</button>
          )}
        </div>
        <div className="mt-6 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold mb-4">Bid History ({bidHistory.length})</h2>
          {bidHistory.length === 0 ? <p className="text-gray-500 text-center py-4">No bids yet</p> : (
            <table className="w-full text-sm">
              <thead><tr className="border-b text-left text-gray-500"><th className="pb-2">Bidder</th><th className="pb-2">Amount</th><th className="pb-2">Time</th></tr></thead>
              <tbody>{bidHistory.map((b: any) => (
                <tr key={b.bidId} className="border-b"><td className="py-2">{b.bidderLabel}</td><td className="py-2 font-medium">₹{Number(b.amount).toLocaleString('en-IN')}</td><td className="py-2 text-gray-500">{new Date(b.timestamp).toLocaleString()}</td></tr>
              ))}</tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
