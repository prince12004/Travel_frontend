"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TextAreaBox } from "@/components/admin/editors";
import { ActionDialog, Badge, ErrorState, FilterSelect, PageHeader, Pagination, Spinner, Toolbar, money, useAdmin, useListState, when } from "@/components/admin/ui";
import { usePartner } from "@/components/partner/shell";
import { Button } from "@/components/ui/button";
import { partnerApi, qs, type Paged } from "@/lib/partner-api";

interface Reservation {
  id: string; status: string; createdAt: string; assigned: boolean; note: string | null;
  booking: { reference: string; title: string; subtitle: string; status: string; travelStart: string | null; travelEnd: string | null; leadGuest: string; guestPhone: string | null; guests: string[]; items: { label: string; detail: string }[]; earning: number };
}

export default function Reservations() {
  const { toast } = useAdmin();
  const { approved } = usePartner();
  const list = useListState({ filters: { status: "REQUESTED" } });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["vendor-reservations", list.params], queryFn: () => partnerApi<Paged<Reservation>>(`/vendor/reservations${qs(list.params)}`) });
  const [busy, setBusy] = useState("");
  const [declining, setDeclining] = useState<Reservation | null>(null);
  const [reason, setReason] = useState("");
  const accept = async (reservation: Reservation) => {
    setBusy(reservation.id);
    try {
      await partnerApi(`/vendor/reservations/${reservation.id}/accept`, { method: "POST" });
      await refetch();
      toast(`${reservation.booking.reference} accepted`);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't accept", "error");
    } finally {
      setBusy("");
    }
  };
  const decline = async (event: FormEvent) => {
    event.preventDefault();
    if (!declining) return;
    setBusy(declining.id);
    try {
      await partnerApi(`/vendor/reservations/${declining.id}/decline`, { method: "POST", body: { reason } });
      await refetch();
      toast("Declined. Our team will take care of the guest.");
      setDeclining(null);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't decline", "error");
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <PageHeader title="Reservations" description="Paid bookings for your listings. Accept to confirm the stay to the guest; decline if you can't host them." />
      <Toolbar><FilterSelect label="Status" value={list.filters.status ?? ""} onChange={(value) => list.setFilter("status", value)} options={["REQUESTED", "ACCEPTED", "DECLINED"]} /></Toolbar>
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading || !data ? <Spinner /> : !data.items.length ? <p className="rounded-lg bg-canvas p-10 text-center text-sm text-ink-muted shadow-card">No reservations here.</p> : (
        <ul className="space-y-4">
          {data.items.map((reservation) => (
            <li key={reservation.id} className="rounded-lg bg-canvas p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{reservation.booking.title} <span className="font-normal text-ink-muted">· {reservation.booking.reference}</span></p>
                  <p className="text-sm text-ink-muted">{reservation.booking.travelStart ? `${when(reservation.booking.travelStart)} – ${when(reservation.booking.travelEnd)}` : ""}</p>
                </div>
                <Badge>{reservation.status}</Badge>
              </div>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
                <div><p className="text-xs text-ink-muted">Rooms</p>{reservation.booking.items.map((item, index) => <p key={index}>{item.detail || item.label}</p>)}</div>
                <div><p className="text-xs text-ink-muted">Guests</p><p>{reservation.booking.guests.join(", ") || reservation.booking.leadGuest}</p></div>
                <div><p className="text-xs text-ink-muted">Lead guest&apos;s phone</p><p>{reservation.booking.guestPhone ? <a href={`tel:${reservation.booking.guestPhone}`} className="font-semibold text-brand hover:underline">{reservation.booking.guestPhone}</a> : <span className="text-ink-muted">Shown once you accept</span>}</p></div>
                {reservation.note && <div className="sm:col-span-2"><p className="text-xs text-ink-muted">Instructions from our team</p><p className="whitespace-pre-line">{reservation.note}</p></div>}
                <div><p className="text-xs text-ink-muted">Your earning</p><p className="font-semibold tabular-nums">{money(reservation.booking.earning)}</p></div>
              </div>
              {reservation.status === "REQUESTED" && approved && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button size="sm" disabled={busy === reservation.id} onClick={() => accept(reservation)}>{busy === reservation.id && <Loader2 className="animate-spin" />}Accept and confirm</Button>
                  <Button size="sm" variant="outline" disabled={busy === reservation.id} onClick={() => { setReason(""); setDeclining(reservation); }}>Decline</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} pageSize={data.pageSize} total={data.total} onPage={list.setPage} />}
      <ActionDialog open={!!declining} onOpenChange={(open) => !open && setDeclining(null)} title="Decline reservation" description="The guest has already paid, so our team will rebook or refund them. Tell us why.">
        <form onSubmit={decline} className="space-y-4">
          <TextAreaBox label="Reason" required value={reason} onChange={setReason} rows={3} />
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setDeclining(null)}>Cancel</Button><Button type="submit" disabled={reason.trim().length < 3 || !!busy} className="bg-danger hover:bg-danger/90">Decline</Button></div>
        </form>
      </ActionDialog>
    </>
  );
}
