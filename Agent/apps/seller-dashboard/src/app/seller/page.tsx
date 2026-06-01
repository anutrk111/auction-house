import Link from 'next/link';
export default function SellerDashboardPage() {
  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6"><h3 className="text-sm font-medium text-gray-500">Total Properties</h3><p className="text-3xl font-bold text-gray-900 mt-2">0</p></div>
        <div className="bg-white rounded-lg border border-gray-200 p-6"><h3 className="text-sm font-medium text-gray-500">Active Auctions</h3><p className="text-3xl font-bold text-gray-900 mt-2">0</p></div>
        <div className="bg-white rounded-lg border border-gray-200 p-6"><h3 className="text-sm font-medium text-gray-500">Pending Verification</h3><p className="text-3xl font-bold text-gray-900 mt-2">0</p></div>
      </div>
      <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
        <p className="text-gray-500">No properties listed yet.</p>
        <Link href="/seller/properties/new" className="mt-4 inline-block bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700">List Your First Property</Link>
      </div>
    </div>
  );
}
