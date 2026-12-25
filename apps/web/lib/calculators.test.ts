/**
 * Task 17.6 — Property-based tests for financial calculators.
 * Uses fast-check with minimum 100 iterations per property.
 */
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  mortgageMonthlyRepayment,
  rentAffordabilityBudget,
  rentalYield,
  convertLandSize,
} from './calculators';

const NUM_RUNS = 100;

// ---------------------------------------------------------------------------
// Property 1: Mortgage repayment is always positive for valid inputs
// ---------------------------------------------------------------------------
describe('mortgageMonthlyRepayment', () => {
  it('Property 1: result is always positive for positive principal, rate, and term', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 1e8, noNaN: true }),
        fc.double({ min: 0.01, max: 50, noNaN: true }),
        fc.integer({ min: 1, max: 480 }),
        (principal, annualRate, termMonths) => {
          const result = mortgageMonthlyRepayment(principal, annualRate, termMonths);
          return result > 0 && isFinite(result);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 1b: total repayment is at least the principal (interest >= 0)', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1000, max: 1e7, noNaN: true }),
        fc.double({ min: 0.01, max: 30, noNaN: true }),
        fc.integer({ min: 1, max: 360 }),
        (principal, annualRate, termMonths) => {
          const monthly = mortgageMonthlyRepayment(principal, annualRate, termMonths);
          const total = monthly * termMonths;
          return total >= principal - 0.01; // allow tiny rounding
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 1c: at zero rate returns principal / termMonths', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 1e8, noNaN: true }),
        fc.integer({ min: 1, max: 480 }),
        (principal, termMonths) => {
          const result = mortgageMonthlyRepayment(principal, 0, termMonths);
          const expected = principal / termMonths;
          return Math.abs(result - expected) < 0.01;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 1d: returns 0 for non-positive principal or term', () => {
    expect(mortgageMonthlyRepayment(0, 10, 120)).toBe(0);
    expect(mortgageMonthlyRepayment(100000, 10, 0)).toBe(0);
    expect(mortgageMonthlyRepayment(-1, 10, 120)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Property 2: Rent budget is proportional to income
// ---------------------------------------------------------------------------
describe('rentAffordabilityBudget', () => {
  it('Property 2: result equals income * ratio / 100', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 1e7, noNaN: true }),
        fc.double({ min: 0.01, max: 100, noNaN: true }),
        (income, ratio) => {
          const result = rentAffordabilityBudget(income, ratio);
          const expected = (income * ratio) / 100;
          return Math.abs(result - expected) < 1e-6 * expected + 1e-9;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 2b: result is in [0, income] when ratio is in [0, 100]', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.01, max: 1e7, noNaN: true }),
        fc.double({ min: 0.01, max: 100, noNaN: true }),
        (income, ratio) => {
          const result = rentAffordabilityBudget(income, ratio);
          return result >= 0 && result <= income + 1e-9;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 2c: returns 0 for non-positive inputs', () => {
    expect(rentAffordabilityBudget(0, 30)).toBe(0);
    expect(rentAffordabilityBudget(50000, 0)).toBe(0);
    expect(rentAffordabilityBudget(-1, 30)).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Property 3: Rental yield — gross >= net when costs >= 0
// ---------------------------------------------------------------------------
describe('rentalYield', () => {
  it('Property 3: gross yield >= net yield when annualCosts >= 0', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1, max: 1e9, noNaN: true }),
        fc.double({ min: 0, max: 1e6, noNaN: true }),
        fc.double({ min: 0, max: 1e5, noNaN: true }),
        (price, monthlyRent, annualCosts) => {
          const { gross, net } = rentalYield(price, monthlyRent, annualCosts);
          return gross >= net;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 3b: gross yield equals annualRent/price * 100', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 100, max: 1e9, noNaN: true }),
        fc.double({ min: 0, max: 1e6, noNaN: true }),
        fc.double({ min: 0, max: 1e5, noNaN: true }),
        (price, monthlyRent, annualCosts) => {
          const { gross } = rentalYield(price, monthlyRent, annualCosts);
          const expected = ((monthlyRent * 12) / price) * 100;
          return Math.abs(gross - expected) < 1e-9;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 3c: returns {gross:0, net:0} for zero or negative purchase price', () => {
    expect(rentalYield(0, 50000, 0)).toEqual({ gross: 0, net: 0 });
    expect(rentalYield(-1, 50000, 0)).toEqual({ gross: 0, net: 0 });
  });
});

// ---------------------------------------------------------------------------
// Property 4: Land size conversions are consistent (round-trip)
// ---------------------------------------------------------------------------
describe('convertLandSize', () => {
  it('Property 4: same unit returns original value', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e6, noNaN: true }),
        fc.constantFrom('acres' as const, 'hectares' as const, 'sqm' as const),
        (value, unit) => {
          return convertLandSize(value, unit, unit) === value;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 4b: acres <-> hectares round-trip stays within 1e-6 relative error', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.001, max: 1e6, noNaN: true }),
        (acres) => {
          const ha = convertLandSize(acres, 'acres', 'hectares');
          const back = convertLandSize(ha, 'hectares', 'acres');
          const relErr = Math.abs(back - acres) / acres;
          return relErr < 1e-6;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 4c: acres <-> sqm round-trip stays within 1e-6 relative error', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.001, max: 1e6, noNaN: true }),
        (acres) => {
          const sqm = convertLandSize(acres, 'acres', 'sqm');
          const back = convertLandSize(sqm, 'sqm', 'acres');
          const relErr = Math.abs(back - acres) / acres;
          return relErr < 1e-6;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 4d: hectares <-> sqm round-trip stays within 1e-6 relative error', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.001, max: 1e6, noNaN: true }),
        (ha) => {
          const sqm = convertLandSize(ha, 'hectares', 'sqm');
          const back = convertLandSize(sqm, 'sqm', 'hectares');
          const relErr = Math.abs(back - ha) / ha;
          return relErr < 1e-6;
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('Property 5: conversion ratios match spec constants', () => {
    // 1 acre = 0.404686 ha exactly
    expect(Math.abs(convertLandSize(1, 'acres', 'hectares') - 0.404686)).toBeLessThan(1e-6);
    // 1 acre = 4046.86 sqm exactly
    expect(Math.abs(convertLandSize(1, 'acres', 'sqm') - 4046.86)).toBeLessThan(0.001);
  });
});
