import Link from 'next/link';
export default function SellerAuctionsPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">My Auctions</h2>
      </div>
      <div className="bg-white rounded-lg border border-gray-200 p-6 text-center py-12">
        <p className="text-gray-500">No auctions found. List a property first to create an auction.</p>
        <Link href="/seller/properties" className="mt-4 inline-block text-blue-600 hover:underline">My Properties</Link>
      </div>
    </div>
  );
}
