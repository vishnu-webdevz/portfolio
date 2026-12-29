import type { Metadata } from "next";
import { getAllPosts } from "@/lib/blog";
import { home, site } from "@/content";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { PostGrid } from "@/components/post-grid";

export const metadata: Metadata = {
  title: `Blog — ${site.brand}, Next.js & WordPress Developer`,
  description: "Notes on building fast websites: headless WordPress, Next.js, design systems and AI-assisted development.",
  alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/rss.xml" } },
  openGraph: {
    title: `Blog — ${site.brand}`,
    description: "Notes on building fast websites: headless WordPress, Next.js, design systems and AI-assisted development.",
    type: "website",
    url: "/blog",
  },
};

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <>
      <SiteHeader active="Writing" />
      <main id="main" className="wrap flex-1 pb-[clamp(48px,6vw,80px)] pt-[clamp(40px,6vw,80px)]">
        <h1 className="title-xl">Writing</h1>
        <p className="mb-[clamp(40px,5vw,72px)] mt-5 max-w-[36em] text-[clamp(1.125rem,1.6vw,1.25rem)]">{home.writing}</p>
        {posts.length > 0 ? <PostGrid posts={posts} heading="h2" /> : <p>No posts yet. Check back soon.</p>}
      </main>
      <SiteFooter />
    </>
  );
}
