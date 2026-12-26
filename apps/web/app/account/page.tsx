'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../lib/auth-context';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export default function AccountHubPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login?next=/account');
    }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;
  }

  const isAdvertiser = user.roles?.some((r: string) => ['OWNER', 'AGENT', 'AGENCY'].includes(r));
  const isAdmin = user.roles?.includes('ADMIN');

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-ink mb-2">My Account</h1>
        <p className="text-muted mb-8">Manage your KejaLens profile and activity.</p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AccountCard
            href="/account/profile"
            title="Profile"
            desc="Edit your name, phone and email."
          />
          <AccountCard
            href="/account/saved"
            title="Saved Properties"
            desc="Properties you have bookmarked."
          />
          <AccountCard
            href="/account/enquiries"
            title="Enquiries"
            desc="Your sent enquiries and their status."
          />
          <AccountCard
            href="/account/messages"
            title="Messages"
            desc="Your conversations with KejaLens."
          />
          <AccountCard
            href="/account/notifications"
            title="Notifications"
            desc="Alerts about your activity."
          />
          <AccountCard
            href="/account/privacy"
            title="Privacy & Data"
            desc="Access, correct or delete your data."
          />
          {isAdvertiser && (
            <>
              <AccountCard
                href="/account/listings"
                title="My Listings"
                desc="Manage your property listings."
              />
              <AccountCard
                href="/account/verification"
                title="Verification"
                desc="Submit verification documents."
              />
              <AccountCard
                href="/account/subscription"
                title="Subscription"
                desc="Your active package."
              />
            </>
          )}
          {isAdmin && (
            <AccountCard
              href="/admin"
              title="Admin Dashboard"
              desc="Manage platform data."
              className="border-primary"
            />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

function AccountCard({
  href,
  title,
  desc,
  className = '',
}: {
  href: string;
  title: string;
  desc: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`block rounded-lg border border-surface p-5 hover:shadow-md transition-shadow ${className}`}
    >
      <h2 className="font-semibold text-ink">{title}</h2>
      <p className="text-sm text-muted mt-1">{desc}</p>
    </Link>
  );
}
