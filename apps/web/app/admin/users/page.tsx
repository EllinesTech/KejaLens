'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface User {
  id: string;
  email: string;
  fullName: string;
  status: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/login?next=/admin/users');
      else if (!user.roles?.includes('ADMIN')) router.replace('/account');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user?.roles?.includes('ADMIN')) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/users`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setUsers(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function suspendUser(id: string) {
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${id}/suspend`, {
      method: 'POST',
      credentials: 'include',
    });
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, status: 'SUSPENDED' } : u)));
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Users</h1>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Joined</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2 pr-4">{u.email}</td>
                    <td className="py-2 pr-4">{u.fullName}</td>
                    <td className="py-2 pr-4">{u.status}</td>
                    <td className="py-2 pr-4">
                      {new Date(u.createdAt).toLocaleDateString('en-KE')}
                    </td>
                    <td className="py-2">
                      {u.status === 'ACTIVE' && (
                        <button
                          onClick={() => suspendUser(u.id)}
                          className="text-red-600 hover:underline text-xs"
                        >
                          Suspend
                        </button>
                      )}
                      {u.status === 'SUSPENDED' && (
                        <button
                          onClick={async () => {
                            await fetch(
                              `${process.env.NEXT_PUBLIC_API_URL}/admin/users/${u.id}/reinstate`,
                              { method: 'POST', credentials: 'include' },
                            );
                            setUsers((prev) =>
                              prev.map((x) => (x.id === u.id ? { ...x, status: 'ACTIVE' } : x)),
                            );
                          }}
                          className="text-emerald-700 hover:underline text-xs"
                        >
                          Reinstate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
