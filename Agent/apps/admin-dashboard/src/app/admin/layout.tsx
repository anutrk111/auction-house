import React from 'react';
import Link from 'next/link';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/admin" className="text-xl font-bold text-blue-600">Admin Dashboard</Link>
          <nav className="flex items-center gap-4">
            <Link href="/admin" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/admin/users" className="text-sm text-gray-600 hover:text-gray-900">Users</Link>
            <Link href="/admin/kyc" className="text-sm text-gray-600 hover:text-gray-900">KYC</Link>
            <Link href="/admin/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/admin/disputes" className="text-sm text-gray-600 hover:text-gray-900">Disputes</Link>
            <Link href="/admin/fraud" className="text-sm text-gray-600 hover:text-gray-900">Fraud</Link>
            <Link href="/admin/audit-logs" className="text-sm text-gray-600 hover:text-gray-900">Audit Logs</Link>
            <Link href="/admin/config" className="text-sm text-gray-600 hover:text-gray-900">Config</Link>
            <button className="text-sm text-gray-600 hover:text-gray-900">Sign Out</button>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
