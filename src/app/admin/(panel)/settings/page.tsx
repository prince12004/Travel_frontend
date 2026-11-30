"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { num, Repeater, TextAreaBox, TextBox } from "@/components/admin/editors";
import { Field, inputClass, TagsInput } from "@/components/admin/fields";
import { RequirePermission } from "@/components/admin/shell";
import { Card, ErrorState, PageHeader, Spinner, Tabs, useAdmin, when } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

interface Setting { key: string; label: string; value: unknown; updatedAt: string | null }
type Site = { name: string; suffix: string; description: string; phone: string; phoneHref: string; whatsapp?: string; email: string; address: string; hours: string; social: { network: string; href: string }[]; announcement: { offerText: string; offerHref: string; secondaryText: string }; copyright: string };
type Rules = { taxRates: Record<"stay" | "package" | "vehicle" | "services", number>; platformFee: Record<"custom" | "stay" | "package" | "flight", number>; longStayDiscount: { minNights: number; percent: number }; childPackageFactor: number };
// Starting values when a setting hasn't been saved yet (a fresh database).
const BLANK_SITE: Site = { name: "", suffix: "", description: "", phone: "", phoneHref: "", whatsapp: "", email: "", address: "", hours: "", social: [], announcement: { offerText: "", offerHref: "", secondaryText: "" }, copyright: "" };
const BLANK_RULES: Rules = { taxRates: { stay: 0, package: 0, vehicle: 0, services: 0 }, platformFee: { custom: 0, stay: 0, package: 0, flight: 0 }, longStayDiscount: { minNights: 7, percent: 0 }, childPackageFactor: 1 };
type Visa = { country: string; slug: string; types: string[]; processing: string; fee: number; documents: string[] };
type Rate = { code: string; name: string; rate: number };
type Plan = { id: string; name: string; summary: string; covers: string[]; indicativePremium: string };

