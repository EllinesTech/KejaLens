# KejaLens Product Enhancement Roadmap
*Research-backed features to make KejaLens the standout property platform in Kenya*

---

## Why this matters: the competitive gap

Kenya's current property platforms (BuyRentKenya, PropertyDuka, Haofinder, Jijishop) all share the same weaknesses: cluttered classifieds-style UI, unverified listings, no spatial/map-first search, weak mobile experiences, no affordability tools, and no trust signals. The market has 30-40% apartment vacancy rates and a buyer's market forming — meaning renters and buyers have power and will choose the platform that makes them feel confident. That is KejaLens's window.

Globally, the platforms converting at the highest rate in 2026 — Zillow, Redfin, Compass, Realtor.com — all converge on the same formula: **immersive visuals + map-first discovery + transparent data + frictionless enquiry**. KejaLens can bring that formula to Kenya with local context baked in (Nairobi neighbourhoods, KES pricing, mobile-first, low-bandwidth resilience).

---

## Enhancement tiers

### Tier 1 — High impact, can build now (Milestones 2–3)

#### 1. Map-first search with draw-to-search
The single biggest conversion driver on Zillow and Redfin. Users draw a shape on the map and see only listings inside it. PostGIS + `ST_Within` makes this a natural extension of the PostGIS foundation already in the schema.
- Interactive map (Mapbox GL JS or Leaflet + OpenStreetMap — free tier covers early traffic)
- Clustered pins that expand on zoom
- Draw polygon / radius-around-point search
- Neighbourhood boundary overlays for Nairobi zones (Westlands, Karen, Kileleshwa, Lavington, Kilimani, etc.)
- **Why it wins in Kenya**: most Nairobi searchers think in neighbourhoods and commute corridors, not county names

#### 2. Verified listing badge system
Trust is the #1 pain point named by Kenyan property seekers. Unverified prices, fake photos and ghost listings are endemic.
- Verification tiers: `Self-listed` → `Agent-verified` → `KejaLens-verified` (documents sighted)
- Badge displayed prominently on listing card and detail page
- Listings with fake/misleading content flagged by community and reviewed
- **Differentiator**: no competitor has a visible, structured verification system

