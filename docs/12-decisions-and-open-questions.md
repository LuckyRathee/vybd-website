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
| D7 | Garment colours per design, from the product list: black, charcoal, off-white, cream, pink, maroon, navy (superseded the earlier black/charcoal/off-white-only list on 2026-12-03) | 2026-12-03 |
| D8 | Printing: DTF or embroidery as appropriate | 2026-11-28 |
| D9 | Connector: detachable, at elbow level | 2026-11-28 |
| D10 | Zip styles use a premium metal or quality branded zipper | 2026-11-28 |
| D11 | Sizes: S, M, L, XL, XXL | 2026-11-28 |
| D12 | Site includes: homepage, shop all, zipper hoodies, pullover hoodies, product detail pages, size guide, about VYBD, shipping/return/refund policies, contact and support, checkout and payment testing | 2026-11-28 |
| D13 | Admin dashboard to manage products and track orders | 2026-11-28 |
| D14 | The selling unit is a single hoodie. Paired designs (Phoenix Rise, Floral Twin, Heartlink) come in two artwork versions; the others are single hoodies. A design can come in several colours (Graffiti Play: black, pink, cream) | 2026-12-03 |
| D15 | The link between the two versions of a design stays a subtle detail, never the headline | 2026-11-28 |
| D16 | Payment gateway is Razorpay | 2026-11-28 |
| D17 | Database, file storage and admin login on Supabase (project created) | 2026-11-28 |
| D18 | Launch range: Phoenix Rise, Floral Twin, Heartlink, Butterfly (paired: blue = A, violet = B); Lunar Butterfly, VYBD Varsity, Graffiti Play (single) | 2026-12-03 |
| D19 | Starting stock: 10 per size for every version and colour | 2026-12-03 |
| D20 | Home page hero is a clothing rack: hover or tap pulls a hoodie forward; uses transparent rack cut-out photos, drawings until uploaded | 2026-12-03 |
| D21 | Prices: ₹2,499 per hoodie; ₹4,499 for Version A + Version B of the same design bought together | 2026-12-03 |
| D22 | Each product page takes its colours from its own photos (frosted-glass look); the home hero mixes every design's colours. Colours are read automatically when a front or cut-out photo is uploaded and can be adjusted in the admin | 2026-12-04 |
| D23 | Guest checkout stays the default. Optional customer accounts (email code sign-in, no passwords) follow the Razorpay checkout: my orders, saved addresses, guest orders linked by email. Needs a proper email service and Supabase sign-ups switched on; the admin stays gated by `admin_users` | 2026-12-08 |

## Proposed (working assumptions, not yet confirmed)

| # | Proposal | Affects |
|---|---|---|
| P1 | Extra pages: bag, order confirmation, track my order, terms, privacy | 03 |
| P3 | No cash on delivery at launch | 07 |
| P5 | Next.js and Vercel hosting | 09 |
| P6 | Unpaid orders expire after 20 minutes | 07 |
| P7 | First-release refunds are issued in the gateway dashboard and recorded in the admin | 07, 08 |
| P9 | Gift note and deliver-to-another-address are left out of the first release | 03, 05 |

## Open

