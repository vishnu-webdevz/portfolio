---
title: "Robots Are Visiting Your Website. Have You Tidied Up?"
slug: is-your-website-ready-for-ai-agents
excerpt: "I tested 26 famous websites for AI readiness, and most got 1 out of 5. Here is what the score means, and the one-minute test that matters more."
tags: [AI Agents, SEO, Vibe Coding, No-Code, Web Development]
reading_time: 6 min
date: 2026-12-29
author: Vishnu
cover: /blog/is-your-website-ready-for-ai-agents/cover.png
cover_alt: "A friendly robot looking at a website whose page source contains only an empty div."
---

I tested 26 famous websites to see how ready they are for AI visitors. Most got **1 out of 5**. So if yours scores low, relax. You're in excellent company.

The test is [isitagentready.com](https://isitagentready.com/), a free Cloudflare tool. It checks whether your website is ready for AI agents: the assistants that now search, read, compare and sometimes shop for people who already have 47 tabs open.

If you built your site by telling an AI tool to "make it modern, make it pop", this post is for you. It does pop. Let's make sure AI can read it too.

## What the test checks

The scanner visits your site as a machine and runs 24 checks. It won't notice your beautiful gradient. It wants to know:

- **Can I find your pages?** (robots.txt, sitemap)
- **Can I read them easily?** (Markdown)
- **What may I do with your content?** (AI rules)
- **Can I connect to your product?** (MCP and several other acronyms)
- **Can I pay you?** (optional)

Then it gives you a level. Imagine your site is a shop:

| Level | Official name | In shop terms |
|---|---|---|
| 0 | Not Ready | The sign isn't up yet |
| 1 | Basic Web Presence | There's a sign and a door |
| 2 | Bot-Aware | The house rules are on the door |
| 3 | Agent-Readable | The menu is easy to read |
| 4 | Agent-Integrated | Visitors can place an order |
| 5 | Agent-Native | Visitors have a loyalty card |

## How the famous sites did

I scanned 26 well-known homepages on 29 December 2026:

| Level | Sites |
|---|---|
| 5 | Wix 🎉 |
| 4 | Cloudflare, Supabase, Webflow |
| 3 | Framer |
| 1 | 19 others, including some of the biggest names in tech |
| No score | 2 sites the scanner couldn't read |

Well done to the five at the top. (These are the companies' own homepages. A site you build with their tools gets its own score.)

A 1 doesn't mean a bad website. This test says nothing about quality, security or how good a company is at AI. Many of these standards are very new.

In fact, **all 19 sites at Level 1 were missing the same small thing**: a line in a text file saying how AI may use their content. One of them passed 10 checks, while a site three levels above it passed 6. The levels work like a ladder, and that line is the second rung.

## So does a high score bring more customers?

I'd love to say yes. The honest answer is that nobody has shown it yet.

**The good news:** AI visitors are worth having. Adobe reported that in March 2026 they [converted 42% better](https://www.digitalapplied.com/blog/ai-traffic-converts-42-percent-better-2026-channel-strategy) than other visitors on US retail sites. They arrive with their homework done.

**The less exciting news:** I found no independent proof that raising your score brings more of them. One small study of 36 brands found that a readiness score [didn't predict AI citations](https://thegeolab.net/prereg-agent-readiness-citation/) once a site's existing authority was accounted for.

Think of it as tidying up before guests arrive. It makes the visit nicer. It doesn't send the invitations.

## Why so many of us miss this

**The site looks done.** It loads, the buttons work, and you've already sent the link to everyone you know. Everything this test checks is invisible to people, so nobody writes back to say, "Lovely site, but where's your sitemap?"

**AI tools build what we ask for.** Ask for a bakery website and you get a bakery website. If nobody mentions a sitemap, it may not come up.

**The names don't help.** "Markdown content negotiation" is not a phrase anyone has said while having fun.

It isn't only beginners. When Cloudflare scanned the web's most visited sites, [only 4% had declared their AI preferences](https://blog.cloudflare.com/agent-readiness/).

## The check that matters more than the score

Some websites send a nearly empty page first, then use JavaScript to fill it in. Your browser handles that without fuss. According to [Vercel's research](https://vercel.com/blog/the-rise-of-the-ai-crawler), the crawlers behind ChatGPT and Claude don't run JavaScript, so they may see only this:

```html
<div id="root"></div>
```

All those hours choosing the right shade of blue, and that's the bit they read.

The scanner doesn't list a check for this, so a good score won't warn you. **Here's a one-minute test:**

1. Open your site, right-click, and choose **View Page Source**. (Not Inspect, which shows the page after JavaScript has run.)
2. Search for a sentence from your homepage.
3. Found it? Lovely. Not there? Some AI crawlers may not see it either. It's fixable.

Website builders are improving here. Lovable, for example, says [new apps send complete pages by default](https://docs.lovable.dev/features/seo-aeo).

## What to fix, in order

1. **Make your text visible.** Tell your AI tool: *"Render my public pages on the server or at build time, so all the main text is in the initial HTML."*
2. **Add a robots.txt and a sitemap.** That's Level 1, alongside those 19 famous sites.
3. **Add your AI preferences.** This example says yes to search and AI answers, no to training:

   ```txt
   User-agent: *
   Content-Signal: search=yes, ai-input=yes, ai-train=no
   Allow: /

   Sitemap: https://example.com/sitemap.xml
   ```

   Pick the values you want. It's a polite sign, not a lock.
4. **Offer Markdown versions of your pages** if your host makes it easy.
5. **Then take a break.** A bakery doesn't need an MCP server. The croissants are doing fine without an API.

The scanner also writes instructions you can paste into your AI coding tool. So yes, an AI will tell another AI how to make your site friendlier to AI. Do read the changes before you publish them.

## Your turn

Run the [scan](https://isitagentready.com/), try View Page Source, and **tell me your score on [LinkedIn](https://www.linkedin.com/in/vishnu-vardhan-5322b91a5/)**. High, low or zero, all are welcome. What surprised you most?

---

*About these results: I scanned each homepage through isitagentready.com's public API on 29 December 2026, and scanned ten of them again with the same result. I chose the sites by hand, so this isn't a representative sample, and scores can change at any time. This is an independent post, not affiliated with or endorsed by any company mentioned. Product names belong to their owners. If something here is out of date, let me know and I'll correct it.*
