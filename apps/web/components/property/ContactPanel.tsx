'use client';

import React, { useState } from 'react';
import { Phone, MessageCircle, Mail, Send } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { getEnv } from '../../lib/env';

interface ContactPanelProps {
  listingId: string;
}

interface ContactData {
  advertiserName?: string;
  phone?: string;
  email?: string;
  deeplinks?: { tel?: string; mailto?: string; wa?: string };
}

interface UpgradeInfo {
  reason: string;
  upgrade?: { name: string; code: string };
}

export function ContactPanel({ listingId }: ContactPanelProps) {
  const { user, isLoading } = useAuth();
  const [contactData, setContactData] = useState<ContactData | null>(null);
  const [upgradeInfo, setUpgradeInfo] = useState<UpgradeInfo | null>(null);
  const [contactLoading, setContactLoading] = useState(false);

  // Enquiry form state
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [enquirySent, setEnquirySent] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');

  const fetchContact = async () => {
    setContactLoading(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/listings/${listingId}/contact`, {
        credentials: 'include',
      });
      if (res.status === 401) {
        // Should not happen since we check auth, but handle gracefully
        return;
      }
      if (res.status === 403) {
        const data = await res.json();
        setUpgradeInfo({ reason: data.reason, upgrade: data.upgrade });
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setContactData(data);
      }
    } finally {
      setContactLoading(false);
    }
  };

  const submitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquiryError('');
    if (message.length < 20) {
      setEnquiryError('Message must be at least 20 characters');
      return;
    }
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/listings/${listingId}/enquiry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ senderEmail, message }),
      });
      if (res.ok) {
        setEnquirySent(true);
      } else {
        const data = await res.json();
        setEnquiryError(data.message ?? 'Failed to send enquiry');
      }
    } catch {
      setEnquiryError('Failed to send enquiry. Please try again.');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-surface p-6 shadow-sm space-y-5">
      <h3 className="font-semibold text-ink text-base">Contact Advertiser</h3>

      {/* Phone/contact section */}
      {!isLoading && !user && (
        <div className="bg-gray-50 rounded-lg p-4 text-sm text-ink-secondary">
          <p className="mb-2">Sign in to view contact details.</p>
          <a href="/login" className="text-emerald-700 underline font-medium">
            Sign in
          </a>
        </div>
      )}

      {!isLoading && user && !contactData && !upgradeInfo && (
        <button
          onClick={fetchContact}
          disabled={contactLoading}
          className="w-full flex items-center justify-center gap-2 bg-emerald-700 text-white rounded-lg py-2.5 px-4 text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
          aria-label="Show contact details"
        >
          <Phone size={16} />
          {contactLoading ? 'Loading…' : 'Show Contact Details'}
        </button>
      )}

      {contactData && (
        <div className="space-y-3">
          {contactData.advertiserName && (
            <p className="text-sm text-ink font-medium">{contactData.advertiserName}</p>
          )}
          {contactData.deeplinks?.tel && (
            <a
              href={contactData.deeplinks.tel}
              className="flex items-center gap-2 text-sm text-emerald-700 font-medium"
            >
              <Phone size={16} />
              {contactData.phone}
            </a>
          )}
          {contactData.deeplinks?.wa && (
            <a
              href={contactData.deeplinks.wa}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-[#25D366] font-medium"
            >
              <MessageCircle size={16} />
              WhatsApp
            </a>
          )}
          {contactData.deeplinks?.mailto && (
            <a
              href={contactData.deeplinks.mailto}
              className="flex items-center gap-2 text-sm text-blue-600 font-medium"
            >
              <Mail size={16} />
              {contactData.email}
            </a>
          )}
        </div>
      )}

      {upgradeInfo && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm">
          <p className="text-amber-800 mb-2">
            Phone visibility requires a subscription upgrade.
          </p>
          {upgradeInfo.upgrade && (
            <p className="text-amber-700">
              Upgrade to <strong>{upgradeInfo.upgrade.name}</strong> to unlock this feature.
            </p>
          )}
        </div>
      )}

      {/* Enquiry form — always shown for published listings */}
      <div className="border-t border-surface pt-4">
        <h4 className="text-sm font-medium text-ink mb-3">Send an Enquiry</h4>
        {enquirySent ? (
          <p className="text-sm text-emerald-700">
            Your enquiry has been sent successfully.
          </p>
        ) : (
          <form onSubmit={submitEnquiry} className="space-y-3">
            <div>
              <label htmlFor="enquiry-email" className="text-xs text-ink-secondary">
                Your email
              </label>
              <input
                id="enquiry-email"
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                required
                placeholder="your@email.com"
                className="mt-1 block w-full rounded-lg border border-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="enquiry-message" className="text-xs text-ink-secondary">
                Message (min. 20 characters)
              </label>
              <textarea
                id="enquiry-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={4}
                placeholder="I am interested in this property and would like to arrange a viewing…"
                className="mt-1 block w-full rounded-lg border border-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>
            {enquiryError && (
              <p className="text-xs text-red-600">{enquiryError}</p>
            )}
            <button
              type="submit"
              className="flex items-center justify-center gap-2 w-full bg-emerald-700 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-emerald-800"
              aria-label="Send enquiry"
            >
              <Send size={16} />
              Send Enquiry
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