| # | Question | Blocks |
|---|---|---|
| Q1 | Which wordmark is the logo? The references show more than one. A vector file is needed. | Header, emails, share images |
| Q2 | Are the reference images final product photos or concepts? Every one shows two hoodies together, mostly on two models. A product-first site needs a lead image of one hoodie per version. | Product pages, homepage |
| Q3 | Design names and taglines: "Heartlink / Connected Hearts", "Phoenix Rise / Reborn Together", "Floral Twin / Two Blooms • One Branch" are couple-themed. Do they stay, or are they reworded to fit D5? | Catalogue, all copy |
| Q4 | Heartlink garment type (pullover or zipper), and confirm maroon | Catalogue |
| Q5 | Exact colour shades (hex values are estimates from photos) | Swatches, drawings |
| Q6 | Lunar Butterfly garment type: set to pullover from the photo; it was zipper in the admin before | Catalogue |
| Q7 | Prices for every design except Phoenix Rise | Going live |
| Q8 | Garment type (zipper or pullover) and print method for each design | Category pages, spec strip |
| Q9 | What to call the two versions of each design (for example "Left" and "Right") | Product page |
| Q10 | Connector: does it come with every hoodie? How does it attach, and what does a buyer of one hoodie do with it? | Product copy, FAQ |
| Q11 | Is the 80/20 cotton-polyester blend final? It was given as a target. | Spec strip |
| Q12 | Price per hoodie for each design | Catalogue, checkout |
| Q13 | Rack cut-out photos (transparent PNG on a hanger) for each version and colour | Home page rack |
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
| 2026-12-18 | Shiprocket: with the API login set on the server (`scripts/set-shiprocket-keys.sh`) and a pickup location in Settings, marking an order packed books each parcel with Shiprocket (order, courier and AWB, pickup, label). Steps are saved as they finish; a failed booking flags the order and "Finish Shiprocket booking" carries on. Shiprocket's tracking webhook (`/api/courier/updates`, token in `SHIPROCKET_WEBHOOK_TOKEN`) moves orders to shipped on pickup and delivered on delivery, posts the main steps for the shopper and flags returns (RTO). Hand-entered tracking still works. Migration `20261220000000_shiprocket.sql`. |
| 2026-12-18 | Audit batch 2: stock form saves only edited sizes against the stock it showed, in one step (`apply_stock_edits`); coupon limits checked when an order is placed, counting other shoppers' unpaid checkouts (trigger `orders_check_coupon`); unmatched payment notices are retried for an hour; a failed saved-bag read keeps the device bag and merges later; checkout needs the webhook secret. Migration `20261219000000_stock_edits_and_coupon_limits.sql` (self-testing). |
| 2026-12-18 | Audit batch 1, part B: new order state `payment_review` (paid after the hold expired and a size sold out since); admin can keep it once stock is added or record a refund. `mark_order_paid` locks order then payment, never overwrites a refund and flags a second payment; refunds are checked with Razorpay and recorded in one step (`record_refund`). Migration `20261218000000_payment_review.sql` (self-testing). |
| 2026-12-18 | Audit batch 1, part A: a server timer frees unpaid checkout holds every minute (`deploy/vybd-expire-orders.*`, route `/api/internal/expire-orders`, blocked in nginx); checkout stops instead of charging no shipping when settings can't be read; one 40-item limit for bag and checkout with a clear message; payment confirmation can no longer freeze checkout and the order page refreshes itself while confirming; admin status changes report conflicts. |
| 2026-12-10 | Policies (shipping, returns, exchanges, refunds, terms) are written in Admin → Content; a page shows its placeholder until text is saved. New Exchanges page. Contact page now shows the support email, WhatsApp and hours from Settings. |
| 2026-12-10 | Content and SEO: Admin → Content edits the About page and blog posts (Markdown, drafts, publish, cover photo, Google description). Blog at `/blog` with article structured data and share previews. Added `/sitemap.xml`, `/robots.txt` and `/llms.txt`. Migration `20261213000100_content.sql`. |
| 2026-12-10 | Offer price: optional original price per design, shown crossed out with % off; customers are charged the selling price. Migration `20261213000000_compare_at_price.sql`. |
| 2026-12-10 | Live payments switched on with Razorpay live keys (set on the server with `scripts/set-razorpay-keys.sh`); ₹1 live test order paid and webhook received. |
| 2026-12-09 | Two addresses in one order: with two or more items in the bag, checkout can send some items to a second address (one payment, two parcels). Each parcel pays the shipping fee unless the whole order ships free. Staff add separate tracking for parcel 2; customers see both parcels. Migration `20261212000000_second_address.sql`. |
| 2026-12-09 | Coupons: the owner creates, pauses and deletes codes at `/admin/coupons` (percent or flat, minimum order, usage limit, dates). Checkout has a code box; the code comes off after the pair price, shipping isn't discounted, and a use counts once the order is paid. Migration `20261211000100_coupon_usage.sql`. |
| 2026-12-09 | Sizes per design: each design's admin page picks which of XS to 5XL it is sold in. Turning a size off hides it from the shop and keeps its stock row. Migration `20261211000000_design_sizes.sql`. |
| 2026-12-09 | Order tracking: staff record the courier, tracking number, link and expected date, and post updates; customers see them at `/track` (order number + mobile) and on the order page. Migration `20261210000000_shipment_tracking.sql`. New logo mark used for all site icons and the payment sheet. |
| 2026-12-09 | Account details and saved bag: Create account asks for name and mobile, then `/account/details` asks for the delivery address before anything else. Checkout fills from these. The bag is saved to the account (`customer_bags`), follows the shopper to any device, takes in anything picked as a guest at sign-in, and leaves the device at sign-out. Migration `20261209000000_customer_accounts.sql`. |
| 2026-12-09 | Sign-in page at `/sign-in`: email + password (sign up, forgot password) and email code. Google sign-in left out by the owner. Needs `{{ .Token }}` in the Reset Password template. |
| 2026-12-09 | Optional shopper accounts built (D23): sign in at `/account` with an emailed code, see every order placed with that email (guest ones too), checkout fills in from the last order. Supabase email templates must include `{{ .Token }}`. |
| 2026-12-08 | Razorpay checkout built (test mode): server-priced orders with stock reserved in one step, branded payment sheet, signature and webhook verification, 20-minute expiry, private confirmation link, admin order page (pack, ship, cancel, refund). Needs migration `20261208000000_checkout.sql`. Shipping is free while the admin fee is empty. Order emails and coupons still to come. |
| 2026-12-08 | Optional customer accounts decided (D23, replaces P2), to be built right after the Razorpay checkout. |
| 2026-12-04 | Per-product themes added (D22): colours read from product photos, themed product pages that change with the version, a hero that mixes every design and follows the rack, and colour controls on admin photos. Needs migration `20261204000000_image_palettes.sql`. |
| 2026-12-03 | Launch line-up set by the owner: exactly five pair designs live (Phoenix Rise, Floral Twin, Butterfly, VYBD Varsity, Graffiti Play), ₹2,499 per hoodie and ₹4,499 for Version A + B together. VYBD Varsity and Graffiti Play (Cream / Black) became pairs; Graffiti's pink and separate cream colour were removed. Heartlink and Lunar Butterfly stay offline. Hanger cut-outs double as main photos. |
| 2026-12-03 | Butterfly pair (blue/violet) brought back as its own paired design, 10 per size. Rack cut-outs uploaded for Butterfly and Floral Twin. |
| 2026-12-03 | Final product list applied: Lunar Butterfly replaces Butterfly (single), VYBD Varsity and Graffiti Play added (single; Graffiti in three colours), Heartlink set to maroon, 10 stock per size everywhere. Designs can now be single or paired and come in several colours. Clothing rack added to the home page. |
| 2026-11-28 | Docs created around a pair model: a design sold as two hoodies with a size each. |
| 2026-11-28 | Photo uploads and the New design form added to the admin; a design now needs a front photo for each version to go live. |
| 2026-11-28 | Admin dashboard first release built; the shop now reads live designs from the database. |
| 2026-11-28 | Supabase project created; database schema and seed written (D17). |
| 2026-11-28 | Razorpay confirmed as the payment gateway (D16). |
| 2026-11-28 | Positioning changed to product-first (D5). Selling unit changed from a pair to a single hoodie (D14). The pair model, pair pricing, two-size picker, gift note and second address were removed from the first release. Palette revision approved (D4). |
