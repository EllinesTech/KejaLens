'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

export default function ProfilePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/profile');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me`, { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        setFullName(data.fullName ?? '');
        setPhone(data.phone ?? '');
      })
      .catch(() => {});
  }, [user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ fullName, phone }),
      });
      setMessage(res.ok ? 'Profile updated.' : 'Update failed — please try again.');
    } catch {
      setMessage('Network error — please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-ink mb-6">Edit Profile</h1>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-ink-secondary mb-1">Email</label>
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full border border-surface rounded-lg px-3 py-2 bg-surface text-muted"
            />
            <p className="text-xs text-muted mt-1">Email cannot be changed here.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-secondary mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full border border-surface rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
              maxLength={120}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-secondary mb-1">Phone (E.164)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+254700000000"
              className="w-full border border-surface rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          {message && (
            <p
              className={`text-sm ${message.includes('updated') ? 'text-primary' : 'text-red-600'}`}
            >
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="w-full bg-primary text-white py-2 rounded-lg font-medium hover:bg-primary-hover disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </form>
      </main>
      <Footer />
    </>
  );
}
