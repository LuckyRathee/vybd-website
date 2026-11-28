# 06 · Data model

**Status: Proposed.** PostgreSQL. Field lists are the minimum for the first release.

## Conventions

- Money is stored as an integer number of paise (`₹1 = 100`). No decimals.
- All prices include GST.
- Every table has `id` (UUID), `created_at`, `updated_at`.
- Nothing is hard-deleted from orders or payments. Products are archived, not deleted.

## Catalogue

### `designs`

One row per design. This is the product page the customer sees.

| Field | Type | Notes |
|---|---|---|
| `slug` | text, unique | URL part, e.g. `phoenix-rise` |
| `name` | text | |
| `tagline` | text | |
| `description` | text | |
| `garment_type` | enum `zipper` / `pullover` | Drives the category pages |
| `print_method` | enum `dtf` / `embroidery` / `mixed` | |
| `version_a_label`, `version_b_label` | text | Names of the two artwork versions |
| `price` | integer (paise) | Price of one hoodie |
| `status` | enum `draft` / `live` / `archived` | Only `live` appears on the store |
| `sort_order` | integer | Order on homepage and shop |

### `design_colours`

Only used if a design is sold in more than one garment colour (Open). With one colour per design, each design has exactly one row.

| Field | Type |
|---|---|
| `design_id` | FK |
| `name` | text (Black, Charcoal, Off-white) |
| `hex` | text |

### `variants`

One row per sellable hoodie. This is where stock lives.

| Field | Type | Notes |
|---|---|---|
| `design_id` | FK | |
| `colour_id` | FK | |
| `version` | enum `a` / `b` | |
| `size` | enum `S` / `M` / `L` / `XL` / `XXL` | |
| `sku` | text, unique | |
| `stock` | integer, ≥ 0 | |
| `reserved` | integer, ≥ 0 | Held by unpaid orders |

Unique on (`design_id`, `colour_id`, `version`, `size`). Available to sell = `stock − reserved`.

### `design_images`

| Field | Type | Notes |
|---|---|---|
| `design_id` | FK | |
| `colour_id` | FK, nullable | |
| `version` | enum `a` / `b`, nullable | Null for images shared by both versions |
| `slot` | enum `front` / `back` / `on_model` / `detail` / `connector` / `side_by_side` | |
| `url` | text | |
| `alt` | text | Required |
| `sort_order` | integer | |

## Orders

### `orders`

| Field | Type | Notes |
|---|---|---|
| `number` | text, unique | Human-readable, e.g. `VYBD-10001` |
| `status` | enum | See states in [07-payments-and-checkout.md](07-payments-and-checkout.md) |
| `customer_name`, `phone`, `email` | text | |
| `ship_name`, `ship_phone`, `ship_line1`, `ship_line2`, `ship_city`, `ship_state`, `ship_pincode` | text | |
| `subtotal`, `discount`, `shipping_fee`, `total` | integer (paise) | |
| `coupon_code` | text, nullable | |
| `courier`, `tracking_number` | text, nullable | |
| `expires_at` | timestamp | For unpaid orders |
| `paid_at`, `packed_at`, `shipped_at`, `delivered_at`, `cancelled_at` | timestamp, nullable | |

### `order_lines`

One row per hoodie variant in the order.

| Field | Type | Notes |
|---|---|---|
| `order_id` | FK | |
| `variant_id` | FK | |
| `quantity` | integer, ≥ 1 | |
| `unit_price` | integer (paise) | Copied at time of order |
| `design_name`, `version_label`, `size`, `colour_name`, `sku` | text | Copied at time of order |

Copying names, prices and SKUs means an old order still reads correctly after a product is edited.

### `payments`

| Field | Type | Notes |
|---|---|---|
| `order_id` | FK | |
| `gateway` | text | |
| `gateway_order_id`, `gateway_payment_id` | text | |
| `amount` | integer (paise) | |
| `status` | enum `created` / `captured` / `failed` / `refunded` / `partially_refunded` | |
| `method` | text, nullable | upi, card, netbanking, wallet |
| `raw_event` | JSON | Last gateway event, for audit |

### `webhook_events`

| Field | Type | Notes |
|---|---|---|
| `gateway_event_id` | text, unique | Stops the same event being processed twice |
| `type` | text | |
| `payload` | JSON | |
| `processed_at` | timestamp, nullable | |

## Other

### `coupons`

`code` (unique), `kind` (`percent` / `flat`), `value`, `min_order`, `starts_at`, `ends_at`, `max_uses`, `used_count`, `active`.

### `admin_users`

`email` (unique), `name`, `role` (`owner` / `staff`), `active`. Passwords are held by the auth provider, not in this table.

### `site_settings`

Single row: announcement text, shipping fee, free-shipping threshold, support email, support WhatsApp number, social links.

### `support_messages`

`name`, `contact`, `order_number` (nullable), `message`, `status` (`new` / `answered`).

### `exchanges` (later phase)

`order_line_id`, `new_variant_id`, `reason`, `status`, timestamps.

## Stock rules

1. **Reserve** when an unpaid order is created: `reserved += quantity` for each line, in one transaction that fails if `stock − reserved < quantity` for any of them.
2. **Commit** when payment is captured: `stock −= quantity` and `reserved −= quantity`.
3. **Release** when an unpaid order expires or the payment fails for good: `reserved −= quantity`.
4. An order is reserved, committed or released as a whole. Never part of it.
