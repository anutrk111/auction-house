export default function AdminDashboardPage() {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Total Users" value="0" />
        <StatCard title="Total Properties" value="0" />
        <StatCard title="Active Auctions" value="0" />
        <StatCard title="Pending KYC" value="0" />
        <StatCard title="Open Disputes" value="0" />
        <StatCard title="Revenue" value="₹0" />
      </div>
    </div>
  );
}
function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider">{title}</h3>
      <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
    </div>
  );
}
