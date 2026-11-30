import type { PricingRules, SiteSettings } from "@travel/types";
import { api } from "./api";

const BLANK: SiteSettings = { name: "", suffix: "", description: "", phone: "", phoneHref: "", email: "", address: "", hours: "", social: [], announcement: { offerText: "", offerHref: "", secondaryText: "" }, copyright: "" };

/**
 * Company details from Admin → Settings. Until they're saved the public site
 * shows the setup page instead of content (see app/(site)/layout.tsx); pages
 * still render behind it (Next renders them alongside the layout), so this
 * returns blank details rather than failing the build.
 */
export async function siteSettings(): Promise<SiteSettings> {
  return (await api.cms.site()) ?? BLANK;
}

const NO_RULES: PricingRules = { taxRates: { stay: 0, package: 0, vehicle: 0, services: 0 }, platformFee: { custom: 0, stay: 0, package: 0, flight: 0 }, longStayDiscount: { minNights: 1, percent: 0 }, childPackageFactor: 1 };

/**
 * Tax and fee rules from Admin → Settings. Like siteSettings(), pages behind
 * the setup page still render before they exist; the server refuses to price
 * anything (PRICING_NOT_CONFIGURED) until they're saved, so these zeros are
 * never charged.
 */
export async function pricingRules(): Promise<PricingRules> {
  return (await api.catalog.pricingRules()) ?? NO_RULES;
}