#### 3. Rich photo/video galleries with AI staging hints
Listings with more photos get 87% more views ([source: vprop.ai](https://vprop.ai/blog/virtual-tours-real-estate)). Most Kenyan listings have 2-4 dark phone photos.
- Full-screen lightbox gallery with keyboard navigation
- Video embed support (YouTube/Vimeo link)
- Minimum photo requirement enforced at upload (e.g. 5 photos to publish)
- AI staging tip: flag obviously poor photos (too dark, blurry) with a nudge to the lister
- 360° virtual tour embed (iframe from Matterport, Kuula.co, or AI3DTour — lister-uploaded)

#### 4. Affordability calculator
Apartment prices are falling and buyers need help understanding what they can actually afford. This is the highest-converting interactive element on Western platforms.
- Monthly payment estimator: price → deposit % → loan term → KCB/Equity/Stanbic indicative rate → monthly KES figure
- Rent-vs-buy comparison for a given listing
- **Kenya-specific**: mortgage penetration is very low; show both "buy with financing" and "rent first" paths
- No financial advice given — clearly labelled as estimates only

#### 5. Saved searches with WhatsApp / email alerts
Kenya's smartphone users heavily prefer WhatsApp over email. No competitor offers WhatsApp alerts.
- Save a search (filters + map area)
- Notify when new matching listings are published: WhatsApp Business API or email (WhatsApp first)
- "New today in Westlands under KES 80k/mo" style digest
- Uses the saved-searches feature already planned in Milestone 2

#### 6. Neighbourhood intelligence pages
Realtor.com's FlyAround and Compass's market data pages are the most-cited "confidence builders" for buyers. For Kenya, neighbourhood data is almost entirely absent online.
- One SEO-optimised page per major area: Westlands, Karen, Kileleshwa, Lavington, Kilimani, Runda, Kitengela, Mombasa CBD, etc.
- Shows: average rent/sale price (from KejaLens listing data), commute time to CBD, nearby amenities (schools, hospitals, malls from OpenStreetMap), crime level (qualitative, sourced from public reports)
- "Currently X listings available" count linking to filtered search
- **SEO value**: these pages rank for "apartments in Westlands Nairobi" searches — free organic traffic

---

### Tier 2 — Medium complexity, Milestone 3–4 window

#### 7. AI-powered natural language search
"I need a 3-bed house in a quiet area near a good school, under KES 100k/month" → structured query.
- Input box above the standard filters
- Uses an LLM (OpenAI, Gemini, or self-hosted Mistral) to parse the sentence into structured filters
- Falls back gracefully to standard search if parsing fails
- **Kenya angle**: works in English and Kiswahili

#### 8. Property price history and market trends
Zillow's Zestimate and price history chart are its most-used features. Kenya has zero comparable transparency.
- Price history chart on listing detail (every time the price changed, plotted)
- Area median price chart (rolling 90-day average from KejaLens data)
- "Days on market" badge — shows how long this listing has been live
- **Trust signal**: buyers can see if a price was recently dropped or inflated

#### 9. Mobile-first PWA with offline shell
Over 70% of Kenyan internet access is mobile, often on spotty data.
- Progressive Web App manifest (already planned in Milestone 3) with installable home-screen icon
- Offline shell: previously viewed listings cached for offline review
- Low-bandwidth mode: image lazy-loading, WebP with aggressive compression, skeleton screens
- "Save for offline" button on listing detail

#### 10. Direct lister-to-seeker messaging (in-app)
Every competitor sends the enquiry to email or phone immediately, exposing the agent's private number and creating spam. Keep it in-platform.
- In-app thread between seeker and lister (or agent)
- Lister gets notified via email/WhatsApp but replies stay in platform
- Thread history visible to both parties
- Builds platform stickiness and trust data

---

### Tier 3 — Differentiating bets, Milestone 4+

#### 11. Lister analytics dashboard
Give agents and developers data no competitor provides.
- Views, saves, and enquiries per listing (last 7 / 30 / 90 days)
- "Your listing has 3× the average views but 0 enquiries — consider adding more photos"
- Competitor price comparison: "Similar 2-beds in Westlands are listed at KES 65k–80k"

#### 12. Mortgage pre-qualification flow
Kenya's mortgage penetration is under 3%. Most buyers don't know if they qualify.
- Simple eligibility check: income, employment type, deposit → "you likely qualify for KES X from [partner bank]"
- Lead handoff to KCB, Stanbic, Equity Bank mortgage teams (revenue stream)
- Not a formal application — just a signal and a warm referral

#### 13. Developer project pages with payment-plan calculator
Off-plan is a major segment in Kenya (Karen, Tatu City, etc.). No listing site presents it well.
- Developer-branded project page with master plan, unit mix, timeline
- Interactive unit selector (pick floor, unit type, view)
- Payment plan calculator: deposit + installments + completion balance
- "Reserve a unit" CTA (not a binding transaction — an expression of interest)

#### 14. Kiswahili / multilingual interface
~40% of Kenyan internet users prefer Kiswahili for practical tasks. No competitor offers it.
- Full UI localisation in Kiswahili using Next.js i18n
- Listing descriptions optionally in both languages
- Language toggle in header

---

## SEO and discoverability strategy

The fastest path to organic traffic is content that ranks:
1. **Neighbourhood pages** (Tier 1, item 6) — target "apartments in [area] Nairobi"
2. **Property type guides** — "land for sale in Kitengela", "bedsitters in Westlands"
3. **Market reports** — quarterly "Nairobi property market update" using KejaLens listing data
4. **Static export is already live on Cloudflare Pages** — Google indexes it immediately

---

## Updated Development Plan

The features above map to the existing milestones as follows:

| Milestone | Current scope | Additions from this research |
|---|---|---|
| **1** (in progress) | Listings slice, search, seed | — (don't disrupt in-progress work) |
| **2** | Auth, saved properties, enquiries | + Affordability calculator · + Saved searches with WhatsApp/email alerts · + Direct lister–seeker messaging |
| **3** | Media, moderation, PWA | + Map-first search with draw-to-search · + Verified listing badge system · + Rich photo/video galleries · + Price history chart · + Mobile PWA + offline shell |
| **4** (pilot) | Seed inventory, accessibility, SEO | + Neighbourhood intelligence pages · + AI natural language search · + Lister analytics dashboard · + Kiswahili localisation |
| **5** (growth) | *(new milestone)* | + Mortgage pre-qualification flow · + Developer project pages · + Market trend reports |

---

## Design principles to adopt now (apply from Milestone 1 UI onwards)

These cost nothing to implement but separate modern platforms from classifieds sites:

1. **Full-bleed hero photo on listing cards** — not a thumbnail, a large cinematic image
2. **Price in KES always, not USD** — with `Intl.NumberFormat('en-KE')` already in the codebase
3. **Sticky filter bar** — filters stay visible as the user scrolls results
4. **Skeleton loaders, not spinners** — perceived performance is faster with skeleton screens
5. **Empty state illustrations** — when no results, show a friendly illustration with suggested actions
6. **Dark / light mode toggle** — standard expectation in 2026
7. **Share button on listing detail** — native Web Share API, falls back to copy-link; enables WhatsApp sharing
8. **"Listed X days ago" on every card** — transparency builds trust

---

*Last updated: December 2026. Sources: [placester.com 2026 design trends](https://placester.com/real-estate-marketing-academy/10-real-estate-website-design-trends-in-2026), [vprop.ai virtual tours guide](https://vprop.ai/blog/virtual-tours-real-estate), [luxurypresence.com interactive elements](https://www.luxurypresence.com/blogs/interactive-elements-to-boost-engagement/), [haofinder.com Kenya landscape](https://www.haofinder.com/blog/9-top-property-listing-websites-in-kenya), [buyrentkenya.com AI search](https://www.buyrentkenya.com/discover/how-ai-is-quietly-changing-property-search-in-kenya), Cytonn Kenya Real Estate Outlook 2026, Knight Frank Kenya H1 2026.*
