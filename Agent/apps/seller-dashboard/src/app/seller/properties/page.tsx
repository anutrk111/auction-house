import Link from 'next/link';
export default function SellerPropertiesPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">My Properties</h2>
        <Link href="/seller/properties/new" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">+ Add Property</Link>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
        <p className="text-gray-500">You haven&apos;t listed any properties yet.</p>
      </div>
    </div>
  );
}
