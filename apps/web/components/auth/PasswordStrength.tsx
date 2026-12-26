'use client';

import React from 'react';

export interface PasswordCheck {
  label: string;
  passed: boolean;
}

const COMMON_PASSWORD_BASES = [
  'password',
  '123456',
  '12345678',
  'qwerty',
  'letmein',
  'iloveyou',
  'welcome',
  'admin123',
  'kenya2024',
];

function isCommonPassword(password: string): boolean {
  const lower = password.toLowerCase();
  return COMMON_PASSWORD_BASES.some((base) => lower.includes(base));
}

export function evaluatePassword(password: string): PasswordCheck[] {
  return [
    { label: 'At least 10 characters', passed: password.length >= 10 },
    { label: 'An uppercase letter', passed: /[A-Z]/.test(password) },
    { label: 'A lowercase letter', passed: /[a-z]/.test(password) },
    { label: 'A number', passed: /[0-9]/.test(password) },
    { label: 'A special character', passed: /[^A-Za-z0-9]/.test(password) },
    {
      label: 'Not a common password',
      passed: password.length > 0 && !isCommonPassword(password),
    },
  ];
}

export function passwordStrengthScore(password: string): number {
  return evaluatePassword(password).filter((c) => c.passed).length;
}

export function PasswordStrength({ password }: { password: string }) {
  const checks = evaluatePassword(password);
  const passed = checks.filter((c) => c.passed).length;
  const started = password.length > 0;
  const strengthLabel =
    passed <= 2 ? 'Weak' : passed <= 4 ? 'Fair' : passed === 5 ? 'Strong' : 'Very strong';
  const barClass =
    passed <= 2 ? 'bg-error' : passed <= 4 ? 'bg-warning' : 'bg-success';

  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 rounded-full bg-surface overflow-hidden">
          <div
            className={['h-full transition-all duration-200', barClass].join(' ')}
            style={{ width: `${started ? Math.max(passed, 1) * (100 / 6) : 0}%` }}
            role="progressbar"
            aria-valuenow={passed}
            aria-valuemin={0}
            aria-valuemax={6}
          />
        </div>
        {started && (
          <span className="text-xs font-medium text-ink-secondary">{strengthLabel}</span>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-0.5">
        {checks.map((check) => (
          <li
            key={check.label}
            className={[
              'text-xs',
              check.passed ? 'text-success' : started ? 'text-error' : 'text-muted',
            ].join(' ')}
          >
            {check.passed ? '✓' : started ? '✗' : '•'} {check.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
