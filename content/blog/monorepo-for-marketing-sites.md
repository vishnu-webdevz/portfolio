---
title: "Monorepo for Marketing Sites: Is It Worth It?"
slug: monorepo-for-marketing-sites
excerpt: "When one repository for all your company websites pays off, when it hurts, and the setup I'd use with Next.js, Tailwind CSS v4, Turborepo and Vercel."
tags: [Monorepo, Next.js, Tailwind CSS, Turborepo, Vercel]
reading_time: 8 min
date: 2026-12-17
author: Vishnu
cover: /blog/monorepo-for-marketing-sites/cover.png
cover_alt: "Five repos crossed out, replaced by one monorepo with apps and shared ui and tokens packages, next to four ways to share code."
---

Most SaaS companies don't have *one* website. They have the main marketing site, a product docs site, a careers page, a partner portal, a couple of campaign microsites, and maybe a second brand they acquired.

Each one starts life in its own repository. Two years later, you have five copies of the same button, three slightly different shades of the brand colour, and a footer that says "© 2024" on one site because nobody remembered it existed.

The usual answer is "put everything in a monorepo." I think that's right more often than not — but not always, and the reasons it fails are rarely technical. This post is how I'd decide, and the setup I'd use if the answer is yes.

## Start with the problem, not the tool

Before choosing tools, write down the pain in plain words. For a typical team running several marketing sites, it looks like this:

- **Brand drift.** A design change (new logo, new primary colour, new font) takes days instead of minutes because it had to be repeated in every repo.
- **Duplicate components.** Several copies of the header, footer, CTA banner and pricing card, each fixed separately when a bug is found.
- **Uneven quality.** The main site has good accessibility and performance checks; the microsites have none, because setting up tooling per repo is nobody's job.
- **Slow new sites.** Spinning up a campaign site means copying an old repo and deleting what you don't need — and inheriting its outdated dependencies.

Notice that none of these says "we need a monorepo." They say *we need to share code and standards across sites*. A monorepo is one way to do that. Keep that distinction in mind; it matters later.

## What a monorepo gives you

### 1. One change, every site
Update the `Button` once, and every site gets it on its next deploy. For a brand refresh, this is the single biggest win: change the design tokens in one place and you're done.

### 2. Shared standards for free
ESLint rules, TypeScript config, accessibility linting, Prettier, CI checks — set up once, applied everywhere. The tiny campaign microsite gets the same quality bar as the main site without anyone doing extra work.

### 3. Atomic changes
When you change a component's props, you update every site that uses it *in the same pull request*. No "publish package v2.3.1, then open five PRs to bump it." Reviewers see the whole impact at once.

### 4. New sites in minutes
A new campaign site becomes: create `apps/campaign-x`, import the shared layout and sections, write the page content. What used to be days of setup becomes a few hours of actual page work.

## What it costs you

This is the part most monorepo posts skip.

### 1. Blast radius
The flip side of "one change, every site" is "one bug, every site." A broken `Header` now breaks the docs site, the careers page and the main site at the same time. You *must* add guardrails before you share components widely (more on this below).

### 2. Coupled release timing
Marketing sites run on campaign deadlines. If the main site needs a component change for Monday's launch, but that change subtly breaks the partner portal, you now have a coordination problem that didn't exist with separate repos.

### 3. Ownership gets blurry
Who approves a change to the shared footer — the web team, the docs team, the brand team? If you don't decide this up front, shared code either freezes (nobody dares touch it) or rots (everybody changes it).

### 4. Tooling and build time
More code in one repo means slower installs and builds unless you set up caching and "only build what changed." This is solvable, but it's real work.

### 5. Not everything fits
If some sites are still WordPress (PHP themes) and others are Next.js, a JavaScript monorepo only helps the Next.js side. You can still share design tokens and CSS, but don't expect a WordPress theme to import React components.

## The alternatives (don't skip this section)

A monorepo is not the only way to share code. Seriously consider these:

| Option | How it works | Good when | Weak when |
|---|---|---|---|
| **Separate repos + published npm package** | Shared UI lives in its own repo, published to a private registry; each site installs a version. | Sites are owned by different teams with different release schedules. | You change shared components often — version bumps across repos become a chore. |
| **Copy-in component registry (shadcn-style)** | Components are copied into each site and owned there. | Sites need to diverge visually; you want zero coupling. | You need brand changes to apply everywhere quickly. |
| **One multi-site Next.js app** | A single app serves several domains, choosing content and theme per host (via middleware / routing). | Sites share most layout and differ mainly in content and theme. | Sites have very different features, owners or traffic needs. |
| **Monorepo with several apps** | Each site is its own app; shared packages live alongside. | Several sites, mostly one web team, frequent shared changes. | Teams are separate and don't want to coordinate. |

The multi-site single app is underrated for marketing sites. If your "five websites" are really five themes over the same building blocks, one app may be simpler than a monorepo. Pick the simplest option that solves the problem you wrote down at the start.

## My decision checklist

I'd recommend a monorepo when **most** of these are true:

