import type { IconItem } from "@travel/api-client";
import { iconFor } from "./section-icons";

/** Short trust points under the hero, from Admin → Homepage → Trust bar. */
export function TrustBar({ items }: { items: IconItem[] }) {
  if (!items.length) return null;
  return (
    <section aria-label="Why travellers trust us" className="border-b border-line bg-canvas">
      <ul className="container-page grid grid-cols-2 lg:grid-cols-4">
        {items.map((item, index) => (
          <li key={item.title} className={`flex flex-col gap-3 px-1 py-6 sm:flex-row sm:items-start sm:gap-4 md:py-8 lg:px-6 ${index % 2 === 1 ? "border-l border-line pl-4 lg:pl-6" : ""} ${index === 2 ? "lg:border-l lg:pl-6" : ""} ${index > 1 ? "border-t border-line lg:border-t-0" : ""} ${index === 0 ? "lg:pl-0" : ""}`}>
            {(() => { const Icon = iconFor(item.icon); return <Icon className="size-7 shrink-0 text-brand" strokeWidth={1.5} aria-hidden />; })()}
            <div>
              <h3 className="text-sm font-bold text-ink md:text-base">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted md:text-sm">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
