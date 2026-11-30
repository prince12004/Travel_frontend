import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({ children, tone = "canvas", className, id }: { children: ReactNode; tone?: "canvas" | "surface"; className?: string; id?: string }) {
  return (
    <section id={id} className={cn("py-12 md:py-20", tone === "surface" && "bg-surface", className)}>
      <div className="container-page">{children}</div>
    </section>
  );
}

export function Prose({ sections }: { sections: { heading?: string; paragraphs: string[] }[] }) {
  return (
    <div className="max-w-3xl space-y-8">
      {sections.map((section, index) => (
        <div key={section.heading ?? index}>
          {section.heading && <h2 className="font-display text-2xl font-semibold text-ink md:text-3xl">{section.heading}</h2>}
          {section.paragraphs.map((paragraph) => <p key={paragraph.slice(0, 40)} className="mt-3 text-base leading-relaxed text-ink">{paragraph}</p>)}
        </div>
      ))}
    </div>
  );
}
