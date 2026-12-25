'use client';
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface VerificationRecord {
  id: string;
  level: string;
  status: string;
  createdAt: string;
  expiresAt?: string;
}

const ACCEPTED_TYPES = 'application/pdf,image/jpeg,image/png,image/webp';
const MAX_SIZE_MB = 10;

export default function VerificationPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [record, setRecord] = useState<VerificationRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(true);
  const [files, setFiles] = useState<File[]>([]);
  const [level, setLevel] = useState('IDENTITY');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/verification');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/verification`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setRecord)
      .catch(() => setRecord(null))
      .finally(() => setLoadingRecord(false));
  }, [user]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    const oversized = selected.filter((f) => f.size > MAX_SIZE_MB * 1024 * 1024);
    if (oversized.length) {
      setMessage(`File${oversized.length > 1 ? 's' : ''} exceed ${MAX_SIZE_MB} MB limit.`);
      return;
    }
    setFiles(selected.slice(0, 5));
    setMessage('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!files.length) {
      setMessage('Please select at least one document.');
      return;
    }
    setSubmitting(true);
    setMessage('');
    try {
      const formData = new FormData();
      files.forEach((f) => formData.append('files', f));
      const uploadRes = await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/verification/documents`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      if (!uploadRes.ok) {
        setMessage('Upload failed — please try again.');
        return;
      }
      const { documentIds } = (await uploadRes.json()) as { documentIds: string[] };
      const submitRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/me/verification/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ level, documentIds }),
      });
      setMessage(
        submitRes.ok
          ? 'Verification submitted for review.'
          : 'Submission failed — please try again.',
      );
      if (submitRes.ok) {
        setFiles([]);
        if (fileRef.current) fileRef.current.value = '';
      }
    } catch {
      setMessage('Network error — please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-ink mb-2">Advertiser Verification</h1>
        <p className="text-ink-secondary mb-6">
          Submit identity or property ownership documents for verification. Accepted: PDF, JPEG,
          PNG, WEBP (max 10 MB each, up to 5 files).
        </p>

        {!loadingRecord && record && (
          <div className="mb-6 p-4 border border-surface rounded-lg">
            <h2 className="font-medium text-ink">Current Status</h2>
            <dl className="mt-2 text-sm space-y-1">
              <div className="flex gap-2">
                <dt className="text-muted">Level:</dt>
                <dd className="text-ink">{record.level}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="text-muted">Status:</dt>
                <dd
                  className={`font-medium ${record.status === 'IDENTITY_VERIFIED' || record.status === 'OWNERSHIP_VERIFIED' ? 'text-primary' : 'text-amber-600'}`}
                >
                  {record.status}
                </dd>
              </div>
              {record.expiresAt && (
                <div className="flex gap-2">
                  <dt className="text-muted">Expires:</dt>
                  <dd className="text-ink">
                    {new Date(record.expiresAt).toLocaleDateString('en-KE')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-ink-secondary mb-1">
              Verification Level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="w-full border border-surface rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="IDENTITY">Identity Verification</option>
              <option value="OWNERSHIP">Property Ownership Verification</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-secondary mb-1">Documents</label>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPTED_TYPES}
              multiple
              onChange={handleFileChange}
              className="block w-full text-sm text-ink-secondary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
            />
            {files.length > 0 && (
              <ul className="mt-2 text-xs text-muted space-y-0.5">
                {files.map((f) => (
                  <li key={f.name}>
                    {f.name} ({(f.size / 1024 / 1024).toFixed(1)} MB)
                  </li>
                ))}
              </ul>
            )}
          </div>
          {message && (
            <p
              className={`text-sm ${message.includes('submitted') ? 'text-primary' : 'text-red-600'}`}
            >
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-white py-2 rounded-lg font-medium hover:bg-primary-hover disabled:opacity-50"
          >
            {submitting ? 'Submitting…' : 'Submit for Verification'}
          </button>
        </form>
      </main>
      <Footer />
    </>
  );
}
