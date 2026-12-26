'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthGuard } from '../../lib/auth-guard';
import {
  LayoutDashboard,
  Users,
  Home,
  ClipboardCheck,
  BadgeCheck,
  UserCheck,
  Building2,
  ShieldAlert,
  MessageSquare,
  Package,
  CreditCard,
  RefreshCw,
  Receipt,
  FileText,
  Bell,
  FileEdit,
  Search,
  Scale,
  BarChart2,
  Headphones,
  Settings,
  BookOpen,
  Lock,
  Activity,
  Mail,
  MessagesSquare,
  UserCog,
  DatabaseBackup,
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'User Management', href: '/admin/users', icon: Users },
  { label: 'Property Management', href: '/admin/listings', icon: Home },
  { label: 'Listing Moderation', href: '/admin/moderation', icon: ClipboardCheck },
  { label: 'Owner Verification', href: '/admin/owner-verification', icon: BadgeCheck },
  { label: 'Agent Verification', href: '/admin/agent-verification', icon: UserCheck },
  { label: 'Developer Management', href: '/admin/developers', icon: Building2 },
  { label: 'Fraud Investigations', href: '/admin/fraud', icon: ShieldAlert },
  { label: 'Complaints & Disputes', href: '/admin/complaints', icon: MessageSquare },
  { label: 'Packages', href: '/admin/packages', icon: Package },
  { label: 'Payments', href: '/admin/payments', icon: CreditCard },
  { label: 'Subscriptions', href: '/admin/subscriptions', icon: RefreshCw },
  { label: 'Refunds', href: '/admin/refunds', icon: Receipt },
  { label: 'Invoices', href: '/admin/invoices', icon: FileText },
  { label: 'Enquiries', href: '/admin/enquiries', icon: Mail },
  { label: 'Communications', href: '/admin/communications', icon: MessagesSquare },
  { label: 'Employees', href: '/admin/employees', icon: UserCog },
  { label: 'Notifications', href: '/admin/notifications', icon: Bell },
  { label: 'Content Management', href: '/admin/content', icon: FileEdit },
  { label: 'SEO Management', href: '/admin/seo', icon: Search },
  { label: 'Legal & Policy', href: '/admin/legal', icon: Scale },
  { label: 'Analytics', href: '/admin/analytics', icon: BarChart2 },
  { label: 'Customer Support', href: '/admin/support', icon: Headphones },
  { label: 'System Config', href: '/admin/config', icon: Settings },
  { label: 'Audit Logs', href: '/admin/audit-logs', icon: BookOpen },
  { label: 'Security Monitoring', href: '/admin/security', icon: Lock },
  { label: 'DB & Service Health', href: '/admin/health', icon: Activity },
  { label: 'Backup & Recovery', href: '/admin/system/backup', icon: DatabaseBackup },
];

function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-60 shrink-0 bg-brand-charcoal text-brand-ivory min-h-screen flex flex-col">
      <div className="px-5 py-5 border-b border-white/10">
        <span className="text-sm font-bold tracking-widest uppercase text-brand-gold">
          KejaLens Admin
        </span>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-2" aria-label="Admin navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors mb-0.5',
                active
                  ? 'bg-primary text-white'
                  : 'text-brand-ivory/70 hover:bg-white/[0.08] hover:text-brand-ivory',
              ].join(' ')}
            >
              <Icon size={15} className="shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useAuthGuard({ requiredRole: 'ADMIN', roleMismatchPath: '/login' });

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="animate-pulse text-muted text-sm">Loading admin…</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-surface">
      <AdminSidebar />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
