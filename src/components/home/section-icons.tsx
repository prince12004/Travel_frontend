import { BadgeIndianRupee, CalendarCheck, Globe2, Headset, Heart, LifeBuoy, Map, ShieldCheck, Sparkles, Star, Tags, UserRoundCheck, type LucideIcon } from "lucide-react";

/** Icons staff can choose for trust and "why choose us" items in Admin → Homepage (same keys as the API). */
export const SECTION_ICONS: Record<string, LucideIcon> = {
  experts: UserRoundCheck, price: Tags, secure: ShieldCheck, support: Headset, custom: Sparkles, planning: CalendarCheck,
  assistance: LifeBuoy, map: Map, calendar: CalendarCheck, star: Star, heart: Heart, globe: Globe2,
};
export const iconFor = (key: string) => SECTION_ICONS[key] ?? BadgeIndianRupee;
