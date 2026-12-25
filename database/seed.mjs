// KejaLens local development seed.
// Plain Node ESM on purpose: no TypeScript, no build step, no imports of API workspace code.
// Postgres (via @prisma/client) stays the source of truth; Meilisearch documents and
// index settings are pushed straight over HTTP so seeding works without the API running.

import { PrismaClient } from '@prisma/client';
import { hash as argon2Hash } from '@node-rs/argon2';

// Guard: skip seed if admin bootstrap credentials are not set.
const ADMIN_BOOTSTRAP_EMAIL = process.env.ADMIN_BOOTSTRAP_EMAIL;
const ADMIN_BOOTSTRAP_PASSWORD = process.env.ADMIN_BOOTSTRAP_PASSWORD;

if (!ADMIN_BOOTSTRAP_EMAIL || !ADMIN_BOOTSTRAP_PASSWORD) {
  console.log('skipping seed — ADMIN_BOOTSTRAP_EMAIL/PASSWORD not set');
  process.exit(0);
}

const prisma = new PrismaClient();

const MEILI_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:7700';
const MEILI_KEY = process.env.MEILISEARCH_MASTER_KEY ?? '';
const MEILI_HEADERS = {
  Authorization: `Bearer ${MEILI_KEY}`,
  'Content-Type': 'application/json',
};

const SEED_ADVERTISER_EMAIL = 'seed@kejalens.internal';

// Flat listing documents intentionally duplicate the API mapper's shape
// (apps/api/src/search/listing-document.mapper.ts): the seed must not import API code.
function toListingDocument(listing) {
  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    status: listing.status,
    priceAmount: String(listing.priceAmount),
    currency: listing.currency,
    county: listing.county,
    locality: listing.locality,
    addressLabel: listing.addressLabel,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    landSizeValue: listing.landSizeValue === null ? null : String(listing.landSizeValue),
    landSizeUnit: listing.landSizeUnit,
  };
}

const seedListings = [
  {
    slug: 'kileleshwa-2-bedroom-rental',
    title: 'Modern 2-bedroom apartment for rent in Kileleshwa',
    description:
      'A bright two-bedroom apartment in a secure Kileleshwa court with borehole water, backup power, and a shared gym. Walking distance to Valley Arcade shopping centre.',
    category: 'RENTAL',
    status: 'PUBLISHED',
    priceAmount: 65000,
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kileleshwa',
    addressLabel: 'Oloitokitok Road',
    bedrooms: 2,
    bathrooms: 1,
    landSizeValue: null,
    landSizeUnit: null,
    latitude: -1.2756,
    longitude: 36.7824,
  },
  {
    slug: 'karen-4-bedroom-house-sale',
    title: '4-bedroom family home for sale in Karen',
    description:
      'Charming four-bedroom house on half an acre of mature garden in Karen. Ensuite master, staff quarters, solar water heating, and easy Dagoretti Corner access.',
    category: 'SALE',
    status: 'PUBLISHED',
    priceAmount: 42500000,
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Karen',
    addressLabel: 'Bogani East Road',
    bedrooms: 4,
    bathrooms: 3,
    landSizeValue: 0.5,
    landSizeUnit: 'acre',
    latitude: -1.323,
    longitude: 36.7073,
  },
  {
    slug: 'westlands-office-unit-commercial',
    title: 'Furnished office unit in Westlands tower',
    description:
      'Grade A office unit on the eighth floor of a Westlands tower with dedicated parking, fibre connectivity, and 24/7 access control. Ideal for a growing professional team.',
    category: 'COMMERCIAL',
    status: 'PUBLISHED',
    priceAmount: 180000,
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    addressLabel: 'Rhapta Road',
    bedrooms: null,
    bathrooms: 2,
    landSizeValue: null,
    landSizeUnit: null,
    latitude: -1.2634,
    longitude: 36.8038,
  },
  {
    slug: 'lavington-1-bedroom-short-stay',
    title: 'Cozy 1-bedroom short-stay apartment in Lavington',
    description:
      'Fully furnished one-bedroom apartment available for short stays in Lavington. Wifi, Netflix, weekly housekeeping, and secure basement parking included.',
    category: 'SHORT_STAY',
    status: 'PUBLISHED',
    priceAmount: 5500,
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Lavington',
    addressLabel: 'James Gichuru Road',
    bedrooms: 1,
    bathrooms: 1,
    landSizeValue: null,
    landSizeUnit: null,
    latitude: -1.2882,
    longitude: 36.7673,
  },
  {
    slug: 'kitengela-half-acre-plot-sale',
    title: 'Half-acre residential plot for sale in Kitengela',
    description:
      'Ready title deed plot on a tarmac road within a gated scheme in Kitengela. Water and electricity at the gate; suitable for immediate residential development.',
    category: 'LAND',
    status: 'PUBLISHED',
    priceAmount: 2750000,
    currency: 'KES',
    county: 'Kajiado',
    locality: 'Kitengela',
    addressLabel: 'Milimani area',
    bedrooms: null,
    bathrooms: null,
    landSizeValue: 0.5,
    landSizeUnit: 'acre',
    latitude: -1.4747,
    longitude: 36.9609,
  },
  {
    slug: 'runda-townhouse-development',
    title: 'Four-unit townhouse development in Runda',
    description:
      'Off-plan four-unit townhouse development in Runda with private gardens, clubhouse, and borehole. Phase two units still available for early buyers.',
    category: 'DEVELOPMENT',
    status: 'PUBLISHED',
    priceAmount: 32500000,
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    addressLabel: 'Kigwaru Drive',
    bedrooms: 4,
    bathrooms: 4,
    landSizeValue: 0.25,
    landSizeUnit: 'acre',
    latitude: -1.2126,
    longitude: 36.8197,
  },
];

