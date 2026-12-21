import { redirect } from 'next/navigation';

/**
 * /properties redirects to /explore so that any links using the old
 * query-param pattern (/properties?category=...) still work gracefully.
 */
export default function PropertiesIndexPage() {
  redirect('/explore');
}
