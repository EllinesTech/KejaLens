/**
 * Approximate county centroids for the optional current-location lookup.
 * Consumed only by the hero search widget's geolocation button; nothing here
 * triggers geolocation by itself.
 */

export interface CountyCentroid {
  lat: number;
  lng: number;
}

/** One approximate centroid per Kenyan county, keyed as in lib/counties.ts. */
export const COUNTY_CENTROIDS: Record<string, CountyCentroid> = {
  Mombasa: { lat: -4.04, lng: 39.67 },
  Kwale: { lat: -4.17, lng: 39.45 },
  Kilifi: { lat: -3.63, lng: 39.85 },
  'Tana River': { lat: -1.55, lng: 40.15 },
  Lamu: { lat: -2.27, lng: 40.9 },
  'Taita-Taveta': { lat: -3.4, lng: 37.68 },
  Garissa: { lat: -0.46, lng: 39.64 },
  Wajir: { lat: 1.75, lng: 40.06 },
  Mandera: { lat: 3.94, lng: 41.87 },
  Marsabit: { lat: 2.32, lng: 37.99 },
  Isiolo: { lat: 0.35, lng: 37.58 },
  Meru: { lat: 0.05, lng: 37.65 },
  'Tharaka-Nithi': { lat: -0.1, lng: 37.9 },
  Embu: { lat: -0.53, lng: 37.45 },
  Kitui: { lat: -1.37, lng: 38.01 },
  Machakos: { lat: -1.52, lng: 37.27 },
  Makueni: { lat: -1.8, lng: 37.62 },
  Nyandarua: { lat: -0.35, lng: 36.6 },
  Nyeri: { lat: -0.42, lng: 36.95 },
  Kirinyaga: { lat: -0.5, lng: 37.31 },
  "Murang'a": { lat: -0.72, lng: 37.15 },
  Kiambu: { lat: -1.15, lng: 36.83 },
  Turkana: { lat: 3.1, lng: 35.6 },
  'West Pokot': { lat: 1.6, lng: 35.1 },
  Samburu: { lat: 1.3, lng: 37.0 },
  'Trans-Nzoia': { lat: 1.02, lng: 34.95 },
  'Uasin Gishu': { lat: 0.52, lng: 35.27 },
  'Elgeyo-Marakwet': { lat: 0.75, lng: 35.55 },
  Nandi: { lat: 0.1, lng: 35.1 },
  Baringo: { lat: 0.47, lng: 35.97 },
  Laikipia: { lat: 0.35, lng: 36.75 },
  Nakuru: { lat: -0.3, lng: 36.07 },
  Narok: { lat: -1.09, lng: 35.87 },
  Kajiado: { lat: -1.85, lng: 36.78 },
  Kericho: { lat: -0.37, lng: 35.28 },
  Bomet: { lat: -0.78, lng: 35.34 },
  Kakamega: { lat: 0.28, lng: 34.75 },
  Vihiga: { lat: 0.05, lng: 34.72 },
  Bungoma: { lat: 0.57, lng: 34.56 },
  Busia: { lat: 0.46, lng: 34.11 },
  Siaya: { lat: 0.06, lng: 34.29 },
  Kisumu: { lat: -0.09, lng: 34.77 },
  'Homa Bay': { lat: -0.53, lng: 34.46 },
  Migori: { lat: -1.06, lng: 34.47 },
  Kisii: { lat: -0.68, lng: 34.77 },
  Nyamira: { lat: -0.53, lng: 35.03 },
  Nairobi: { lat: -1.29, lng: 36.82 },
};

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance in kilometres between two coordinates. */
export function distanceKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): number {
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const lat1 = toRadians(from.lat);
  const lat2 = toRadians(to.lat);
  const a = Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

/** Return the county whose centroid is closest to the given coordinates. */
export function nearestCounty(lat: number, lng: number): string {
  let bestCounty = '';
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const [county, centroid] of Object.entries(COUNTY_CENTROIDS)) {
    const d = distanceKm({ lat, lng }, centroid);
    if (d < bestDistance) {
      bestDistance = d;
      bestCounty = county;
    }
  }
  return bestCounty;
}
