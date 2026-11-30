"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { TextBox } from "@/components/admin/editors";
import { Badge, Card, KeyValues, PageHeader, humanize, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { partnerApi, partnerDownload } from "@/lib/partner-api";
import { usePartner, type PartnerMe } from "./shell";

function DocumentRow({ type, label, required, uploaded, editable, onChange }: { type: string; label: string; required: boolean; uploaded?: PartnerMe["kyc"]["documents"][number] & { id: string; sizeBytes: number; uploadedAt: string }; editable: boolean; onChange: (me: PartnerMe) => void }) {
  const { toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      onChange(await partnerApi<PartnerMe>(`/partner/kyc/documents/${type}`, { method: "POST", body: form }));
      toast(`${label} uploaded`);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Upload failed", "error");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const remove = async () => {
    if (!uploaded) return;
    try {
      onChange(await partnerApi<PartnerMe>(`/partner/kyc/documents/${uploaded.id}`, { method: "DELETE" }));
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't remove", "error");
    }
  };
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="flex items-start gap-3">
        {uploaded ? <CheckCircle2 className="mt-0.5 size-5 text-brand" aria-hidden /> : <FileText className="mt-0.5 size-5 text-ink-muted" aria-hidden />}
        <div>
          <p className="text-sm font-semibold">{label}{!required && <span className="font-normal text-ink-muted"> (optional)</span>}</p>
          {uploaded ? (
            <button type="button" onClick={() => partnerDownload(`/partner/kyc/documents/${uploaded.id}`, label, true).catch(() => toast("Couldn't open the file", "error"))} className="text-xs font-semibold text-brand hover:underline">
              View uploaded file ({Math.max(1, Math.round(uploaded.sizeBytes / 1024))} KB, {when(uploaded.uploadedAt)})
            </button>
          ) : <p className="text-xs text-ink-muted">{required ? "Required" : "Not uploaded"}</p>}
        </div>
      </div>
      {editable && (
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}{uploaded ? "Replace" : "Upload"}</Button>
          {uploaded && <Button type="button" variant="ghost" size="sm" onClick={remove} aria-label={`Remove ${label}`}><Trash2 /></Button>}
          <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" aria-label={`Upload ${label}`} onChange={(event) => upload(event.target.files?.[0])} />
        </div>
      )}
    </li>
  );
}

