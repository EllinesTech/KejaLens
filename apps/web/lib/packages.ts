import { z } from 'zod';
import { fetchJson } from './api';

export const subscriptionPackageSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  listingQuota: z.number(),
  listingDurationDays: z.number(),
  entitlements: z.array(z.string()),
  featuredListings: z.number(),
  priceKes: z.union([z.string(), z.number()]),
  currency: z.string(),
  active: z.boolean(),
});

export type SubscriptionPackage = z.infer<typeof subscriptionPackageSchema>;

const packagesResponseSchema = z.array(subscriptionPackageSchema);

/**
 * Fetch active subscription packages from the API.
 * Returns an empty array on any failure (fail-closed).
 */
export async function fetchPackages(): Promise<SubscriptionPackage[]> {
  const result = await fetchJson('/subscriptions/packages', packagesResponseSchema);
  return result ?? [];
}
