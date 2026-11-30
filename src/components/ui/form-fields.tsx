import { forwardRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const control = "mt-1.5 w-full rounded-md border bg-canvas px-3 text-base font-normal text-ink outline-none transition-colors placeholder:text-ink-muted focus:border-brand disabled:bg-surface sm:text-sm";

interface FieldShellProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
  children: ReactNode;
  htmlFor?: string;
}

export function FieldShell({ label, error, hint, className, children, htmlFor }: FieldShellProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink">{label}</label>
      {children}
      {error ? <p role="alert" className="mt-1 text-xs font-medium text-danger">{error}</p> : hint ? <p className="mt-1 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

type InputProps = ComponentProps<"input"> & { label: string; error?: string; hint?: ReactNode; wrapperClassName?: string };

export const TextInput = forwardRef<HTMLInputElement, InputProps>(function TextInput({ label, error, hint, wrapperClassName, className, id, name, ...props }, ref) {
  const fieldId = id ?? `field-${name}`;
  return (
    <FieldShell label={label} error={error} hint={hint} className={wrapperClassName} htmlFor={fieldId}>
      <input ref={ref} id={fieldId} name={name} aria-invalid={!!error} className={cn(control, "h-11", error ? "border-danger" : "border-line", className)} {...props} />
    </FieldShell>
  );
});

type TextAreaProps = ComponentProps<"textarea"> & { label: string; error?: string; hint?: ReactNode; wrapperClassName?: string };

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea({ label, error, hint, wrapperClassName, className, id, name, rows = 3, ...props }, ref) {
  const fieldId = id ?? `field-${name}`;
  return (
    <FieldShell label={label} error={error} hint={hint} className={wrapperClassName} htmlFor={fieldId}>
      <textarea ref={ref} id={fieldId} name={name} rows={rows} aria-invalid={!!error} className={cn(control, "py-2.5", error ? "border-danger" : "border-line", className)} {...props} />
    </FieldShell>
  );
});

type SelectProps = ComponentProps<"select"> & { label: string; error?: string; hint?: ReactNode; wrapperClassName?: string; options: (string | { label: string; value: string })[]; placeholder?: string };

export const NativeSelect = forwardRef<HTMLSelectElement, SelectProps>(function NativeSelect({ label, error, hint, wrapperClassName, className, id, name, options, placeholder, ...props }, ref) {
  const fieldId = id ?? `field-${name}`;
  return (
    <FieldShell label={label} error={error} hint={hint} className={wrapperClassName} htmlFor={fieldId}>
      <select ref={ref} id={fieldId} name={name} aria-invalid={!!error} className={cn(control, "h-11 pr-8", error ? "border-danger" : "border-line", className)} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const item = typeof option === "string" ? { label: option, value: option } : option;
          return <option key={item.value} value={item.value}>{item.label}</option>;
        })}
      </select>
    </FieldShell>
  );
});

type CheckboxProps = ComponentProps<"input"> & { label: ReactNode; error?: string };

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ label, error, className, ...props }, ref) {
  return (
    <div className={className}>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
        <input ref={ref} type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" {...props} />
        <span>{label}</span>
      </label>
      {error && <p role="alert" className="mt-1 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
});
