'use client';
import React, { useState } from 'react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import {
  mortgageMonthlyRepayment,
  rentAffordabilityBudget,
  rentalYield,
  convertLandSize,
  type LandUnit,
} from '../../lib/calculators';

const DISCLAIMER = 'For estimation purposes only. Consult a financial advisor.';

function fmt(n: number, decimals = 2) {
  return n.toLocaleString('en-KE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function InputField({
  label,
  id,
  value,
  onChange,
  placeholder,
  min,
  max,
  step,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        id={id}
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        min={min ?? '0'}
        max={max}
        step={step ?? 'any'}
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  );
}

function ResultBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-center">
      {children}
      <p className="mt-3 text-xs text-ink-secondary italic">{DISCLAIMER}</p>
    </div>
  );
}

// ── Tab 1: Mortgage ──────────────────────────────────────────────────────────
function MortgageCalculator() {
  const [principal, setPrincipal] = useState('');
  const [rate, setRate] = useState('');
  const [term, setTerm] = useState('');
  const [result, setResult] = useState<number | null>(null);

  function calculate() {
    const p = Number(principal);
    const r = Number(rate);
    const t = Number(term);
    if (p > 0 && t > 0) {
      setResult(mortgageMonthlyRepayment(p, r, t));
    }
  }

  return (
    <div className="space-y-4 max-w-md">
      <InputField
        label="Loan amount (KES)"
        id="mort-principal"
        value={principal}
        onChange={setPrincipal}
        placeholder="e.g. 5000000"
        min="1"
      />
      <InputField
        label="Annual interest rate (%)"
        id="mort-rate"
        value={rate}
        onChange={setRate}
        placeholder="e.g. 14"
        min="0"
      />
      <InputField
        label="Loan term (months)"
        id="mort-term"
        value={term}
        onChange={setTerm}
        placeholder="e.g. 240"
        min="1"
        step="1"
      />
      <button
        type="button"
        onClick={calculate}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
      >
        Calculate
      </button>
      {result !== null && (
        <ResultBox>
          <p className="text-sm text-ink-secondary mb-1">Monthly repayment</p>
          <p className="text-3xl font-bold text-primary">KES {fmt(result)}</p>
          <p className="mt-1 text-xs text-ink-secondary">
            Total repaid: KES {fmt(result * Number(term))}
          </p>
        </ResultBox>
      )}
    </div>
  );
}

// ── Tab 2: Rent Affordability ────────────────────────────────────────────────
function RentAffordabilityCalculator() {
  const [income, setIncome] = useState('');
  const [ratio, setRatio] = useState('30');
  const [result, setResult] = useState<number | null>(null);

  function calculate() {
    const i = Number(income);
    const r = Number(ratio);
    if (i > 0 && r > 0) {
      setResult(rentAffordabilityBudget(i, r));
    }
  }

  return (
    <div className="space-y-4 max-w-md">
      <InputField
        label="Gross monthly income (KES)"
        id="rent-income"
        value={income}
        onChange={setIncome}
        placeholder="e.g. 150000"
        min="1"
      />
      <InputField
        label="Rent-to-income ratio (%)"
        id="rent-ratio"
        value={ratio}
        onChange={setRatio}
        placeholder="e.g. 30"
        min="1"
        max="100"
      />
      <button
        type="button"
        onClick={calculate}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
      >
        Calculate
      </button>
      {result !== null && (
        <ResultBox>
          <p className="text-sm text-ink-secondary mb-1">Maximum affordable rent</p>
          <p className="text-3xl font-bold text-primary">KES {fmt(result)}</p>
          <p className="mt-1 text-xs text-ink-secondary">per month</p>
        </ResultBox>
      )}
    </div>
  );
}

