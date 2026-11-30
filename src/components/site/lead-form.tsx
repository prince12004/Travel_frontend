"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { LeadType } from "@travel/types";
import { leadSchemas, type LeadSchemaKey } from "@travel/validations";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm, type FieldValues, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { NativeSelect, TextArea, TextInput } from "@/components/ui/form-fields";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

export interface LeadField {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "month" | "textarea" | "select";
  options?: (string | { label: string; value: string })[];
  placeholder?: string;
  autoComplete?: string;
  full?: boolean;
  min?: number;
}

const CORE = new Set(["name", "mobile", "email", "message", "topic"]);

interface LeadFormProps {
  type: LeadType;
  schema: LeadSchemaKey;
  fields: LeadField[];
  defaults?: Record<string, unknown>;
  source: string;
  topic?: string;
  submitLabel?: string;
  className?: string;
  columns?: 1 | 2;
  onDone?: (reference: string) => void;
}

/** Every enquiry form on the site, from callback requests to visa leads. */
export function LeadForm({ type, schema, fields, defaults, source, topic, submitLabel = "Send enquiry", className, columns = 2, onDone }: LeadFormProps) {
  const [reference, setReference] = useState<string | null>(null);
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<FieldValues>({
    resolver: zodResolver(leadSchemas[schema] as never) as Resolver<FieldValues>,
    defaultValues: defaults,
  });

  const submit = handleSubmit(async (values) => {
    setFailure("");
    try {
      const details = Object.fromEntries(Object.entries(values).filter(([key, value]) => !CORE.has(key) && value !== "" && value !== undefined)) as Record<string, string | number>;
      const lead = await api.leads.create({ type, source, topic: topic ?? (values.topic as string | undefined), name: values.name, mobile: values.mobile, email: values.email || undefined, message: values.message || undefined, details });
      setReference(lead.reference);
      onDone?.(lead.reference);
    } catch (error) {
      setFailure(errorMessage(error));
    }
  });

  if (reference) {
    return (
      <div className={cn("rounded-lg border border-line bg-canvas p-6 text-center", className)} role="status">
        <CheckCircle2 className="mx-auto size-10 text-brand" aria-hidden />
        <h3 className="mt-3 font-display text-2xl font-semibold">Thank you. We&apos;ve got your enquiry.</h3>
        <p className="mt-2 text-sm text-ink-muted">Your reference is <strong className="text-ink">{reference}</strong>. A travel expert will call you within one working day.</p>
        <Button variant="outline" size="sm" className="mt-5" onClick={() => { reset(defaults); setReference(null); }}>Send another enquiry</Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className={className}>
      <div className={cn("grid gap-4", columns === 2 && "sm:grid-cols-2")}>
        {fields.map((field) => {
          const error = errors[field.name]?.message as string | undefined;
          const common = { label: field.label, error, wrapperClassName: cn(field.full && "sm:col-span-2"), placeholder: field.placeholder, autoComplete: field.autoComplete, ...register(field.name) };
          if (field.type === "textarea") return <TextArea key={field.name} {...common} />;
          if (field.type === "select") return <NativeSelect key={field.name} {...common} options={field.options ?? []} placeholder={field.placeholder} />;
          return <TextInput key={field.name} {...common} type={field.type ?? "text"} min={field.min} inputMode={field.type === "tel" ? "tel" : undefined} />;
        })}
      </div>
      {failure && <p role="alert" className="mt-4 rounded-md bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{failure}</p>}
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-muted">By submitting, you agree to be contacted about your enquiry.</p>
        <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">{isSubmitting && <Loader2 className="animate-spin" />}{submitLabel}</Button>
      </div>
    </form>
  );
}
