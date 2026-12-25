'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Send } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { getEnv } from '../../lib/env';

interface EnquiryFormProps {
  listingId: string;
  listingSlug: string;
}

export function EnquiryForm({ listingId, listingSlug }: EnquiryFormProps) {
  const { user, isLoading } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (message.length < 20) {
      setError('Message must be at least 20 characters.');
      return;
    }

    setLoading(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const body: Record<string, string> = {
        senderEmail: email,
        message,
      };
      if (phone.trim()) body.senderPhone = phone.trim();

      const res = await fetch(`${apiUrl}/listings/${listingId}/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setSubmitted(true);
      } else {
        const data = await res.json().catch(() => ({}));
        setError((data as { message?: string }).message ?? 'Failed to send enquiry. Please try again.');
      }
    } catch {
      setError('Failed to send enquiry. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-surface p-6 shadow-sm">
        <p className="text-sm text-ink-secondary">Loading…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bg-white rounded-2xl border border-surface p-6 shadow-sm space-y-3">
        <h3 className="font-semibold text-ink text-base">Send an Enquiry</h3>
        <div className="bg-gray-50 rounded-lg p-4 text-sm text-ink-secondary">
          <p className="mb-2">Login to send an enquiry</p>
          <Link
            href={`/login?next=/properties/${listingSlug}`}
            className="text-emerald-700 underline font-medium"
          >
            Log in
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="bg-white rounded-2xl border border-surface p-6 shadow-sm">
        <h3 className="font-semibold text-ink text-base mb-3">Send an Enquiry</h3>
        <p className="text-sm text-emerald-700">
          Your enquiry has been sent! The advertiser will contact you shortly.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-surface p-6 shadow-sm">
      <h3 className="font-semibold text-ink text-base mb-4">Send an Enquiry</h3>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="enquiry-name" className="block text-xs text-ink-secondary mb-1">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            id="enquiry-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Your full name"
            className="block w-full rounded-lg border border-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="enquiry-email" className="block text-xs text-ink-secondary mb-1">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="enquiry-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="your@email.com"
            className="block w-full rounded-lg border border-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="enquiry-phone" className="block text-xs text-ink-secondary mb-1">
            Phone
          </label>
          <input
            id="enquiry-phone"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+254 7XX XXX XXX"
            className="block w-full rounded-lg border border-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label htmlFor="enquiry-message" className="block text-xs text-ink-secondary mb-1">
            Message <span className="text-red-500">*</span>
            <span className="ml-1 text-muted">(min. 20 characters)</span>
          </label>
          <textarea
            id="enquiry-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            rows={4}
            placeholder="I am interested in this property and would like to arrange a viewing…"
            className="block w-full rounded-lg border border-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
          />
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="flex items-center justify-center gap-2 w-full bg-emerald-700 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
          aria-label="Send enquiry"
        >
          <Send size={16} />
          {loading ? 'Sending…' : 'Send Enquiry'}
        </button>
      </form>
    </div>
  );
}
