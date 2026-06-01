'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function CertificatesPage() {
  const [certs, setCerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) { setLoading(false); return; }
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auction-certificates/mine`, {
      headers: { 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(d => setCerts(d.data || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/certificates" className="text-sm text-blue-600 font-medium">Certificates</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">My Certificates</h2>
        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1,2].map(i => <div key={i} className="h-24 bg-gray-200 rounded-lg" />)}
          </div>
        ) : certs.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
            <p className="text-gray-500">No certificates yet. Win an auction to receive one!</p>
            <Link href="/auctions" className="mt-4 inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700">Browse Auctions</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {certs.map((c: any) => (
              <div key={c.certificateId} className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900">{c.propertyTitle}</h3>
                    <p className="text-sm text-gray-500">Certificate: {c.certificateNumber}</p>
                    <p className="text-sm text-gray-500">Final Price: ₹{Number(c.finalPrice).toLocaleString('en-IN')}</p>
                    <p className="text-xs text-gray-400">Issued: {new Date(c.issuedAt).toLocaleDateString('en-IN')}</p>
                  </div>
                  <Link href={`/transparency/certificates/${c.certificateId}`} className="text-blue-600 text-sm hover:underline">Verify</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
