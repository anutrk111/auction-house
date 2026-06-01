'use client';
import React, { useState } from 'react';
export default function AdminConfigPage() {
  const [config, setConfig] = useState({ platform_fee_percent: '2.5', tds_percent: '1.0', gst_rate: '18', otp_expiry_seconds: '300', max_bid_increment_percent: '10', auction_extend_seconds: '120', deposit_percent: '5' });
  const [message, setMessage] = useState('');
  const updateConfig = async (key: string, value: string) => {
    const token = localStorage.getItem('accessToken');
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/admin/config`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ [key]: value }),
    });
    if (res.ok) setMessage(`${key} updated`);
    else setMessage('Failed to update');
  };
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">System Configuration</h2>
      {message && <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-600">{message}</div>}
      <div className="bg-white rounded-lg border border-gray-200 divide-y">
        {Object.entries(config).map(([key, value]) => (
          <div key={key} className="flex items-center justify-between px-6 py-4">
            <div><p className="text-sm font-medium text-gray-900">{key.replace(/_/g, ' ')}</p></div>
            <div className="flex items-center gap-3">
              <input value={value} onChange={e => setConfig(c => ({ ...c, [key]: e.target.value }))} className="w-32 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-right" />
              <button onClick={() => updateConfig(key, value)} className="text-sm text-blue-600 hover:underline">Save</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
