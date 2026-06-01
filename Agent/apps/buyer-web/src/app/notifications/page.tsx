import Link from 'next/link';

export default function NotificationsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
            <Link href="/notifications" className="text-sm text-blue-600 font-medium">Notifications</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Notifications</h2>
        <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
          <p className="text-gray-500">No notifications yet.</p>
        </div>
      </main>
    </div>
  );
}
