import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogCard } from "@/components/listing/blog-card";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";
import { BlogCategoryNav } from "@/components/listing/blog-category-nav";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await api.blogs.categories()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = (await api.blogs.categories()).find((item) => item.slug === slug);
  if (!category) return {};
  return pageMetadata({ title: `${category.name} stories`, description: category.description, path: `/blogs/category/${category.slug}` });
}

export default async function BlogCategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = (await api.blogs.categories()).find((item) => item.slug === slug);
  if (!category) notFound();
  const posts = await api.blogs.list({ category: slug });
  return (
    <>
      <PageHero title={category.name} subtitle={category.description} crumbs={[{ label: "Blogs", href: "/blogs" }, { label: category.name }]} />
      <Section>
        <BlogCategoryNav active={slug} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{posts.map((post) => <BlogCard key={post.slug} post={post} />)}</div>
      </Section>
    </>
  );
}
