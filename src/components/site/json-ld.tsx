/** Structured data for search engines. `<` is escaped so content can't close the tag. */
export function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** Extra JSON-LD entered in Admin → SEO (re-serialised, so only valid JSON reaches the page). */
export function SeoSchema({ seo }: { seo?: { structuredData?: string } }) {
  if (!seo?.structuredData) return null;
  try {
    const data = JSON.parse(seo.structuredData) as Record<string, unknown> | Record<string, unknown>[];
    return typeof data === "object" && data !== null ? <JsonLd data={data} /> : null;
  } catch {
    return null;
  }
}
