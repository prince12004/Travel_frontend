import type { ReactNode } from "react";

/** Split layout for every sign-in screen. */
export function AuthCard({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="bg-surface py-10 md:py-16">
      <div className="container-page">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-lg bg-canvas shadow-panel md:grid-cols-[5fr_6fr]">
          <div className="relative hidden min-h-[520px] bg-gradient-to-br from-brand to-brand-deep md:block">
            <div className="absolute inset-x-0 bottom-0 p-8 text-on-dark">
              <p className="font-display text-3xl font-semibold leading-tight">Your trips, saved packages and enquiries in one place.</p>
              <p className="mt-3 text-sm text-on-dark/85">Manage bookings, download invoices and pick up where you left off.</p>
            </div>
          </div>
          <div className="p-6 sm:p-10">
            <h1 className="font-display text-3xl font-semibold">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-ink-muted">{subtitle}</p>}
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 border-t border-line pt-5 text-sm text-ink-muted">{footer}</div>}
          </div>
        </div>
      </div>
    </section>
  );
}
