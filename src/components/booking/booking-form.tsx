"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { BookingContact, BookingQuoteRequest, CouponPreview, PriceBreakdown, Traveller } from "@travel/types";
import { bookingFormSchema, type BookingFormInput } from "@travel/validations";
import { Loader2, Lock, TicketPercent, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox, NativeSelect, TextInput } from "@/components/ui/form-fields";
import { api, errorMessage } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useRecentBookings } from "@/lib/stores";
import { formatInr } from "@/lib/utils";

const titles = { adult: ["Mr", "Ms", "Mrs"], child: ["Mstr", "Miss"], infant: ["Mstr", "Miss"] } as const;

interface BookingFormProps {
  slots: Traveller["type"][];
  price: PriceBreakdown;
  summary: ReactNode;
  /** Lead-guest bookings (stays) only ask for one name. */
  leadOnly?: boolean;
  /** What's being booked, so a coupon can be checked (and priced) by the server. */
  quote: BookingQuoteRequest;
  onSubmit: (travellers: Traveller[], contact: BookingContact, couponCode?: string) => Promise<string>;
}

/** "Have a coupon?" box: the server checks the code and returns the discounted price. */
function CouponBox({ quote, email, applied, onApplied }: { quote: BookingQuoteRequest; email: string; applied: CouponPreview | null; onApplied: (preview: CouponPreview | null) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const apply = async () => {
    if (!code.trim()) return setError("Enter a coupon code.");
    setBusy(true); setError("");
    try {
      onApplied(await api.bookings.checkCoupon({ code: code.trim(), quote, email: /.+@.+\..+/.test(email) ? email : undefined }));
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };
  if (applied) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-lg border border-brand bg-brand-soft p-4 text-sm" role="status">
        <span><span className="flex items-center gap-1.5 font-bold text-brand"><TicketPercent className="size-4" aria-hidden /> {applied.code} applied</span><span className="text-ink-muted">{applied.description} · You save {formatInr(applied.discount)}</span></span>
        <button type="button" onClick={() => { onApplied(null); setCode(""); }} aria-label="Remove coupon" className="text-ink-muted hover:text-danger"><X className="size-4" /></button>
      </div>
    );
  }
  return (
    <div className="rounded-lg border border-line p-4">
      <label htmlFor="coupon" className="text-sm font-semibold">Have a coupon?</label>
      <div className="mt-2 flex gap-2">
        <input id="coupon" value={code} onChange={(event) => { setCode(event.target.value.toUpperCase()); setError(""); }} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void apply(); } }} placeholder="Enter code" maxLength={30} className="h-10 min-w-0 flex-1 rounded-md border border-line bg-canvas px-3 text-sm uppercase outline-none focus:border-brand" />
        <Button type="button" variant="outline" onClick={apply} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Apply</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function BookingSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold" aria-label="Booking progress">
      {["Traveller details", "Payment", "Confirmation"].map((label, index) => (
        <li key={label} aria-current={current === index + 1 ? "step" : undefined} className={current === index + 1 ? "text-brand" : current > index + 1 ? "text-ink" : "text-ink-muted"}>
          {index > 0 && <span className="mr-3 text-line">/</span>}{index + 1}. {label}
        </li>
      ))}
    </ol>
  );
}

export function PriceCard({ price, children }: { price: PriceBreakdown; children?: ReactNode }) {
  return (
    <div className="rounded-lg bg-canvas p-5 shadow-panel">
      {children}
      <dl className="space-y-1.5 text-sm">
        {price.lines.map((line, index) => <div key={line.label + index} className="flex justify-between gap-3"><dt className="text-ink-muted">{line.label}{line.detail && <span className="block text-xs">{line.detail}</span>}</dt><dd className="tabular-nums">{line.kind === "discount" ? "−" : ""}{formatInr(line.amount)}</dd></div>)}
        <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>Total</dt><dd className="tabular-nums text-brand">{formatInr(price.total)}</dd></div>
      </dl>
    </div>
  );
}

