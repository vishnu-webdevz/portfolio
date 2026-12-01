---
title: "Migrating from Bootstrap to Tailwind CSS Without Breaking Your Site"
slug: bootstrap-to-tailwind-migration
excerpt: "A page-by-page plan to move a live site from Bootstrap to Tailwind CSS v4: run both side by side, map the classes, replace the JS components, and catch regressions before your users do."
tags: [Tailwind CSS, Bootstrap, WordPress, Next.js, Performance]
reading_time: 10 min
date: 2026-12-01
author: Vishnu
cover: /blog/bootstrap-to-tailwind-migration/cover.png
cover_alt: "Bootstrap classes crossed out and replaced by Tailwind utilities, with Bootstrap placed in its own CSS layer below Tailwind's utilities."
---

I wrote my first production layouts with Bootstrap 3, then Bootstrap 4. `row`, `col-md-6`, `btn btn-primary`: those classes are muscle memory. So when our team moved page building to Tailwind CSS, I was skeptical.

A few months in, I didn't want to go back. Pages stopped looking "Bootstrap-y", and we stopped writing one-off CSS overrides.

The hard part wasn't learning Tailwind. It was moving a **live site** with dozens of templates without a big-bang rewrite and without breaking pages nobody remembered existed.

This is the plan I'd follow again.

```
 Phase 1          Phase 2              Phase 3               Phase 4
 Bootstrap only → Bootstrap + Tailwind → Tailwind (+ BS JS?) → Tailwind only
                  side by side,        templates migrated     Bootstrap removed,
                  no conflicts         page by page           CSS size measured
```

## Why move off Bootstrap at all?

| | Bootstrap | Tailwind CSS |
|---|---|---|
| **Look** | Recognizable by default; custom designs mean overriding it | No default look; you build your brand from tokens |
| **Custom styles** | A growing `custom.css` full of overrides and `!important` | Utilities in the markup; very little custom CSS |
| **CSS shipped** | The whole framework, unless you hand-trim the Sass imports | Only the classes you actually use |
| **Design tokens** | Sass variables, compiled away | CSS variables (`--color-brand-500`), usable anywhere |
| **Interactive components** | Modals, dropdowns, carousels included (with Bootstrap JS) | None. You bring your own |

That last row matters. Tailwind replaces Bootstrap's **CSS**, not its **JavaScript**. Plan for that from the start (Step 6).

## When not to migrate

Be honest before you start:

- **The site is in maintenance mode.** If nobody is building new pages, the migration costs more than it saves.
- **You rely heavily on Bootstrap's JS components** and don't have time to replace them.
- **Your team doesn't want it.** Tailwind changes how people write markup. Without buy-in, you'll end up with half of each framework forever.

## Step 1: Audit what you have

Make a list before touching code:

- **Templates and pages.** Every page template, partial and reusable section. In WordPress, that's your theme's PHP files plus any page-builder layouts.
- **Bootstrap features in use.** Grid, utilities, components (cards, navbars, forms), and JS plugins (modal, collapse, dropdown, carousel, tooltip).
- **Your custom CSS.** Most of `custom.css` usually overrides Bootstrap. Much of it can be deleted after the migration.
- **Your brand values.** Colors, fonts, spacing, border radius, shadows. These become your Tailwind theme.

A quick way to see which Bootstrap classes you actually use:

```bash
grep -rhoE 'class="[^"]*"' --include=*.php --include=*.html --include=*.tsx . \
  | grep -oE '\b(container|row|col-[a-z0-9-]+|d-[a-z-]+|btn[a-z-]*|m[trblxy]?-[0-5]|p[trblxy]?-[0-5]|text-[a-z-]+)\b' \
  | sort | uniq -c | sort -rn | head -40
```

The top 40 classes usually cover most of the work.

## Step 2: Install Tailwind next to Bootstrap

You won't migrate everything in one release, so both frameworks need to live on the same page for a while. That causes two conflicts:

1. **Class name clashes.** Both have classes like `container`, `hidden` and `border`.
2. **Two CSS resets.** Bootstrap has Reboot, Tailwind has Preflight. Loading both changes how your existing pages look.

