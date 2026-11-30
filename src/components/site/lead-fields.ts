import type { LeadField } from "./lead-form";

/** Shared field definitions, kept out of the client module so server pages can import them. */
export const contactFields: LeadField[] = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "mobile", label: "Mobile number", type: "tel", autoComplete: "tel" },
];

export const emailField: LeadField = { name: "email", label: "Email", type: "email", autoComplete: "email" };
export const messageField: LeadField = { name: "message", label: "Anything else we should know?", type: "textarea", full: true };
