'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function NewPropertyPage() {
  const router = useRouter();
  const [form, setForm] = useState({ title: '', description: '', type: 'residential', address: '', city: '', state: '', pincode: '', reservePrice: '', carpetArea: '', plotArea: '', reraNumber: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/properties`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ ...form, reservePrice: Number(form.reservePrice), carpetArea: form.carpetArea ? Number(form.carpetArea) : undefined, plotArea: form.plotArea ? Number(form.plotArea) : undefined }),
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.message || 'Failed to create property'); }
      router.push('/seller/properties');
    } catch (err: any) { setError(err.message); } finally { setLoading(false); }
  };
  const update = (field: string, value: string) => setForm(f => ({ ...f, [field]: value }));
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Add New Property</h2>
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 p-6 space-y-4 max-w-2xl">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Title</label><input value={form.title} onChange={e => update('title', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" required /></div>
          <div className="col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Description</label><textarea value={form.description} onChange={e => update('description', e.target.value)} rows={3} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Type</label><select value={form.type} onChange={e => update('type', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"><option value="residential">Residential</option><option value="commercial">Commercial</option><option value="agricultural">Agricultural</option><option value="industrial">Industrial</option></select></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Reserve Price (INR)</label><input type="number" value={form.reservePrice} onChange={e => update('reservePrice', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" required /></div>
          <div className="col-span-2"><label className="block text-sm font-medium text-gray-700 mb-1">Address</label><input value={form.address} onChange={e => update('address', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">City</label><input value={form.city} onChange={e => update('city', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">State</label><input value={form.state} onChange={e => update('state', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Pincode</label><input value={form.pincode} onChange={e => update('pincode', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">RERA Number</label><input value={form.reraNumber} onChange={e => update('reraNumber', e.target.value)} className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" /></div>
        </div>
        <div className="flex items-center gap-3 pt-4">
          <button type="submit" disabled={loading} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">{loading ? 'Saving...' : 'Save Property'}</button>
          <button type="button" onClick={() => router.back()} className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium hover:bg-gray-50">Cancel</button>
        </div>
      </form>
    </div>
  );
}