Tailwind v4 uses CSS cascade layers, which gives you a clean way to handle both. Here's the setup I recommend for the transition period:

```css
/* app.css */

/* 1. Declare the layer order once. Later layers win. */
@layer theme, base, bootstrap, components, utilities;

/* 2. Put Bootstrap inside its own layer */
@import "bootstrap/dist/css/bootstrap.css" layer(bootstrap);

/* 3. Load Tailwind's theme and utilities, but skip Preflight for now */
@import "tailwindcss/theme.css" layer(theme) prefix(tw);
@import "tailwindcss/utilities.css" layer(utilities) prefix(tw);
```

What this does:

- **Skipping Preflight** keeps Bootstrap's Reboot as the only reset, so existing pages look exactly the same.
- **`prefix(tw)`** turns every Tailwind class into `tw:flex`, `tw:md:grid-cols-2` and so on. No more clashes with Bootstrap's class names.
- **Putting Bootstrap in a layer** is the step most guides miss. Unlayered CSS always beats layered CSS, whatever the specificity. If you load Bootstrap normally, `.btn` padding beats your Tailwind `tw:px-6`, and you'll spend an afternoon wondering why your utilities "don't work". In a layer that comes before `utilities`, Tailwind wins when you ask it to.

> **Tip:** Running a WordPress theme? Tailwind v4 detects source files automatically, but tell it about your PHP templates to be safe: `@source "../**/*.php";`

## Step 3: Move your brand into the theme

Don't migrate to Tailwind's default palette. Migrate to **your** design system. Take the values from your Bootstrap Sass variables and define them as theme tokens:

```css
@theme {
  /* Brand colors (from $primary, $secondary, ...) */
  --color-brand-50: #eef4ff;
  --color-brand-500: #2563eb;
  --color-brand-700: #1d4ed8;

  /* Fonts (from $font-family-base) */
  --font-sans: "Inter", system-ui, sans-serif;

  /* Match Bootstrap's breakpoints while both frameworks are live */
  --breakpoint-sm: 36rem;   /* 576px  */
  --breakpoint-lg: 62rem;   /* 992px  */
  --breakpoint-xl: 75rem;   /* 1200px */
  --breakpoint-2xl: 87.5rem; /* 1400px */
}
```

The breakpoints are important. Bootstrap's `lg` is 992px and Tailwind's default is 1024px. If you don't match them, migrated sections switch layout at different widths from the old ones on the same page. Once everything is migrated, you can move to Tailwind's defaults on purpose.

`md` (768px) is the same in both, so you don't need to change it.

## Step 4: Map the classes

Most Bootstrap classes have a direct Tailwind equivalent. The trap is **spacing**: the numbers look the same but mean different things.

| Bootstrap | Size | Tailwind |
|---|---|---|
| `mt-1` | 0.25rem | `mt-1` |
| `mt-2` | 0.5rem | `mt-2` |
| `mt-3` | 1rem | `mt-4` |
| `mt-4` | 1.5rem | `mt-6` |
| `mt-5` | 3rem | `mt-12` |

If you convert `mb-3` to `mb-3`, everything gets slightly tighter, and nobody notices until a designer does.

The rest of the classes I used most:

| Bootstrap | Tailwind |
|---|---|
| `container` | `mx-auto max-w-7xl px-4` (or a custom `container` utility) |
| `row` + `col-md-6` + `col-md-6` | `grid gap-6 md:grid-cols-2` |
| `col-lg-4` (in a 12-column row) | `lg:col-span-4` inside `grid grid-cols-12` |
| `d-flex justify-content-between align-items-center` | `flex justify-between items-center` |
| `d-none d-md-block` | `hidden md:block` |
| `w-100` | `w-full` |
| `fw-bold` | `font-bold` |
| `text-muted` | `text-gray-600` (or your own token) |
| `img-fluid` | `max-w-full h-auto` |
| `visually-hidden` | `sr-only` |
| `rounded` | `rounded` |
| `shadow-sm` | `shadow-sm` |

During the transition, add the `tw:` prefix: `tw:grid tw:gap-6 tw:md:grid-cols-2`.

A Bootstrap section and its Tailwind version:

```html
<!-- Before: Bootstrap -->
<section class="container py-5">
  <div class="row align-items-center">
    <div class="col-md-6 mb-4 mb-md-0">
      <h2 class="fw-bold mb-3">Ship pages faster</h2>
      <p class="text-muted mb-4">Reusable sections, on-brand by default.</p>
      <a href="/demo" class="btn btn-primary btn-lg">Book a demo</a>
    </div>
    <div class="col-md-6">
      <img src="/hero.webp" class="img-fluid rounded" alt="Product screenshot">
    </div>
  </div>
</section>

<!-- After: Tailwind -->
<section class="mx-auto max-w-7xl px-4 py-12">
  <div class="grid items-center gap-6 md:grid-cols-2">
    <div>
      <h2 class="mb-4 text-3xl font-bold">Ship pages faster</h2>
      <p class="mb-6 text-gray-600">Reusable sections, on-brand by default.</p>
      <a href="/demo"
         class="inline-block rounded-lg bg-brand-500 px-6 py-3 text-lg font-medium text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500">
        Book a demo
      </a>
    </div>
    <img src="/hero.webp" class="h-auto max-w-full rounded" alt="Product screenshot">
  </div>
</section>
```

The `mb-4 mb-md-0` dance on the column is gone. `gap-6` handles spacing in both the stacked and side-by-side layouts.

## Step 5: Turn repeated patterns into components, not `@apply` soup

The first instinct is to recreate Bootstrap in Tailwind:

```css
.btn-primary { @apply rounded-lg bg-brand-500 px-6 py-3 text-white; }
```

Do this for a few small, truly global patterns. Don't do it for everything, or you've rebuilt Bootstrap with extra steps.

Better options:

- **In Next.js/React:** make a `<Button variant="primary" size="lg">` component. The classes live in one file and the markup stays readable.
- **In WordPress PHP templates:** make a template part (`get_template_part('parts/button', null, $args)`) that prints the classes.
- **For a few global classes** (buttons, form inputs), define them once in the components layer:

```css
@layer components {
  /* Not "btn-primary": Bootstrap still owns that name during the transition */
  .button-primary {
    @apply tw:inline-block tw:rounded-lg tw:bg-brand-500 tw:px-6 tw:py-3 tw:font-medium tw:text-white tw:hover:bg-brand-700;
  }
}
```

While the prefix is on, `@apply` needs it too (`tw:px-6`). Because `components` comes before `utilities`, you can still override any one-off with a utility class: `class="button-primary tw:px-8"`.

> **Watch out for dynamic class names.** Tailwind finds classes by scanning your files as plain text. `` `col-span-${n}` `` or `'text-' . $color` won't be generated. Write out the full class names in a map instead:
>
> ```ts
> const spans = { 4: "lg:col-span-4", 6: "lg:col-span-6", 8: "lg:col-span-8" };
> ```

## Step 6: Replace Bootstrap's JavaScript

This is the part that blocks most migrations. Bootstrap's modals, dropdowns and accordions depend on its CSS classes (`.modal`, `.show`, `.collapse`). Once you remove Bootstrap CSS, they break.

Replace them one by one:

| Bootstrap JS | Replacement |
|---|---|
| Collapse / accordion | Native `<details>` and `<summary>`. No JavaScript needed |
| Modal | Native `<dialog>` with `showModal()`. Handles focus and Esc for free |
| Dropdown | Headless UI or Radix in React; a small script or the Popover API elsewhere |
| Tooltip | CSS-only for simple cases, or a headless library |
| Carousel | Whatever your site already uses, or a CSS scroll-snap strip |

An accordion with zero JavaScript:

```html
<details class="group border-b border-gray-200 py-4">
  <summary class="flex cursor-pointer list-none items-center justify-between font-semibold">
    How long does setup take?
    <span class="transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
  </summary>
  <p class="mt-3 text-gray-600">Most teams are live in under a day.</p>
</details>
```

Native elements are also more accessible by default, which is a nice bonus.

If you can't replace everything right away, keep `bootstrap.bundle.js` and the CSS for just those components until you can. Don't let one carousel hold the whole migration hostage.

