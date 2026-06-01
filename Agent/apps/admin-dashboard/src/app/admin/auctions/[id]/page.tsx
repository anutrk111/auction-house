'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function AdminAuctionDetailPage({ params }: { params: { id: string } }) {
  const [auction, setAuction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('');

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auctions/${params.id}`)
      .then(r => r.json()).then(setAuction).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function handleCancel() {
    const token = localStorage.getItem('accessToken');
    if (!token || !reason) return;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/admin/auctions/${params.id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) { setAuction({...auction, status: 'cancelled'}); setReason(''); }
  }

  async function handleEndEarly() {
    const token = localStorage.getItem('accessToken');
    if (!token || !reason) return;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/admin/auctions/${params.id}/end-early`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ reason }),
    });
    if (res.ok) { const data = await res.json(); setAuction({...auction, status: 'ended', winnerId: data.winnerId, winningBidAmount: data.winningBid}); setReason(''); }
  }

  if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  if (!auction) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><p>Auction not found</p></div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/admin" className="text-xl font-bold text-blue-600">Admin Dashboard</Link>
          <nav className="flex items-center gap-2">
            <Link href="/admin/auctions" className="text-sm text-blue-600 font-medium">Auctions</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <Link href="/admin/auctions" className="text-sm text-blue-600 hover:underline">&larr; Back to Auctions</Link>
        <div className="mt-4 bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold">{auction.property?.title || 'Auction'}</h1>
              <p className="text-gray-500">Seller: {auction.sellerId}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${auction.status === 'active' ? 'bg-green-100 text-green-800' : auction.status === 'ended' ? 'bg-gray-100 text-gray-800' : 'bg-red-100 text-red-800'}`}>{auction.status}</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-4">
            <div><span className="text-sm text-gray-500">Current Bid</span><p className="font-semibold">₹{Number(auction.currentHighestBid || 0).toLocaleString('en-IN')}</p></div>
            <div><span className="text-sm text-gray-500">Total Bids</span><p className="font-semibold">{auction.totalBids || 0}</p></div>
            <div><span className="text-sm text-gray-500">Reserve Price</span><p className="font-semibold">₹{Number(auction.reservePrice || 0).toLocaleString('en-IN')}</p></div>
          </div>
          {auction.status === 'ended' && (
            <div className="mt-4 p-3 bg-green-50 rounded-lg">
              <p>Winner: {auction.winnerId || 'None'}</p>
              <p>Winning Bid: ₹{Number(auction.winningBidAmount || 0).toLocaleString('en-IN')}</p>
              {auction.certificateId && <p>Certificate: {auction.certificateId}</p>}
            </div>
          )}
          {(auction.status === 'active' || auction.status === 'scheduled' || auction.status === 'draft') && (
            <div className="mt-6 border-t pt-4 space-y-3">
              <input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="Reason for action..." className="w-full border border-gray-300 rounded-lg px-3 py-2" />
              <div className="flex gap-3">
                <button onClick={handleCancel} disabled={!reason} className="bg-orange-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-orange-700 disabled:opacity-50">Cancel Auction</button>
                {auction.status === 'active' && <button onClick={handleEndEarly} disabled={!reason} className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-red-700 disabled:opacity-50">End Early</button>}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
