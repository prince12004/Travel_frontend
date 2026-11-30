import type { Metadata } from "next";
import { RegionLanding } from "@/components/listing/region-landing";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Domestic Holidays in India", description: "India holiday packages to Kashmir, Kerala, Rajasthan, Goa, Himachal and more, with private cars and local guides.", path: "/domestic-holidays" });

export default function DomesticHolidaysPage() {
  return <RegionLanding region="Domestic" title="Domestic Holidays" subtitle="Houseboats, desert forts and Himalayan lakes, with private cars and local guides included." placement="page.holidays" />;
}
