'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function AdminAuctionsPage() {
  const [auctions, setAuctions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) { setLoading(false); return; }
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/admin/auctions`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(d => setAuctions(d.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Auction Management</h2>
      </div>
      {loading ? (
        <div className="animate-pulse space-y-4">{Array.from({length:5}).map((_,i) => <div key={i} className="h-16 bg-gray-200 rounded-lg" />)}</div>
      ) : auctions.length === 0 ? (
        <div className="bg-white rounded-lg border p-6 text-center py-12"><p className="text-gray-500">No auctions found.</p></div>
      ) : (
        <div className="bg-white rounded-lg border overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b bg-gray-50 text-left text-gray-500"><th className="p-3">Title</th><th className="p-3">Status</th><th className="p-3">Current Bid</th><th className="p-3">Seller</th><th className="p-3">Actions</th></tr></thead>
            <tbody>{auctions.map((a: any) => (
              <tr key={a.auctionId} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{a.property?.title || a.auctionId}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${a.status === 'active' ? 'bg-green-100 text-green-800' : a.status === 'ended' ? 'bg-gray-100 text-gray-800' : a.status === 'scheduled' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'}`}>{a.status}</span></td>
                <td className="p-3">₹{Number(a.currentHighestBid || 0).toLocaleString('en-IN')}</td>
                <td className="p-3 text-gray-500">{a.sellerId?.substring(0,8)}</td>
                <td className="p-3"><Link href={`/admin/auctions/${a.auctionId}`} className="text-blue-600 hover:underline text-xs">Manage</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
