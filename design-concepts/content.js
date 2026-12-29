/* eslint-disable @typescript-eslint/no-unused-vars -- plain script shared by the pages in this folder */
// Copy taken from src/content.ts and content/blog in the portfolio repo.
const D = {
  email: 'vishnumaruthi21@gmail.com',
  linkedin: 'https://www.linkedin.com/in/vishnu-vardhan-5322b91a5/',
  github: 'https://github.com/vishnu-webdevz',
  resume: 'https://vishnuvardhan.net/vishnu-resume.pdf',
  jobs: [
    { y: 2019, when: 'Sep 2019 to Apr 2021', months: 19, role: 'Frontend Web Developer', co: 'iOSYS Software', stack: 'Bootstrap and jQuery', text: 'Responsive front-end interfaces with HTML, CSS, JavaScript and Bootstrap, plus WordPress and HubSpot pages.' },
    { y: 2021, when: 'Apr 2021 to Apr 2023', months: 24, role: 'WordPress Developer', co: 'Uplers', stack: 'PSD to WordPress', text: 'Turned PSD designs into responsive, pixel-accurate WordPress themes and websites.' },
    { y: 2023, when: 'Apr 2023 to Jun 2024', months: 14, role: 'SDE, Web', co: 'SaaS Labs', stack: 'WordPress and PHP', text: 'Joined the web team, building and maintaining the company websites with WordPress, PHP and JavaScript.' },
    { y: 2024, when: 'Jun 2024 to Apr 2026', months: 22, role: 'SDE 2, Web', co: 'SaaS Labs', stack: 'Tailwind CSS', text: 'Took ownership of larger parts of the web stack and moved page building to Tailwind CSS.' },
    { y: 2026, when: 'Apr 2026 to now', months: 9, role: 'Senior SDE, Web', co: 'SaaS Labs', stack: 'Next.js', text: 'Building with Next.js, AI-assisted development, and a library of reusable templates and sections.' },
  ],
  ai: [
    ['Page building', 'From a design brief to a responsive, deployed page in hours, not days.'],
    ['Code review', 'Every pull request gets an automated review for bugs and edge cases before a human one.'],
    ['Project management', 'Specs, tickets, changelogs and status updates drafted and kept in sync.'],
    ['Claude Code', 'Pair-programs features end to end: plans, writes code and tests, refactors safely.'],
    ['Cursor', 'Fast in-editor changes, codebase-aware edits and quick UI iterations.'],
    ['Agents and MCP', 'Agents wired to GitHub, Vercel and docs to automate deploys, checks and chores.'],
  ],
  skills: [
    ['Front-end', 'Next.js, Tailwind CSS, JavaScript, jQuery, Bootstrap, HTML5, CSS3'],
    ['CMS and WordPress', 'WordPress, headless CMS, HubSpot, PSD to WordPress, theme development'],
    ['Tooling', 'Git and GitHub, Vercel, Figma'],
    ['Practices', 'Responsive design, accessibility, performance, SEO'],
  ],
  posts: [
    { t: 'Robots Are Visiting Your Website. Have You Tidied Up?', s: 'is-your-website-ready-for-ai-agents', d: '29 Dec 2026', r: '6 min', x: 'I tested 26 famous websites for AI readiness, and most got 1 out of 5.' },
    { t: 'Monorepo for Marketing Sites: Is It Worth It?', s: 'monorepo-for-marketing-sites', d: '17 Dec 2026', r: '8 min', x: 'When one repository for all your company websites pays off, and when it hurts.' },
    { t: 'Migrating from Bootstrap to Tailwind CSS Without Breaking Your Site', s: 'bootstrap-to-tailwind-migration', d: '1 Dec 2026', r: '10 min', x: 'Run both side by side, map the classes, and catch regressions before your users do.' },
    { t: 'Build Pages 10x Faster with AI Without Breaking Your Brand', s: 'ai-page-building-brand-guardrails', d: '25 Nov 2026', r: '10 min', x: 'Let AI assemble pages from your own components, with guardrails that keep it on-brand.' },
    { t: 'Stuck on the Same Old WordPress Site? Go Headless with Next.js', s: 'wordpress-to-headless-nextjs', d: '24 Nov 2026', r: '11 min', x: 'Keep WordPress as the editor, put a fast Next.js front end in front of it, and keep your SEO.' },
  ],
};
const post = p => `https://vishnuvardhan.net/blog/${p.s}`;
const $ = s => document.querySelector(s);
const fill = (s, a, f) => { $(s).innerHTML = a.map(f).join(''); };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
