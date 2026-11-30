import type { Category } from "@travel/types";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CustomPackageCta } from "@/components/listing/custom-cta";
import { PackageExplorer } from "@/components/listing/package-explorer";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { SeoSchema } from "@/components/site/json-ld";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

/** Finds an active package category or subcategory, with its parent. */
async function findCategory(slug: string) {
  const tree = await api.catalog.categories("package");
  for (const main of tree) {
    if (main.slug === slug) return { tree, category: main, parent: null as Category | null };
    const child = main.children.find((item) => item.slug === slug);
    if (child) return { tree, category: child, parent: main };
  }
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const match = await findCategory((await params).slug);
  if (!match) return {};
  const { category } = match;
  return pageMetadata({ title: /holidays?$/i.test(category.name) ? `${category.name} Packages` : `${category.name} Holiday Packages`, description: category.description || `${category.name} holiday packages.`, path: `/holidays/category/${category.slug}`, image: category.image ?? undefined, seo: category.seo });
}

/** A package category page (Admin → Categories): its packages, with its subcategories as filters. */
export default async function CategoryPage({ params }: Props) {
  const match = await findCategory((await params).slug);
  if (!match) notFound();
  const { tree, category, parent } = match;
  const [packages, destinations] = await Promise.all([api.packages.list({ category: category.slug }), api.destinations.list()]);
  const options = destinations.filter((item) => packages.some((pkg) => pkg.destinationSlugs.includes(item.slug)));
  const crumbs = [{ label: "Holidays", href: "/holidays" }, ...(parent ? [{ label: parent.name, href: `/holidays/category/${parent.slug}` }] : []), { label: category.name }];
  return (
    <>
      <SeoSchema seo={category.seo} />
      <PageHero title={/holidays?$/i.test(category.name) ? category.name : `${category.name} Holidays`} subtitle={category.description ?? undefined} image={category.image} crumbs={crumbs} compact>
        {category.children.length > 0 && (
          <ul className="mt-6 flex flex-wrap gap-2">
            {category.children.map((child) => <li key={child.slug}><Link href={`/holidays/category/${child.slug}`} className="inline-flex h-9 items-center rounded-md border border-current/30 px-3 text-sm font-semibold hover:border-accent hover:text-accent">{child.name}</Link></li>)}
          </ul>
        )}
      </PageHero>
      <Section>
        <Suspense><PackageExplorer packages={packages} destinations={options} categoryTree={tree} locked={{ category: category.slug }} /></Suspense>
        <div className="mt-12"><CustomPackageCta /></div>
      </Section>
    </>
  );
}
