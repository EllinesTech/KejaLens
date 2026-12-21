'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

type Role =
  | 'tenant'
  | 'owner_rental'
  | 'owner_sale'
  | 'owner_bnb'
  | 'owner_land'
  | 'owner_commercial'
  | 'agent'
  | 'marketer'
  | 'developer';

interface RoleOption {
  value: Role;
  label: string;
  description: string;
  price: string | null;
}

const roles: RoleOption[] = [
  {
    value: 'tenant',
    label: 'Tenant / Buyer',
    description: 'Looking to rent, buy or find short-stay accommodation.',
    price: null,
  },
  {
    value: 'owner_rental',
    label: 'Property Owner — Rental',
    description: 'List bedsitters, single rooms, 1–3 bed apartments or houses for rent.',
    price: 'From KES 500/mo',
  },
  {
    value: 'owner_sale',
    label: 'Property Owner — Sale',
    description: 'List bungalows, maisonettes, villas and other properties for outright sale.',
    price: 'From KES 2,000/listing',
  },
  {
    value: 'owner_bnb',
    label: 'Property Owner — BnB / Short Stay',
    description: 'List furnished apartments, cottages and serviced units for nightly or weekly stays.',
    price: 'From KES 1,000/mo',
  },
  {
    value: 'owner_land',
    label: 'Property Owner — Land',
    description: 'List agricultural, residential or commercial land parcels.',
    price: 'From KES 1,500/listing',
  },
  {
    value: 'owner_commercial',
    label: 'Property Owner — Commercial',
    description: 'List office spaces, retail units, warehouses and industrial properties.',
    price: 'From KES 2,500/mo',
  },
  {
    value: 'agent',
    label: 'Property Agent',
    description: 'Manage multiple listings on behalf of property owners.',
    price: 'From KES 3,000/mo',
  },
  {
    value: 'marketer',
    label: 'Marketer',
    description: 'Promote properties and earn commissions on successful deals.',
    price: 'Free — commission-based',
  },
  {
    value: 'developer',
    label: 'Developer / Company',
    description: 'Showcase off-plan and completed residential or commercial developments.',
    price: 'From KES 10,000/mo',
  },
];

export default function RegisterPage() {
  const [role, setRole] = useState<Role>('tenant');
  const selected = roles.find((r) => r.value === role)!;

  const showBusiness = [
    'owner_rental',
    'owner_sale',
    'owner_bnb',
    'owner_land',
    'owner_commercial',
    'agent',
    'developer',
  ].includes(role);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface py-16 px-4">
        <div className="mx-auto max-w-2xl bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-6">
          {/* Logo */}
          <div className="flex justify-center">
            <Image
              src="/brand/logo.png"
              alt="KejaLens"
              width={140}
              height={48}
              className="h-12 w-auto object-contain"
            />
          </div>
          <div className="text-center">
            <h1 className="font-serif text-2xl text-ink">Create your account</h1>
            <p className="text-sm text-ink-secondary mt-1">
              Join thousands of Kenyans on KejaLens
            </p>
          </div>

          {/* Role selector */}
          <div>
            <label htmlFor="role-select" className="text-sm font-semibold text-ink block mb-2">
              I am a…
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {roles.map(({ value, label, description, price }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRole(value)}
                  className={[
                    'flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-colors',
                    role === value
                      ? 'border-primary bg-primary/5 ring-1 ring-primary'
                      : 'border-surface hover:border-primary/40 hover:bg-surface',
                  ].join(' ')}
                >
                  <span className="text-sm font-semibold text-ink">{label}</span>
                  <span className="text-xs text-ink-secondary leading-snug">{description}</span>
                  {price && (
                    <span className="mt-1 text-xs font-medium text-primary">{price}</span>
                  )}
                </button>
              ))}
            </div>
            {selected.price && (
              <p className="mt-3 text-xs text-muted">
                Pricing is indicative.{' '}
                <a href="/pricing" className="text-primary hover:underline">
                  View full pricing →
                </a>
              </p>
            )}
          </div>

          {/* Form */}
          <form className="flex flex-col gap-4">
            <Input id="name" label="Full Name" placeholder="Jane Mwangi" required />
            <Input
              id="reg-email"
              label="Email address"
              type="email"
              placeholder="you@example.com"
              required
            />
            <Input
              id="phone"
              label="Phone Number"
              type="tel"
              placeholder="+254 700 000 000"
              required
            />
            <Input
              id="reg-password"
              label="Password"
              type="password"
              placeholder="Create a password"
              required
            />
            {showBusiness && (
              <Input
                id="business"
                label={
                  role === 'agent'
                    ? 'Agency Name'
                    : role === 'developer'
                    ? 'Company / Developer Name'
                    : 'Business or Trading Name (optional)'
                }
                placeholder={
                  role === 'agent'
                    ? 'Your agency name'
                    : role === 'developer'
                    ? 'Your company name'
                    : 'Your business name'
                }
              />
            )}
            {role === 'marketer' && (
              <Input
                id="referral"
                label="Referral Code (optional)"
                placeholder="Enter a referral code if you have one"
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
