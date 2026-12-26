'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { getEnv } from '../../lib/env';
import { useAuth } from '../../lib/auth-context';

interface LoginResponse {
  accessToken?: string;
  message?: string;
  nextStep?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needsTotp, setNeedsTotp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrors([]);
    setSubmitting(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const payload: Record<string, string> = { email: email.trim(), password };
      if (needsTotp && totpCode.trim()) payload.totpCode = totpCode.trim();
      const res = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as LoginResponse;
      if (!res.ok) {
        const message =
          typeof data.message === 'string' ? data.message : 'Sign-in failed. Please try again.';
        setErrors([message]);
        return;
      }
      if (data.nextStep === 'TOTP_REQUIRED') {
        setNeedsTotp(true);
        setErrors(['Enter your authenticator code to continue.']);
        return;
      }
      await refresh();
      const params = new URLSearchParams(window.location.search);
      router.replace(params.get('next') ?? '/account');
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
            <h1 className="font-serif text-2xl text-ink">Welcome back</h1>
            <p className="text-sm text-ink-secondary mt-1">Sign in to your KejaLens account</p>
          </div>

          {errors.length > 0 && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {errors.map((e, i) => (
                <p key={i}>{e}</p>
              ))}
            </div>
          )}

          {/* Form */}
          <form className="flex flex-col gap-4" onSubmit={submit}>
            <Input
              id="email"
              label="Email address"
              type="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="flex flex-col gap-1">
              <Input
                id="password"
                label="Password"
                type="password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <div className="flex justify-end">
                <a href="/forgot-password" className="text-xs text-primary hover:underline">
                  Forgot password?
                </a>
              </div>
            </div>
            {needsTotp && (
              <Input
                id="totpCode"
                label="Authenticator code"
                type="text"
                placeholder="6-digit code"
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
              />
            )}
            <Button variant="primary" size="md" type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Log In'}
            </Button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-surface" />
            <span className="text-xs text-muted">or continue with</span>
            <div className="flex-1 h-px bg-surface" />
          </div>

          {/* Google placeholder */}
          <button
            type="button"
            disabled
            title="Google sign-in coming soon"
            className="w-full flex items-center justify-center gap-3 rounded-lg border border-surface px-4 py-2.5 text-sm font-medium text-ink hover:bg-surface transition-colors opacity-50 cursor-not-allowed"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M44.5 20H24v8.5h11.8C34.7 33.9 29.9 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21c10.5 0 20-7.5 20-21 0-1.3-.2-2.7-.5-4z"
                fill="#FFC107"
              />
              <path
                d="M6.3 14.7l7 5.1C15.1 15.4 19.2 12 24 12c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 16.3 3 9.7 7.9 6.3 14.7z"
                fill="#FF3D00"
              />
              <path
                d="M24 45c5.8 0 10.8-1.9 14.8-5.2l-6.8-5.6C29.8 35.9 27 37 24 37c-5.8 0-10.6-3.9-11.9-9.2l-7 5.4C8.2 40.5 15.5 45 24 45z"
                fill="#4CAF50"
              />
              <path
                d="M44.5 20H24v8.5h11.8c-.6 2.6-2.1 4.8-4.3 6.3l6.8 5.6C41.9 36.8 44.5 31 44.5 24c0-1.3-.2-2.7-.5-4z"
                fill="#1976D2"
              />
            </svg>
            Sign in with Google
          </button>

          <p className="text-center text-sm text-ink-secondary">
            Don&apos;t have an account?{' '}
            <a href="/register" className="text-primary font-medium hover:underline">
              Create account
            </a>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
