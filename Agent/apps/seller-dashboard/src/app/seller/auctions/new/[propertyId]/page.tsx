'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function CreateAuctionPage({ params }: { params: { propertyId: string } }) {
  const router = useRouter();
  const [form, setForm] = useState({
    startTime: '', endTime: '', reservePrice: '', minBidIncrement: '100000',
    depositAmount: '', autoExtendEnabled: true, autoExtendDuration: '300', maxAutoExtensions: '5',
    termsAndConditions: '',
  });
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    const token = localStorage.getItem('accessToken');
    if (!token) { router.push('/login'); return; }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auctions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ ...form, propertyId: params.propertyId, reservePrice: Number(form.reservePrice), minBidIncrement: Number(form.minBidIncrement), depositAmount: Number(form.depositAmount), autoExtendDuration: Number(form.autoExtendDuration), maxAutoExtensions: Number(form.maxAutoExtensions) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(`Auction created! ID: ${data.auctionId}`);
        setTimeout(() => router.push('/seller/auctions'), 2000);
      } else {
        setMessage(data.message || data.error || 'Failed to create auction');
      }
    } catch { setMessage('Network error'); } finally { setSubmitting(false); }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/seller" className="text-xl font-bold text-blue-600">Seller Dashboard</Link>
          <nav className="flex items-center gap-4">
            <Link href="/seller/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/seller/auctions" className="text-sm text-blue-600 font-medium">Auctions</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Create Auction</h1>
        {message && <div className={`mb-4 p-3 rounded-lg text-sm ${message.includes('created') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>{message}</div>}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Start Time</label>
              <input type="datetime-local" required value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">End Time</label>
              <input type="datetime-local" required value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Reserve Price (₹)</label>
              <input type="number" required min="1" value={form.reservePrice} onChange={e => setForm({...form, reservePrice: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Min Bid Increment (₹)</label>
              <input type="number" required min="1" value={form.minBidIncrement} onChange={e => setForm({...form, minBidIncrement: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Deposit Amount (₹)</label>
            <input type="number" min="0" value={form.depositAmount} onChange={e => setForm({...form, depositAmount: e.target.value})} className="mt-1 block w-full border border-gray-300 rounded-lg px-3 py-2" />
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.autoExtendEnabled} onChange={e => setForm({...form, autoExtendEnabled: e.target.checked})} className="rounded" />
              <span className="text-sm">Auto-extend (anti-sniping)</span>
            </label>
          </div>
          <button type="submit" disabled={submitting} className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">{submitting ? 'Creating...' : 'Create Auction'}</button>
        </form>
      </main>
    </div>
  );
}
