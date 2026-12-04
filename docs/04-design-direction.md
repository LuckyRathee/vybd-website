# 04 · Design direction

## Status

**Decided:** the direction named **Sticker Bomb**, with its palette taken from the garments, as shown on the proposal mockups. Only the wording on those mockups changes, to follow the product-first positioning.

## What defines the look

- **Chunky display headlines**, set tight, very large on phones.
- **Thick outlines and hard offset shadows** on cards, buttons and inputs, so pieces read as stickers.
- **Sticker badges**: small rotated labels for facts and states such as "350 GSM", "New" or "Sold out".
- **Ticker strips**: a line of text scrolling sideways between sections.
- **Slight tilt** on cards and badges.
- **Photos on near-black panels**, so the dark product photography looks intentional on a light page.

## Palette

| Role | Colour | Hex | Source |
|---|---|---|---|
| Page background | Off-white | `#F3EEE4` | Off-white hoodie |
| Ink, dark panels | Near-black | `#0E0E0E` | Black hoodie |
| Mid surface | Charcoal | `#2B2B2E` | Charcoal hoodie |
| Primary accent | Deep red | `#C4161C` | Phoenix and blossom artwork |
| Small accents | Violet, blue | `#A784FF`, `#5C7CFA` | Butterfly artwork |

- Red is the one loud colour: primary buttons, the highlighted word in a headline, the bag count.
- Violet and blue are used sparingly as accents: serif accent words, marker notes, ticker accents and card edge strips. Never for buttons or body text.
- On light backgrounds, accent text uses the deeper text variants (violet `#6A3BE0`, blue `#3550E0`) so it meets contrast; the lighter values are for fills and dark backgrounds.
- Values are checked for contrast when built; small adjustments are allowed to meet WCAG AA.

## Type

Five open-licence faces, each with one job. Mixing them is the point: a condensed poster face carries the weight, and the others cut in for contrast.

| Use | Typeface | Notes |
|---|---|---|
| Headlines, product names, stickers | Archivo Black | Heavy, wide grotesque, always uppercase |
| VYBD wordmark | Anton | Condensed; used only for the logo and the footer wordmark |
| Accent words inside headlines | Permanent Marker | One or two words per heading, slightly rotated, in the accent colour, e.g. "Worn *loud*.", "The *drop*" |
| Ticker accents, short asides | Instrument Serif, italic | Lowercase |
| Hand notes | Permanent Marker | Red, violet or blue, slightly rotated, short (two to four words), e.g. "heavy on purpose", "read the specs" |
| Labels, prices, specs, chips, filters | Space Mono | Uppercase, small |
| Body copy, forms, buttons | Space Grotesk | |

Rules:

- One serif accent per heading at most.
- At most one marker note per screen.
- Marker notes are decoration and are hidden from screen readers; they never carry information the page does not already state.

### Funky type pieces

- **Spinning badge:** mono text running round a red circle, slowly turning (for example "350 GSM • HEAVYWEIGHT • DROP 01").
- **Marker scribble:** hand note with an optional drawn arrow.
- **Hollow lettering:** huge outlined "VYBD" or numbers set faintly behind panels and in the footer.
- **Big index numbers:** "01", "02" set faintly in product panels; "No. 01" labels in mono.
- **Ticker:** alternates the headline face in uppercase with serif italic lowercase.

## Voice and copy

Follows the positioning in [01-project-brief.md](01-project-brief.md).

- Talk about the hoodie: weight, fit, print, finish.
- Short, confident lines. No hype words the product cannot back up.
- Do not write about couples, partners, "your person", "theirs" or "made in twos". Do not build headlines around "two".
- The matching artwork gets one plain line where it appears, for example in the details row and the matching-piece module.
- Claims about fabric, print or delivery appear only when recorded as Decided.

## Logo

**Open.** The references show more than one wordmark. The site uses a text placeholder in the headline face until the final logo file is supplied (SVG preferred).

## Components

- **Buttons:** primary (red fill, white text), secondary (white fill), both with outline and offset shadow. Pressed state moves the button into its shadow.
- **Version picker:** two outlined image thumbnails; the selected one has a red shadow.
- **Size chips:** outlined squares; selected is filled; out of stock is struck through and cannot be selected.
- **Product card:** lead image on a dark panel, name, price, optional badge.
- **Spec tiles:** small outlined tiles, one fact each.
- **Inputs:** outlined, large touch targets, labels always visible.
- **Bag line:** one bordered row per hoodie.

## Motion

- Cards straighten from their tilt when tapped or hovered.
- Ticker strips scroll continuously.
- The spinning badge turns slowly.
- Gallery images cross-fade when the version changes.
- All motion is disabled when the device asks for reduced motion.

## Layout rules

- Designed for a 390px-wide phone first, then widened.
- Minimum touch target 44px.
- Text contrast meets WCAG AA against its background.
- One primary action per screen.
- Product photography gets the most space on every page.

## Accessibility

- All images have descriptive alt text, including which version is shown.
- Size and stock state are never shown by colour alone.
- Every control works by keyboard and has a visible focus state.
