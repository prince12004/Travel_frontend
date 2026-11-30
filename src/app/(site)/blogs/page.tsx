import type { Metadata } from "next";
import { BlogCard } from "@/components/listing/blog-card";
import { BlogCategoryNav } from "@/components/listing/blog-category-nav";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Travel Inspiration & Stories", description: "Destination guides, honeymoon ideas and practical travel tips from our travel desk.", path: "/blogs" });

export default async function BlogsPage() {
  const posts = await api.blogs.list();
  return (
    <>
      <PageHero title="Travel Inspiration & Stories" subtitle="Destination guides, honeymoon ideas and practical tips from our travel desk." placement="page.blogs" crumbs={[{ label: "Blogs" }]} compact />
      <Section>
        <BlogCategoryNav />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{posts.map((post) => <BlogCard key={post.slug} post={post} />)}</div>
      </Section>
    </>
  );
}
