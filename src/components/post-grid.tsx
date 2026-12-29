import Link from "next/link";
import { formatDate, type PostMeta } from "@/lib/blog";
import { PostPlate } from "@/components/post-plate";

/** The two newest posts lead at half width; the rest follow in thirds.
    `even` keeps every post at half width. */
export function PostGrid({ posts, even = false, heading: Heading = "h3" }: { posts: PostMeta[]; even?: boolean; heading?: "h2" | "h3" }) {
  return (
    <ul className="grid grid-cols-6 gap-x-7 gap-y-12">
      {posts.map((p, i) => (
        <li key={p.slug} className={`col-span-6 sm:col-span-3 ${even || i < 2 ? "" : "lg:col-span-2"}`}>
          <article className="group relative">
            <PostPlate post={p} />
            <Heading className="mt-5 text-xl font-medium leading-[1.32] tracking-[-0.015em] text-balance text-fg transition-colors group-hover:text-accent-text">
              <Link href={`/blog/${p.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">
                {p.title}
              </Link>
            </Heading>
            <p className="mt-2">{p.excerpt}</p>
            <p className="mt-2.5 text-[0.9375rem] text-muted">
              <time dateTime={p.date}>{formatDate(p.date)}</time>
              {p.readingTime && `, ${p.readingTime} read`}
            </p>
          </article>
        </li>
      ))}
    </ul>
  );
}
