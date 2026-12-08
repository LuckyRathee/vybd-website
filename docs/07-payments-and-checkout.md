# 07 · Payments and checkout

## Gateway

- **Decided:** an Indian payment gateway with UPI, cards, netbanking and wallets.
- **Decided:** Razorpay.
- The gateway's own hosted payment sheet is used. Card numbers, UPI IDs and bank details never pass through or get stored on VYBD's server.
- Fees are whatever the gateway quotes at sign-up. They are not recorded here.

## Merchant account prerequisites

Approval takes time and is outside the build, so it starts on day one.

- Business and bank documents, as the gateway asks.
- Live policy pages on the site's domain: shipping, returns, refunds, terms, privacy, contact.
- A working site the gateway's reviewer can open.

Until approval, everything runs on the gateway's test keys.

## Checkout flow

1. Customer submits the checkout form.
2. **Server** validates the bag against current prices and stock, applies any coupon, calculates the total.
3. **Server** creates the order as `pending_payment`, reserves stock, sets an expiry time, and creates a matching order at the gateway for the exact amount.
4. **Browser** opens the gateway payment sheet with that gateway order.
5. Customer pays.
6. **Browser** receives the result and sends it to the server, which verifies the gateway's signature. A valid signature moves the customer to the confirmation page.
7. **Gateway webhook** tells the server the payment was captured. This is the source of truth: it marks the order `paid`, commits stock and sends the confirmation email.

Steps 6 and 7 can arrive in either order. Whichever comes first marks the order paid; the second finds it already paid and does nothing.

## Rules

- The amount is always calculated on the server. Amounts sent from the browser are ignored.
- An order is `paid` only after a verified signature or a verified webhook. Never on the browser's word alone.
- Webhook requests are verified with the webhook secret and de-duplicated by event ID.
- Unpaid orders expire (proposed: 20 minutes) and release their stock.
- A payment that arrives for an expired order is flagged in the admin for a decision: fulfil if stock allows, otherwise refund.

## Order states

```
pending_payment ──► paid ──► packed ──► shipped ──► delivered
       │              │
       ▼              ▼
    expired       cancelled ──► refunded
```

| State | Meaning | Set by |
|---|---|---|
| `pending_payment` | Created, stock reserved, not paid | System |
| `expired` | Not paid in time, stock released | System |
| `paid` | Payment captured, stock committed | System (webhook or verified result) |
| `packed` | Picked and packed | Admin |
| `shipped` | Handed to courier, tracking number saved | Admin |
| `delivered` | Confirmed delivered | Admin |
| `cancelled` | Stopped before shipping | Admin |
| `refunded` | Money returned | Admin, after refunding at the gateway |

## Cash on delivery

**Proposed:** not at launch. It adds refused deliveries and return shipping costs. Revisit after the first weeks of orders.

## Shipping charge

Set in the admin: a flat fee and an optional free-shipping threshold. **Open:** the actual amounts.

## Refunds

- First release: the refund is issued in the gateway's dashboard, then the order is marked `refunded` in the admin with the gateway refund reference.
- Later: refund from the admin directly through the gateway API.

## Emails

| Trigger | Email |
|---|---|
| Order becomes `paid` | Order confirmation with items, versions, sizes, address, total |
| Order becomes `shipped` | Shipping update with courier and tracking number |

## Setup

- Hosting env vars: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Redeploy after changing them; the checkout page reads them at build.
- Razorpay dashboard → Webhooks → add `https://<domain>/api/razorpay/webhook`, events `payment.captured` and `order.paid`, with the same secret as `RAZORPAY_WEBHOOK_SECRET`.
- Until the keys are set, checkout shows "Payments are not switched on yet" and sends nothing.

## Payment test plan

Run in the gateway's test mode before launch, on a phone and a desktop.

| # | Case | Expected result |
|---|---|---|
| 1 | Successful UPI payment | Order `paid`, stock down by the quantity bought, confirmation page and email |
| 2 | Successful card payment | Same as 1 |
| 3 | Payment declined | Back at checkout with details kept; order still `pending_payment`; retry works |
| 4 | Payment sheet closed without paying | Same as 3 |
| 5 | Tab closed right after paying | Webhook alone marks the order `paid` and sends the email |
| 6 | Unpaid order left past expiry | Order `expired`, stock released |
| 7 | Last hoodie in a size, two buyers at once | One order is created; the other is told the size is sold out |
| 8 | Bag total edited in the browser | Server charges the correct amount |
| 9 | Same webhook delivered twice | Processed once; stock changes once |
| 10 | Webhook with a wrong signature | Rejected; order unchanged |
| 11 | Valid coupon | Discount applied on the server and shown in totals |
| 12 | Expired or unknown coupon | Rejected with a clear message |
| 13 | Refund issued at the gateway | Order can be marked `refunded` with the reference |
| 14 | Order with both versions of one design and two of the same hoodie | Each line, quantity and total is correct; stock drops per variant |

After approval: one real low-value payment with live keys, then refund it.
