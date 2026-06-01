import React from 'react';
import './globals.css';
export const metadata = { title: 'Admin Dashboard - Auction House', description: 'Platform administration' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
