import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Reset Password | KejaLens',
  description: 'Reset your KejaLens account password.',
};

export default function ForgotPasswordPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface flex items-center justify-center py-16 px-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-6">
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
            <h1 className="font-serif text-2xl text-ink">Reset your password</h1>
            <p className="text-sm text-ink-secondary mt-1">
              Enter the email address linked to your account and we will send you a reset link.
            </p>
          </div>
          <form className="flex flex-col gap-4">
            <Input
              id="reset-email"
              label="Email address"
              type="email"
              placeholder="you@example.com"
              required
            />
            <Button variant="primary" size="md" type="submit">
              Send Reset Link
            </Button>
          </form>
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