function Editor({ setting, children, value }: { setting: Setting; value: unknown; children: ReactNode }) {
  const { can, toast } = useAdmin();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    try {
      client.setQueryData(["admin-settings"], await adminApi<Setting[]>(`/admin/settings/${setting.key}`, { method: "PUT", body: { value } }));
      toast(`${setting.label} saved`);
    } catch (failure) {
      toast(failure instanceof Error ? failure.message : "Couldn't save", "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={setting.label} actions={<span className="text-xs text-ink-muted">Last saved {when(setting.updatedAt, true)}</span>}>
      <fieldset disabled={!can("settings.write")}>{children}</fieldset>
      {can("settings.write") && <div className="mt-5 flex justify-end"><Button onClick={save} disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save</Button></div>}
    </Card>
  );
}

function SiteForm({ setting }: { setting: Setting }) {
  const [site, setSite] = useState<Site>(() => { const value = setting.value as Partial<Site> | null; return { ...BLANK_SITE, ...value, announcement: { ...BLANK_SITE.announcement, ...value?.announcement } }; });
  const set = (patch: Partial<Site>) => setSite({ ...site, ...patch });
  return (
    <Editor setting={setting} value={site}>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextBox label="Company name" required value={site.name} onChange={(name) => set({ name })} />
        <TextBox label="Name suffix" value={site.suffix} onChange={(suffix) => set({ suffix })} />
        <TextAreaBox label="Footer description" value={site.description} onChange={(description) => set({ description })} className="sm:col-span-2" />
        <TextBox label="Phone (display)" value={site.phone} onChange={(phone) => set({ phone })} />
        <TextBox label="Phone link" value={site.phoneHref} onChange={(phoneHref) => set({ phoneHref })} placeholder="tel:18000000000" />
        <TextBox label="Email" type="email" value={site.email} onChange={(email) => set({ email })} />
        <TextBox label="WhatsApp (optional)" value={site.whatsapp} onChange={(whatsapp) => set({ whatsapp })} />
        <TextBox label="Address" value={site.address} onChange={(address) => set({ address })} className="sm:col-span-2" />
        <TextBox label="Opening hours" value={site.hours} onChange={(hours) => set({ hours })} />
        <TextBox label="Copyright line" value={site.copyright} onChange={(copyright) => set({ copyright })} />
        <TextBox label="Announcement: offer text" value={site.announcement.offerText} onChange={(offerText) => set({ announcement: { ...site.announcement, offerText } })} />
        <TextBox label="Announcement: offer link" value={site.announcement.offerHref} onChange={(offerHref) => set({ announcement: { ...site.announcement, offerHref } })} />
        <TextBox label="Announcement: second text" value={site.announcement.secondaryText} onChange={(secondaryText) => set({ announcement: { ...site.announcement, secondaryText } })} />
      </div>
      <h3 className="mb-2 mt-5 text-sm font-bold">Social profiles</h3>
      <Repeater items={site.social} onChange={(social) => set({ social })} addLabel="Add profile" blank={() => ({ network: "instagram", href: "https://" })} render={(item, update) => (
        <div className="grid gap-3 pr-8 sm:grid-cols-[180px_1fr]">
          <label className="block text-sm font-medium">Network<select aria-label="Network" value={item.network} onChange={(event) => update({ network: event.target.value })} className={cn(inputClass, "h-10")}>{["facebook", "instagram", "x", "youtube", "linkedin"].map((network) => <option key={network}>{network}</option>)}</select></label>
          <TextBox label="Profile URL" type="url" required value={item.href} onChange={(href) => update({ href })} />
        </div>
      )} />
    </Editor>
  );
}

function RulesForm({ setting }: { setting: Setting }) {
  const [rules, setRules] = useState<Rules>((setting.value as Rules | null) ?? BLANK_RULES);
  const percent = (value: number) => Math.round(value * 1000) / 10;
  return (
    <Editor setting={setting} value={rules}>
      {!setting.value && <p className="mb-4 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">Not set yet. Online booking and quotes stay off until you save these rules.</p>}
      <p className="mb-4 rounded-md bg-accent/10 px-3 py-2 text-sm text-accent-ink">Confirm GST rates with your accountant. Changes apply to new quotes and bookings only; existing bookings keep their price.</p>
      <div className="grid gap-4 sm:grid-cols-4">
        {(["stay", "package", "vehicle", "services"] as const).map((key) => <TextBox key={key} label={`Tax on ${key} (%)`} type="number" min={0} max={100} step="0.1" value={percent(rules.taxRates[key])} onChange={(value) => setRules({ ...rules, taxRates: { ...rules.taxRates, [key]: num(value) / 100 } })} />)}
        {(["stay", "package", "flight", "custom"] as const).map((key) => <TextBox key={key} label={`${key === "custom" ? "Custom package" : key[0].toUpperCase() + key.slice(1)} fee (₹)`} type="number" min={0} value={rules.platformFee[key]} onChange={(value) => setRules({ ...rules, platformFee: { ...rules.platformFee, [key]: num(value) } })} />)}
        <TextBox label="Long-stay discount from (nights)" type="number" min={1} value={rules.longStayDiscount.minNights} onChange={(value) => setRules({ ...rules, longStayDiscount: { ...rules.longStayDiscount, minNights: num(value) } })} />
        <TextBox label="Long-stay discount (%)" type="number" min={0} max={100} step="0.5" value={rules.longStayDiscount.percent} onChange={(value) => setRules({ ...rules, longStayDiscount: { ...rules.longStayDiscount, percent: num(value) } })} />
        <TextBox label="Child price (% of adult)" type="number" min={0} max={100} value={percent(rules.childPackageFactor)} onChange={(value) => setRules({ ...rules, childPackageFactor: num(value) / 100 })} />
      </div>
    </Editor>
  );
}

function VisaForm({ setting }: { setting: Setting }) {
  const [items, setItems] = useState((setting.value as Visa[]) ?? []);
  return (
    <Editor setting={setting} value={items}>
      <Repeater items={items} onChange={setItems} addLabel="Add country" blank={() => ({ country: "", slug: "", types: ["Tourist"], processing: "", fee: 0, documents: [] })} render={(item, update) => (
        <div className="grid gap-3 pr-8 sm:grid-cols-4">
          <TextBox label="Country" required value={item.country} onChange={(country) => update({ country })} />
          <TextBox label="Slug" required value={item.slug} onChange={(slug) => update({ slug: slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} />
          <TextBox label="Processing time" required value={item.processing} onChange={(processing) => update({ processing })} />
          <TextBox label="Fee incl. service (₹)" type="number" min={0} value={item.fee} onChange={(value) => update({ fee: num(value) })} />
          <Field label="Visa types" className="sm:col-span-2"><TagsInput value={item.types} onChange={(types) => update({ types })} /></Field>
          <Field label="Documents" className="sm:col-span-2"><TagsInput value={item.documents} onChange={(documents) => update({ documents })} /></Field>
        </div>
      )} />
    </Editor>
  );
}

function ForexForm({ setting }: { setting: Setting }) {
  const [items, setItems] = useState((setting.value as Rate[]) ?? []);
  return (
    <Editor setting={setting} value={items}>
      <p className="mb-4 text-sm text-ink-muted">Shown on the site as indicative rates, never as live market rates.</p>
      <Repeater items={items} onChange={setItems} addLabel="Add currency" blank={() => ({ code: "", name: "", rate: 0 })} render={(item, update) => (
        <div className="grid gap-3 pr-8 sm:grid-cols-3"><TextBox label="Code" required value={item.code} onChange={(code) => update({ code: code.toUpperCase().slice(0, 3) })} /><TextBox label="Name" required value={item.name} onChange={(name) => update({ name })} /><TextBox label="Rate (₹)" type="number" step="0.01" min={0} value={item.rate} onChange={(value) => update({ rate: num(value) })} /></div>
      )} />
    </Editor>
  );
}

function ServicesForm({ setting }: { setting: Setting }) {
  const [items, setItems] = useState((setting.value as string[]) ?? []);
  return <Editor setting={setting} value={items}><TagsInput value={items} onChange={setItems} /></Editor>;
}

function PlansForm({ setting }: { setting: Setting }) {
  const [items, setItems] = useState((setting.value as Plan[]) ?? []);
  return (
    <Editor setting={setting} value={items}>
      <Repeater items={items} onChange={setItems} addLabel="Add plan" blank={() => ({ id: "", name: "", summary: "", covers: [], indicativePremium: "Quoted after enquiry" })} render={(item, update) => (
        <div className="grid gap-3 pr-8 sm:grid-cols-3">
          <TextBox label="Id" required value={item.id} onChange={(id) => update({ id })} /><TextBox label="Name" required value={item.name} onChange={(name) => update({ name })} /><TextBox label="Premium text" required value={item.indicativePremium} onChange={(indicativePremium) => update({ indicativePremium })} />
          <TextAreaBox label="Summary" value={item.summary} onChange={(summary) => update({ summary })} className="sm:col-span-3" rows={2} />
          <Field label="What it covers" className="sm:col-span-3"><TagsInput value={item.covers} onChange={(covers) => update({ covers })} /></Field>
        </div>
      )} />
    </Editor>
  );
}

type Bank = { accountName: string; bankName: string; accountNumber: string; ifsc: string; instructions: string };

function BankForm({ setting }: { setting: Setting }) {
  const [bank, setBank] = useState<Bank>((setting.value as Bank | null) ?? { accountName: "", bankName: "", accountNumber: "", ifsc: "", instructions: "" });
  const set = (patch: Partial<Bank>) => setBank({ ...bank, ...patch });
  return (
    <Editor setting={setting} value={bank}>
      <p className="mb-4 text-sm text-ink-muted">Shown to approved agents when they add money to their wallet by bank transfer. Until this is filled in, agents are asked to contact support for the details.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextBox label="Account name" value={bank.accountName} onChange={(accountName) => set({ accountName })} />
        <TextBox label="Bank" value={bank.bankName} onChange={(bankName) => set({ bankName })} />
        <TextBox label="Account number" value={bank.accountNumber} onChange={(accountNumber) => set({ accountNumber: accountNumber.replace(/\s/g, "") })} />
        <TextBox label="IFSC" value={bank.ifsc} onChange={(ifsc) => set({ ifsc: ifsc.toUpperCase() })} />
        <TextAreaBox label="Instructions (optional)" value={bank.instructions} onChange={(instructions) => set({ instructions })} className="sm:col-span-2" rows={2} />
      </div>
    </Editor>
  );
}

const FORMS: Record<string, (props: { setting: Setting }) => ReactNode> = { "partner.bank": BankForm, site: SiteForm, "pricing.rules": RulesForm, "visa.countries": VisaForm, "forex.rates": ForexForm, "forex.services": ServicesForm, "insurance.plans": PlansForm };

function Settings() {
  const { data, error, refetch } = useQuery({ queryKey: ["admin-settings"], queryFn: () => adminApi<Setting[]>("/admin/settings") });
  const [tab, setTab] = useState("site");
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Spinner />;
  const setting = data.find((item) => item.key === tab)!;
  const Form = FORMS[tab];
  return (
    <>
      <PageHeader title="Settings" description="Company details, taxes and fees, and service data shown on the website." />
      <Tabs value={tab} onChange={setTab} tabs={data.map((item) => ({ value: item.key, label: item.label }))} />
      <Form key={`${tab}:${setting.updatedAt}`} setting={setting} />
    </>
  );
}

export default function SettingsPage() {
  return <RequirePermission permission="settings.read"><Settings /></RequirePermission>;
}
