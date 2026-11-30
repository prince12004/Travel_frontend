import { CalendarDays, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/listing/blog-card";
import { DestinationTile } from "@/components/site/destination-tile";
import { JsonLd, SeoSchema } from "@/components/site/json-ld";
import { PageHero } from "@/components/site/page-hero";
import { Prose, Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { siteSettings } from "@/lib/site";
import { formatDate } from "@/lib/format";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.blogs.list()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await api.blogs.get((await params).slug);
  if (!post) return {};
  return { ...pageMetadata({ title: post.title, description: post.excerpt, path: `/blogs/${post.slug}`, image: post.image, seo: post.seo }), openGraph: { type: "article", title: post.title, description: post.excerpt, images: [{ url: absoluteUrl(post.image) }], publishedTime: post.publishedAt } };
}

export default async function BlogPostPage({ params }: Props) {
  const post = await api.blogs.get((await params).slug);
  if (!post) notFound();
  const [posts, destinations, site] = await Promise.all([api.blogs.list(), Promise.all(post.relatedDestinationSlugs.map((slug) => api.destinations.get(slug))), siteSettings()]);
  const more = posts.filter((item) => item.slug !== post.slug).slice(0, 3);
  const related = destinations.filter((item): item is NonNullable<typeof item> => !!item);

  return (
    <>
      <SeoSchema seo={post.seo} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: post.title, description: post.excerpt, image: absoluteUrl(post.image), datePublished: post.publishedAt, author: { "@type": "Organization", name: post.author }, publisher: { "@type": "Organization", name: `${site.name} ${site.suffix}` }, mainEntityOfPage: absoluteUrl(`/blogs/${post.slug}`) }} />
      <PageHero
        title={post.title}
        subtitle={post.excerpt}
        image={post.image}
        crumbs={[{ label: "Blogs", href: "/blogs" }, { label: post.category, href: `/blogs/category/${post.categorySlug}` }, { label: post.title }]}
        eyebrow={<p className="flex flex-wrap gap-x-4 text-sm text-on-dark/90"><span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{formatDate(post.publishedAt)}</span><span className="flex items-center gap-1.5"><Clock className="size-4" aria-hidden />{post.readingTime}</span><span>{post.author}</span></p>}
      />
      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_300px]">
          <article><Prose sections={post.body} /></article>
          {related.length > 0 && (
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <h2 className="text-sm font-bold uppercase tracking-wider text-ink-muted">Destinations in this story</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-1">{related.map((destination) => <DestinationTile key={destination.slug} destination={destination} className="aspect-[4/3]" />)}</div>
            </aside>
          )}
        </div>
      </Section>
      <Section tone="surface">
        <div className="mb-6 flex items-end justify-between gap-4"><h2 className="font-display text-3xl font-semibold">More stories</h2><Link href="/blogs" className="text-sm font-semibold text-brand hover:underline">All stories →</Link></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{more.map((item) => <BlogCard key={item.slug} post={item} />)}</div>
      </Section>
    </>
  );
}
