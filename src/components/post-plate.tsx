import Image from "next/image";
import type { ReactNode } from "react";
import type { PostMeta } from "@/lib/blog";

/* A small drawing of what each article explains, on one 400 x 250 grid and in
   the theme's colours. A post without a drawing shows its cover image. */

type Tone = "sheet" | "ghost" | "accent" | "soft";

function Box({ at: [x, y, w, h], tone = "ghost", r = 3 }: { at: [number, number, number, number]; tone?: Tone; r?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={r} className={`plate-${tone}`} />;
}
const Sheet = ({ at }: { at: [number, number, number, number] }) => <Box at={at} tone="sheet" r={8} />;

const drawings: Record<string, ReactNode> = {
  "is-your-website-ready-for-ai-agents": (
    <>
      <Sheet at={[70, 45, 260, 160]} />
      <text x="94" y="80" className="plate-label">AI readiness</text>
      <text x="306" y="80" textAnchor="end" className="plate-text">1 of 5</text>
      {[0, 1, 2, 3, 4].map((i) => (
        <Box key={i} at={[94 + i * 43.5, 98, 38, 8]} tone={i ? "ghost" : "accent"} r={4} />
      ))}
      {[150, 190, 120].map((w, i) => (
        <Box key={w} at={[94, 132 + i * 20, w, 7]} />
      ))}
    </>
  ),
  "monorepo-for-marketing-sites": (
    <>
      <path className="plate-line" d="M200 92V122M80 150V122H320V150M160 122V150M240 122V150" />
      <Sheet at={[140, 50, 120, 42]} />
      <text x="200" y="76" textAnchor="middle" className="plate-label">One repository</text>
      {[50, 130, 210, 290].map((x, i) => (
        <g key={x}>
          <Sheet at={[x, 150, 60, 56]} />
          <Box at={[x + 10, 162, 40, i === 1 ? 14 : 8]} tone={i === 1 ? "accent" : "ghost"} />
          <Box at={[x + 10, 184, 26, 5]} />
        </g>
      ))}
    </>
  ),
  "bootstrap-to-tailwind-migration": (
    <>
      <Sheet at={[56, 45, 178, 112]} />
      <text x="76" y="74" className="plate-text">btn btn-primary</text>
      <path className="plate-line" d="M74 70H172" />
      <Box at={[76, 90, 70, 26]} r={4} />
      <Sheet at={[166, 93, 178, 112]} />
      <text x="186" y="122" className="plate-label">rounded-md px-4</text>
      <Box at={[186, 140, 82, 32]} tone="accent" r={6} />
    </>
  ),
  "ai-page-building-brand-guardrails": (
    <>
      <Sheet at={[56, 45, 92, 160]} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} at={[70, 60 + i * 34, 64, 24]} tone={i === 1 ? "soft" : "ghost"} r={4} />
      ))}
      <Sheet at={[186, 45, 158, 160]} />
      <Box at={[200, 60, 130, 38]} r={4} />
      <Box at={[200, 106, 130, 44]} tone="soft" r={4} />
      <rect x="200" y="106" width="130" height="44" rx="4" className="plate-wire" />
      <Box at={[200, 158, 61, 32]} r={4} />
      <Box at={[269, 158, 61, 32]} r={4} />
      <path className="plate-wire" d="M134 106C164 106 168 128 196 128" />
    </>
  ),
  "wordpress-to-headless-nextjs": (
    <>
      <Sheet at={[50, 65, 116, 120]} />
      <text x="66" y="92" className="plate-label">WordPress</text>
      <Box at={[66, 106, 84, 7]} />
      <Box at={[66, 121, 70, 7]} />
      <Box at={[66, 136, 78, 7]} />
      <Box at={[66, 155, 40, 16]} r={4} />
      <path className="plate-wire" d="M166 125H234" />
      <circle cx="200" cy="125" r="5" className="plate-accent" />
      <Sheet at={[234, 65, 116, 120]} />
      <text x="250" y="92" className="plate-label">Next.js</text>
      <Box at={[250, 104, 84, 36]} tone="soft" r={4} />
      <Box at={[250, 150, 38, 20]} r={4} />
      <Box at={[296, 150, 38, 20]} r={4} />
    </>
  ),
};

export function PostPlate({ post, wide = false }: { post: PostMeta; wide?: boolean }) {
  const drawing = drawings[post.slug];
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-plate ${wide ? "aspect-[16/10] sm:aspect-[21/9]" : "aspect-[16/10]"}`}>
      {drawing ? (
        <svg viewBox="0 0 400 250" className="block size-full" aria-hidden="true">
          {drawing}
        </svg>
      ) : (
        post.cover && (
          <Image src={post.cover} alt={post.coverAlt} fill sizes={wide ? "(min-width: 1160px) 1080px, 100vw" : "(min-width: 860px) 540px, 100vw"} className="object-cover" />
        )
      )}
    </div>
  );
}
