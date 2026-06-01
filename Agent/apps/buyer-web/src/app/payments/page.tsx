'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function PaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/payments/history`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(d => setPayments(d.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/payments" className="text-sm text-blue-600 font-medium">Payments</Link>
            <Link href="/bids" className="text-sm text-gray-600 hover:text-gray-900">My Bids</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Payment History</h2>
        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1,2,3].map(i => <div key={i} className="h-16 bg-gray-200 rounded-lg" />)}
          </div>
        ) : payments.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
            <p className="text-gray-500">No payment history found.</p>
            <Link href="/auctions" className="mt-4 inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700">Browse Auctions</Link>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-left text-gray-500">
                  <th className="p-3 font-medium">Type</th>
                  <th className="p-3 font-medium">Amount</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p: any) => (
                  <tr key={p.paymentId} className="border-b last:border-0">
                    <td className="p-3 capitalize">{p.type?.replace('_', ' ')}</td>
                    <td className="p-3 font-medium">₹{Number(p.amount).toLocaleString('en-IN')}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${p.status === 'captured' ? 'bg-green-100 text-green-800' : p.status === 'pending' || p.status === 'created' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{p.status}</span>
                    </td>
                    <td className="p-3 text-gray-500">{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
