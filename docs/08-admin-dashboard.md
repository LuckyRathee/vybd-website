# 08 · Admin dashboard

Lives at `/admin`, behind login. Not linked from the public site and excluded from search engines.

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
