'use client';

import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { getEnv } from '../../lib/env';

interface ReportListingButtonProps {
  listingId: string;
}

type Reason = 'fake' | 'wrong_price' | 'sold_let' | 'scam' | 'other';

const REASONS: { value: Reason; label: string }[] = [
  { value: 'fake', label: 'Fake/misleading listing' },
  { value: 'wrong_price', label: 'Wrong price' },
  { value: 'sold_let', label: 'Already sold/let' },
  { value: 'scam', label: 'Scam' },
  { value: 'other', label: 'Other' },
];

export function ReportListingButton({ listingId }: ReportListingButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | ''>('');
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  function handleClose() {
    setOpen(false);
    // Reset after close animation
    setTimeout(() => {
      setReason('');
      setDetails('');
      setSubmitted(false);
      setError('');
    }, 200);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) {
      setError('Please select a reason.');
      return;
    }
    if (reason === 'other' && details.trim().length < 5) {
      setError('Please describe the issue (at least 5 characters).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/fraud-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          listingId,
          reason,
          details: details.trim() || undefined,
        }),
      });
      if (res.ok || res.status === 201) {
        setSubmitted(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to submit report. Please try again.');
      }
    } catch {
      setError('Failed to submit report. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs text-red-600 hover:text-red-700 transition-colors"
        aria-label="Report this listing"
      >
        <Flag size={14} />
        Report listing
      </button>

      <Modal isOpen={open} onClose={handleClose} title="Report Listing" size="sm">
        {submitted ? (
          <div className="space-y-4">
            <p className="text-sm text-emerald-700">
              Your report has been submitted. We review all reports within 24 hours — thank you for
              helping keep KejaLens trustworthy.
            </p>
            <button
              onClick={handleClose}
              className="w-full py-2.5 bg-emerald-700 text-white rounded-lg text-sm font-medium hover:bg-emerald-800"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <fieldset>
              <legend className="text-sm font-medium text-ink mb-2">Reason</legend>
              <div className="space-y-2">
                {REASONS.map(({ value, label }) => (
                  <label
                    key={value}
                    className="flex items-center gap-2 text-sm text-ink cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={value}
                      checked={reason === value}
                      onChange={() => setReason(value)}
                      className="accent-emerald-700"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            {reason === 'other' && (
              <div>
                <label htmlFor="report-details" className="text-sm font-medium text-ink">
                  Details
                </label>
                <textarea
                  id="report-details"
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={3}
                  placeholder="Describe the issue…"
                  className="mt-1 block w-full rounded-lg border border-ink/20 bg-white text-ink px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>
            )}

            {error && <p className="text-xs text-red-600">{error}</p>}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="flex-1 py-2.5 border border-surface rounded-lg text-sm text-ink hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || !reason}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-60"
              >
                {loading ? 'Submitting…' : 'Submit'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
