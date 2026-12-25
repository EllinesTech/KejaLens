'use client';

import React, { useEffect, useState } from 'react';
import { getEnv } from '../../lib/env';

const CONSENT_KEY = 'kl_consent_v1';
const POLICY_VERSION = '1';

type ConsentCategory = 'NECESSARY' | 'FUNCTIONAL' | 'ANALYTICS' | 'ADVERTISING';

interface ConsentData {
  categories: ConsentCategory[];
  version: string;
  recordedAt: string;
}

function readConsent(): ConsentData | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeConsent(categories: ConsentCategory[]) {
  const data: ConsentData = {
    categories,
    version: POLICY_VERSION,
    recordedAt: new Date().toISOString(),
  };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(data));
  // Post to API (session optional)
  const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
  fetch(`${apiUrl}/consent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ categories, policyVersion: POLICY_VERSION }),
  }).catch(() => {
    /* fail silently */
  });
}

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [functional, setFunctional] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);

  useEffect(() => {
    const existing = readConsent();
    if (!existing) {
      setVisible(true);
    }
    // Listen for cookie preferences anchor click
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('a[href="#cookie-preferences"]')) {
        e.preventDefault();
        setVisible(true);
        setShowPreferences(true);
      }
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  if (!visible) return null;

  const acceptAll = () => {
    writeConsent(['NECESSARY', 'FUNCTIONAL', 'ANALYTICS', 'ADVERTISING']);
    setVisible(false);
  };

  const rejectNonEssential = () => {
    writeConsent(['NECESSARY']);
    setVisible(false);
  };

  const savePreferences = () => {
    const cats: ConsentCategory[] = ['NECESSARY'];
    if (functional) cats.push('FUNCTIONAL');
    if (analytics) cats.push('ANALYTICS');
    if (advertising) cats.push('ADVERTISING');
    writeConsent(cats);
    setVisible(false);
    setShowPreferences(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cookie consent"
      className="fixed bottom-0 inset-x-0 z-50 bg-white border-t border-surface shadow-xl p-4 sm:p-6"
    >
      {!showPreferences ? (
        <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="flex-1">
            <p className="text-sm text-ink-secondary">
              We use essential cookies to run this website. You can choose to allow optional cookies
              to improve your experience.{' '}
              <a
                href="/cookie-policy"
                className="underline text-primary hover:text-primary-hover"
              >
                Cookie Policy
              </a>
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => setShowPreferences(true)}
              className="px-4 py-2 text-sm border border-surface rounded-lg hover:bg-surface"
            >
              Manage Preferences
            </button>
            <button
              onClick={rejectNonEssential}
              className="px-4 py-2 text-sm border border-surface rounded-lg hover:bg-surface"
            >
              Reject Non-Essential
            </button>
            <button
              onClick={acceptAll}
              className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-hover"
            >
              Accept All
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <h2 className="font-semibold text-ink mb-4">Cookie Preferences</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-ink">Necessary</p>
                <p className="text-xs text-muted">Required for the site to function</p>
              </div>
              <input
                type="checkbox"
                checked
                disabled
                aria-label="Necessary cookies (always on)"
                className="accent-primary"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-ink">Functional</p>
                <p className="text-xs text-muted">Saves preferences across sessions</p>
              </div>
              <input
                type="checkbox"
                checked={functional}
                onChange={(e) => setFunctional(e.target.checked)}
                aria-label="Functional cookies"
                className="accent-primary"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-ink">Analytics</p>
                <p className="text-xs text-muted">
                  Helps us understand how visitors use the site
                </p>
              </div>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                aria-label="Analytics cookies"
                className="accent-primary"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-ink">Advertising</p>
                <p className="text-xs text-muted">
                  Used to show relevant ads (none currently deployed)
                </p>
              </div>
              <input
                type="checkbox"
                checked={advertising}
                onChange={(e) => setAdvertising(e.target.checked)}
                aria-label="Advertising cookies"
                className="accent-primary"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-4 justify-end">
            <button
              onClick={() => setShowPreferences(false)}
              className="px-4 py-2 text-sm border border-surface rounded-lg hover:bg-surface"
            >
              Back
            </button>
            <button
              onClick={savePreferences}
              className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary-hover"
            >
              Save Preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