function ProfileForm({ me, onSaved }: { me: PartnerMe; onSaved: (me: PartnerMe) => void }) {
  const { toast } = useAdmin();
  const locked = !me.kyc.editable;
  const vendor = me.kind === "vendor";
  const [form, setForm] = useState({
    name: me.user.name, mobile: me.user.mobile ?? "", businessName: me.profile.businessName, ownerName: me.profile.ownerName ?? "", address: me.profile.address, pan: me.profile.pan ?? "", gstin: me.profile.gstin ?? "",
    defaultMarginPc: String(me.profile.defaultMarginPc ?? 0), bankAccountName: me.profile.bankAccountName ?? "", bankAccountNumber: "", bankIfsc: me.profile.bankIfsc ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const body: Record<string, unknown> = { name: form.name, mobile: form.mobile };
    if (!locked) Object.assign(body, { businessName: form.businessName, address: form.address, pan: form.pan, gstin: form.gstin, ...(vendor ? { bankAccountName: form.bankAccountName || undefined, bankIfsc: form.bankIfsc || undefined, bankAccountNumber: form.bankAccountNumber || undefined } : { ownerName: form.ownerName }) });
    if (!vendor) body.defaultMarginPc = Number(form.defaultMarginPc);
    try {
      onSaved(await partnerApi<PartnerMe>("/partner/profile", { method: "PATCH", body }));
      setForm((current) => ({ ...current, bankAccountNumber: "" }));
      toast("Profile saved");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Couldn't save");
    } finally {
      setBusy(false);
    }
  };
  const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
  return (
    <form onSubmit={save}>
      {locked && <p className="mb-4 rounded-md bg-surface px-3 py-2 text-sm text-ink-muted">Business{vendor ? " and bank" : ""} details are locked while your KYC is under review or approved. Contact support to change them.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextBox label="Your name" required value={form.name} onChange={(name) => set({ name })} />
        <TextBox label="Mobile" required value={form.mobile} onChange={(mobile) => set({ mobile })} />
        <fieldset disabled={locked} className="contents">
          <TextBox label={vendor ? "Business name" : "Agency name"} required value={form.businessName} onChange={(businessName) => set({ businessName })} />
          {!vendor && <TextBox label="Owner name" required value={form.ownerName} onChange={(ownerName) => set({ ownerName })} />}
          <TextBox label="Address" required value={form.address} onChange={(address) => set({ address })} className="sm:col-span-2" />
          <TextBox label="PAN" required value={form.pan} onChange={(pan) => set({ pan: pan.toUpperCase() })} />
          <TextBox label="GSTIN (optional)" value={form.gstin} onChange={(gstin) => set({ gstin: gstin.toUpperCase() })} />
          {vendor && <>
            <TextBox label="Account holder name" value={form.bankAccountName} onChange={(bankAccountName) => set({ bankAccountName })} />
            <TextBox label="IFSC" value={form.bankIfsc} onChange={(bankIfsc) => set({ bankIfsc: bankIfsc.toUpperCase() })} />
            <TextBox label={me.profile.bankAccountNumber ? `Account number (saved: ${me.profile.bankAccountNumber})` : "Account number"} value={form.bankAccountNumber} onChange={(bankAccountNumber) => set({ bankAccountNumber: bankAccountNumber.replace(/\D/g, "") })} placeholder={me.profile.bankAccountNumber ? "Leave blank to keep" : ""} />
          </>}
        </fieldset>
        {!vendor && <TextBox label="Default margin on quotations (%)" type="number" min={0} max={100} step="0.5" value={form.defaultMarginPc} onChange={(defaultMarginPc) => set({ defaultMarginPc })} />}
      </div>
      {error && <p role="alert" className="mt-4 text-sm font-medium text-danger">{error}</p>}
      <div className="mt-5 flex justify-end"><Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save profile</Button></div>
    </form>
  );
}

function LogoCard({ me, onSaved }: { me: PartnerMe; onSaved: (me: PartnerMe) => void }) {
  const { toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      onSaved(await partnerApi<PartnerMe>("/partner/logo", { method: "POST", body: form }));
      toast("Logo updated");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Upload failed", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="Quotation branding">
      <p className="text-sm text-ink-muted">Your logo appears on quotations you send to customers. JPG, PNG or WebP, up to 8 MB.</p>
      <div className="mt-4 flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- logo is served by the API */}
        {me.profile.logoUrl ? <img src={me.profile.logoUrl} alt={`${me.profile.businessName} logo`} className="h-14 max-w-40 rounded object-contain" /> : <span className="grid h-14 w-28 place-items-center rounded bg-surface text-xs text-ink-muted">No logo</span>}
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}{me.profile.logoUrl ? "Replace logo" : "Upload logo"}</Button>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Upload logo" onChange={(event) => upload(event.target.files?.[0])} />
      </div>
    </Card>
  );
}

/** KYC documents, submission and business profile, for agents and vendors. */
export function KycPage() {
  const { me } = usePartner();
  const { toast } = useAdmin();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const update = (next: PartnerMe) => client.setQueryData(["partner-me", next.user.id], next);
  const uploaded = me.kyc.submission?.documents ?? [];
  const missing = me.kyc.documents.filter((document) => document.required && !uploaded.some((item) => item.docType === document.type));
  const bankMissing = me.kind === "vendor" && (!me.profile.bankAccountName || !me.profile.bankAccountNumber || !me.profile.bankIfsc);
  const submit = async () => {
    setBusy(true);
    try {
      update(await partnerApi<PartnerMe>("/partner/kyc/submit", { method: "POST" }));
      toast("Submitted for review. We'll notify you when it's done.");
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't submit", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader title="KYC & profile" description={<span className="flex items-center gap-2">Verification status <Badge>{me.kyc.status}</Badge></span>} />
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <Card title="Verification documents">
            {me.kyc.review?.reviewNote && me.kyc.status !== "APPROVED" && (
              <div role="alert" className="mb-4 rounded-md bg-accent/20 px-3 py-2 text-sm text-accent-ink"><p className="font-semibold">Note from our team ({humanize(me.kyc.review.status)})</p><p>{me.kyc.review.reviewNote}</p></div>
            )}
            <p className="text-sm text-ink-muted">PDF, JPG or PNG, up to 8 MB each. Files are stored privately and only our verification team can open them.</p>
            <ul className="mt-2 divide-y divide-line">
              {me.kyc.documents.map((document) => <DocumentRow key={document.type} {...document} uploaded={uploaded.find((item) => item.docType === document.type) as never} editable={me.kyc.editable} onChange={update} />)}
            </ul>
            {me.kyc.editable ? (
              <div className="mt-4 border-t border-line pt-4">
                {(missing.length > 0 || bankMissing) && <p className="mb-3 text-sm text-ink-muted">Before submitting: {[...missing.map((document) => document.label), ...(bankMissing ? ["bank account details (in your profile)"] : [])].join(", ")}.</p>}
                <Button onClick={submit} disabled={busy || missing.length > 0 || bankMissing}>{busy && <Loader2 className="animate-spin" />}Submit for verification</Button>
              </div>
            ) : me.kyc.submission?.submittedAt && <p className="mt-4 text-sm text-ink-muted">Submitted {when(me.kyc.submission.submittedAt, true)}.</p>}
          </Card>
          {me.kind === "agent" && <LogoCard me={me} onSaved={update} />}
        </div>
        <div className="space-y-6">
          <Card title="Business profile"><ProfileForm key={JSON.stringify(me.profile)} me={me} onSaved={update} /></Card>
          <Card title="Account"><KeyValues items={[["Email", me.user.email], ["Partner type", me.kind === "agent" ? "Travel agent" : `Vendor${me.profile.vendorType ? ` · ${me.profile.vendorType}` : ""}`]]} /></Card>
        </div>
      </div>
    </>
  );
}
