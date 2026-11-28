# 11 · Launch plan

## Before the sprint starts

These block the build or the launch. Owners are the brand side unless noted.

| Item | Blocks |
|---|---|
| Final logo file | Header, emails, share images |
| Final design list with names, taglines, garment type, colour | Catalogue |
| Price per hoodie | Catalogue, checkout |
| Product photos in the slots listed in file 02, including a single-hoodie lead image per version | Product pages, homepage |
| Stock numbers per version and size, or confirmation of made to order | Stock, sold-out states |
| Size chart measurements | Size guide |
| Policy terms (file 10) | Policy pages, gateway approval |
| Gateway account application started | Live payments |
| Domain name | Production launch |
| Support email and WhatsApp number | Contact page, emails |

## Four-day sprint

### Day 1 · Foundation and catalogue

- Project set up, hosting connected, preview links working.
- Design tokens and core components (buttons, chips, cards, inputs).
- Database tables for catalogue.
- Admin login, design create/edit, image upload, stock grid.
- Shop all, zipper and pullover pages; product detail page with version and size pickers.

**Done when:** a design created in the admin appears on the shop and its product page on a phone.

### Day 2 · Bag, checkout, payments

- Bag drawer and bag page, coupon field.
- Checkout form with validation.
- Order creation, stock reservation, expiry.
- Gateway in test mode: payment sheet, signature verification, webhook.
- Order confirmation page and confirmation email.

**Done when:** a test payment produces a paid order, reduced stock and an email.

### Day 3 · Admin orders and content pages

- Orders list, order detail with pack list, state actions, packing slip.
- Overview tiles, low-stock list.
- Coupons, settings, support inbox.
- Track my order.
- Homepage sections, size guide, about, contact, all policy pages.

**Done when:** an order can be taken from paid to delivered in the admin and the customer can track it.

### Day 4 · Polish, test, launch

- Motion: card tilt, tickers, gallery cross-fade.
- Real content and images in place.
- Phone and desktop pass on every page; accessibility checks.
- Full payment test plan (file 07).
- Domain connected, search and share previews checked.
- Live keys switched on if the gateway account is approved.

**Done when:** the launch checklist below is fully ticked.

## Launch checklist

- [ ] Every live design has price, images with alt text, and stock.
- [ ] All policy pages published with decided terms.
- [ ] No "to be confirmed" markers left on the site (search the code for `<Pending`).
- [ ] Contact details correct in footer, contact page and emails.
- [ ] Payment test plan passed in test mode.
- [ ] Gateway account approved; live keys set in production only.
- [ ] One real payment made and refunded.
- [ ] Webhook URL registered at the gateway for production.
- [ ] Confirmation and shipping emails arrive and render on a phone.
- [ ] Admin accounts created for owner and staff; test accounts removed.
- [ ] Test orders and test stock cleared from production.
- [ ] Domain live on HTTPS; old preview links not indexed.
- [ ] Share preview checked for homepage and each design.
- [ ] Database backups confirmed.

If the gateway account is not approved by day 4, the site can go live in a "launching soon" state with the catalogue visible and checkout switched off, then open the day approval arrives.

## After launch

| Phase | Contents |
|---|---|
| 2 | Exchanges and returns in the admin, refunds from the order screen, courier integration with automatic tracking |
| 3 | GST invoices, customer view, abandoned checkouts, WhatsApp order updates, gift note and second address |
| 4 | Cash on delivery (if wanted), homepage editor, reports and exports |
| Ongoing | New designs and drops, restock alerts, reviews with customer photos |
