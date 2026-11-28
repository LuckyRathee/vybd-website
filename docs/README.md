# VYBD website docs

Working documents for the VYBD online store: a custom-built shop for premium hoodies, selling in India, with online payments and an admin dashboard.

## Reading order

| File | What it covers |
|---|---|
| [01-project-brief.md](01-project-brief.md) | Brand, audience, goals, scope of the first release |
| [02-products.md](02-products.md) | Designs and their two versions, garment specification, sizes, the connector |
| [03-sitemap-and-pages.md](03-sitemap-and-pages.md) | Every page, its purpose and its sections |
| [04-design-direction.md](04-design-direction.md) | Visual direction, palette, type, components, motion |
| [05-customer-flows.md](05-customer-flows.md) | Buying a hoodie, checkout, tracking, exchanges |
| [06-data-model.md](06-data-model.md) | Database tables, fields and rules |
| [07-payments-and-checkout.md](07-payments-and-checkout.md) | Gateway flow, order states, payment test plan |
| [08-admin-dashboard.md](08-admin-dashboard.md) | Admin modules, roles, screens |
| [09-tech-architecture.md](09-tech-architecture.md) | Stack, project structure, environments, security |
| [10-policies-and-support.md](10-policies-and-support.md) | Shipping, return, refund, terms, privacy, support |
| [11-launch-plan.md](11-launch-plan.md) | Four-day sprint, prerequisites, launch checklist, later phases |
| [12-decisions-and-open-questions.md](12-decisions-and-open-questions.md) | What is decided, what is proposed, what is still open |

## Status labels

Each doc marks its statements with one of three labels where it matters:

- **Decided**: confirmed by the brand owner.
- **Proposed**: the working assumption until confirmed. Build work may start on it, but it can change.
- **Open**: unknown. Nothing should be built or published on a guess. All open items are collected in [12-decisions-and-open-questions.md](12-decisions-and-open-questions.md).

## Rules for these docs

- No prices, fabric claims, delivery times or policy terms appear on the site unless they are recorded here as Decided.
- When a decision is made, update file 12 first, then the doc it affects.
