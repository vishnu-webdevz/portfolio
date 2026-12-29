import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cacheLife } from "next/cache";
import { formatDate, getAllPosts, getPost, getPostSlugs } from "@/lib/blog";
import { site } from "@/content";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { PostGrid } from "@/components/post-grid";
import { PostPlate } from "@/components/post-plate";
import { ReadingProgress } from "@/components/reading-progress";

export function generateStaticParams() {
  return getPostSlugs().map((slug) => ({ slug }));
}

async function loadPost(slug: string) {
  "use cache";
  cacheLife("max");
  return getPost(slug);
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await loadPost((await params).slug);
  if (!post) return {};
  const url = `/blog/${post.slug}`;
  return {
    title: `${post.title} — ${site.brand}`,
    description: post.excerpt,
    keywords: post.tags,
    authors: [{ name: post.author }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: post.title,
      description: post.excerpt,
      publishedTime: post.date,
      authors: [post.author],
      tags: post.tags,
      images: [{ url: post.cover, width: 1600, height: 900, alt: post.coverAlt }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.excerpt, images: [post.cover] },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = await loadPost((await params).slug);
  if (!post) notFound();

  const others = getAllPosts().filter((p) => p.slug !== post.slug).slice(0, 2);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: `${site.url}${post.cover}`,
    datePublished: post.date,
    author: { "@type": "Person", name: post.author, url: site.url },
    keywords: post.tags.join(", "),
    mainEntityOfPage: `${site.url}/blog/${post.slug}`,
  };

  return (
    <>
      <ReadingProgress targetId="post-body" />
      <SiteHeader active="Writing" />
      <main id="main" className="flex-1">
        <article className="wrap pt-[clamp(32px,5vw,64px)]">
          <header>
            <h1 className="title-xl max-w-[17em] text-[clamp(2.125rem,4.4vw,3.375rem)]">{post.title}</h1>
            <p className="mt-6 max-w-[38em] text-[clamp(1.125rem,1.6vw,1.25rem)]">{post.excerpt}</p>
            <p className="mb-10 mt-6 text-[0.9375rem] text-muted">
              By {post.author}, <time dateTime={post.date}>{formatDate(post.date)}</time>
              {post.readingTime && `, ${post.readingTime} read`}
            </p>
            <PostPlate post={post} wide />
          </header>

          <div className="grid gap-16 py-[clamp(48px,6vw,80px)] lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="min-w-0 max-w-[720px]">
              <div id="post-body" className="post-body" dangerouslySetInnerHTML={{ __html: post.html }} />
              {post.tags.length > 0 && <p className="mt-12 border-t border-line pt-6 text-[0.9375rem] text-muted">Topics: {post.tags.join(", ")}</p>}
            </div>
            {post.toc.length > 0 && (
              <aside className="hidden lg:block">
                <nav aria-label="On this page" className="sticky top-8 max-h-[calc(100dvh-8rem)] overflow-y-auto text-[0.9375rem]">
                  <p className="font-semibold text-fg">On this page</p>
                  <ol className="mt-3">
                    {post.toc
                      .filter((t) => t.depth === 2)
                      .map((t) => (
                        <li key={t.id}>
                          <a href={`#${t.id}`} className="block py-1.5 leading-snug text-muted transition-colors hover:text-fg">
                            {t.text}
                          </a>
                        </li>
                      ))}
                  </ol>
                </nav>
              </aside>
            )}
          </div>
        </article>

        {others.length > 0 && (
          <section className="section bg-bg-alt">
            <div className="wrap">
              <div className="mb-10 flex flex-wrap items-baseline justify-between gap-4">
                <h2 className="title-lg">Keep reading</h2>
                <Link href="/blog" className="link py-2">All posts</Link>
              </div>
              <PostGrid posts={others} even />
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