/** Traveller and contact details, shared by every booking type. */
export function BookingForm({ slots, price, summary, leadOnly, quote, onSubmit }: BookingFormProps) {
  const router = useRouter();
  const session = useSession((state) => state.session);
  const addRecent = useRecentBookings((state) => state.add);
  const [failure, setFailure] = useState("");
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const travellerSlots = leadOnly ? (["adult"] as Traveller["type"][]) : slots;
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<BookingFormInput>({
    resolver: zodResolver(bookingFormSchema) as never,
    defaultValues: {
      travellers: travellerSlots.map((type) => ({ type, title: titles[type][0], firstName: "", lastName: "" })),
      contact: { name: session?.user.name ?? "", email: session?.user.email ?? "", mobile: session?.user.mobile ?? "" },
    },
  });

  const submit = handleSubmit(async (values) => {
    setFailure("");
    try {
      const reference = await onSubmit(values.travellers as Traveller[], values.contact, coupon?.code);
      addRecent(reference);
      router.push(`/booking/payment?ref=${reference}`);
    } catch (error) {
      // A coupon that stopped working (used up, per-customer limit for this email) is removed so the guest can carry on.
      if ((error as { code?: string }).code?.startsWith("COUPON_")) setCoupon(null);
      setFailure(errorMessage(error));
    }
  });

  const counts = { adult: 0, child: 0, infant: 0 };

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {!session && (
          <p className="rounded-md bg-brand-soft px-4 py-3 text-sm text-brand">
            <Link href={`/login?next=${encodeURIComponent(typeof window === "undefined" ? "/booking" : window.location.pathname + window.location.search)}`} className="font-semibold underline">Log in</Link> to fill in your details and track this booking in My Account, or continue as a guest.
          </p>
        )}
        <section className="rounded-lg border border-line p-5">
          <h2 className="text-lg font-bold">{leadOnly ? "Lead guest" : "Travellers"}</h2>
          <p className="mt-1 text-sm text-ink-muted">Enter names exactly as on passports or government ID.</p>
          <div className="mt-4 space-y-5">
            {travellerSlots.map((type, index) => {
              counts[type] += 1;
              const fieldErrors = errors.travellers?.[index];
              return (
                <fieldset key={index} className="grid gap-3 sm:grid-cols-[110px_1fr_1fr]">
                  <legend className="mb-2 text-sm font-semibold capitalize">{leadOnly ? "Lead guest" : `${type} ${counts[type]}`}</legend>
                  <NativeSelect label="Title" options={[...titles[type]]} {...register(`travellers.${index}.title`)} />
                  <TextInput label="First name" autoComplete={index === 0 ? "given-name" : "off"} error={fieldErrors?.firstName?.message} {...register(`travellers.${index}.firstName`)} />
                  <TextInput label="Last name" autoComplete={index === 0 ? "family-name" : "off"} error={fieldErrors?.lastName?.message} {...register(`travellers.${index}.lastName`)} />
                  <input type="hidden" {...register(`travellers.${index}.type`)} />
                </fieldset>
              );
            })}
          </div>
        </section>
        <section className="rounded-lg border border-line p-5">
          <h2 className="text-lg font-bold">Contact details</h2>
          <p className="mt-1 text-sm text-ink-muted">We&apos;ll send booking updates and documents here.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <TextInput label="Full name" autoComplete="name" wrapperClassName="sm:col-span-2" error={errors.contact?.name?.message} {...register("contact.name")} />
            <TextInput label="Email" type="email" autoComplete="email" error={errors.contact?.email?.message} {...register("contact.email")} />
            <TextInput label="Mobile number" type="tel" autoComplete="tel" error={errors.contact?.mobile?.message} {...register("contact.mobile")} />
          </div>
        </section>
        <Checkbox label={<>I accept the <Link href="/terms-and-conditions" className="font-semibold text-brand hover:underline">booking terms</Link> and <Link href="/cancellation-policy" className="font-semibold text-brand hover:underline">cancellation policy</Link>.</>} error={errors.acceptTerms?.message} {...register("acceptTerms")} />
        {failure && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{failure}</p>}
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <PriceCard price={coupon?.price ?? price}><div className="mb-4 border-b border-line pb-4">{summary}</div></PriceCard>
        <CouponBox quote={quote} email={watch("contact.email") ?? ""} applied={coupon} onApplied={setCoupon} />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? <Loader2 className="animate-spin" /> : <Lock />}Continue to payment</Button>
        <p className="text-center text-xs text-ink-muted">Price and availability were re-checked just now.</p>
      </aside>
    </form>
  );
}

export function Unavailable({ title, children, back }: { title: string; children: ReactNode; back: { href: string; label: string } }) {
  return (
    <div className="mx-auto max-w-xl rounded-lg border border-line p-8 text-center">
      <h1 className="font-display text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-ink-muted">{children}</p>
      <Button className="mt-5" asChild><Link href={back.href}>{back.label}</Link></Button>
    </div>
  );
}
