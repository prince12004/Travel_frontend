"use client";

import { useQuery } from "@tanstack/react-query";
import type { PaymentProvider } from "@travel/types";
import { CreditCard, Loader2, PhoneCall } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useExperience } from "@/components/layout/experience-provider";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { BookingSteps, PriceCard, Unavailable } from "./booking-form";

interface RazorpayResponse { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
interface RazorpayCheckout { open(): void; on(event: "payment.failed", handler: (response: { error: { description?: string } }) => void): void }
declare global {
  interface Window { Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckout }
}

/** Loads Razorpay's checkout script once, when the customer chooses to pay. */
function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = Object.assign(document.createElement("script"), { src: "https://checkout.razorpay.com/v1/checkout.js", async: true });
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    document.body.appendChild(script);
  });
}

const providerLabel: Record<PaymentProvider, string> = { razorpay: "Razorpay (cards, UPI, net banking)", payu: "PayU (cards, UPI, net banking)", stripe: "Stripe (international cards)" };

export function PaymentPanel({ reference }: { reference: string }) {
  const router = useRouter();
  const { setDialog } = useExperience();
  const { data: booking, isLoading } = useQuery({ queryKey: ["booking", reference], queryFn: () => api.bookings.get(reference) });
  const { data: config } = useQuery({ queryKey: ["payment-config"], queryFn: () => api.payments.config() });
  const [provider, setProvider] = useState<PaymentProvider | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  if (isLoading) return <div className="flex items-center gap-2 py-16 text-ink-muted"><Loader2 className="size-5 animate-spin" /> Loading your booking…</div>;
  if (!booking) return <Unavailable title="Booking not found" back={{ href: "/booking", label: "Your bookings" }}>We couldn&apos;t find booking {reference}.</Unavailable>;
  if (booking.status !== "Pending Payment") return <Unavailable title={`This booking is ${booking.status.toLowerCase()}`} back={{ href: `/booking/confirmation?ref=${booking.reference}`, label: "View booking" }}>There&apos;s nothing to pay right now.</Unavailable>;

  const providers = config?.enabledProviders ?? [];

  // The server creates the gateway order; the browser opens the gateway's checkout, and the
  // server verifies the signed result before the booking counts as paid (the webhook does the same).
  const pay = async () => {
    if (!provider) return setFailure("Choose a payment method.");
    setBusy(true);
    setFailure("");
    try {
      const order = await api.payments.createOrder(booking.reference, provider);
      if (order.provider !== "razorpay") throw new Error("This payment method isn't available yet.");
      await loadRazorpay();
      const checkout = new window.Razorpay!({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount * 100,
        currency: order.currency,
        description: `${booking.title} (${booking.reference})`,
        prefill: { name: booking.contact.name, email: booking.contact.email, contact: booking.contact.mobile },
        handler: async (response: RazorpayResponse) => {
          try {
            await api.payments.verify({ orderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature });
            router.push(`/booking/confirmation?ref=${booking.reference}`);
          } catch (error) {
            setFailure(`${errorMessage(error)} If money was taken, it will be matched to your booking automatically; contact us with reference ${booking.reference}.`);
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      checkout.on("payment.failed", (response) => setFailure(response.error.description ?? "The payment didn't go through. You can try again."));
      checkout.open();
    } catch (error) {
      setFailure(errorMessage(error));
      setBusy(false);
    }
  };

  return (
    <>
      <BookingSteps current={2} />
      <h1 className="mb-6 font-display text-3xl font-semibold">Payment</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <div className="rounded-lg border border-line p-5">
            <p className="text-xs text-ink-muted">Booking reference</p>
            <p className="text-xl font-bold tracking-wide">{booking.reference}</p>
            <p className="mt-2 font-semibold">{booking.title}</p>
            <p className="text-sm text-ink-muted">{booking.subtitle}</p>
            {booking.travelStart && <p className="mt-1 text-sm text-ink-muted">Travel {formatDate(booking.travelStart)}</p>}
          </div>
          {providers.length > 0 ? (
            <fieldset className="rounded-lg border border-line p-5">
              <legend className="px-1 text-lg font-bold">Choose how to pay</legend>
              <div className="mt-2 space-y-2">
                {providers.map((item) => (
                  <label key={item} className={cn("flex cursor-pointer items-center gap-3 rounded-md border p-4", provider === item ? "border-brand bg-brand-soft" : "border-line")}>
                    <input type="radio" name="provider" checked={provider === item} onChange={() => setProvider(item)} className="size-4 accent-[var(--brand)]" />
                    <span className="font-semibold">{providerLabel[item]}</span>
                  </label>
                ))}
              </div>
              {failure && <p role="alert" className="mt-3 text-sm text-danger">{failure}</p>}
              <Button size="lg" className="mt-4 w-full" onClick={pay} disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <CreditCard />}Pay securely</Button>
            </fieldset>
          ) : (
            <div className="rounded-lg border border-accent bg-accent/10 p-5">
              <h2 className="text-lg font-bold">Online payment isn&apos;t switched on yet</h2>
              <p className="mt-1 text-sm">Your booking is saved as <strong>Pending Payment</strong>. Nothing has been charged and it isn&apos;t confirmed until it&apos;s paid. Rooms are held for a short time only; a consultant can share a secure payment link.</p>
              <p className="mt-2 text-xs text-ink-muted">Online payment switches on once the business adds its payment gateway credentials.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => setDialog({ kind: "callback", topic: `Payment link for ${booking.reference}` })}><PhoneCall /> Request a payment link</Button>
                <Button variant="outline" asChild><Link href={`/booking/confirmation?ref=${booking.reference}`}>Finish for now</Link></Button>
              </div>
            </div>
          )}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start"><PriceCard price={booking.price} /></aside>
      </div>
    </>
  );
}
