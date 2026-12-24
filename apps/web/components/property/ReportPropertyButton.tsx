'use client';

import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { getEnv } from '../../lib/env';

interface ReportPropertyButtonProps {
  listingId: string;
}

export function ReportPropertyButton({ listingId }: ReportPropertyButtonProps) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (details.length < 10) {
      setError('Please provide at least 10 characters of detail.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          target: 'LISTING',
          targetListingId: listingId,
          category: category || 'FAKE_LISTING',
          details,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        const data = await res.json();
        setError(data.message ?? 'Failed to submit report');
      }
    } catch {
      setError('Failed to submit report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 mt-2"
        aria-label="Report this property"
      >
        <Flag size={14} />
        Report Property
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report this property"
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl max-h-[90vh] overflow-y-auto">
        <h2 className="font-semibold text-ink text-base mb-4">Report This Property</h2>
        {submitted ? (
          <div>
            <p className="text-sm text-emerald-700 mb-4">
              Your report has been submitted. Thank you.
            </p>
            <button
              onClick={() => {
                setOpen(false);
                setSubmitted(false);
              }}
              className="text-sm text-ink underline"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="report-category" className="text-sm font-medium text-ink">
                Category
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                className="mt-1 block w-full rounded-lg border border-ink/20 bg-white text-ink px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="" disabled>
                  Select a reason…
                </option>
                <option value="FAKE_LISTING">Fake listing</option>
                <option value="DUPLICATE">Duplicate listing</option>
                <option value="SCAM">Potential scam</option>
                <option value="INAPPROPRIATE">Inappropriate content</option>
                <option value="OVERPRICED">Misleading price</option>
                <option value="SPAM">Spam</option>
              </select>
            </div>
            <div>
              <label htmlFor="report-details" className="text-sm font-medium text-ink">
                Details
              </label>
              <textarea
                id="report-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                rows={4}
                required
                placeholder="Please describe the issue…"
                className="mt-1 block w-full rounded-lg border border-ink/20 bg-white text-ink px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex-1 py-2.5 border border-surface rounded-lg text-sm text-ink hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-60"
                aria-label="Submit report"
              >
                {loading ? 'Submitting…' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
