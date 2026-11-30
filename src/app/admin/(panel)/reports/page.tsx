"use client";

import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { useState } from "react";
import { RequirePermission } from "@/components/admin/shell";
import { DateRange, ErrorState, PageHeader, Spinner, useAdmin } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { adminApi, adminDownload, qs } from "@/lib/admin-api";
import { cn } from "@/lib/utils";

const REPORTS = [
  { key: "revenue", label: "Revenue" }, { key: "bookings", label: "Bookings" }, { key: "payments", label: "Payments" }, { key: "refunds", label: "Refunds" }, { key: "commissions", label: "Commissions" },
  { key: "customers", label: "Customers" }, { key: "agents", label: "Agents" }, { key: "vendors", label: "Vendors" }, { key: "destinations", label: "Destinations" }, { key: "leads", label: "Enquiries" },
];

const display = (value: unknown) => {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  if (typeof value === "number") return value.toLocaleString("en-IN");
  return String(value);
};

function Reports() {
  const { can, toast } = useAdmin();
  const [type, setType] = useState("revenue");
  const [range, setRange] = useState({ from: new Date(Date.now() - 89 * 86_400_000).toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) });
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["report", type, range], queryFn: () => adminApi<{ columns: { key: string; label: string }[]; rows: Record<string, unknown>[] }>(`/admin/reports/${type}${qs(range)}`) });
  const download = (format: string) => adminDownload(`/admin/reports/${type}${qs({ ...range, format })}`, `${type}.${format}`).catch((failure) => toast(failure instanceof Error ? failure.message : "Export failed", "error"));
  const numeric = data?.columns.filter((column) => data.rows.length && data.rows.every((row) => typeof row[column.key] === "number")) ?? [];
  return (
    <>
      <PageHeader title="Reports" description="Built from live data for the dates you choose." actions={can("reports.export") && <><Button variant="outline" size="sm" onClick={() => download("csv")}><Download /> CSV</Button><Button variant="outline" size="sm" onClick={() => download("xlsx")}><Download /> Excel</Button><Button variant="outline" size="sm" onClick={() => download("pdf")}><Download /> PDF</Button></>} />
      <div className="mb-4 flex flex-wrap gap-2">{REPORTS.map((report) => <button key={report.key} type="button" aria-pressed={type === report.key} onClick={() => setType(report.key)} className={cn("h-9 rounded-md border px-3 text-sm font-semibold", type === report.key ? "border-brand bg-brand text-on-dark" : "border-line bg-canvas hover:border-brand")}>{report.label}</button>)}</div>
      <div className="mb-4"><DateRange from={range.from} to={range.to} onChange={setRange} /></div>
      {error ? <ErrorState error={error} onRetry={() => refetch()} /> : isLoading || !data ? <Spinner /> : (
        <div className="overflow-x-auto rounded-lg bg-canvas shadow-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted"><tr>{data.columns.map((column) => <th key={column.key} scope="col" className={cn("px-4 py-3", numeric.includes(column) && "text-right")}>{column.label}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {data.rows.length === 0 && <tr><td colSpan={data.columns.length} className="px-4 py-12 text-center text-ink-muted">No data in this period.</td></tr>}
              {data.rows.slice(0, 500).map((row, index) => <tr key={index}>{data.columns.map((column) => <td key={column.key} className={cn("px-4 py-2", numeric.includes(column) && "text-right tabular-nums")}>{display(row[column.key])}</td>)}</tr>)}
            </tbody>
            {numeric.length > 0 && data.rows.length > 0 && <tfoot className="border-t-2 border-line font-bold"><tr>{data.columns.map((column, index) => <td key={column.key} className={cn("px-4 py-2", numeric.includes(column) && "text-right tabular-nums")}>{numeric.includes(column) ? data.rows.reduce((sum, row) => sum + Number(row[column.key] ?? 0), 0).toLocaleString("en-IN") : index === 0 ? "Total" : ""}</td>)}</tr></tfoot>}
          </table>
          {data.rows.length > 500 && <p className="border-t border-line px-4 py-2 text-xs text-ink-muted">Showing the first 500 of {data.rows.length} rows. Download for the full report.</p>}
        </div>
      )}
    </>
  );
}

export default function ReportsPage() {
  return <RequirePermission permission="reports.read"><Reports /></RequirePermission>;
}
