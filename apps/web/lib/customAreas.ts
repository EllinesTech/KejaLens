/**
 * Custom (community-suggested) area storage.
 *
 * In this demo build, custom areas are persisted in localStorage so they
 * survive page reloads and are visible to other users on the same device.
 * In production this data would live in a `suggested_areas` database table
 * and be fetched server-side so suggestions are shared across all users.
 *
 * Key format: `kejalens_custom_areas_v1`
 * Value: JSON object mapping county name → sorted unique area names.
 */

const STORAGE_KEY = 'kejalens_custom_areas_v1';

type AreaMap = Record<string, string[]>;

function loadMap(): AreaMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AreaMap) : {};
  } catch {
    return {};
  }
}

function saveMap(map: AreaMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // localStorage quota exceeded or unavailable — fail silently
  }
}

/** Return all community-added area names for a county. */
export function getCustomAreas(county: string): string[] {
  if (!county) return [];
  const map = loadMap();
  return map[county] ?? [];
}

/**
 * Add a custom area for a county.
 * - Trims whitespace and title-cases the name.
 * - Skips if the name is fewer than 2 characters after trimming.
 * - Deduplicates (case-insensitive).
 * Returns the normalised area name that was stored (or '' if skipped).
 */
export function addCustomArea(county: string, rawArea: string): string {
  const name = toTitleCase(rawArea.trim());
  if (!county || name.length < 2) return '';

  const map = loadMap();
  const existing = map[county] ?? [];

  // Deduplicate case-insensitively
  if (existing.some((a) => a.toLowerCase() === name.toLowerCase())) return name;

  map[county] = [...existing, name].sort((a, b) => a.localeCompare(b));
  saveMap(map);
  return name;
}

/** Title-case: capitalise first letter of each word. */
export function toTitleCase(str: string): string {
  return str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1));
}
