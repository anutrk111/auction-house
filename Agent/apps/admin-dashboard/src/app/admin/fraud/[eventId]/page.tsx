'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function FraudEventDetailPage({ params }: { params: { eventId: string } }) {
  const router = useRouter();
  const [event, setEvent] = useState<any>(null);
  const [score, setScore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [status, setStatus] = useState('');
  const [resolutionAction, setResolutionAction] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [message, setMessage] = useState('');

  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1';

  useEffect(() => {
    fetchEvent();
  }, []);

  async function fetchEvent() {
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${API}/fraud/events/${params.eventId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setEvent(data);
        setStatus(data.status || 'flagged');
        fetchScore(data.userId);
      }
    } catch {} finally {
      setLoading(false);
    }
  }

  async function fetchScore(userId: string) {
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${API}/fraud/scores/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setScore(await res.json());
    } catch {}
  }

  async function updateEvent() {
    if (!status) return;
    setUpdating(true);
    setMessage('');
    try {
      const token = localStorage.getItem('accessToken');
      const body: any = { status };
      if (resolutionAction) body.resolutionAction = resolutionAction;
      if (resolutionNotes) body.resolutionNotes = resolutionNotes;

      const res = await fetch(`${API}/fraud/events/${params.eventId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setMessage('Event updated successfully.');
        fetchEvent();
      } else {
        const err = await res.json();
        setMessage(err.message || 'Failed to update event.');
      }
    } catch {
      setMessage('Network error.');
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Fraud event not found.</p>
        <Link href="/admin/fraud" className="text-blue-600 hover:underline mt-2 inline-block">
          Back to Fraud Events
        </Link>
      </div>
    );
  }

  const riskColors: Record<string, string> = {
    low: 'text-gray-600',
    medium: 'text-yellow-700',
    high: 'text-orange-700',
    critical: 'text-red-700',
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Link href="/admin/fraud" className="text-sm text-blue-600 hover:underline">
          &larr; Fraud Events
        </Link>
      </div>

      <h2 className="text-2xl font-bold text-gray-900 mb-6">
        Fraud Event: {event.eventType?.replace(/_/g, ' ')}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Event details */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Event Details</h3>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-gray-500">Event ID</dt>
              <dd className="font-mono text-xs text-gray-700 mt-0.5">{event.id}</dd>
            </div>
            <div>
              <dt className="text-gray-500">User</dt>
              <dd className="font-medium mt-0.5">
                {event.user?.email || event.userId}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Type</dt>
              <dd className="mt-0.5">{event.eventType?.replace(/_/g, ' ')}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Severity</dt>
              <dd className={`font-semibold mt-0.5 ${riskColors[event.severity] || ''}`}>
                {event.severity?.toUpperCase()}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Score Impact</dt>
              <dd className="mt-0.5 font-medium text-red-600">+{event.scoreImpact}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Source</dt>
              <dd className="mt-0.5">{event.source}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Created</dt>
              <dd className="mt-0.5">{new Date(event.createdAt).toLocaleString('en-IN')}</dd>
            </div>
            {event.resolvedAt && (
              <div>
                <dt className="text-gray-500">Resolved</dt>
                <dd className="mt-0.5">{new Date(event.resolvedAt).toLocaleString('en-IN')}</dd>
              </div>
            )}
          </dl>

          {event.details && (
            <div className="mt-4">
              <dt className="text-sm text-gray-500 mb-1">Details</dt>
              <pre className="text-xs bg-gray-50 rounded p-3 overflow-auto max-h-48 text-gray-700">
                {JSON.stringify(event.details, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Fraud score */}
        <div className="space-y-4">
          {score && (
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">User Fraud Score</h3>
              <div className="flex items-center gap-4 mb-4">
                <div className="text-4xl font-bold text-gray-900">{score.overallScore}</div>
                <div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      score.riskLevel === 'critical'
                        ? 'bg-red-100 text-red-800'
                        : score.riskLevel === 'high'
                        ? 'bg-orange-100 text-orange-800'
                        : score.riskLevel === 'medium'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {score.riskLevel?.toUpperCase()} RISK
                  </span>
                  <p className="text-xs text-gray-500 mt-1">
                    Last evaluated: {score.lastEvaluatedAt ? new Date(score.lastEvaluatedAt).toLocaleDateString('en-IN') : 'Never'}
                  </p>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-gray-500">Device Count</dt>
                  <dd className="font-medium">{score.deviceCount}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">IP Count</dt>
                  <dd className="font-medium">{score.ipCount}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">Bid Velocity</dt>
                  <dd className="font-medium">{score.bidVelocity}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">KYC Confidence</dt>
                  <dd className="font-medium">{score.kycConfidence}%</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Resolve form */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Resolve Event</h3>

            {message && (
              <div
                className={`mb-3 p-2 rounded text-sm ${
                  message.includes('success')
                    ? 'bg-green-50 text-green-700'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {message}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="flagged">Flagged</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>

              {(status === 'resolved' || status === 'dismissed') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Resolution Action
                  </label>
                  <select
                    value={resolutionAction}
                    onChange={(e) => setResolutionAction(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="">Select action...</option>
                    <option value="dismissed">Dismissed — No action</option>
                    <option value="user_suspended">User Suspended</option>
                    <option value="escalated">Escalated</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  rows={3}
                  placeholder="Add resolution notes..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <button
                onClick={updateEvent}
                disabled={updating}
                className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                {updating ? 'Saving...' : 'Update Event'}
              </button>

              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded p-2">
                User suspension requires human approval and is a separate action in Users management.
                This form only updates the fraud event status.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
