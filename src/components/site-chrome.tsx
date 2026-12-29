import Link from "next/link";
import { site } from "@/content";
import { ThemeToggle } from "@/components/theme-toggle";

// Phones show only the links marked `phone`; the rest are a scroll away.
const nav = [
  { href: "/#experience", label: "Experience" },
  { href: "/blog", label: "Writing", phone: true },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact", phone: true },
];

export function SiteHeader({ active }: { active?: string }) {
  return (
    <header>
      <a
        href="#main"
        className="btn sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:px-5"
      >
        Skip to content
      </a>
      <div className="wrap flex h-[84px] items-center justify-between gap-3 text-[0.9375rem] sm:text-base">
        <Link href="/" className="whitespace-nowrap py-2.5 font-semibold text-fg">
          {site.fullName}
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-3 sm:gap-7">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.label === active ? "page" : undefined}
              className={`py-2.5 transition-colors hover:text-fg aria-[current=page]:text-fg ${item.phone ? "" : "max-sm:hidden"}`}
            >
              {item.label}
            </Link>
          ))}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="wrap flex flex-wrap items-center gap-x-7 gap-y-2 pb-24 pt-14 text-[0.9375rem] text-muted sm:pb-9">
      <p>© 2026 {site.fullName}</p>
      <a href="/blog/rss.xml" className="py-1 hover:text-fg">
        RSS feed
      </a>
    </footer>
  );
}