## Step 7: Migrate page by page, and test with screenshots

Don't do a big-bang rewrite. Migrate in this order:

1. **Shared pieces first:** header, footer, buttons, forms. They appear everywhere, so one change gives you the most coverage.
2. **High-traffic templates next:** home page, pricing, top landing pages.
3. **The long tail last:** old landing pages, legal pages, one-off campaigns.

For each template, take screenshots before and after and compare them. Playwright makes this easy:

```ts
// tests/visual.spec.ts
import { test, expect } from "@playwright/test";

const pages = ["/", "/pricing", "/contact"];

for (const path of pages) {
  test(`looks the same: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveScreenshot({ fullPage: true, maxDiffPixelRatio: 0.01 });
  });
}
```

Run it once on the Bootstrap version to save the baseline screenshots, then again after each migrated template. Test at a mobile width and a desktop width, since breakpoints are where most differences appear.

### Using AI to speed up the conversion

This is where AI tools save the most time. Converting markup is repetitive, rule-based work, which is exactly what Claude Code or Cursor are good at, **as long as you give them the rules**.

Put the mapping tables from Step 4 and your theme tokens into a project instructions file (`CLAUDE.md` or Cursor rules). Then ask for one template at a time:

> Convert `template-parts/hero.php` from Bootstrap to Tailwind using the mapping in CLAUDE.md. Use the `tw:` prefix, use brand tokens (never raw hex colors), and don't change the text or the PHP logic.

Then review the diff and run the screenshot tests. The AI does the typing, the mapping table keeps it consistent, and the screenshots catch what both of you missed. I wrote more about this approach in [Build Pages 10x Faster with AI Without Breaking Your Brand](/blog/ai-page-building-brand-guardrails).

## Step 8: Remove Bootstrap

When the last template is migrated:

1. **Search for leftovers.** Rerun the grep from Step 1. It should come back empty, except for false positives.
2. **Remove Bootstrap** from your CSS and JS, and from `package.json` or your theme's enqueue calls.
3. **Turn Preflight on** and drop the prefix:

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography"; /* for WordPress post content */
```

4. **Remove the `tw:` prefix** with a find-and-replace across templates (`tw:` → nothing). Check the diff, since `tw:` shouldn't appear anywhere else, but it's worth checking.
5. **Delete dead custom CSS.** Most of the old Bootstrap overrides can go.
6. **Run the screenshot tests one last time.** Preflight resets margins on headings and lists, so expect a few small differences, mostly in content areas. The typography plugin (`prose`) takes care of post content coming from the WordPress editor.

## Measure the result

Record a few numbers before you start and again at the end. They're how you justify the work to your team:

| Metric | How to measure it |
|---|---|
| CSS shipped (gzipped) | Chrome DevTools → Network tab → filter by CSS → transferred size |
| Custom CSS | Lines in your override stylesheet(s) |
| Lighthouse performance (mobile) | Lighthouse in DevTools, or PageSpeed Insights, on your top 3 templates |
| Time to build a new page | Ask the team, or check how long the last few landing-page tickets took |

## Quick checklist

- [ ] Audit templates, Bootstrap classes, JS components and custom CSS
- [ ] Install Tailwind next to Bootstrap: Bootstrap in a layer, no Preflight, `tw:` prefix
- [ ] Move brand colors, fonts and breakpoints into `@theme`
- [ ] Convert spacing carefully (`3` → `4`, `4` → `6`, `5` → `12`)
- [ ] Create components for repeated patterns; avoid `@apply` for everything
- [ ] Replace Bootstrap JS with native `<details>`, `<dialog>` or headless libraries
- [ ] Migrate shared parts first, then high-traffic pages, then the long tail
- [ ] Compare screenshots for every migrated template
- [ ] Remove Bootstrap, enable Preflight, drop the prefix, delete dead CSS
- [ ] Measure and share the results

---

Moving from Bootstrap to Tailwind is less about learning new class names and more about running a careful, page-by-page migration on a live site. Do it in layers, test with screenshots, and let AI do the repetitive part.

Planning a migration like this, or stuck halfway through one? [Get in touch](/#contact). I'm happy to compare notes.
