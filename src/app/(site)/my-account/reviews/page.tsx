"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Star } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AccountHeading, Panel } from "@/components/account/account-shell";
import { useMyReviews } from "@/components/account/use-account";
import { EmptyState } from "@/components/site/empty-state";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS = { PENDING: "Awaiting approval", APPROVED: "Published", REJECTED: "Not published" } as const;

function Stars({ value, onChange }: { value: number; onChange?: (value: number) => void }) {
  return (
    <div className="flex gap-1" role={onChange ? "radiogroup" : undefined} aria-label={onChange ? "Rating" : `${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => onChange ? (
        <button key={star} type="button" role="radio" aria-checked={value === star} aria-label={`${star} star${star > 1 ? "s" : ""}`} onClick={() => onChange(star)} className="p-0.5">
          <Star className={cn("size-6", star <= value ? "fill-accent text-accent" : "text-line")} />
        </button>
      ) : <Star key={star} className={cn("size-4", star <= value ? "fill-accent text-accent" : "text-line")} aria-hidden />)}
    </div>
  );
}

function ReviewForm({ reference, title, travelEnd }: { reference: string; title: string; travelEnd: string }) {
  const client = useQueryClient();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!rating) return setError("Choose a star rating.");
    if (text.trim().length < 20) return setError("Tell us a little more (at least 20 characters).");
    setBusy(true); setError("");
    try {
      await api.reviews.submit({ reference, rating, text: text.trim(), city: city.trim() || undefined });
      await client.invalidateQueries({ queryKey: ["reviews"] });
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel>
      <form onSubmit={submit} className="space-y-3" aria-label={`Review ${title}`}>
        <div><p className="font-bold">{title}</p><p className="text-xs text-ink-muted">Ref {reference} · Trip ended {formatDate(travelEnd, "d MMM yyyy")}</p></div>
        <Stars value={rating} onChange={setRating} />
        <label className="block text-sm font-medium">Your review<textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} maxLength={2000} className="mt-1.5 w-full rounded-md border border-line bg-canvas px-3 py-2 text-sm outline-none focus:border-brand" /></label>
        <label className="block text-sm font-medium">Your city (optional)<input value={city} onChange={(event) => setCity(event.target.value)} maxLength={80} className="mt-1.5 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm outline-none focus:border-brand sm:w-64" /></label>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Submit review</Button>
      </form>
    </Panel>
  );
}

export default function ReviewsPage() {
  const { data, isLoading } = useMyReviews();
  return (
    <>
      <AccountHeading title="My Reviews" description="Review stays and holidays after your trip. Reviews appear on the site once our team approves them." />
      {isLoading || !data ? <Panel><div className="h-24 animate-pulse rounded-md bg-surface" /></Panel> : (
        <div className="space-y-6">
          {data.reviewable.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Waiting for your review</h2>
              {data.reviewable.map((trip) => <ReviewForm key={trip.reference} {...trip} />)}
            </section>
          )}
          {data.reviews.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-lg font-bold">Your reviews</h2>
              <ul className="space-y-3">
                {data.reviews.map((review) => (
                  <li key={review.id}><Panel>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><p className="font-bold">{review.target}</p><p className="text-xs text-ink-muted">{review.reference && `Ref ${review.reference} · `}{formatDate(review.createdAt, "d MMM yyyy")}</p></div>
                      <span className={cn("rounded-sm px-2 py-0.5 text-xs font-bold", review.status === "APPROVED" ? "bg-brand-soft text-brand" : review.status === "REJECTED" ? "bg-danger/10 text-danger" : "bg-accent/10 text-accent-ink")}>{STATUS[review.status]}</span>
                    </div>
                    <div className="mt-2"><Stars value={review.rating} /></div>
                    <p className="mt-2 text-sm text-ink-muted">{review.text}</p>
                    {review.moderationNote && <p className="mt-2 text-sm text-danger">Reason: {review.moderationNote}</p>}
                  </Panel></li>
                ))}
              </ul>
            </section>
          ) : data.reviewable.length === 0 && <EmptyState icon={Star} title="Nothing to review yet">After a confirmed stay or holiday ends, you can review it here.</EmptyState>}
        </div>
      )}
    </>
  );
}
