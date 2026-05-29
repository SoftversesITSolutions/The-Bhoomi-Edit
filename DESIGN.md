<!-- SEED: re-run /impeccable document once there's code to capture the actual tokens and components. -->

---
name: Saree Website
description: A warm, artisanal online saree shop that feels like stepping into a trusted textile store.
---

# Design System: Saree Website

## 1. Overview

**Creative North Star: "The Weaver's Hearth"**

This is the digital equivalent of a warm, well-lit textile shop where every saree is laid out with care on wooden counters, not hung on industrial racks. The system favors rich earthy warmth over clinical minimalism, but never tips into visual clutter. Surfaces feel like linen and clay, not glass and steel. The personality is a knowledgeable friend unfolding a saree for you, not a marketplace algorithm sorting by price.

The committed color strategy means deep maroon anchors the identity across navigation, CTAs, and accent moments, while warm cream and clay neutrals hold space for the real stars: the sarees themselves. Photography dominates; the UI recedes to frame it.

This system explicitly rejects the cheap Wix template aesthetic: generic stock layouts, cookie-cutter grids, and design-by-default where nothing feels intentional. It equally rejects the big marketplace look (Myntra, Amazon) where aggressive filters, price-first grids, and discount banners strip products of personality. Every element must feel placed, not generated.

**Key Characteristics:**
- Committed warmth: deep maroon/terracotta is the heartbeat, not a shy accent
- Tactile materiality: surfaces evoke linen, clay, and wood, not plastic or glass
- Photography-first: the UI frames textiles, never competes with them
- Curated rhythm: varied spacing and intentional layout, never uniform grids
- Artisanal confidence: every choice looks deliberate, nothing looks defaulted

## 2. Colors

A committed palette where deep maroon carries the identity and earthy neutrals create warmth.

### Primary
- **Deep Loom Maroon** [to be resolved during implementation]: the anchor hue. Navigation, primary buttons, hover states, and accent lines. Drawn from the logo's red vertical divider and the rich reds present in the saree collection. Carries 30-40% of key surfaces.

### Neutral
- **Warm Linen Cream** [to be resolved during implementation]: primary background. Not white, not yellow; the warm tone of unbleached cotton. Every surface starts here.
- **Clay Warm** [to be resolved during implementation]: secondary surfaces, card backgrounds, subtle section breaks. The color of terracotta before it's fired.
- **Kora Silk Dark** [to be resolved during implementation]: primary text. A warm near-black, never pure black. Tinted toward the maroon family.
- **Handloom Grey** [to be resolved during implementation]: secondary text, captions, metadata. Warm mid-tone, never cool or blue-grey.

### Named Rules
**The Committed Hearth Rule.** Deep Loom Maroon is not a timid accent at 5%. It anchors the experience: navigation bars, primary actions, key borders. Its warmth is the first thing a visitor feels. If a screen reads as "cream with a hint of red," the maroon is too shy.

**The No Cool Neutrals Rule.** Every neutral is tinted warm. If a grey or white reads as blue-tinted or steel-toned, it breaks the textile warmth. Test: squint at the screen; the overall cast should feel like candlelight, not fluorescent.

## 3. Typography

**Display Font:** [serif font pairing to be chosen at implementation]
**Body Font:** [sans-serif font pairing to be chosen at implementation]

**Character:** The serif display carries the heritage and craft of handloom tradition; the sans body keeps product details and navigation clean and modern. The pairing should feel like a fashion editorial in a regional arts magazine, not a luxury brand lookbook and not a tech startup.

### Hierarchy
- **Display** (light/regular, large, tight leading): hero headlines, collection titles. The serif at its most expressive.
- **Headline** (medium, large-medium): section headers, page titles. Serif, confident.
- **Title** (medium, medium): product names, card headings. Serif or sans depending on context.
- **Body** (regular, readable, 1.6 line-height): product descriptions, about text. Sans-serif, max 65-75ch line length.
- **Label** (medium, small, slightly tracked): prices, tags, navigation items, metadata. Sans-serif, functional.

### Named Rules
**The Heritage Serif Rule.** Display and headline text always use the serif. It carries the artisanal identity. Sans-serif headings are forbidden; they collapse the brand toward generic e-commerce.

## 4. Elevation

Flat by default. This system uses tonal layering (warm cream to clay shifts) rather than shadows to create depth. Surfaces sit on the same plane; hierarchy comes from color warmth and scale, not from lifting elements off the page.

Subtle shadows are permitted on hover states and floating elements (dropdowns, modals) as responsive feedback, but never as resting decoration.

### Named Rules
**The Flat Loom Rule.** No element casts a shadow at rest. Depth is conveyed through warm-to-cool tonal shifts and scale contrast, like layers of draped fabric rather than stacked cards. Shadows appear only as transient hover or focus feedback.

## 5. Components

[To be defined during implementation. Re-run `/impeccable document` once components exist.]

## 6. Do's and Don'ts

### Do:
- **Do** let product photography be the largest element on every product-facing page. The saree is the hero.
- **Do** use varied spacing between sections to create visual rhythm. Different content deserves different breathing room.
- **Do** keep navigation warm and grounded in the maroon identity. It should feel like the shop's threshold.
- **Do** present festive offers and promotions in a way that enhances the brand warmth. Celebrations, not clearance sales.
- **Do** use warm, natural textures and tones in empty states and backgrounds. Linen, clay, jute.

### Don't:
- **Don't** use generic e-commerce grid layouts where every product card is identical in size and spacing. This is a curated shop, not a warehouse catalog.
- **Don't** sacrifice brand personality for promotional urgency. No neon sale banners, no countdown timers, no starburst badges. Festive without frenzy.
- **Don't** use cool greys, pure white (#fff), or pure black (#000). Every neutral is warm-tinted.
- **Don't** default to a cheap Wix template aesthetic: stock layouts, cookie-cutter sections, design that looks generated rather than crafted. Every element must feel intentionally placed.
- **Don't** use border-left or border-right greater than 1px as colored accent stripes on cards or callouts.
- **Don't** use gradient text (background-clip: text with gradient backgrounds).
- **Don't** use glassmorphism or frosted-glass effects decoratively.
- **Don't** make the experience feel sterile, corporate, or impersonal. This is a family textile shop, not a tech company.
