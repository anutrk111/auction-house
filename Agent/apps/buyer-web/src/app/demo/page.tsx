'use client';

export default function DemoPage() {
  const accounts = [
    { role: 'Buyer', email: 'buyer1@demo.com', password: 'Demo@123456', url: 'http://localhost:3000' },
    { role: 'Seller', email: 'seller1@demo.com', password: 'Demo@123456', url: 'http://localhost:3001' },
    { role: 'Admin', email: 'admin@demo.com', password: 'Demo@123456', url: 'http://localhost:3002' },
    { role: 'Super Admin', email: 'admin@auctionhouse.com', password: 'Admin@123456', url: 'http://localhost:3002' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a', color: '#e2e8f0', fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem' }}>
        🏠 Demo Accounts
      </h1>
      <div style={{ display: 'grid', gap: '1rem', maxWidth: '480px' }}>
        {accounts.map((a) => (
          <div key={a.email} style={{ background: '#1e293b', borderRadius: '8px', padding: '1rem', border: '1px solid #334155' }}>
            <div style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '0.5rem', color: '#60a5fa' }}>
              {a.role}
            </div>
            <div style={{ fontSize: '0.9rem', marginBottom: '0.25rem', color: '#94a3b8' }}>
              Email: {a.email}
            </div>
            <div style={{ fontSize: '0.9rem', marginBottom: '0.25rem', color: '#94a3b8' }}>
              Password: {a.password}
            </div>
            <div style={{ fontSize: '0.9rem', color: '#64748b' }}>
              App: {a.url}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
