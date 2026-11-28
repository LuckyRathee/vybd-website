# 05 · Customer flows

## 1. Buying a hoodie

1. Customer lands on the homepage or a product link from social media.
2. Opens a design's product page.
3. Picks a version, then a size. Out-of-stock sizes cannot be picked.
4. Taps **Add to bag**. The bag drawer opens showing the hoodie.
5. Optional: adds a coupon code.
6. Taps **Checkout**, enters name, phone, email, address and PIN code.
7. Taps **Pay**. The gateway's payment sheet opens. Customer pays by UPI, card, netbanking or wallet.
8. On success, the order confirmation page shows the order number. A confirmation email is sent.

**Rules**

- The add button stays disabled until a size is chosen.
- Stock is checked again when the order is created, not only when the item was added to the bag.
- The bag is kept on the device, so it survives a page reload without an account.

## 2. Adding the matching piece (optional)

1. Under the description, a box shows the other version of the design with its own size picker.
2. Customer picks a size for it, then either:
   - taps **Add** to put only that version in the bag, or
   - taps **Add both** (once a size is picked for each version) to put both in the bag in one step, each in its own size.
3. Each hoodie is its own bag line at the normal price.

Nothing else in the flow changes. The customer is never asked to buy both.

## 3. Payment fails or is abandoned

1. Customer closes the payment sheet, or the payment is declined.
2. The site returns to checkout with the details still filled in and a clear message.
3. Customer can retry without re-entering anything.
4. If they leave, the unpaid order expires and its reserved stock is released. See [07-payments-and-checkout.md](07-payments-and-checkout.md).

## 4. Tracking an order

1. Customer opens **Track my order** from the footer, the confirmation page or the email.
2. Enters the order number and the phone number used at checkout.
3. Sees the current status: Paid, Packed, Shipped (with courier and tracking number) or Delivered.

## 5. Size exchange

**Proposed.** Terms depend on the return policy, which is Open.

1. Customer contacts support with the order number and the size wanted.
2. Admin checks stock for the new size in the same design and version and records the exchange against the order.
3. Customer sends the hoodie back. The replacement is shipped under the policy's terms.
4. Stock: the returned size goes back in after inspection; the new size is reserved when the exchange is approved.

## 6. Support request

1. Customer submits the contact form or writes on WhatsApp.
2. Form submissions arrive at the support email and appear in the admin.
3. If an order number is given, the admin view links straight to that order.
