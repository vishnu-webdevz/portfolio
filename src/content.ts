// All site copy lives here. Edit this file to update the portfolio.

export const site = {
  name: "Vishnu",
  fullName: "Vishnu Vardhan",
  brand: "Vishnuvardhan", // the site name (one word, like the domain)
  // What Google shows in search results (keep the title under ~60 characters
  // and the description under ~160).
  seoTitle: "Vishnuvardhan — Senior Next.js & WordPress Developer, Bengaluru",
  seoDescription:
    "Vishnu Vardhan is a senior web developer at SaaS Labs in Bengaluru, building fast websites with Next.js, headless CMS and WordPress, and AI-assisted development with Claude and Cursor.",
  url: "https://vishnuvardhan.net",
  role: "Senior SDE – Web",
  company: "SaaS Labs",
  location: "Bengaluru",
  // Used by the chat assistant.
  strengths: ["Pixel-perfect UI", "Accessible by default", "AI-accelerated", "Easy-to-edit CMS", "Reusable sections"],
  intro:
    "Senior web developer in Bengaluru with 7+ years of building for the web — from WordPress sites to Next.js products on a headless CMS. I turn rough ideas into fast, accessible websites people enjoy using, and I use AI tools like Claude and Cursor to ship them faster.",
  email: "vishnumaruthi21@gmail.com",
  resumeUrl: "/vishnu-resume.pdf",
  socials: [
    { label: "LinkedIn", href: "https://www.linkedin.com/in/vishnu-vardhan-5322b91a5/" },
    { label: "GitHub", href: "https://github.com/vishnu-webdevz" },
  ],
};

// Headings and intros on the home page.
export const home = {
  headline: "I build fast, accessible websites that teams can edit themselves",
  lead: "Senior web developer at SaaS Labs in Bengaluru, with seven years across WordPress, headless CMS and Next.js.",
  builderCaption: "Pages assembled from a library of reusable sections. Turn a few on and off.",
  experience: "From building WordPress themes to owning larger parts of the web stack at SaaS Labs, with two promotions there.",
  ai: "It speeds up the repetitive parts of a build. I still sweat the small stuff: spacing, load time and keyboard navigation.",
  writing: "Practical notes on headless WordPress, Next.js and building faster with AI.",
  contact: "Have a project, a role or a question?",
  reply: "I usually reply within a couple of days.",
};

// From LinkedIn (partial): add the rest from "Show all skills".
export const skills: { group: string; items: string[] }[] = [
  { group: "Front-end", items: ["Next.js", "Tailwind CSS", "JavaScript", "jQuery", "Bootstrap", "HTML5", "CSS3"] },
  { group: "CMS & WordPress", items: ["WordPress", "Headless CMS", "HubSpot", "PSD to WordPress", "Theme development"] },
  { group: "Tooling", items: ["Git & GitHub", "Vercel", "Figma"] },
  { group: "Practices", items: ["Responsive design", "Accessibility", "Performance", "SEO"] },
];

// How AI tools fit into the way I build.
export const aiWorkflow: { tool: string; what: string }[] = [
  { tool: "AI page building", what: "From a design brief to a responsive, deployed page in hours, not days." },
  { tool: "AI code review", what: "Every pull request gets an automated review for bugs and edge cases before a human one." },
  { tool: "AI project management", what: "Specs, tickets, changelogs and status updates drafted and kept in sync automatically." },
  { tool: "Claude Code", what: "Pair-programs features end to end: plans, writes code and tests, refactors safely." },
  { tool: "Cursor", what: "Fast in-editor changes, codebase-aware edits and quick UI iterations." },
  { tool: "Agents & MCP", what: "Agents wired to GitHub, Vercel and docs to automate deploys, checks and routine chores." },
];

export type Job = {
  period: string;
  role: string;
  company: string;
  location?: string;
  summary: string;
  short: string;
  highlights?: string[];
};

// Newest last; the home page and the résumé reverse it.
// `short` is the one-line version on the home page.
export const experience: Job[] = [
  {
    period: "Sep 2019 — Apr 2021",
    role: "Frontend Web Developer",
    company: "iOSYS Software",
    location: "Bengaluru · On-site",
    summary: "Building responsive front-end interfaces with HTML, CSS, JavaScript and Bootstrap, plus WordPress and HubSpot pages.",
    short: "Responsive front-end interfaces with HTML, CSS, JavaScript and Bootstrap, plus WordPress and HubSpot pages.",
    highlights: ["HTML5", "CSS3", "WordPress", "HubSpot", "JavaScript", "jQuery", "Bootstrap 3 & 4"],
  },
  {
    period: "Apr 2021 — Apr 2023",
    role: "WordPress Developer",
    company: "Uplers",
    location: "Bengaluru · Remote",
    summary: "Full-stack WordPress developer: turned PSD designs into responsive, pixel-accurate WordPress themes and websites.",
    short: "Turned PSD designs into responsive, pixel-accurate WordPress themes and websites.",
    highlights: ["PSD to WordPress", "HTML5"],
  },
  {
    period: "Apr 2023 — Jun 2024",
    role: "SDE – Web",
    company: "SaaS Labs",
    location: "Bengaluru · Hybrid",
    summary: "Joined the SaaS Labs web team as an SDE-1, building and maintaining company websites with WordPress, PHP and JavaScript.",
    short: "Joined the web team, building and maintaining the company websites with WordPress, PHP and JavaScript.",
    highlights: ["HTML5", "CSS3", "WordPress", "PHP", "JavaScript", "jQuery"],
  },
  {
    period: "Jun 2024 — Apr 2026",
    role: "SDE 2 – Web",
    company: "SaaS Labs",
    location: "Bengaluru · Hybrid",
    summary: "Promoted to SDE-2: took ownership of larger parts of the web stack and moved page building to Tailwind CSS.",
    short: "Took ownership of larger parts of the web stack and moved page building to Tailwind CSS.",
    highlights: ["HTML5", "Tailwind CSS"],
  },
  {
    period: "Apr 2026 — Present",
    role: "Senior SDE – Web",
    company: "SaaS Labs",
    location: "Bengaluru · Hybrid",
    summary:
      "Building the web with Next.js — and building it faster: AI-assisted development with Claude and Cursor, automated workflows, and a library of reusable templates and sections that turns new pages around quickly.",
    short: "Building with Next.js, AI-assisted development, and a library of reusable templates and sections.",
    highlights: ["Next.js", "Tailwind CSS", "Claude", "Cursor", "Automation", "Reusable templates"],
  },
];

export const about = {
  paragraphs: [
    "I started building websites because I wanted to see an idea on screen the same day I had it. That's still my favourite part: turning a rough plan into something people can click on.",
    "These days I work mostly with Next.js and Tailwind, and I sweat the small stuff, like spacing, load time and keyboard navigation, as much as the features.",
  ],
  outside: "Away from the desk I follow tech news, play badminton, swim and trek.",
};
