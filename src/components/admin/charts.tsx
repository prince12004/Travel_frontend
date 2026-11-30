"use client";

import { Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Datum {
  label: string;
  value: number;
}

/** Rounds an axis maximum up to a tidy number. */
function niceMax(value: number) {
  if (value <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= value) ?? 10;
  return step * power;
}

function ChartFrame({ title, total, data, format, children }: { title: string; total?: ReactNode; data: Datum[]; format: (value: number) => string; children: ReactNode }) {
  const [table, setTable] = useState(false);
  return (
    <figure className="rounded-lg bg-canvas p-5 shadow-card">
      <figcaption className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-bold">{title}</p>
          {total && <p className="mt-0.5 text-sm text-ink-muted">{total}</p>}
        </div>
        <button type="button" onClick={() => setTable((value) => !value)} aria-pressed={table} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-brand hover:bg-brand-soft">
          <Table2 className="size-3.5" aria-hidden /> {table ? "Show chart" : "Show table"}
        </button>
      </figcaption>
      {table ? (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-line">{data.map((row) => <tr key={row.label}><td className="py-1.5 text-ink-muted">{row.label}</td><td className="py-1.5 text-right font-semibold tabular-nums">{format(row.value)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : data.length === 0 || data.every((row) => row.value === 0) ? (
        <p className="py-12 text-center text-sm text-ink-muted">No data for this period yet.</p>
      ) : (
        children
      )}
    </figure>
  );
}

/**
 * Single-series vertical bars in the brand colour, with a hover tooltip per
 * bar. Bars sit on the baseline with a rounded top and a gap between them.
 */
export function BarChart({ title, total, data, format = (value) => value.toLocaleString("en-IN"), tickEvery = 1 }: { title: string; total?: ReactNode; data: Datum[]; format?: (value: number) => string; tickEvery?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((row) => row.value), 0));
  const width = 640;
  const height = 200;
  const left = 56;
  const bottom = 24;
  const plotWidth = width - left - 8;
  const plotHeight = height - bottom - 8;
  const slot = plotWidth / Math.max(1, data.length);
  const barWidth = Math.max(2, Math.min(36, slot - 2));
  const ticks = [0, 0.5, 1].map((fraction) => max * fraction);

  return (
    <ChartFrame title={title} total={total} data={data} format={format}>
      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label={`${title}: bar chart`} onMouseLeave={() => setHover(null)}>
          {ticks.map((tick) => {
            const y = 8 + plotHeight - (tick / max) * plotHeight;
            return (
              <g key={tick}>
                <line x1={left} x2={width - 8} y1={y} y2={y} className="stroke-line" strokeWidth={1} />
                <text x={left - 8} y={y + 4} textAnchor="end" className="fill-ink-muted text-[11px]">{format(tick)}</text>
              </g>
            );
          })}
          {data.map((row, index) => {
            const barHeight = (row.value / max) * plotHeight;
            const x = left + index * slot + (slot - barWidth) / 2;
            const y = 8 + plotHeight - barHeight;
            const radius = Math.min(4, barWidth / 2, barHeight);
            return (
              <g key={row.label}>
                {/* Hit target is the full column, larger than the bar itself. */}
                <rect x={left + index * slot} y={8} width={slot} height={plotHeight} fill="transparent" onMouseEnter={() => setHover(index)} onFocus={() => setHover(index)} tabIndex={0} aria-label={`${row.label}: ${format(row.value)}`} />
                {barHeight > 0 && <path d={`M${x},${y + barHeight} V${y + radius} Q${x},${y} ${x + radius},${y} H${x + barWidth - radius} Q${x + barWidth},${y} ${x + barWidth},${y + radius} V${y + barHeight} Z`} className={cn("pointer-events-none fill-brand transition-opacity", hover !== null && hover !== index && "opacity-50")} />}
                {index % tickEvery === 0 && <text x={left + index * slot + slot / 2} y={height - 6} textAnchor="middle" className="fill-ink-muted text-[11px]">{row.label}</text>}
              </g>
            );
          })}
        </svg>
        {hover !== null && data[hover] && (
          <div className="pointer-events-none absolute top-0 rounded-md bg-brand-deep px-3 py-2 text-xs text-on-dark shadow-panel" style={{ left: `clamp(0px, calc(${((left + hover * slot + slot / 2) / width) * 100}% - 60px), calc(100% - 140px))` }}>
            <p className="font-semibold">{data[hover].label}</p>
            <p className="tabular-nums">{format(data[hover].value)}</p>
          </div>
        )}
      </div>
    </ChartFrame>
  );
}

/** Ranked horizontal bars with labels and values written out, for top-N lists. */
export function BarList({ title, total, data, format = (value) => value.toLocaleString("en-IN") }: { title: string; total?: ReactNode; data: Datum[]; format?: (value: number) => string }) {
  const max = Math.max(...data.map((row) => row.value), 1);
  return (
    <ChartFrame title={title} total={total} data={data} format={format}>
      <ul className="space-y-3">
        {data.map((row) => (
          <li key={row.label} title={`${row.label}: ${format(row.value)}`}>
            <div className="flex items-baseline justify-between gap-3 text-sm"><span className="truncate">{row.label}</span><span className="shrink-0 font-semibold tabular-nums">{format(row.value)}</span></div>
            <div className="mt-1 h-2 rounded-full bg-surface"><div className="h-2 rounded-full bg-brand" style={{ width: `${(row.value / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </ChartFrame>
  );
}
