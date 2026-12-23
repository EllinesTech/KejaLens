'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../lib/auth-context';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export default function AdminDashboardPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/login?next=/admin');
      else if (!user.roles?.includes('ADMIN')) router.replace('/account');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;
  if (!user.roles?.includes('ADMIN')) return null;

  const sections = [
    { href: '/admin/users', title: 'Users', desc: 'View and manage registered users.' },
    {
      href: '/admin/verifications',
      title: 'Verifications',
      desc: 'Review pending verification submissions.',
    },
    { href: '/admin/listings', title: 'Listings', desc: 'Publish, reject or suspend listings.' },
    { href: '/admin/reports', title: 'Fraud Reports', desc: 'Review reported listings and users.' },
    { href: '/admin/dsr', title: 'Data Requests (DSR)', desc: 'Process data subject requests.' },
  ];

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
        <p className="text-gray-500 mb-8">Platform management for KejaLens administrators.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="block rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow"
            >
              <h2 className="font-semibold text-gray-900">{s.title}</h2>
              <p className="text-sm text-gray-500 mt-1">{s.desc}</p>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
