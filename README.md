# VYBD

**Heavyweight hoodies. 350 GSM.**

The online store for VYBD: a custom-built storefront, checkout and admin dashboard for a premium hoodie brand selling in India.

> **Status: in development.** Built: home, shop, zipper and pullover pages, product pages with version and size pickers, the bag, the checkout form, size guide, about, contact, policy pages and order tracking. Admin dashboard at `/admin` (sign-in, new designs, prices, stock, photos, publishing, settings). The shop reads live designs from Supabase. Still to come: your prices and photos in the admin, and live Razorpay payments. Anything undecided shows on the site as a "to be confirmed" marker.

## The product

- 350 GSM, premium relaxed oversized fit
- Seven launch designs in black, off-white, maroon, navy, and a black, pink and cream colourway
- Large illustrated artwork, printed by DTF or embroidered as the design needs
- Zipper and pullover styles, sizes S to XXL
- Some designs come in two artwork versions that line up when worn side by side

## What is being built

**Storefront**

- Homepage, shop, zipper and pullover categories, one product page per design
- Version and size pickers with live stock
- Bag, guest checkout, order confirmation and order tracking
- Size guide, about, contact and policy pages

**Payments**

- UPI, cards, netbanking and wallets through a hosted gateway checkout
- Orders are marked paid only on a verified payment
- Stock is reserved while a payment is in progress and released if it fails or expires

**Admin dashboard**

- Designs, images, prices and a stock grid per version and size
- Order pipeline from paid to delivered, with pack lists and packing slips
- Coupons, support inbox and store settings
- Owner and staff roles

## Design

Bold, sticker-like and phone-first: chunky headlines, thick outlines, hard shadows, and product photos on black panels.

| Role | Colour | Hex |
|---|---|---|
| Page background | Off-white | `#F3EEE4` |
| Ink and dark panels | Near-black | `#0E0E0E` |
| Mid surface | Charcoal | `#2B2B2E` |
| Primary accent | Deep red | `#C4161C` |
| Small accents | Violet, blue | `#A784FF`, `#5C7CFA` |

Type: Archivo Black for headlines, Permanent Marker for accent words and hand notes, Anton for the VYBD wordmark, Instrument Serif italic for ticker accents, Space Mono for labels and Space Grotesk for body text.

## Planned stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript |
| Styling | Tailwind CSS |
| Database and storage | PostgreSQL via Supabase (project created) |
| Payments | Razorpay (confirmed) |
| Hosting | Vercel |

Razorpay is confirmed; the rest of the stack is a working proposal tracked in the decisions log.

## Documentation

Everything about the project lives in [`docs/`](docs/README.md).

| Doc | Covers |
|---|---|
| [Project brief](docs/01-project-brief.md) | Brand, positioning, audience, scope |
| [Products](docs/02-products.md) | Designs, versions, garment specification, sizes |
| [Sitemap and pages](docs/03-sitemap-and-pages.md) | Every page and its sections |
| [Design direction](docs/04-design-direction.md) | Look, palette, type, components, voice |
| [Customer flows](docs/05-customer-flows.md) | Buying, payment failure, tracking, exchanges |
| [Data model](docs/06-data-model.md) | Tables, fields, stock rules |
| [Payments and checkout](docs/07-payments-and-checkout.md) | Gateway flow, order states, test plan |
| [Admin dashboard](docs/08-admin-dashboard.md) | Modules, roles, screens |
| [Tech architecture](docs/09-tech-architecture.md) | Stack, structure, security, performance |
| [Policies and support](docs/10-policies-and-support.md) | Shipping, returns, refunds, terms, privacy |
| [Launch plan](docs/11-launch-plan.md) | Four-day sprint, launch checklist, later phases |
| [Decisions and open questions](docs/12-decisions-and-open-questions.md) | What is decided, proposed and still open |

## Roadmap

| Stage | Contents |
|---|---|
| **Sprint day 1** | Foundation, design system, catalogue *(storefront done; admin product management waits on the database)* |
| **Sprint day 2** | Bag, checkout, payments in test mode, confirmation email |
| **Sprint day 3** | Admin orders and stock, tracking, content and policy pages |
| **Sprint day 4** | Polish, full payment test plan, launch |
| **After launch** | Exchanges and refunds in the admin, courier integration, invoices, reports |

## Getting started

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Settings go in `.env.local` (never committed). Copy `.env.example` and fill in the Supabase and Razorpay values. Database setup steps are in [docs/09](docs/09-tech-architecture.md#database-setup).

| Script | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Lint the code |
| `npm run typecheck` | Generate route types and type-check |

## Repository layout

```
docs/               project documentation
src/
  app/(store)/      shop routes: home, shop, product, bag, checkout, help and policy pages
  app/admin/        admin dashboard
  components/       UI pieces: header, footer, product card, pickers, type accents
  data/designs.ts   seed catalogue, replaced by the database later
  lib/              catalogue access, bag, address checks, types, formatting
supabase/
  migrations/       database schema
  seed.sql          starting catalogue
```

---

© VYBD. All rights reserved.
