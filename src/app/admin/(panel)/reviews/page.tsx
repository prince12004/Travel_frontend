"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, Star } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TextAreaBox } from "@/components/admin/editors";
import { RequirePermission } from "@/components/admin/shell";
import { ActionDialog, Badge, Card, ErrorState, FilterSelect, PageHeader, Pagination, SearchBox, Spinner, Toolbar, useAdmin, useListState } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, qs, type Paged } from "@/lib/admin-api";
import { formatDate } from "@/lib/format";

interface ReviewRow {
  id: string; name: string; city: string; rating: number; text: string; status: "PENDING" | "APPROVED" | "REJECTED"; moderationNote: string | null; visitedOn: string; createdAt: string;
  target: { kind: string; name: string; href: string } | null; booking: string | null;
}
const TONE = { PENDING: "warn", APPROVED: "good", REJECTED: "bad" } as const;

function Reviews() {
  const { can, toast } = useAdmin();
  const list = useListState({ filters: { status: "PENDING" } });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-reviews", list.params], queryFn: () => adminApi<Paged<ReviewRow>>(`/admin/reviews${qs(list.params)}`) });
  const [busy, setBusy] = useState("");
  const [rejecting, setRejecting] = useState<ReviewRow | null>(null);
  const [note, setNote] = useState("");
  const decide = async (review: ReviewRow, decision: "APPROVED" | "REJECTED", reason?: string) => {
    setBusy(review.id);
    try {
      await adminApi(`/admin/reviews/${review.id}/moderate`, { method: "POST", body: { decision, note: reason } });
      toast(decision === "APPROVED" ? "Review published; the rating is updated." : "Review rejected; the customer has been told why.");
      setRejecting(null); setNote("");
      await refetch();
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    } finally {
      setBusy("");
    }
  };
  const reject = (event: FormEvent) => { event.preventDefault(); if (rejecting) void decide(rejecting, "REJECTED", note.trim()); };
  return (
    <>
      <PageHeader title="Reviews" description="Customers review stays and holidays after a confirmed trip. Approved reviews appear on the site, and ratings are calculated from them." />
      <Toolbar>
        <SearchBox value={list.input} onChange={list.setInput} placeholder="Name or text" />
        <FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={[{ value: "PENDING", label: "Awaiting approval" }, { value: "APPROVED", label: "Published" }, { value: "REJECTED", label: "Rejected" }]} />
      </Toolbar>
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading || !data ? <Spinner /> : data.items.length === 0 ? (
        <Card><p className="py-6 text-center text-sm text-ink-muted">No reviews here.</p></Card>
      ) : (
        <ul className="space-y-3">
          {data.items.map((review) => (
            <li key={review.id}>
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold">{review.target ? <Link href={review.target.href} target="_blank" className="hover:text-brand">{review.target.name}</Link> : "Removed listing"}</p>
                    <p className="text-xs text-ink-muted">{review.name}{review.city && `, ${review.city}`} · trip {formatDate(review.visitedOn, "d MMM yyyy")}{review.booking && <> · <Link href={`/admin/bookings/${review.booking}`} className="text-brand hover:underline">{review.booking}</Link></>}</p>
                  </div>
                  <Badge tone={TONE[review.status]}>{review.status === "PENDING" ? "Awaiting approval" : review.status === "APPROVED" ? "Published" : "Rejected"}</Badge>
                </div>
                <div className="mt-2 flex gap-0.5" aria-label={`${review.rating} out of 5`}>{[1, 2, 3, 4, 5].map((star) => <Star key={star} className={star <= review.rating ? "size-4 fill-accent text-accent" : "size-4 text-line"} aria-hidden />)}</div>
                <p className="mt-2 whitespace-pre-line text-sm">{review.text}</p>
                {review.moderationNote && <p className="mt-2 text-sm text-danger">Reason given: {review.moderationNote}</p>}
                {can("catalog.write") && (
                  <div className="mt-4 flex gap-2">
                    {review.status !== "APPROVED" && <Button size="sm" onClick={() => decide(review, "APPROVED")} disabled={!!busy}>{busy === review.id && <Loader2 className="animate-spin" />}Approve</Button>}
                    {review.status !== "REJECTED" && <Button size="sm" variant="outline" onClick={() => { setRejecting(review); setNote(""); }} disabled={!!busy}>Reject</Button>}
                  </div>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
      <ActionDialog open={!!rejecting} onOpenChange={(open) => !open && setRejecting(null)} title="Reject review" description="The customer sees this reason in their account.">
        <form onSubmit={reject} className="space-y-4">
          <TextAreaBox label="Reason" required value={note} onChange={setNote} rows={3} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setRejecting(null)}>Cancel</Button><Button type="submit" disabled={note.trim().length < 3 || !!busy} className="bg-danger hover:bg-danger/90">Reject</Button></div>
        </form>
      </ActionDialog>
    </>
  );
}

export default function ReviewsPage() {
  return <RequirePermission permission="catalog.read"><Reviews /></RequirePermission>;
}
