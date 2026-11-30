import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-canvas px-6 py-12 text-center">
      <Icon className="mx-auto size-9 text-brand" strokeWidth={1.5} aria-hidden />
      <h3 className="mt-3 text-lg font-bold text-ink">{title}</h3>
      {children && <div className="mx-auto mt-1.5 max-w-md text-sm text-ink-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
