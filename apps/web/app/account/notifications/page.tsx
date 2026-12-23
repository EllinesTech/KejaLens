'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface Notification {
  id: string;
  kind: string;
  payloadJson: string;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/notifications');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/notifications`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setNotifications(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Notifications</h1>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : notifications.length === 0 ? (
          <p className="text-gray-500">No notifications yet.</p>
        ) : (
          <ul className="space-y-2">
            {notifications.map((n) => {
              let payload: Record<string, string> = {};
              try {
                payload = JSON.parse(n.payloadJson);
              } catch {
                /* skip */
              }
              return (
                <li
                  key={n.id}
                  className={`border rounded-lg p-4 ${n.readAt ? 'border-gray-100 bg-white' : 'border-emerald-200 bg-emerald-50'}`}
                >
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-800">
                      {payload.message ?? n.kind}
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(n.createdAt).toLocaleDateString('en-KE')}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
