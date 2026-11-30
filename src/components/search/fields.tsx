"use client";

import { format } from "date-fns";
import { CalendarDays, Check, ChevronDown, Minus, Plus } from "lucide-react";
import { forwardRef, useState, type ComponentProps, type ReactNode } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Travellers } from "@travel/types";

interface FieldCellProps extends Omit<ComponentProps<"button">, "value"> {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  invalid?: boolean;
}

/** The large label / value / hint tile that every booking field shares. */
export const FieldCell = forwardRef<HTMLButtonElement, FieldCellProps>(function FieldCell({ label, value, hint, invalid, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      className={cn(
        "flex h-full min-h-[84px] w-full min-w-0 flex-col justify-center rounded-md border bg-canvas px-3.5 py-2.5 text-left transition-colors hover:border-brand hover:bg-brand-soft/50 data-[state=open]:border-brand data-[state=open]:bg-brand-soft/50",
        invalid ? "border-danger" : "border-line",
        className,
      )}
      {...props}
    >
      <span className="flex items-center gap-1 text-xs font-medium text-ink-muted">
        {label}
        <ChevronDown className="size-3 text-brand" aria-hidden />
      </span>
      <span className="mt-0.5 truncate text-lg font-bold leading-snug text-ink">{value}</span>
      {hint && <span className="truncate text-xs text-ink-muted">{hint}</span>}
    </button>
  );
});

export function DateField({ label, value, onChange, min, placeholder = "Select date", invalid, onClear }: { label: string; value?: Date; onChange: (date: Date) => void; min?: Date; placeholder?: string; invalid?: boolean; onClear?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <FieldCell
          label={label}
          invalid={invalid}
          value={value ? format(value, "d MMM ''yy") : <span className="flex items-center gap-1.5 text-base font-semibold text-ink-muted"><CalendarDays className="size-4" />{placeholder}</span>}
          hint={value ? format(value, "EEEE") : "Tap to choose"}
        />
      </PopoverTrigger>
      <PopoverContent>
        <Calendar
          mode="single"
          selected={value}
          defaultMonth={value ?? min}
          disabled={{ before: min ?? new Date() }}
          onSelect={(date) => {
            if (date) onChange(date);
            setOpen(false);
          }}
        />
        {onClear && value && (
          <div className="border-t border-line p-2 text-right">
            <button type="button" className="rounded-md px-3 py-2 text-sm font-semibold text-brand hover:bg-brand-soft" onClick={() => { onClear(); setOpen(false); }}>
              Remove date
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function SelectField<T extends string>({ label, value, options, onChange, hint, renderOption }: { label: string; value: T; options: readonly T[]; onChange: (value: T) => void; hint?: string; renderOption?: (option: T) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <FieldCell label={label} value={value} hint={hint} />
      </PopoverTrigger>
      <PopoverContent className="max-h-80 w-[var(--radix-popover-trigger-width)] min-w-56 overflow-y-auto p-1.5">
        <ul role="listbox" aria-label={label}>
          {options.map((option) => (
            <li key={option} role="option" aria-selected={option === value}>
              <button
                type="button"
                onClick={() => { onChange(option); setOpen(false); }}
                className={cn("flex min-h-10 w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-brand-soft", option === value && "font-semibold text-brand")}
              >
                {renderOption ? renderOption(option) : option}
                {option === value && <Check className="size-4 shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Stepper({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <div>
        <div className="text-sm font-semibold text-ink">{label}</div>
        <div className="text-xs text-ink-muted">{hint}</div>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="grid size-9 place-items-center rounded-md border border-line text-brand transition-colors hover:border-brand disabled:opacity-30"><Minus className="size-4" /></button>
        <span className="w-8 text-center text-base font-bold tabular-nums" aria-live="polite">{value}</span>
        <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="grid size-9 place-items-center rounded-md border border-line text-brand transition-colors hover:border-brand disabled:opacity-30"><Plus className="size-4" /></button>
      </div>
    </div>
  );
}

export function travellerCount(travellers: Travellers) {
  return travellers.adults + travellers.children + travellers.infants;
}

const MAX_SEATED = 9;

export function TravellersField({ label = "Travellers", value, onChange, hint }: { label?: string; value: Travellers; onChange: (value: Travellers) => void; hint?: string }) {
  const seated = value.adults + value.children;
  const total = travellerCount(value);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <FieldCell label={label} value={`${total} Traveller${total > 1 ? "s" : ""}`} hint={hint ?? `${value.adults} Adult${value.adults > 1 ? "s" : ""}${value.children ? `, ${value.children} Child` : ""}${value.infants ? `, ${value.infants} Infant` : ""}`} />
      </PopoverTrigger>
      <PopoverContent className="w-[min(320px,calc(100vw-24px))] divide-y divide-line px-4 py-2" align="end">
        <Stepper
          label="Adults"
          hint="12 years and above"
          value={value.adults}
          min={1}
          max={MAX_SEATED - value.children}
          onChange={(adults) => onChange({ ...value, adults, infants: Math.min(value.infants, adults) })}
        />
        <Stepper label="Children" hint="2 to 11 years" value={value.children} min={0} max={MAX_SEATED - value.adults} onChange={(children) => onChange({ ...value, children })} />
        <Stepper label="Infants" hint="Under 2, one per adult" value={value.infants} min={0} max={value.adults} onChange={(infants) => onChange({ ...value, infants })} />
        <p className="py-2.5 text-xs text-ink-muted">{seated >= MAX_SEATED ? "Maximum of 9 seats per booking." : "Up to 9 seats per booking."}</p>
      </PopoverContent>
    </Popover>
  );
}

export function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return <p role="alert" className="mt-3 text-sm font-medium text-danger">{children}</p>;
}
