# 12 · Decisions and open questions

The single place where the state of every decision is recorded. Update this file first, then the doc it affects.

## Decided

| # | Decision | Date |
|---|---|---|
| D1 | Market is India; prices in INR | 2026-11-28 |
| D2 | Fully custom storefront and admin; no hosted shop platform | 2026-11-28 |
| D3 | First release is built in a four-day sprint | 2026-11-28 |
| D4 | Visual direction is Sticker Bomb, with the palette taken from the garments (off-white, ink, charcoal, deep red; violet and blue as small accents), as mocked | 2026-11-28 |
| D5 | Positioning is product-first: the site sells a premium hoodie on its design and quality. It is not a couples store, and copy does not push couples or "two" | 2026-11-28 |
| D6 | Garment: 350 GSM, premium relaxed oversized fit | 2026-11-28 |
| D7 | Garment colours: black, charcoal, off-white | 2026-11-28 |
| D8 | Printing: DTF or embroidery as appropriate | 2026-11-28 |
| D9 | Connector: detachable, at elbow level | 2026-11-28 |
| D10 | Zip styles use a premium metal or quality branded zipper | 2026-11-28 |
| D11 | Sizes: S, M, L, XL, XXL | 2026-11-28 |
| D12 | Site includes: homepage, shop all, zipper hoodies, pullover hoodies, product detail pages, size guide, about VYBD, shipping/return/refund policies, contact and support, checkout and payment testing | 2026-11-28 |
| D13 | Admin dashboard to manage products and track orders | 2026-11-28 |
| D14 | The selling unit is a single hoodie. Each design comes in two artwork versions; the customer picks a version and a size. The matching version is a small optional suggestion, nothing more | 2026-11-28 |
| D15 | The link between the two versions of a design stays a subtle detail, never the headline | 2026-11-28 |
| D16 | Payment gateway is Razorpay | 2026-11-28 |
| D17 | Database, file storage and admin login on Supabase (project created) | 2026-11-28 |

## Proposed (working assumptions, not yet confirmed)

| # | Proposal | Affects |
|---|---|---|
| P1 | Extra pages: bag, order confirmation, track my order, terms, privacy | 03 |
| P2 | Guest checkout only; no customer accounts in the first release | 01, 05 |
| P3 | No cash on delivery at launch | 07 |
| P5 | Next.js and Vercel hosting | 09 |
| P6 | Unpaid orders expire after 20 minutes | 07 |
| P7 | First-release refunds are issued in the gateway dashboard and recorded in the admin | 07, 08 |
| P8 | No set price for buying both versions; each hoodie is priced on its own | 02, 06 |
| P9 | Gift note and deliver-to-another-address are left out of the first release | 03, 05 |

## Open

| # | Question | Blocks |
|---|---|---|
| Q1 | Which wordmark is the logo? The references show more than one. A vector file is needed. | Header, emails, share images |
| Q2 | Are the reference images final product photos or concepts? Every one shows two hoodies together, mostly on two models. A product-first site needs a lead image of one hoodie per version. | Product pages, homepage |
| Q3 | Design names and taglines: "Heartlink / Connected Hearts", "Phoenix Rise / Reborn Together", "Floral Twin / Two Blooms • One Branch" are couple-themed. Do they stay, or are they reworded to fit D5? | Catalogue, all copy |
| Q4 | Heartlink is maroon in the reference; maroon is not in the colour list. Which is right? | Catalogue |
| Q5 | Is each design sold in one garment colour, or can the customer choose? | Product page, stock model |
| Q6 | Full list of launch designs. Is it Heartlink, Phoenix Rise, Floral Twin and the butterfly design, or more? | Catalogue, homepage |
| Q7 | Name and tagline of the butterfly design | Catalogue |
| Q8 | Garment type (zipper or pullover) and print method for each design | Category pages, spec strip |
| Q9 | What to call the two versions of each design (for example "Left" and "Right") | Product page |
| Q10 | Connector: does it come with every hoodie? How does it attach, and what does a buyer of one hoodie do with it? | Product copy, FAQ |
| Q11 | Is the 80/20 cotton-polyester blend final? It was given as a target. | Spec strip |
| Q12 | Price per hoodie for each design | Catalogue, checkout |
| Q13 | Is stock held in hand or made to order? Stock numbers per version and size if in hand. | Stock, delivery promise |
| Q14 | Size chart measurements for S to XXL | Size guide |
| Q15 | Shipping fee, free-shipping threshold, dispatch time, courier | Checkout, shipping policy |
| Q16 | Return window, size exchange rules, who pays return shipping | Return policy, exchange flow |
| Q17 | Cancellation cut-off and refund timeline | Refund policy |
| Q18 | Registered business name and address; GST number if registered | Terms, gateway application |
| Q19 | Support email, WhatsApp number, support hours | Contact page, emails |
| Q20 | Domain name | Production launch |
| Q21 | About VYBD copy: supplied by the owner, or drafted for approval? | About page |

## Change log

| Date | Change |
|---|---|
| 2026-11-28 | Docs created around a pair model: a design sold as two hoodies with a size each. |
| 2026-11-28 | Photo uploads and the New design form added to the admin; a design now needs a front photo for each version to go live. |
| 2026-11-28 | Admin dashboard first release built; the shop now reads live designs from the database. |
| 2026-11-28 | Supabase project created; database schema and seed written (D17). |
| 2026-11-28 | Razorpay confirmed as the payment gateway (D16). |
| 2026-11-28 | Positioning changed to product-first (D5). Selling unit changed from a pair to a single hoodie (D14). The pair model, pair pricing, two-size picker, gift note and second address were removed from the first release. Palette revision approved (D4). |
