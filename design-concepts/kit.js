/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-unused-expressions -- plain script shared by the pages in this folder */
// Drawings share one grid (400 x 250) and take their colours from the page's tokens.
const R = (x, y, w, h, c, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"/>`;
const sheet = (x, y, w, h) => R(x, y, w, h, 'a', 8);
const plates = {
  'is-your-website-ready-for-ai-agents': () => sheet(70, 45, 260, 160) + `<text x="94" y="80" class="k">AI readiness</text><text x="306" y="80" text-anchor="end">1 of 5</text>` + [0, 1, 2, 3, 4].map(i => R(94 + i * 43.5, 98, 38, 8, i ? 'g' : 'c', 4)).join('') + [0, 1, 2].map(i => R(94, 132 + i * 20, [150, 190, 120][i], 7, 'g', 3.5)).join(''),
  'monorepo-for-marketing-sites': () => `<path class="l" d="M200 92V122M80 150V122H320V150M160 122V150M240 122V150"/>` + sheet(140, 50, 120, 42) + `<text x="200" y="76" text-anchor="middle" class="k">One repository</text>` + [50, 130, 210, 290].map((x, i) => sheet(x, 150, 60, 56) + R(x + 10, 162, 40, i === 1 ? 14 : 8, i === 1 ? 'c' : 'g') + R(x + 10, 184, 26, 5, 'g')).join(''),
  'bootstrap-to-tailwind-migration': () => sheet(56, 45, 178, 112) + sheet(166, 93, 178, 112) + `<text x="76" y="74">btn btn-primary</text><path class="l" d="M74 70H172"/>` + R(76, 90, 70, 26, 'g', 4) + `<text x="186" y="122" class="k">rounded-md px-4</text>` + R(186, 140, 82, 32, 'c', 6),
  'ai-page-building-brand-guardrails': () => sheet(56, 45, 92, 160) + [0, 1, 2, 3].map(i => R(70, 60 + i * 34, 64, 24, i === 1 ? 't' : 'g', 4)).join('') + sheet(186, 45, 158, 160) + R(200, 60, 130, 38, 'g', 4) + R(200, 106, 130, 44, 't', 4) + `<rect x="200" y="106" width="130" height="44" rx="4" class="s"/>` + R(200, 158, 61, 32, 'g', 4) + R(269, 158, 61, 32, 'g', 4) + `<path class="s" d="M134 106C164 106 168 128 196 128"/>`,
  'wordpress-to-headless-nextjs': () => sheet(50, 65, 116, 120) + `<text x="66" y="92" class="k">WordPress</text>` + R(66, 106, 84, 7, 'g') + R(66, 121, 70, 7, 'g') + R(66, 136, 78, 7, 'g') + R(66, 155, 40, 16, 'g', 4) + `<path class="s" d="M166 125H234"/><circle cx="200" cy="125" r="5" class="c"/>` + sheet(234, 65, 116, 120) + `<text x="250" y="92" class="k">Next.js</text>` + R(250, 104, 84, 36, 't', 4) + R(250, 150, 38, 20, 'g', 4) + R(296, 150, 38, 20, 'g', 4),
};
const plate = p => `<div class="plate"><svg viewBox="0 0 400 250" aria-hidden="true">${plates[p.s]()}</svg></div>`;
const ext = 'target="_blank" rel="noreferrer"';
const links = () => {
  const h = { mail: 'mailto:' + D.email, resume: D.resume, linkedin: D.linkedin, github: D.github };
  document.querySelectorAll('[data-to]').forEach(a => { a.href = h[a.dataset.to]; if (a.dataset.to !== 'mail') { a.target = '_blank'; a.rel = 'noreferrer'; } if (a.hasAttribute('data-show')) a.textContent = D.email; });
};
