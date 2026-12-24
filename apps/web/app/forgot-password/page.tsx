'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { getEnv } from '../../lib/env';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      await fetch(`${apiUrl}/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      // Always show success — do not reveal whether the email exists.
      setSubmitted(true);
    } catch {
      setError('Could not reach KejaLens. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface flex flex-col items-center justify-center py-16 px-4 gap-4">
        <div className="w-full max-w-md">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            ← Back to Log In
          </Link>
        </div>

        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-6">
          {/* Logo */}
          <div className="flex justify-center">
            <Image
              src="/brand/logo.png"
              alt="KejaLens™"
              width={240}
              height={80}
              priority
              className="h-12 w-auto object-contain"
            />
          </div>

          <div className="text-center">
            <h1 className="font-serif text-2xl text-ink">Reset your password</h1>
            <p className="text-sm text-ink-secondary mt-1">
              Enter the email address on your KejaLens account and we&apos;ll send reset
              instructions.
            </p>
          </div>

          {submitted ? (
            <div className="rounded-lg bg-green-50 border border-green-200 px-4 py-4 text-sm text-green-800 text-center">
              If that email is on a KejaLens account, we&apos;ve sent reset instructions. Check
              your inbox (and spam folder).
            </div>
          ) : (
            <>
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              <form className="flex flex-col gap-4" onSubmit={submit}>
                <Input
                  id="reset-email"
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <Button variant="primary" size="md" type="submit" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send Reset Link'}
                </Button>
              </form>
            </>
          )}

          <p className="text-center text-sm text-ink-secondary">
            Remembered it?{' '}
            <a href="/login" className="text-primary font-medium hover:underline">
              Back to log in
            </a>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
