# 09 · Tech architecture

**Status:** the custom build is Decided. The specific tools below are Proposed.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) with TypeScript | Storefront and admin in one codebase; server-rendered pages load fast on phones and index well |
| Styling | Tailwind CSS with design tokens | The palette and component rules in [04-design-direction.md](04-design-direction.md) become shared tokens |
| Database | PostgreSQL (managed, via Supabase) | Transactions for stock reservation; managed backups |
| Image storage | Supabase Storage | Product images uploaded from the admin |
| Admin auth | Supabase Auth, email and password | Passwords never stored in the app's own tables |
| Payments | Razorpay hosted checkout (decided) | See [07-payments-and-checkout.md](07-payments-and-checkout.md) |
| Email | A transactional email service (Resend proposed) | Order and shipping emails |
| Hosting | Vercel | Preview link per change, simple custom domain setup |

## Project structure

```
/app
  /(store)            public pages
    page.tsx          homepage
    shop/             shop all, zipper, pullover
    product/[slug]/
    size-guide/  about/  contact/  track/
    policies/
    bag/  checkout/  order/[number]/
  /admin              dashboard pages, protected
  /api
    checkout/         create order, verify payment
    webhooks/payment/ gateway webhook
/components           shared UI pieces
/lib
  db/                 queries and transactions
  payments/           gateway client, signature checks
  stock/              reserve, commit, release
  email/              templates and sending
/public               static assets, fonts
/docs                 these documents
```

## Database setup

The schema lives in `supabase/migrations/`, the starting catalogue in `supabase/seed.sql`.

1. Open the Supabase dashboard, then **SQL Editor → New query**.
2. Run each file in `supabase/migrations/` once, in name order: paste its contents into a new query and click **Run**.
3. Paste the contents of `supabase/seed.sql` and run it. It is safe to run again.
4. Check **Table Editor**: the tables are listed, `designs` has four drafts, and every table shows RLS enabled.

Access rules built into the schema:

- The publishable key (used in browsers) can read only live designs, their colours and images, and site settings.
- Stock, orders, payments, coupons, support messages and admin users have no public access. The server reaches them with the secret key.
- Stock is reserved, committed and released by database functions that only the secret key can call.
- A design cannot be set live without a price and a garment type.

### Product photos

Photos live in the public Supabase Storage bucket `product-images` (created by `supabase/migrations/20261128000200_product_images_bucket.sql`).

- Anyone can view a photo by its URL; only the server can upload, change or delete files.
- 5 MB per file; JPG, PNG or WebP, checked by file content, not just the name.
- `next.config.ts` allows `next/image` to optimise images from this bucket only.

## Environments

| Environment | Database | Gateway keys | Purpose |
|---|---|---|---|
| Local | Development project | Test | Building |
| Preview | Development project | Test | Reviewing a change on a shareable link |
| Production | Production project | Live | The public store |

Test and live keys are never mixed. Production gets live keys only after the payment test plan passes.

## Configuration

Secrets live in environment variables, never in the repository. A `.env.example` file lists the names without values:

- Database URL and service key
- Gateway key ID, key secret, webhook secret
- Email service key and sender address
- Site URL

## Security

- Card and UPI details are handled only by the gateway.
- Prices, totals, discounts and stock are calculated and checked on the server.
- Webhooks are verified by signature and de-duplicated.
- Admin pages and admin actions check the session and role on the server for every request.
- Database access rules deny public reads of orders, payments and customer details.
- Order tracking needs both the order number and the phone number, and is rate-limited.
- Forms are validated on the server and rate-limited.
- Customer data collected is limited to what delivery and support need.

## Performance targets

- Largest image on a product page visible within 2.5 seconds on a mid-range phone on 4G.
- Images served in modern formats at the size the screen needs.
- Fonts self-hosted, two families only.
- No layout jump while images or fonts load.

## Search and sharing

- Each design has its own title, description and share image, so a link pasted into a chat shows the hoodie.
- Product pages carry structured product data (name, image, price, availability).
- Sitemap and robots file generated; `/admin` excluded.

## Analytics

- **Proposed:** a privacy-friendly page analytics tool plus purchase events (view product, add to bag, begin checkout, purchase).
- Ad platform pixels are added only when the owner asks, with the consent handling they require.

## Quality checks before each release

- Type checks and lint pass.
- Automated tests for stock reserve/commit/release and for payment signature verification.
- The payment test plan in file 07, run by hand.
- Pages checked at phone width and desktop width.
