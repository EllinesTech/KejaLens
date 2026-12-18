'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

type Role = 'tenant' | 'owner' | 'agent';

const roles: { value: Role; label: string }[] = [
  { value: 'tenant', label: 'Tenant / Buyer' },
  { value: 'owner', label: 'Property Owner' },
  { value: 'agent', label: 'Agent' },
];

export default function RegisterPage() {
  const [role, setRole] = useState<Role>('tenant');

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface flex flex-col items-center justify-center py-16 px-4 gap-4">
        {/* Back to site */}
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            ← Back to Site
          </Link>
        </div>

        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-6">
          {/* Logo */}
          <div className="flex justify-center">
            <Image
              src="/brand/logo.png"
              alt="KejaLens™"
              width={2172}
              height={724}
              className="h-12 w-auto object-contain"
            />
          </div>

          <div className="text-center">
            <h1 className="font-serif text-2xl text-ink">Create your account</h1>
            <p className="text-sm text-ink-secondary mt-1">Join thousands of Kenyans on KejaLens</p>
          </div>

          {/* Role tabs */}
          <div className="grid grid-cols-3 rounded-lg bg-surface p-1 gap-1">
            {roles.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setRole(value)}
                className={[
                  'py-2 rounded-md text-sm font-medium transition-colors',
                  role === value
                    ? 'bg-white text-ink shadow-sm'
                    : 'text-ink-secondary hover:text-ink',
                ].join(' ')}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Form */}
          <form className="flex flex-col gap-4">
            <Input id="name" label="Full Name" placeholder="Jane Mwangi" required />
            <Input id="reg-email" label="Email address" type="email" placeholder="you@example.com" required />
            <Input id="phone" label="Phone Number" type="tel" placeholder="+254 700 000 000" required />
            <Input id="reg-password" label="Password" type="password" placeholder="Create a password" required />
            {(role === 'owner' || role === 'agent') && (
              <Input
                id="agency"
                label={role === 'agent' ? 'Agency Name' : 'Company / Business Name'}
                placeholder={role === 'agent' ? 'Your agency name' : 'Your business name (optional)'}
              />
            )}
            <Button variant="primary" size="md" type="submit">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-ink-secondary">
            Already have an account?{' '}
            <a href="/login" className="text-primary font-medium hover:underline">
              Log in
            </a>
          </p>

        </div>
      </main>
      <Footer />
    </>
  );
}
