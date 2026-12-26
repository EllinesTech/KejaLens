'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface Enquiry {
  id: string;
  listingId: string;
  message: string;
  status: string;
  createdAt: string;
  listing?: { title: string; slug: string };
}

export default function EnquiriesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyingId, setReplyingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/enquiries');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    const apiBase = getEnv().NEXT_PUBLIC_API_URL;
    fetch(`${apiBase}/enquiries?received=true`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setEnquiries(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setEnquiries([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function handleReply(enquiryId: string) {
    if (replyingId) return;
    setReplyingId(enquiryId);
    try {
      const apiBase = getEnv().NEXT_PUBLIC_API_URL;
      const res = await fetch(`${apiBase}/enquiries/${enquiryId}/conversation`, {
        credentials: 'include',
      });
      if (!res.ok) return;
      const { conversationId } = await res.json();
      router.push(`/account/messages/thread?id=${conversationId}`);
    } catch {
      // silent
    } finally {
      setReplyingId(null);
    }
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-ink mb-6">My Enquiries</h1>
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : enquiries.length === 0 ? (
          <p className="text-muted">No enquiries sent yet.</p>
        ) : (
          <ul className="space-y-3">
            {enquiries.map((e) => (
              <li key={e.id} className="border border-surface rounded-lg p-4">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-ink">
                      {e.listing?.title ?? `Listing #${e.listingId}`}
                    </p>
                    <p className="text-sm text-ink-secondary mt-1 line-clamp-2">{e.message}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="text-xs text-muted">
                      {new Date(e.createdAt).toLocaleDateString('en-KE')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleReply(e.id)}
                      disabled={replyingId === e.id}
                      className="px-3 py-1 text-xs font-medium rounded-lg bg-brand-emerald text-white hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      {replyingId === e.id ? 'Opening…' : 'Reply'}
                    </button>
                  </div>
                </div>
                <span className="inline-block mt-2 text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
                  {e.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