async function setLocation(id, longitude, latitude) {
  await prisma.$executeRaw`
    UPDATE "Listing"
    SET location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
    WHERE id = ${id}`;
}

async function meiliFetch(path, init) {
  const response = await fetch(`${MEILI_HOST}${path}`, {
    ...init,
    headers: MEILI_HEADERS,
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Meilisearch ${path} failed (${response.status}): ${body}`);
  }
  return response.json();
}

async function waitForMeiliTask(taskUid) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const task = await meiliFetch(`/tasks/${taskUid}`);
    if (task.status === 'succeeded') {
      return task;
    }
    if (task.status === 'failed') {
      throw new Error(`Meilisearch task ${taskUid} failed: ${task.error?.message ?? 'unknown error'}`);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for Meilisearch task ${taskUid}`);
}

async function ensureMeiliIndex() {
  try {
    const createTask = await meiliFetch('/indexes', {
      method: 'POST',
      body: JSON.stringify({ uid: 'listings', primaryKey: 'id' }),
    });
    await waitForMeiliTask(createTask.taskUid);
  } catch (error) {
    if (!String(error).includes('index `listings` already exists')) {
      throw error;
    }
  }
}

// ---------------------------------------------------------------------------
// 16.1 — Location seed data
// ---------------------------------------------------------------------------

/** All 47 Kenya county names, in the same order as the official gazette. */
const KENYA_COUNTIES_SEED = [
  'Mombasa', 'Kwale', 'Kilifi', 'Tana River', 'Lamu', 'Taita-Taveta',
  'Garissa', 'Wajir', 'Mandera', 'Marsabit', 'Isiolo', 'Meru',
  'Tharaka-Nithi', 'Embu', 'Kitui', 'Machakos', 'Makueni', 'Nyandarua',
  'Nyeri', 'Kirinyaga', "Murang'a", 'Kiambu', 'Turkana', 'West Pokot',
  'Samburu', 'Trans-Nzoia', 'Uasin Gishu', 'Elgeyo-Marakwet', 'Nandi',
  'Baringo', 'Laikipia', 'Nakuru', 'Narok', 'Kajiado', 'Kericho', 'Bomet',
  'Kakamega', 'Vihiga', 'Bungoma', 'Busia', 'Siaya', 'Kisumu', 'Homa Bay',
  'Migori', 'Kisii', 'Nyamira', 'Nairobi',
];

/**
 * Major towns per county for the seed.
 * key = county name, value = array of towns.
 */
const COUNTY_TOWNS_SEED = {
  Nairobi: ['Westlands', 'Karen', 'Kilimani', 'Kasarani', 'Eastleigh', 'Thika Road', 'Upperhill', 'Parklands', 'Lavington', 'Ruaraka'],
  Mombasa: ['Nyali', 'Bamburi', 'Kisauni', 'Changamwe', 'Likoni', 'Old Town'],
  Kisumu: ['Kisumu CBD', 'Kondele', 'Manyatta', 'Nyalenda', 'Ahero', 'Maseno'],
  Nakuru: ['Nakuru Town', 'Naivasha Town', 'Gilgil', 'Molo', 'Rongai Town', 'Njoro'],
  'Uasin Gishu': ['Eldoret', 'Eldoret CBD', 'Turbo', 'Moiben', 'Ziwa'],
  Kiambu: ['Thika', 'Ruiru', 'Limuru', 'Kikuyu', 'Gitaru', 'Ruaka'],
  Kilifi: ['Malindi', 'Kilifi Town', 'Watamu', 'Mtwapa', 'Mariakani'],
  Garissa: ['Garissa Town', 'Dadaab', 'Modogashe', 'Masalani'],
  Nyeri: ['Nyeri Town', 'Karatina', 'Othaya', 'Naro Moru', 'Mukurweini'],
  Machakos: ['Machakos Town', 'Athi River', 'Mlolongo', 'Syokimau', 'Kangundo', 'Tala'],
};

function countySlug(name) {
  return 'ke-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
function townSlug(county, town) {
  return countySlug(county) + '-' + town.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

async function seedLocations() {
  // Upsert the Kenya root (COUNTRY level)
  const kenyaRoot = await prisma.location.upsert({
    where: { slug: 'kenya' },
    update: { name: 'Kenya', level: 'COUNTRY' },
    create: { slug: 'kenya', name: 'Kenya', level: 'COUNTRY' },
  });
  console.log(`Location root ready: ${kenyaRoot.name} (${kenyaRoot.id})`);

  // Upsert all 47 counties
  const countyMap = {};
  for (const name of KENYA_COUNTIES_SEED) {
    const slug = countySlug(name);
    const county = await prisma.location.upsert({
      where: { slug },
      update: { name, level: 'COUNTY', parentId: kenyaRoot.id },
      create: { slug, name, level: 'COUNTY', parentId: kenyaRoot.id },
    });
    countyMap[name] = county;
  }
  console.log(`Seeded ${KENYA_COUNTIES_SEED.length} county locations`);

  // Upsert major towns
  let townCount = 0;
  for (const [countyName, towns] of Object.entries(COUNTY_TOWNS_SEED)) {
    const county = countyMap[countyName];
    if (!county) continue;
    for (const town of towns) {
      const slug = townSlug(countyName, town);
      await prisma.location.upsert({
        where: { slug },
        update: { name: town, level: 'TOWN', parentId: county.id },
        create: { slug, name: town, level: 'TOWN', parentId: county.id },
      });
      townCount++;
    }
  }
  console.log(`Seeded ${townCount} town locations`);
}

async function main() {
  // Create or update the bootstrap ADMIN user.
  const adminPasswordHash = await argon2Hash(ADMIN_BOOTSTRAP_PASSWORD);
  const adminUser = await prisma.user.upsert({
    where: { email: ADMIN_BOOTSTRAP_EMAIL },
    update: {
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
    create: {
      email: ADMIN_BOOTSTRAP_EMAIL,
      passwordHash: adminPasswordHash,
      fullName: 'KejaLens Admin',
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });
  // Legacy role assignment (UserRoleAssignment table).
  await prisma.userRoleAssignment.upsert({
    where: {
      userId_role: { userId: adminUser.id, role: 'ADMIN' },
    },
    update: {},
    create: { userId: adminUser.id, role: 'ADMIN' },
  });
  console.log(`Admin user ready (${adminUser.email})`);

  const advertiser = await prisma.user.upsert({
    where: { email: SEED_ADVERTISER_EMAIL },
    update: {},
    create: {
      email: SEED_ADVERTISER_EMAIL,
      passwordHash: 'internal-seed-not-a-login',
      fullName: 'KejaLens Internal Seed',
      status: 'ACTIVE',
    },
  });
  console.log(`Seed user ready (${advertiser.email})`);

  const rows = [];
  for (const seed of seedListings) {
    const { latitude, longitude, ...fields } = seed;
    const listing = await prisma.listing.upsert({
      where: { slug: seed.slug },
      update: { ...fields, latitude, longitude, publishedAt: new Date() },
      create: {
        ...fields,
        latitude,
        longitude,
        advertiserId: advertiser.id,
        publishedAt: new Date(),
      },
    });
    await setLocation(listing.id, longitude, latitude);
    rows.push(listing);
    console.log(`Seeded listing ${listing.slug} (${listing.id}) at ${latitude},${longitude}`);
  }

  await ensureMeiliIndex();

  const documents = rows.map(toListingDocument);
  const documentsTask = await meiliFetch(
    '/indexes/listings/documents?primaryKey=id',
    { method: 'PUT', body: JSON.stringify(documents) },
  );
  await waitForMeiliTask(documentsTask.taskUid);

  const settingsTask = await meiliFetch('/indexes/listings/settings', {
    method: 'POST',
    body: JSON.stringify({
      searchableAttributes: ['title', 'description', 'county', 'locality', 'addressLabel'],
      filterableAttributes: ['status', 'category', 'county', 'bedrooms', 'bathrooms'],
    }),
  });
  await waitForMeiliTask(settingsTask.taskUid);

  console.log(`Meilisearch: indexed ${documents.length} documents and applied index settings`);
  console.log(`Seed complete: ${rows.length} published listings, user ${advertiser.email}`);

  // 16.1 — Seed locations
  await seedLocations();
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
