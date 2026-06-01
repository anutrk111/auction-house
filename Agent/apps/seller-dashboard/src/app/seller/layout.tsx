import React from 'react';
import Link from 'next/link';
export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/seller/properties" className="text-xl font-bold text-blue-600">Seller Dashboard</Link>
          <nav className="flex items-center gap-4">
            <Link href="/seller/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/seller/auctions" className="text-sm text-gray-600 hover:text-gray-900">Auctions</Link>
            <button className="text-sm text-gray-600 hover:text-gray-900">Sign Out</button>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
