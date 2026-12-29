"use client";

import { useState, type ReactNode } from "react";

/* The hero demo: a page put together from reusable sections, each of which can
   be switched on or off. */

const Bar = ({ className = "" }: { className?: string }) => <span className={`block h-2 w-12 rounded bg-ghost ${className}`} />;

const sections: { name: string; preview: ReactNode }[] = [
  {
    name: "Navigation",
    preview: (
      <div className="flex items-center gap-2.5">
        <span className="mr-auto h-3.5 w-[26px] rounded bg-fg" />
        <Bar />
        <Bar />
        <Bar />
      </div>
    ),
  },
  {
    name: "Hero",
    preview: (
      <div className="grid grid-cols-[1.2fr_1fr] items-center gap-5 rounded-xl bg-plate p-4 sm:p-6">
        <div>
          <p className="text-[clamp(17px,1.9vw,24px)] font-medium leading-tight tracking-[-0.02em] text-fg">Your headline goes here</p>
          <span className="mt-3.5 block h-[22px] w-[72px] rounded-md bg-accent" />
        </div>
        <span className="h-[clamp(76px,8vw,104px)] rounded-lg bg-gradient-to-br from-accent-soft to-accent" />
      </div>
    ),
  },
  {
    name: "Features",
    preview: (
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="rounded-[10px] border border-line px-2 py-2.5 sm:px-3 sm:py-3.5">
            <Bar className="max-w-full bg-line-strong" />
            <Bar className="mt-2 w-4/5" />
          </div>
        ))}
      </div>
    ),
  },
  {
    name: "Quote",
    preview: (
      <div className="grid justify-items-center gap-2 rounded-[10px] bg-plate p-4">
        <Bar className="w-3/5 bg-line-strong" />
        <Bar className="w-2/5 bg-line-strong" />
      </div>
    ),
  },
  {
    name: "Call to action",
    preview: (
      <div className="flex items-center justify-between rounded-[10px] bg-fg p-4">
        <Bar className="w-2/5 bg-muted" />
        <span className="h-5 w-16 rounded-md bg-bg" />
      </div>
    ),
  },
];

export function SectionBuilder() {
  const [on, setOn] = useState(() => sections.map(() => true));

  return (
    <div className="-mx-2 grid items-center gap-4 rounded-3xl bg-plate p-[clamp(18px,4.4vw,56px)] sm:mx-0 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-9">
      <div role="group" aria-label="Page sections" className="grid grid-cols-2 rounded-2xl bg-surface p-3 lg:grid-cols-1 lg:shadow-[var(--shadow)]">
        {sections.map((s, i) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={on[i]}
            onClick={() => setOn((v) => v.map((x, j) => (j === i ? !x : x)))}
            className="group flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[10px] px-2.5 text-left text-base text-fg hover:bg-bg-alt focus-visible:outline-offset-0 aria-[pressed=false]:text-muted"
          >
            <span className="h-[22px] w-[22px] shrink-0 rounded-[5px] bg-ghost transition-colors group-aria-pressed:bg-accent lg:w-[34px]" aria-hidden="true" />
            {s.name}
          </button>
        ))}
      </div>
      <div aria-hidden="true" className="min-h-[372px] rounded-2xl bg-surface p-[clamp(14px,2vw,26px)] pb-0! shadow-[var(--shadow)] sm:min-h-[440px]">
        {sections.map((s, i) => (
          <div
            key={s.name}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ${on[i] ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
          >
            <div className="overflow-hidden">
              <div className="pb-[clamp(14px,2vw,26px)]">{s.preview}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
