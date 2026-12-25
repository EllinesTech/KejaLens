/**
 * Financial calculators for the KejaLens platform.
 * All functions are pure — no side effects, no I/O.
 */

/**
 * Task 17.1 — Mortgage monthly repayment.
 *
 * Uses the standard annuity formula:
 *   M = P · r(1+r)^n / ((1+r)^n − 1)
 *
 * @param principal      Loan amount in KES (must be > 0)
 * @param annualRatePercent  Annual interest rate as a percentage, e.g. 14 for 14%
 * @param termMonths     Loan term in months (must be > 0)
 * @returns Monthly repayment amount, or 0 for edge cases (zero rate = simple division)
 */
export function mortgageMonthlyRepayment(
  principal: number,
  annualRatePercent: number,
  termMonths: number,
): number {
  if (principal <= 0 || termMonths <= 0) return 0;
  if (annualRatePercent <= 0) {
    // Zero-interest: simple division
    return principal / termMonths;
  }
  const r = annualRatePercent / 100 / 12;
  const factor = Math.pow(1 + r, termMonths);
  return (principal * r * factor) / (factor - 1);
}

/**
 * Task 17.2 — Rent affordability budget.
 *
 * Returns the maximum rent a household can afford given their monthly income
 * and a desired rent-to-income ratio.
 *
 * @param monthlyIncome   Gross monthly income in KES
 * @param ratioPercent    Desired ratio as a percentage, e.g. 30 for the 30% rule
 * @returns Maximum affordable monthly rent
 */
export function rentAffordabilityBudget(monthlyIncome: number, ratioPercent: number): number {
  if (monthlyIncome <= 0 || ratioPercent <= 0) return 0;
  return (monthlyIncome * ratioPercent) / 100;
}

/**
 * Task 17.3 — Rental yield.
 *
 * @param purchasePrice   Property purchase price in KES
 * @param monthlyRent     Monthly rent in KES
 * @param annualCosts     Annual costs (maintenance, insurance, void periods) in KES
 * @returns Object with gross and net annual yield as percentages
 */
export function rentalYield(
  purchasePrice: number,
  monthlyRent: number,
  annualCosts: number,
): { gross: number; net: number } {
  if (purchasePrice <= 0) return { gross: 0, net: 0 };
  const annualRent = monthlyRent * 12;
  const gross = (annualRent / purchasePrice) * 100;
  const net = ((annualRent - annualCosts) / purchasePrice) * 100;
  return { gross, net };
}

// Conversion constants
const ACRES_TO_HA = 0.404686;
const ACRES_TO_SQM = 4046.86;
const HA_TO_ACRES = 1 / ACRES_TO_HA;
const HA_TO_SQM = ACRES_TO_SQM / ACRES_TO_HA;
const SQM_TO_ACRES = 1 / ACRES_TO_SQM;
const SQM_TO_HA = 1 / HA_TO_SQM;

export type LandUnit = 'acres' | 'hectares' | 'sqm';

/**
 * Task 17.4 — Land size unit conversion.
 *
 * Supported units: 'acres', 'hectares', 'sqm'
 * Conversion factors:
 *   1 acre = 0.404686 ha = 4046.86 sqm
 *
 * @param value  Land area value to convert
 * @param from   Source unit
 * @param to     Target unit
 * @returns Converted value, or the original value if from === to
 */
export function convertLandSize(value: number, from: LandUnit, to: LandUnit): number {
  if (from === to) return value;
  if (value < 0) return value;

  // Normalise to acres first, then convert to target
  let acres: number;
  switch (from) {
    case 'acres':
      acres = value;
      break;
    case 'hectares':
      acres = value * HA_TO_ACRES;
      break;
    case 'sqm':
      acres = value * SQM_TO_ACRES;
      break;
    default:
      return value;
  }

  switch (to) {
    case 'acres':
      return acres;
    case 'hectares':
      return acres * ACRES_TO_HA;
    case 'sqm':
      return acres * ACRES_TO_SQM;
    default:
      return value;
  }
}
