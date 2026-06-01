import Link from 'next/link';
export default function AdminHomePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-blue-600">Admin Dashboard</h1>
          <nav className="flex items-center gap-4">
            <Link href="/admin" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/admin/users" className="text-sm text-gray-600 hover:text-gray-900">Users</Link>
            <Link href="/admin/kyc" className="text-sm text-gray-600 hover:text-gray-900">KYC</Link>
            <Link href="/admin/properties" className="text-sm text-gray-600 hover:text-gray-900">Properties</Link>
            <Link href="/admin/disputes" className="text-sm text-gray-600 hover:text-gray-900">Disputes</Link>
            <Link href="/admin/audit-logs" className="text-sm text-gray-600 hover:text-gray-900">Audit Logs</Link>
            <Link href="/admin/config" className="text-sm text-gray-600 hover:text-gray-900">Config</Link>
            <Link href="/admin/login" className="text-sm text-gray-600 hover:text-gray-900">Sign In</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Admin Dashboard</h2>
        <p className="text-gray-600 mb-8">Manage platform users, properties, and settings.</p>
        <Link href="/admin" className="bg-blue-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-blue-700">Go to Dashboard</Link>
      </main>
    </div>
  );
}