- [ ] You have **3 or more** sites built on the same stack (e.g. Next.js).
- [ ] **One team** (or closely working teams) maintains them.
- [ ] Shared components and brand tokens **change often** — monthly, not yearly.
- [ ] You're willing to set up **visual regression tests** and **code ownership** before sharing widely.
- [ ] Your CI/CD can **build only what changed** (or you're willing to set it up).

If you have two sites, separate owners, and the brand changes once a year — a published package or even copy-paste is fine. Don't add process you don't need.

## The setup I'd use

Here is a structure that works well with Next.js, Tailwind CSS v4 and Vercel.

```
marketing/
├─ apps/
│  ├─ www/            # main marketing site (Next.js)
│  ├─ docs/           # docs site
│  └─ campaign-x/     # short-lived campaign site
├─ packages/
│  ├─ ui/             # shared React components (Header, Footer, CTA, PricingCard…)
│  ├─ tokens/         # brand tokens as CSS variables + Tailwind theme
│  ├─ eslint-config/
│  └─ tsconfig/
├─ turbo.json
└─ pnpm-workspace.yaml
```

### Workspaces
Use pnpm workspaces and reference internal packages with `workspace:*`, so apps always use the code in the repo — no publishing, no version bumps.

```json
// apps/www/package.json
{
  "dependencies": {
    "@acme/ui": "workspace:*",
    "@acme/tokens": "workspace:*"
  }
}
```

### Shared components in Next.js
If `packages/ui` ships raw TypeScript/JSX (simplest option), tell Next.js to compile it:

```js
// apps/www/next.config.js
module.exports = {
  transpilePackages: ['@acme/ui'],
};
```

### Tailwind CSS v4 gotcha
Tailwind v4 finds your class names automatically, but it skips files ignored by `.gitignore` — which includes `node_modules`, where workspace packages are linked. If you don't tell it about `packages/ui`, classes used only in shared components will be missing in production. Point it there explicitly:

```css
/* apps/www/app/globals.css */
@import "tailwindcss";
@import "@acme/tokens/theme.css";   /* shared brand tokens */
@source "../../../packages/ui/src";   /* scan shared components */
```

Missing this one line causes one of the most common "works locally, broken styles in production" bugs in Tailwind monorepos.

### Brand tokens in one place
Put colours, fonts, spacing and radii in `packages/tokens` as a Tailwind v4 `@theme` block. A brand refresh then becomes a one-file change:

```css
/* packages/tokens/theme.css */
@theme {
  --color-brand-500: oklch(0.62 0.19 255);
  --font-display: "Inter Display", sans-serif;
  --radius-card: 1rem;
}
```

### Build only what changed (Turborepo + Vercel)
- Each app is its **own Vercel project**, with its Root Directory set to `apps/www`, `apps/docs`, etc.
- Turborepo caches build results, and Vercel's Remote Cache shares them between CI runs and teammates.
- Set the project's **Ignored Build Step** to `npx turbo-ignore`, so a change in `apps/docs` doesn't rebuild and redeploy `apps/www` — but a change in `packages/ui` correctly rebuilds both.

## Guardrails before you share anything

This is what separates a monorepo that helps from one that hurts.

1. **CODEOWNERS for `packages/`.** Changes to shared code need a review from the web team, even if the PR is "just" for one site.
2. **Visual regression tests on shared components.** Storybook + screenshot tests (Chromatic, Playwright screenshots, etc.) so you *see* what a change does to every variant before it ships.
3. **Preview deploys for every affected site.** One PR, several preview URLs. Reviewers click through each site, not just the one the author cared about.
4. **Additive changes by default.** Add a new prop or variant instead of changing existing behaviour. Remove old variants later, on purpose.
5. **Keep site-specific code out of `packages/ui`.** If a component is only used by one site, it lives in that app. Promote it to shared only when a second site needs it.
6. **Escape hatch for deadlines.** A site can temporarily override a shared component locally to hit a launch date — with a ticket to merge back afterwards.

## How I'd migrate (without a big-bang rewrite)

1. **Start with tokens, not components.** Move brand colours and fonts into `packages/tokens` and use them in each site. Low risk, immediate value.
2. **Move the two most duplicated components** (usually header and footer). Measure how it feels.
3. **Bring sites in one at a time**, starting with the smallest or newest. Leave the main site for last, when the setup is proven.
4. **Delete the old repos** only after each site has been deployed from the monorepo for a few weeks.

This is the same side-by-side approach I used for [moving from Bootstrap to Tailwind](/blog/bootstrap-to-tailwind-migration): never break the live site to make the codebase cleaner.

## So, is it worth it?

For a web team running several Next.js marketing sites that share a brand: **yes**, and the payoff shows up the first time someone asks for a brand refresh.

For two sites with separate owners, or a mix that's mostly WordPress: **probably not yet**. Share design tokens, maybe publish a small component package, and revisit when the pain is real.

The repository layout is the easy part. The real decision is about **ownership and release coordination** — who owns shared code, and how you stop one site's deadline from breaking another. Solve that first, and the monorepo is just plumbing.

## Common mistakes to avoid

- **Sharing components before adding visual regression tests.** The first broken header on every site at once is an expensive way to learn this.
- **Putting short-lived campaign sites in the monorepo by default.** A site that lives for six weeks may not need the shared tooling overhead.
- **Leaving ownership of shared code undecided.** Agree on CODEOWNERS and review rules on day one, not after the first conflict.

---

*Have you moved marketing sites into a monorepo — or moved back out? I'd like to hear what worked for you.*
