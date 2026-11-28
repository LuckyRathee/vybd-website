# 03 · Sitemap and pages

## Sitemap

```
/                         Homepage
/shop                     Shop all
/shop/zipper              Zipper hoodies
/shop/pullover            Pullover hoodies
/product/[slug]           Product detail page (one per design)
/size-guide               Size guide
/about                    About VYBD
/policies/shipping        Shipping policy
/policies/returns         Return policy
/policies/refunds         Refund policy
/policies/terms           Terms            (addition)
/policies/privacy         Privacy          (addition)
/contact                  Contact and customer support
/bag                      Bag              (addition; also opens as a drawer)
/checkout                 Checkout
/order/[number]           Order confirmation (addition)
/track                    Track my order   (addition)
/admin/...                Admin dashboard  (see 08-admin-dashboard.md)
```

Pages marked "addition" are not in the owner's list. See [01-project-brief.md](01-project-brief.md).

## Navigation

- **Header:** logo, Shop (All / Zipper / Pullover), Size guide, About, bag icon with count. On phones the links sit behind a menu button.
- **Footer:** policies, contact, track my order, social links, payment methods accepted.
- **Announcement strip** above the header, editable from the admin.

## Pages

### Homepage

1. **Hero.** One strong product image, a short headline about the hoodie itself, and a primary button to the shop.
2. **Designs.** One large section per design: lead image, name, price, button to its product page.
3. **The build.** The garment facts as the main selling argument: 350 GSM, relaxed oversized fit, print method, metal zipper on zip styles. Paired with close-up photography of fabric and print.
4. **Details.** A short row of close-ups: print or embroidery, zipper, connector. This is where the matching artwork is mentioned, in one line.
5. **Support strip.** Shipping, returns and contact links.

### Shop all, Zipper, Pullover

- One template. Zipper and Pullover are the same grid filtered by garment type, each with its own URL and heading.
- One card per design: lead image, design name, price, small indicator that two versions exist, sold-out badge when nothing is in stock.
- With a small launch range the category pages will be short. They fill as designs are added.

### Product detail page

1. Image gallery for the selected version, in the slot order from [02-products.md](02-products.md).
2. Design name and price.
3. **Version picker:** two image thumbnails, one per version. Selecting one swaps the gallery.
4. **Size picker:** S to XXL. Sizes out of stock for the selected version are struck through.
5. Colour picker, only if the design is sold in more than one colour.
6. Add to bag. Sticky at the bottom of the screen on phones.
7. Size guide link, opening the chart without leaving the page.
8. Specification strip: weight, fit, print method, zipper (zip styles), fabric once confirmed.
9. Details: close-ups of print, fabric and connector.
10. **The other version.** A compact box under the description: the other version's thumbnail, one line of text, its own size picker, an **Add** button for that version alone, and **Add both**, which puts both versions in the bag in their chosen sizes. Each hoodie keeps its normal price.
11. Shipping and returns summary with links to the policy pages.
12. Other designs.

### Size guide

- Measurement chart for S to XXL.
- How to measure, with a simple diagram.
- Fit note: the cut is relaxed and oversized.

### About VYBD

- Brand story and how the garments are made.
- Copy to be supplied or approved by the owner.

### Policy pages

Outlined in [10-policies-and-support.md](10-policies-and-support.md).

### Contact and customer support

- Contact form (name, email or phone, order number optional, message).
- Direct channels: support email and WhatsApp number.
- Short FAQ: delivery time, exchanges, sizing.
- Link to track my order.

### Bag

- One line per hoodie: image, design, version, size, quantity, price.
- Coupon code field.
- Totals and a checkout button.

### Checkout

- Guest checkout: name, phone, email, shipping address, PIN code.
- Payment opens the gateway's own payment sheet.
- Detail in [07-payments-and-checkout.md](07-payments-and-checkout.md).

### Order confirmation

- Order number, items, address, amount paid, what happens next.

### Track my order

- Lookup by order number and phone number.
- Shows status and the courier tracking number once shipped.
