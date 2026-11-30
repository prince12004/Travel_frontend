import type { Metadata } from "next";
import { PackageBuilder } from "@/components/builder/package-builder";
import { PageHero } from "@/components/site/page-hero";
import { Section } from "@/components/site/section";
import { api } from "@/lib/api";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Make Your Own Holiday Package", description: "Build a custom holiday: choose destinations, stays, a private vehicle and add-ons, and see the price update live.", path: "/custom-holiday-package" });

export default async function CustomPackagePage() {
  const [properties, vehicles, services] = await Promise.all([api.properties.list(), api.catalog.vehicles(), api.catalog.services()]);
  return (
    <>
      <PageHero title="Make Your Own Package" subtitle="Pick your destinations, stays, vehicle and extras. The price updates as you go, and your progress is saved so you can come back later." placement="page.custom-package" crumbs={[{ label: "Holidays", href: "/holidays" }, { label: "Make Your Own Package" }]} compact />
      <Section className="py-8 md:py-12">
        <PackageBuilder catalog={{ properties, vehicles, services }} />
      </Section>
    </>
  );
}
