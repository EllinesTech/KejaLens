'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { PasswordStrength } from '../../components/auth/PasswordStrength';
import { getEnv } from '../../lib/env';

type Role = 'tenant' | 'owner' | 'agent';

/** Maps the UI role tabs to the API's selectable UserRole values. */
const roles: { value: Role; label: string; requestedRole: string }[] = [
  { value: 'tenant', label: 'Tenant / Buyer', requestedRole: 'SEEKER' },
  { value: 'owner', label: 'Property Owner', requestedRole: 'OWNER' },
  { value: 'agent', label: 'Agent', requestedRole: 'AGENT' },
];

interface RegisterResponse {
  message?: string;
  devVerificationToken?: string;
}

export default function RegisterPage() {
  const [role, setRole] = useState<Role>('tenant');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agency, setAgency] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          requestedRoles: [roles.find((r) => r.value === role)?.requestedRole ?? 'SEEKER'],
        }),
      });
      const data = (await res.json().catch(() => ({}))) as RegisterResponse;
      if (!res.ok) {
        const message =
          typeof data.message === 'string' ? data.message : 'Registration failed. Please try again.';
        setErrors([message]);
        return;
      }
      setSucceeded(true);
      setPassword('');
    } catch {
      setErrors(['Could not reach KejaLens. Check your connection and try again.']);
    } finally {
      setSubmitting(false);
    }
  };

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

          {succeeded ? (
            <div className="flex flex-col gap-3 text-center" role="status">
              <p className="text-sm text-ink">
                If that email is new, we have sent a verification link. Check your inbox to activate
                your account.
              </p>
              <Button variant="secondary" size="md" onClick={() => setSucceeded(false)}>
                Register another account
              </Button>
            </div>
          ) : (
            <>
              {/* Role tabs */}
              <div className="grid grid-cols-3 rounded-lg bg-surface p-1 gap-1" role="tablist">
                {roles.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={role === value}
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
              <form className="flex flex-col gap-4" onSubmit={submit}>
                <Input
                  id="name"
                  label="Full Name"
                  placeholder="Jane Mwangi"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <Input
                  id="reg-email"
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Input
                  id="phone"
                  label="Phone Number"
                  type="tel"
                  placeholder="+254 700 000 000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                <div className="flex flex-col gap-2">
                  <Input
                    id="reg-password"
                    label="Password"
                    type="password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <PasswordStrength password={password} />
                </div>
                {(role === 'owner' || role === 'agent') && (
                  <Input
                    id="agency"
                    label={role === 'agent' ? 'Agency Name' : 'Company / Business Name'}
                    placeholder={role === 'agent' ? 'Your agency name' : 'Your business name (optional)'}
                    value={agency}
                    onChange={(e) => setAgency(e.target.value)}
                  />
                )}
                {errors.length > 0 && (
                  <div className="rounded-lg border border-error bg-white px-3 py-2" role="alert">
                    {errors.map((message) => (
                      <p key={message} className="text-xs text-error">
                        {message}
                      </p>
                    ))}
                  </div>
                )}
                <Button variant="primary" size="md" type="submit" disabled={submitting}>
                  {submitting ? 'Creating account…' : 'Create Account'}
                </Button>
              </form>
            </>
          )}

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
