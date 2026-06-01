import React from 'react';
import './globals.css';
export const metadata = { title: 'Seller Dashboard - Auction House', description: 'Manage your property auctions' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
