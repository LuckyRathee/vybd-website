# 08 · Admin dashboard

Lives at `/admin`, behind login. Not linked from the public site and excluded from search engines.

## Getting access

The admin lives at `/admin`. Signing in needs two things: a Supabase Auth account, and a row in `admin_users` that marks it as staff. A login without that row is refused.

**First owner account**

1. Supabase dashboard → **Authentication → Users → Add user → Create new user**. Enter the owner's email and a strong password, and tick **Auto confirm user**.
2. **SQL Editor → New query**, replace the email, and run:

   ```sql
   insert into public.admin_users (id, email, name, role)
   select id, email, 'Owner', 'owner'
   from auth.users
   where email = 'owner@example.com';
   ```

3. Sign in at `/admin/login`.

Staff accounts are added the same way with `'staff'` as the role. To remove access, set `active` to false in `admin_users`.

**Public sign-ups stay on** for optional shopper accounts (docs/12, D23). That is safe for the admin: a login without an active `admin_users` row is refused, and shoppers sign in with an email code, never a password. Staff accounts are still created from the dashboard.

## What is built (first release)

| Screen | Status |
|---|---|
| Sign in / sign out | Built |
| Overview: live designs, orders to pack and ship, low stock | Built |
| Designs list | Built |
| Design editor: details, price, version labels, print method, garment type | Built |
| Stock grid per version and size, with a log of every change | Built |
| Publish / take offline / archive, with a pre-flight checklist (price, garment type, stock rows, front photo for each version) | Built |
| Photos: upload, describe, reorder, delete, per slot and version | Built |
| New design form | Built |
| Orders list | Built, read-only; state actions come with live payments |
| Settings: announcement, shipping fee, free-shipping threshold, support contact | Built (owner only) |
| Coupons, support inbox | Not built yet |

## Roles

| Role | Can do |
|---|---|
| Owner | Everything, including settings, coupons, staff accounts and marking refunds |
| Staff | View and update orders, edit stock, answer support messages |

## First release

### Overview

- Tiles: revenue today, revenue last 7 days, orders awaiting packing, orders awaiting shipping.
- Low-stock list: variants at or below a threshold.
- Latest ten orders.

### Designs (products)

- List with status (draft, live, archived), garment type and price.
- Create and edit: name, slug, tagline, description, garment type, print method, version labels, price, sort order.
- Image upload into the fixed slots (front and back per version, on-model, detail, connector, side by side), with alt text required.
- Publishing is blocked until the design has a price, a front image for each version and stock rows.

### Stock

- A grid per design: versions down, sizes across, one editable number per cell.
- Shows stock, reserved and available.
- Every change is logged with who and when.

### Orders

- List with filters by state and search by order number, phone or name.
- Order detail:
  - **Pack list:** one row per hoodie with design, version, size, SKU and quantity.
  - Customer and shipping address.
  - Payment status, method, gateway reference.
  - Timeline of state changes.
- Actions: mark packed, mark shipped (courier and tracking number required), mark delivered, cancel, mark refunded (owner only, gateway reference required).
- Printable packing slip.

### Coupons

- Create, pause and end codes: percent or flat, minimum order, date range, usage limit.
- Usage count per code.

### Support messages

- Inbox of contact-form submissions, with link to the order when a number was given.
- Mark as answered.

### Settings (owner)

- Announcement strip text.
- Shipping fee and free-shipping threshold.
- Support email, WhatsApp number, social links.
- Staff accounts: invite, deactivate.

## Later phases

| Module | What it adds |
|---|---|
| Exchanges and returns | Record a size exchange, track the returned garment, adjust stock |
| Gift options | Gift note on the packing slip, delivery to a second address |
| Refunds | Issue refunds from the order screen through the gateway |
| Courier integration | Create shipments and labels, pull tracking updates automatically |
| GST invoices | Generate and email an invoice per order |
| Customers | Order history per phone or email, repeat-buyer view |
| Abandoned checkouts | List of expired unpaid orders with contact details |
| Homepage editor | Reorder design sections, edit hero copy without a code change |
| Reports | Sales by design, by size, by day; export to spreadsheet |

## Rules

- All admin actions run on the server and re-check the user's role.
- State changes follow the order of states in [07-payments-and-checkout.md](07-payments-and-checkout.md). An order cannot jump from paid to delivered.
- Editing a design never changes past orders, because orders keep their own copy of names, prices and SKUs.
