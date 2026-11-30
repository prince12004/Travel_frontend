import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { absoluteUrl } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { JsonLd } from "./json-ld";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, tone = "light", className }: { items: Crumb[]; tone?: "light" | "dark"; className?: string }) {
  const trail = [{ label: "Home", href: "/" }, ...items];
  return (
    <nav aria-label="Breadcrumb" className={cn("text-xs", className)}>
      <ol className="flex flex-wrap items-center gap-1">
        {trail.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-1">
            {index > 0 && <ChevronRight className={cn("size-3", tone === "dark" ? "text-on-dark/60" : "text-ink-muted")} aria-hidden />}
            {item.href && index < trail.length - 1 ? (
              <Link href={item.href} className={cn("hover:underline", tone === "dark" ? "text-on-dark/85" : "text-ink-muted")}>{item.label}</Link>
            ) : (
              <span aria-current="page" className={cn("font-semibold", tone === "dark" ? "text-on-dark" : "text-ink")}>{item.label}</span>
            )}
          </li>
        ))}
      </ol>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.label, item: item.href ? absoluteUrl(item.href) : undefined })) }} />
    </nav>
  );
}
