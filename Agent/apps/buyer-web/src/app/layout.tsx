import React from 'react';
import './globals.css';

export const metadata = { title: 'Auction House', description: 'India\'s premier property auction platform' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
