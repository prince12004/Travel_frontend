import { Blog } from "@/components/home/blog";
import { Destinations } from "@/components/home/destinations";
import { DomesticHolidays } from "@/components/home/domestic-holidays";
import { Hero } from "@/components/home/hero";
import { InternationalHolidays } from "@/components/home/international-holidays";
import { Newsletter } from "@/components/home/newsletter";
import { Offers } from "@/components/home/offers";
import { Packages } from "@/components/home/packages";
import { Testimonials } from "@/components/home/testimonials";
import { TrustBar } from "@/components/home/trust-bar";
import { WhyChooseUs } from "@/components/home/why-choose-us";
import { api } from "@/lib/api";
import { siteSettings } from "@/lib/site";
import { searchCatalog } from "@/lib/catalog";

export default async function HomePage() {
  const [content, international, domestic, packages, posts, catalog, site] = await Promise.all([
    api.cms.homepage(),
    api.destinations.list({ region: "International", featured: true }),
    api.destinations.list({ region: "Domestic", featured: true }),
    api.packages.list(),
    api.blogs.list(),
    searchCatalog(),
    siteSettings(),
  ]);
  const heading = (key: string) => content.headings[key];
  const shown = (key: string) => !(content.hidden ?? []).includes(key);
  return (
    <>
      <Hero catalog={catalog} content={content.hero} siteName={`${site.name} ${site.suffix}`.trim()} />
      {shown("trust") && <TrustBar items={content.trust} />}
      {shown("offers") && content.offers.length > 0 && <Offers offers={content.offers} heading={heading("offers")} />}
      {shown("destinations") && international.length + domestic.length > 0 && <Destinations international={international} domestic={domestic.slice(0, 8)} heading={heading("destinations")} />}
      {shown("packages") && packages.length > 0 && <Packages packages={packages.slice(0, 12)} filters={content.packageFilters} heading={heading("packages")} />}
      {shown("collections") && content.collections.length > 0 && <InternationalHolidays collections={content.collections} heading={heading("collections")} />}
      {shown("india") && content.indiaHighlights.length > 0 && <DomesticHolidays highlights={content.indiaHighlights} heading={heading("india")} />}
      {shown("why") && <WhyChooseUs items={content.why.items} image={content.why.image} heading={heading("why")} />}
      {shown("blog") && posts.length > 0 && <Blog posts={posts} heading={heading("blog")} />}
      {shown("testimonials") && content.testimonials.length > 0 && <Testimonials testimonials={content.testimonials} heading={heading("testimonials")} />}
      {shown("newsletter") && <Newsletter title={heading("newsletter")?.title ?? ""} subtitle={content.newsletterSubtitle} image={content.newsletterImage} />}
    </>
  );
}
