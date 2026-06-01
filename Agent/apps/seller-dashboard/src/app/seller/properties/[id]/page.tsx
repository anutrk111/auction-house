'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Suggestion {
  field: string;
  currentValue: string;
  suggestion: string;
  reason: string;
  impact: 'low' | 'medium' | 'high';
}

const IMPACT_COLORS = {
  high: 'border-red-200 bg-red-50',
  medium: 'border-yellow-200 bg-yellow-50',
  low: 'border-gray-200 bg-gray-50',
};

const IMPACT_BADGE = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-gray-100 text-gray-600',
};

export default function SellerPropertyDetailPage({ params }: { params: { id: string } }) {
  const [property, setProperty] = useState<any>(null);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [docCheck, setDocCheck] = useState<any>(null);
  const [loadingProp, setLoadingProp] = useState(true);
  const [loadingSugg, setLoadingSugg] = useState(false);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/v1';

  useEffect(() => {
    fetchProperty();
  }, []);

  async function fetchProperty() {
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${API}/properties/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setProperty(await res.json());
    } catch {} finally {
      setLoadingProp(false);
    }
  }

  async function fetchListingSuggestions() {
    setLoadingSugg(true);
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${API}/ai/listing-suggestions/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setSuggestions(await res.json());
    } catch {} finally {
      setLoadingSugg(false);
    }
  }

  async function fetchDocCheck() {
    setLoadingDocs(true);
    try {
      const token = localStorage.getItem('accessToken');
      const res = await fetch(`${API}/ai/document-check/${params.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setDocCheck(await res.json());
    } catch {} finally {
      setLoadingDocs(false);
    }
  }

  if (loadingProp) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Property not found.</p>
        <Link href="/seller/properties" className="text-blue-600 hover:underline mt-2 inline-block">
          Back to Properties
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Link href="/seller/properties" className="text-sm text-blue-600 hover:underline">
          &larr; My Properties
        </Link>
      </div>

      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{property.title}</h2>
        <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
          {property.status}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Property Info</h3>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-gray-500">Address</dt>
              <dd className="font-medium mt-0.5">
                {property.address}, {property.city}, {property.state}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Type</dt>
              <dd className="mt-0.5">{property.type}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Reserve Price</dt>
              <dd className="font-semibold mt-0.5">
                ₹{Number(property.reservePrice || 0).toLocaleString('en-IN')}
              </dd>
            </div>
            {property.reraNumber && (
              <div>
                <dt className="text-gray-500">RERA</dt>
                <dd className="mt-0.5">{property.reraNumber}</dd>
              </div>
            )}
            {property.areaSqft && (
              <div>
                <dt className="text-gray-500">Area</dt>
                <dd className="mt-0.5">{Number(property.areaSqft)} sq.ft</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="space-y-3">
          {/* AI listing optimization CTA */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
            <h3 className="font-semibold text-blue-900 mb-2">AI Listing Optimization</h3>
            <p className="text-sm text-blue-700 mb-3">
              Get AI-powered suggestions to improve your listing and attract more buyers.
            </p>
            <button
              onClick={fetchListingSuggestions}
              disabled={loadingSugg}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 w-full"
            >
              {loadingSugg ? 'Analysing...' : 'Get Listing Suggestions'}
            </button>
            <p className="text-xs text-blue-600 mt-2">
              Suggestions are informational only. Changes require your explicit action.
            </p>
          </div>

          {/* Document check CTA */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-5">
            <h3 className="font-semibold text-amber-900 mb-2">Document Check</h3>
            <p className="text-sm text-amber-700 mb-3">
              Verify that all required documents are uploaded and complete.
            </p>
            <button
              onClick={fetchDocCheck}
              disabled={loadingDocs}
              className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700 disabled:opacity-50 w-full"
            >
              {loadingDocs ? 'Checking...' : 'Check Documents'}
            </button>
          </div>
        </div>
      </div>

      {/* Listing suggestions */}
      {suggestions.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">Listing Optimization Suggestions</h3>
          <p className="text-xs text-gray-500 mb-4">
            These suggestions are AI-generated and informational only. Review and apply them manually.
          </p>
          <div className="space-y-3">
            {suggestions.map((s, i) => (
              <div
                key={i}
                className={`border rounded-lg p-4 ${IMPACT_COLORS[s.impact] || 'border-gray-200 bg-gray-50'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm text-gray-900 capitalize">
                        {s.field.replace(/_/g, ' ')}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-medium ${IMPACT_BADGE[s.impact] || ''}`}
                      >
                        {s.impact} impact
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{s.suggestion}</p>
                    <p className="text-xs text-gray-500 mt-1">{s.reason}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document check results */}
      {docCheck && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Document Check Results</h3>
            {docCheck.hasCriticalIssues ? (
              <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-medium">
                Critical Issues Found
              </span>
            ) : (
              <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                No Critical Issues
              </span>
            )}
          </div>

          <p className="text-sm text-gray-500 mb-4">
            {docCheck.totalDocuments} document(s) uploaded.
            {docCheck.missingDocuments?.length > 0 &&
              ` Missing: ${docCheck.missingDocuments.join(', ')}.`}
          </p>

          {docCheck.issues?.length > 0 && (
            <div className="space-y-2 mb-4">
              {docCheck.issues.map((issue: any, i: number) => (
                <div
                  key={i}
                  className={`flex items-start gap-2 p-3 rounded-lg border text-sm ${
                    issue.severity === 'error'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : issue.severity === 'warning'
                      ? 'bg-yellow-50 border-yellow-200 text-yellow-800'
                      : 'bg-gray-50 border-gray-200 text-gray-700'
                  }`}
                >
                  <span className="font-medium capitalize">{issue.severity}:</span>
                  <span>{issue.message}</span>
                </div>
              ))}
            </div>
          )}

          {docCheck.recommendedActions?.length > 0 && (
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Recommended Actions:</p>
              <ul className="list-disc list-inside space-y-1">
                {docCheck.recommendedActions.map((action: string, i: number) => (
                  <li key={i} className="text-sm text-gray-600">
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-xs text-gray-400 mt-4">{docCheck.disclaimer}</p>
        </div>
      )}
    </div>
  );
}
