import { redirect } from 'next/navigation';

// /properties?category=RENTAL → /rent
// /properties?category=SALE   → /buy
// /properties?category=...    → /explore
// /properties?q=...           → /explore?q=...
const categoryRouteMap: Record<string, string> = {
  RENTAL: '/rent',
  SALE: '/buy',
  LAND: '/land',
  COMMERCIAL: '/commercial',
  SHORT_STAY: '/short-stay',
  DEVELOPMENT: '/developments',
};

export default function PropertiesRedirectPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const category =
    typeof searchParams.category === 'string' ? searchParams.category : undefined;
  const q = typeof searchParams.q === 'string' ? searchParams.q : undefined;

  if (category && categoryRouteMap[category]) {
    redirect(categoryRouteMap[category]);
  }

  const target = q ? `/explore?q=${encodeURIComponent(q)}` : '/explore';
  redirect(target);
}
