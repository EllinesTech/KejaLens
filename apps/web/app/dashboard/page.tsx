import React from 'react';
import type { Metadata } from 'next';
import {
  LayoutDashboard,
  PlusCircle,
  List,
  MessageCircle,
  BarChart3,
  Users,
  Settings,
} from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Dashboard | KejaLens',
  description: 'Manage your KejaLens listings, leads and account.',
};

const quickActions = [
  {
    icon: PlusCircle,
    label: 'Post a Property',
    description: 'Add a new listing for rent, sale, land or commercial.',
    href: '/post-property',
    highlight: true,
  },
  {
    icon: List,
    label: 'My Listings',
    description: 'View, edit and manage your active listings.',
    href: '/dashboard/listings',
    highlight: false,
  },
  {
    icon: MessageCircle,
    label: 'Enquiries',
    description: 'Review messages and leads from property seekers.',
    href: '/dashboard/enquiries',
    highlight: false,
  },
  {
    icon: BarChart3,
    label: 'Analytics',
    description: 'See views, contacts and listing performance.',
    href: '/dashboard/analytics',
    highlight: false,
  },
  {
    icon: Users,
    label: 'Clients',
    description: 'Manage your buyer, renter and agent contacts.',
    href: '/dashboard/clients',
    highlight: false,
  },
  {
    icon: Settings,
    label: 'Account Settings',
    description: 'Update your profile, subscription and billing.',
    href: '/dashboard/settings',
    highlight: false,
  },
];

export default function DashboardPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-10">
            <div>
              <h1 className="font-serif text-3xl text-ink flex items-center gap-3">
                <LayoutDashboard size={28} className="text-primary" />
                Dashboard
              </h1>
              <p className="text-ink-secondary text-sm mt-1">
                Welcome back. Here is an overview of your account.
              </p>
            </div>
            <ButtonLink href="/post-property" variant="primary" size="md">
              + Post a Property
            </ButtonLink>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
            {[
              { label: 'Active Listings', value: '0' },
              { label: 'Total Views', value: '0' },
              { label: 'Enquiries', value: '0' },
              { label: 'Saved by Others', value: '0' },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="bg-white rounded-xl border border-surface p-5 flex flex-col gap-1"
              >
                <span className="text-2xl font-bold text-ink">{value}</span>
                <span className="text-xs text-ink-secondary">{label}</span>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <h2 className="font-serif text-xl text-ink mb-5">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-12">
            {quickActions.map(({ icon: Icon, label, description, href, highlight }) => (
              <a
                key={label}
                href={href}
                className={[
                  'flex items-start gap-4 rounded-xl border p-5 transition-shadow hover:shadow-md',
                  highlight
                    ? 'border-primary bg-primary/5'
                    : 'border-surface bg-white',
                ].join(' ')}
              >
                <div
                  className={[
                    'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                    highlight ? 'bg-primary text-white' : 'bg-surface text-primary',
                  ].join(' ')}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <p className="font-semibold text-ink text-sm">{label}</p>
                  <p className="text-xs text-ink-secondary mt-0.5">{description}</p>
                </div>
              </a>
            ))}
          </div>

          {/* Account type note */}
          <div className="bg-white rounded-xl border border-surface p-6 text-sm text-ink-secondary">
            <p>
              <span className="font-semibold text-ink">Account type:</span> Not yet assigned.{' '}
              <a href="/pricing" className="text-primary hover:underline">
                Upgrade your plan
              </a>{' '}
              to unlock listing features, analytics and lead management.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
