'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

export default function PrivacyPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/privacy');
  }, [user, isLoading, router]);

  async function submitDsr(type: 'ACCESS' | 'CORRECTION' | 'DELETION') {
    setSubmitting(type);
    try {
      const res = await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/delete-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ type }),
      });
      setMessages((prev) => ({
        ...prev,
        [type]: res.ok
          ? 'Request submitted. We will respond within 30 days.'
          : 'Request failed — please try again or email kejalens@ellines.co.ke.',
      }));
    } catch {
      setMessages((prev) => ({ ...prev, [type]: 'Network error — please try again.' }));
    } finally {
      setSubmitting(null);
    }
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Privacy &amp; Data Rights</h1>
        <p className="text-gray-600 mb-8">
          Under the Kenya Data Protection Act 2019 you have rights to access, correct and delete
          your personal data. Submit a request below; we will respond within 30 days.
        </p>

        <div className="space-y-5">
          <DsrCard
            title="Access My Data"
            desc="Request a copy of all personal data we hold about you."
            type="ACCESS"
            submitting={submitting}
            message={messages['ACCESS']}
            onSubmit={submitDsr}
          />
          <DsrCard
            title="Correct My Data"
            desc="Request correction of inaccurate personal data."
            type="CORRECTION"
            submitting={submitting}
            message={messages['CORRECTION']}
            onSubmit={submitDsr}
          />
          <DsrCard
            title="Delete My Account"
            desc="Request deletion of your account and personal data. Active listings will be archived."
            type="DELETION"
            submitting={submitting}
            message={messages['DELETION']}
            onSubmit={submitDsr}
          />
        </div>

        <p className="mt-8 text-sm text-gray-500">
          You may also email{' '}
          <a href="mailto:kejalens@ellines.co.ke" className="text-emerald-700 underline">
            kejalens@ellines.co.ke
          </a>{' '}
          with your request. If you believe your rights have not been respected you may complain to
          the{' '}
          <a
            href="https://www.odpc.go.ke"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 underline"
          >
            Office of the Data Protection Commissioner (ODPC)
          </a>
          .
        </p>
      </main>
      <Footer />
    </>
  );
}

function DsrCard({
  title,
  desc,
  type,
  submitting,
  message,
  onSubmit,
}: {
  title: string;
  desc: string;
  type: 'ACCESS' | 'CORRECTION' | 'DELETION';
  submitting: string | null;
  message?: string;
  onSubmit: (type: 'ACCESS' | 'CORRECTION' | 'DELETION') => void;
}) {
  return (
    <div className="border border-gray-200 rounded-lg p-5">
      <h2 className="font-semibold text-gray-900">{title}</h2>
      <p className="text-sm text-gray-600 mt-1 mb-3">{desc}</p>
      {message ? (
        <p
          className={`text-sm ${message.includes('submitted') ? 'text-emerald-700' : 'text-red-600'}`}
        >
          {message}
        </p>
      ) : (
        <button
          onClick={() => onSubmit(type)}
          disabled={submitting !== null}
          className="text-sm font-medium text-emerald-700 border border-emerald-700 px-4 py-1.5 rounded-lg hover:bg-emerald-50 disabled:opacity-50"
        >
          {submitting === type ? 'Submitting…' : 'Submit Request'}
        </button>
      )}
    </div>
  );
}
