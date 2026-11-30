import type { Metadata } from "next";
import { OfferGrid } from "@/components/listing/offer-grid";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Travel Offers & Deals", description: "Current offers on flights, hotels, holiday packages and honeymoons.", path: "/offers" });

export default async function OffersPage() {
  const offers = await api.cms.offers();
  return (
    <>
      <PageHero title="Exclusive Travel Deals & Offers" subtitle="Current savings on flights, stays and holidays. Apply the code at checkout or quote it to your consultant." placement="page.offers" crumbs={[{ label: "Offers" }]} compact />
      <Section><OfferGrid offers={offers} /></Section>
    </>
  );
}
