"use client";

/** Switches between light and dark and remembers the choice. The icon follows
    data-theme in CSS, so there is no state to sync after the first paint. */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between light and dark"
      className="-mr-2.5 grid size-11 shrink-0 max-sm:-ml-2 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:text-fg"
    >
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="in-data-[theme=dark]:hidden" d="M16.5 11.800A7 7 0 0 1 8.2 3.500a7 7 0 1 0 8.3 8.300z" />
        <g className="hidden in-data-[theme=dark]:block">
          <circle cx="10" cy="10" r="3.5" />
          <path d="M10 2v1.500M10 16.500V18M2 10h1.500M16.5 10H18M4.3 4.300l1.1 1.100M14.6 14.600l1.1 1.100M4.3 15.700l1.1-1.100M14.6 5.400l1.1-1.1" />
        </g>
      </svg>
    </button>
  );
}
