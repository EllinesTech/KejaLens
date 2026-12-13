# KejaLens Architecture — Initial Baseline

## Runtime boundaries
- `apps/web`: public SEO-first marketplace and account-facing web experience.
- `apps/api`: versioned JSON API; business rules live here, not in page components.
- PostgreSQL: source of truth for users, listings, permissions, enquiries and audit records.
- PostGIS: spatial search and distance queries. Add geography columns and GIST indexes using explicit SQL migrations.
- Meilisearch: derived search index only. PostgreSQL remains authoritative.
- Media storage: provider not selected. Define an adapter interface before selecting Cloudflare R2 or another object store.

## Initial modules to implement
1. Identity and access: registration, login, verification, sessions, password reset, role and permission checks.
2. Advertiser profiles: private landlord, agent, agency, developer.
3. Listings: draft, submit for review, publish, pause, reject, archive.
4. Media: upload authorization, validation, metadata, ordering and moderation.
5. Discovery: filters, sorting, pagination, location and map search.
6. Enquiries: seeker-to-advertiser contact with consent and abuse controls.
7. Saved items: saved properties and saved searches.
8. Admin: moderation queue, user controls, listing audit history, reports and complaints.
9. Notifications: provider-neutral email/SMS/push interfaces; vendors remain unselected.

## Stage 1 exclusions
No rent/deposit collection, purchase-money handling, client-money custody, property management, negotiation, conveyancing or representation as an estate agent. Keep these disabled until Kenyan legal and licensing review is complete.

## Trust model
Verification is a set of explicit checks with actor, timestamp, evidence reference, outcome and scope. Never show a generic "verified property" badge that implies title or ownership assurance.