// ── Tab 3: Rental Yield ──────────────────────────────────────────────────────
function RentalYieldCalculator() {
  const [price, setPrice] = useState('');
  const [rent, setRent] = useState('');
  const [costs, setCosts] = useState('0');
  const [result, setResult] = useState<{ gross: number; net: number } | null>(null);

  function calculate() {
    const p = Number(price);
    const r = Number(rent);
    const c = Number(costs);
    if (p > 0) {
      setResult(rentalYield(p, r, c));
    }
  }

  return (
    <div className="space-y-4 max-w-md">
      <InputField
        label="Purchase price (KES)"
        id="yield-price"
        value={price}
        onChange={setPrice}
        placeholder="e.g. 8000000"
        min="1"
      />
      <InputField
        label="Monthly rent (KES)"
        id="yield-rent"
        value={rent}
        onChange={setRent}
        placeholder="e.g. 65000"
        min="0"
      />
      <InputField
        label="Annual costs — maintenance, insurance, etc. (KES)"
        id="yield-costs"
        value={costs}
        onChange={setCosts}
        placeholder="e.g. 100000"
        min="0"
      />
      <button
        type="button"
        onClick={calculate}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
      >
        Calculate
      </button>
      {result !== null && (
        <ResultBox>
          <div className="flex justify-around">
            <div>
              <p className="text-xs text-ink-secondary mb-1">Gross yield</p>
              <p className="text-2xl font-bold text-primary">{fmt(result.gross)}%</p>
            </div>
            <div className="border-l border-border" />
            <div>
              <p className="text-xs text-ink-secondary mb-1">Net yield</p>
              <p className="text-2xl font-bold text-ink">{fmt(result.net)}%</p>
            </div>
          </div>
        </ResultBox>
      )}
    </div>
  );
}

// ── Tab 4: Land Size Converter ───────────────────────────────────────────────
function LandSizeConverter() {
  const [value, setValue] = useState('');
  const [from, setFrom] = useState<LandUnit>('acres');
  const [to, setTo] = useState<LandUnit>('sqm');
  const [result, setResult] = useState<number | null>(null);

  const units: LandUnit[] = ['acres', 'hectares', 'sqm'];
  const unitLabels: Record<LandUnit, string> = { acres: 'Acres', hectares: 'Hectares', sqm: 'sq m' };

  function calculate() {
    const v = Number(value);
    if (!isNaN(v)) {
      setResult(convertLandSize(v, from, to));
    }
  }

  return (
    <div className="space-y-4 max-w-md">
      <InputField
        label="Land area"
        id="land-value"
        value={value}
        onChange={setValue}
        placeholder="e.g. 0.5"
        min="0"
      />
      <div className="flex gap-4">
        <div className="flex-1 flex flex-col gap-1">
          <label htmlFor="land-from" className="text-sm font-medium text-ink">
            From
          </label>
          <select
            id="land-from"
            value={from}
            onChange={(e) => setFrom(e.target.value as LandUnit)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {unitLabels[u]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1 flex flex-col gap-1">
          <label htmlFor="land-to" className="text-sm font-medium text-ink">
            To
          </label>
          <select
            id="land-to"
            value={to}
            onChange={(e) => setTo(e.target.value as LandUnit)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {unitLabels[u]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <button
        type="button"
        onClick={calculate}
        className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary/90 transition-colors"
      >
        Convert
      </button>
      {result !== null && (
        <ResultBox>
          <p className="text-sm text-ink-secondary mb-1">
            {value} {unitLabels[from]} =
          </p>
          <p className="text-3xl font-bold text-primary">
            {fmt(result, 4)} {unitLabels[to]}
          </p>
        </ResultBox>
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'mortgage', label: 'Mortgage' },
  { id: 'rent', label: 'Rent Affordability' },
  { id: 'yield', label: 'Rental Yield' },
  { id: 'land', label: 'Land Size Converter' },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function CalculatorsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('mortgage');

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background">
        {/* Hero */}
        <section className="bg-gradient-to-b from-night to-night-deep py-16 text-center">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">Property Tools</span>
            <h1 className="font-serif text-4xl text-white mb-3">Financial Calculators</h1>
            <p className="text-white/80 text-base max-w-lg mx-auto">
              Mortgage repayments, rent budgets, rental yield and land conversions — all in one
              place.
            </p>
          </div>
        </section>

        {/* Tab bar */}
        <div className="border-b border-border bg-surface sticky top-0 z-10">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <nav className="flex overflow-x-auto -mb-px gap-0" aria-label="Calculator tabs">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={[
                    'shrink-0 px-5 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                    activeTab === tab.id
                      ? 'border-primary text-primary'
                      : 'border-transparent text-ink-secondary hover:text-ink hover:border-border',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab content */}
        <section className="py-10">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            {activeTab === 'mortgage' && <MortgageCalculator />}
            {activeTab === 'rent' && <RentAffordabilityCalculator />}
            {activeTab === 'yield' && <RentalYieldCalculator />}
            {activeTab === 'land' && <LandSizeConverter />}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
