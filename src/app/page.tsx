import { about, aiWorkflow, experience, home, site, skills } from "@/content";
import { PostGrid } from "@/components/post-grid";
import { SectionBuilder } from "@/components/section-builder";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getAllPosts } from "@/lib/blog";

// Structured data (schema.org) so search engines understand who this site is about.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${site.url}/#person`,
      name: site.fullName,
      alternateName: [site.brand, site.name],
      url: site.url,
      email: `mailto:${site.email}`,
      jobTitle: "Senior Software Development Engineer – Web",
      worksFor: { "@type": "Organization", name: site.company },
      address: { "@type": "PostalAddress", addressLocality: site.location, addressRegion: "Karnataka", addressCountry: "IN" },
      sameAs: site.socials.map((s) => s.href),
      knowsAbout: ["Next.js", "React", "Tailwind CSS", "Headless CMS", "WordPress", "HubSpot", "JavaScript", "Web performance", "Accessibility", "AI-assisted development", "Claude", "Cursor"],
      description: site.seoDescription,
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      url: site.url,
      name: site.brand,
      alternateName: [site.fullName, "vishnuvardhan.net"],
      author: { "@id": `${site.url}/#person` },
      inLanguage: "en",
    },
  ],
};

// "Apr 2026 — Present" reads better as "Apr 2026 to now" in a sentence-case table.
const period = (p: string) => p.replace(" — ", " to ").replace("Present", "now");

function SectionHead({ title, children }: { title: string; children: string }) {
  return (
    <div className="mb-[clamp(32px,4vw,56px)] grid items-end gap-x-12 gap-y-4 lg:grid-cols-2">
      <h2 className="title-lg">{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export default function Home() {
  const posts = getAllPosts().slice(0, 5);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader />

      <main id="main" className="flex-1">
        <div className="wrap pb-[clamp(48px,6vw,80px)] pt-[clamp(48px,8vw,112px)]">
          <h1 className="title-xl max-w-[15.5em]">{home.headline}</h1>
          <p className="mt-6 max-w-[36em] text-[clamp(1.125rem,1.6vw,1.25rem)]">{home.lead}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a href={`mailto:${site.email}`} className="btn">Email me</a>
            <a href={site.resumeUrl} download className="btn btn-quiet">Download résumé</a>
          </div>
        </div>

        <div className="wrap">
          <SectionBuilder />
          <p className="mt-4 text-[0.9375rem] text-muted">{home.builderCaption}</p>
        </div>

        <section id="experience" className="section">
          <div className="wrap">
            <SectionHead title="Experience">{home.experience}</SectionHead>
            <ol>
              {[...experience].reverse().map((job) => (
                <li key={job.period} className="grid gap-x-8 gap-y-1 border-t border-line py-6 lg:grid-cols-[3fr_4fr_6fr]">
                  <p className="text-muted">{period(job.period)}</p>
                  <div>
                    <h3 className="title-sm">{job.role.replace(" – ", ", ")}</h3>
                    <p>{job.company}</p>
                  </div>
                  <p>{job.short}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="skills" className="section bg-bg-alt">
          <div className="wrap">
            <SectionHead title="How I work with AI">{home.ai}</SectionHead>
            <ul className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-10">
              {aiWorkflow.map((item) => (
                <li key={item.tool}>
                  <h3 className="title-sm">{item.tool}</h3>
                  <p className="mt-1.5">{item.what}</p>
                </li>
              ))}
            </ul>
            <ul className="mt-[clamp(48px,6vw,80px)] grid gap-x-10 gap-y-7 border-t border-line-strong pt-[clamp(40px,5vw,64px)] sm:grid-cols-2 lg:grid-cols-4">
              {skills.map((group) => (
                <li key={group.group}>
                  <h3 className="title-sm">{group.group}</h3>
                  <p className="mt-1.5">{group.items.join(", ")}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {posts.length > 0 && (
          <section id="writing" className="section">
            <div className="wrap">
              <SectionHead title="Writing">{home.writing}</SectionHead>
              <PostGrid posts={posts} />
            </div>
          </section>
        )}

        <section id="about" className="section bg-bg-alt">
          <div className="wrap grid gap-x-12 gap-y-6 lg:grid-cols-2">
            <h2 className="title-lg">About</h2>
            <div className="space-y-5">
              <p className="text-[clamp(1.25rem,2vw,1.5rem)] leading-[1.45] tracking-[-0.01em] text-fg">{about.paragraphs[0]}</p>
              {about.paragraphs.slice(1).map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p>{about.outside}</p>
            </div>
          </div>
        </section>

        <section id="contact" className="wrap grid items-end gap-x-16 gap-y-8 pt-[clamp(64px,8vw,112px)] lg:grid-cols-[3fr_2fr]">
          <h2 className="title-xl text-[clamp(2rem,4.4vw,3.5rem)]">{home.contact}</h2>
          <div>
            <a href={`mailto:${site.email}`} className="btn">{site.email}</a>
            <p className="mt-4">{home.reply}</p>
            <ul className="flex flex-wrap gap-x-7">
              {site.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="link inline-block py-2.5">{s.label}</a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
