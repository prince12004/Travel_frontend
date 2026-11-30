import { FileWarning } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/page-hero";
import { Prose, Section } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { SeoSchema } from "@/components/site/json-ld";
import { pageMetadata } from "@/lib/seo";

/** Content pages managed in the CMS: About Us and the policies. */
const SLUGS = ["about-us", "privacy-policy", "terms-and-conditions", "cancellation-policy", "refund-policy", "cookie-policy"];

type Props = { params: Promise<{ page: string }> };

// Pages added in Admin after a deploy render on first visit; unknown slugs 404.
export const dynamicParams = true;

export function generateStaticParams() {
  return SLUGS.map((page) => ({ page }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await api.cms.page((await params).page);
  if (!page) return {};
  return pageMetadata({ title: page.title, description: page.summary, path: `/${page.slug}`, seo: page.seo });
}

export default async function ContentPage({ params }: Props) {
  const page = await api.cms.page((await params).page);
  if (!page) notFound();
  const isPolicy = page.slug !== "about-us";
  return (
    <>
      <SeoSchema seo={page.seo} />
      <PageHero title={page.title} subtitle={isPolicy ? `Last updated ${formatDate(page.updatedAt)}` : page.summary} placement={isPolicy ? undefined : "page.info"} crumbs={[{ label: page.title }]} compact />
      <Section>
        {isPolicy && (
          <p className="mb-8 flex max-w-3xl items-start gap-2 rounded-md border border-accent bg-accent/10 px-4 py-3 text-sm text-accent-ink">
            <FileWarning className="mt-0.5 size-4 shrink-0" aria-hidden /> {page.summary}
          </p>
        )}
        <Prose sections={page.sections} />
        {!isPolicy && (
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild><Link href="/holidays">Explore holidays</Link></Button>
            <Button variant="outline" asChild><Link href="/contact-us">Talk to us</Link></Button>
          </div>
        )}
      </Section>
    </>
  );
}
