export interface PhoneDenyRuleShape {
  pattern: string;
  active: boolean;
}

/**
 * Normalize a phone number to E.164 format with +254 prefix.
 * Returns null if the input cannot be normalized.
 */
export function normalizePhone(input: string): string | null {
  const stripped = input.replace(/[\s\-().]/g, '');

  if (/^\+254\d{9}$/.test(stripped)) {
    return stripped;
  }
  if (/^254\d{9}$/.test(stripped)) {
    return '+' + stripped;
  }
  if (/^0\d{9}$/.test(stripped)) {
    return '+254' + stripped.slice(1);
  }
  if (/^\+\d{10,15}$/.test(stripped)) {
    return stripped;
  }

  return null;
}

/**
 * Returns true if the phone matches any active deny rule pattern.
 */
export function matchesDenyRule(phone: string, rules: PhoneDenyRuleShape[]): boolean {
  return rules
    .filter((r) => r.active)
    .some((r) => {
      try {
        return new RegExp(r.pattern).test(phone);
      } catch {
        return phone === r.pattern;
      }
    });
}
