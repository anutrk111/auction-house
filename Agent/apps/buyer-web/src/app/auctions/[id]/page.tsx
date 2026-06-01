'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AuctionDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [auction, setAuction] = useState<any>(null);
  const [bidHistory, setBidHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bidAmount, setBidAmount] = useState('');
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState('');
  const tokenRef = useRef<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    tokenRef.current = localStorage.getItem('accessToken');
    fetchAuction();
    fetchBidHistory();
    connectWebSocket();
    return () => { wsRef.current?.close(); };
  }, []);

  async function fetchAuction() {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/auctions/${params.id}`);
      if (res.ok) setAuction(await res.json());
    } catch {} finally { setLoading(false); }
  }

  async function fetchBidHistory() {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/bids/history/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setBidHistory(data.data || []);
      }
    } catch {}
  }

  function connectWebSocket() {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:4000/ws/auctions';
    try {
      wsRef.current = new WebSocket(wsUrl);
      wsRef.current.onopen = () => {
        wsRef.current?.send(JSON.stringify({ type: 'join', auctionId: params.id }));
      };
      wsRef.current.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'bid_placed' || msg.data?.type === 'bid_placed') {
            fetchAuction();
            fetchBidHistory();
          }
          if (msg.type === 'auction_ended' || msg.data?.type === 'auction_ended') {
            fetchAuction();
            setMessage('Auction has ended!');
          }
          if (msg.type === 'auction_extended' || msg.data?.type === 'auction_extended') {
            setMessage('Auction extended due to last-minute bidding!');
            fetchAuction();
          }
        } catch {}
      };
    } catch {}
  }

  async function placeBid() {
    if (!tokenRef.current) { router.push('/login'); return; }
    setPlacing(true);
    setMessage('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/bids/place`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRef.current}` },
        body: JSON.stringify({ auctionId: params.id, amount: Number(bidAmount) }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('Bid placed successfully!');
        setBidAmount('');
        fetchAuction();
        fetchBidHistory();
      } else {
        setMessage(data.message || data.error || 'Failed to place bid');
      }
    } catch { setMessage('Network error'); } finally { setPlacing(false); }
  }

  async function payDeposit() {
    if (!tokenRef.current) { router.push('/login'); return; }
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/payments/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRef.current}` },
        body: JSON.stringify({ type: 'deposit', auctionId: params.id }),
      });
      const order = await res.json();
      if (res.ok && (window as any).Razorpay) {
        const rzp = new (window as any).Razorpay({
          key: order.key,
          amount: order.amount * 100,
          currency: order.currency,
          name: 'Auction House',
          order_id: order.orderId,
          handler: async (response: any) => {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1'}/payments/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenRef.current}` },
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            setMessage('Deposit paid successfully!');
          },
        });
        rzp.open();
      } else {
        setMessage('Razorpay not loaded. Order created: ' + order.orderId);
      }
    } catch { setMessage('Payment failed'); }
  }

  if (loading) return <div className="min-h-screen bg-gray-50 flex items-center justify-center"><div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" /></div>;
  if (!auction) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">Auction not found</h2>
        <Link href="/auctions" className="mt-4 inline-block text-blue-600 hover:underline">Back to auctions</Link>
      </div>
    </div>
  );

  const isActive = auction.status === 'active';
  const minNextBid = (auction.currentHighestBid || auction.reservePrice || 0) + (auction.minBidIncrement || 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-blue-600">Auction House</Link>
          <nav className="flex items-center gap-4">
            <Link href="/auctions" className="text-sm text-gray-600 hover:text-gray-900">Auctions</Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">Sign In</Link>
          </nav>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8">
        <Link href="/auctions" className="text-sm text-blue-600 hover:underline">&larr; Back to auctions</Link>

        {message && (
          <div className={`mt-4 p-3 rounded-lg text-sm ${message.includes('success') || message.includes('extended') ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {message}
          </div>
        )}

        <div className="mt-4 bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{auction.property?.title || 'Auction'}</h1>
              <p className="text-gray-500 mt-1">{auction.property?.city}, {auction.property?.state} | {auction.property?.type}</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${auction.status === 'active' ? 'bg-green-100 text-green-800' : auction.status === 'ended' ? 'bg-gray-100 text-gray-800' : auction.status === 'scheduled' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{auction.status}</span>
          </div>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-3 rounded-lg">
              <span className="text-xs text-gray-500">Reserve Price</span>
              <p className="font-semibold">₹{Number(auction.reservePrice || 0).toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-blue-50 p-3 rounded-lg">
              <span className="text-xs text-gray-500">Current Highest Bid</span>
              <p className="font-semibold text-blue-700">₹{Number(auction.currentHighestBid || 0).toLocaleString('en-IN')}</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <span className="text-xs text-gray-500">Total Bids</span>
              <p className="font-semibold">{auction.totalBids || 0}</p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <span className="text-xs text-gray-500">Min Bid Increment</span>
              <p className="font-semibold">₹{Number(auction.minBidIncrement || 0).toLocaleString('en-IN')}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <span className="text-xs text-gray-500">Start</span>
              <p className="text-sm">{new Date(auction.startTime).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500">End</span>
              <p className="text-sm">{new Date(auction.endTime).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <span className="text-xs text-gray-500">Deposit Required</span>
              <p className="text-sm font-medium">₹{Number(auction.depositAmount || 0).toLocaleString('en-IN')}</p>
            </div>
          </div>

          {auction.autoExtendEnabled && (
            <div className="mt-2 text-xs text-amber-600">Anti-sniping enabled: extends by {auction.autoExtendDuration}s (max {auction.maxAutoExtensions} extensions)</div>
          )}

          {isActive && (
            <div className="mt-6 border-t pt-4">
              <div className="flex flex-wrap gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Your Bid Amount (min ₹{minNextBid.toLocaleString('en-IN')})</label>
                  <input type="number" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} min={minNextBid} step={auction.minBidIncrement || 1} placeholder={`Min: ₹${minNextBid.toLocaleString('en-IN')}`} className="border border-gray-300 rounded-lg px-3 py-2 w-48" />
                </div>
                <button onClick={placeBid} disabled={placing || !bidAmount} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">{placing ? 'Placing...' : 'Place Bid'}</button>
                <button onClick={payDeposit} className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700">Pay Deposit</button>
              </div>
            </div>
          )}

          {auction.status === 'ended' && auction.winnerId && (
            <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="font-semibold text-green-800">Auction Won!</p>
              <p className="text-green-700">Winning Bid: ₹{Number(auction.winningBidAmount || 0).toLocaleString('en-IN')}</p>
              {auction.certificateId && (
                <Link href={`/transparency/certificates/${auction.certificateId}`} className="text-sm text-blue-600 hover:underline mt-1 inline-block">View Certificate</Link>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Bid History ({bidHistory.length})</h2>
          {bidHistory.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No bids placed yet. Be the first!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-2 font-medium">Bidder</th>
                    <th className="pb-2 font-medium">Amount</th>
                    <th className="pb-2 font-medium">Time</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bidHistory.map((b: any) => (
                    <tr key={b.bidId} className="border-b last:border-0">
                      <td className="py-2">{b.bidderLabel}</td>
                      <td className="py-2 font-medium">₹{Number(b.amount).toLocaleString('en-IN')}</td>
                      <td className="py-2 text-gray-500">{new Date(b.timestamp).toLocaleString('en-IN')}</td>
                      <td className="py-2">{b.isWinning ? <span className="text-green-600 font-medium">Winning</span> : <span className="text-gray-500">Outbid</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
