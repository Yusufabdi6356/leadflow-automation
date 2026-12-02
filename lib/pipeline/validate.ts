import { z } from "zod";
import { BUDGETS, type LeadInput, type RawLead } from "../types";

const text = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(min, min <= 1 ? `${label} is required.` : `${label} needs at least ${min} characters.`)
    .max(max, `${label} can be at most ${max} characters.`);

export const leadSchema = z.object({
  name: text(2, 80, "Name"),
  email: z
    .string({ error: "Email is required." })
    .trim()
    .toLowerCase()
    .max(254, "Email is too long.")
    .pipe(z.email("Enter a valid email address, like name@company.com.")),
  company: z.string().trim().max(120, "Company can be at most 120 characters.").default(""),
  budget: z.enum(BUDGETS, { error: "Pick a budget range." }),
  message: text(20, 2000, "Message"),
  // Honeypot. Real visitors never see this field, so anything in it means a bot filled the form.
  website: z.string().max(0, "Bot check failed.").optional(),
});

export type FieldErrors = Partial<Record<keyof LeadInput | "website", string>>;

export type ValidateResult =
  | { ok: true; lead: LeadInput }
  | { ok: false; errors: FieldErrors };

export function validateLead(raw: RawLead): ValidateResult {
  const parsed = leadSchema.safeParse(raw ?? {});
  if (parsed.success) {
    const { name, email, company, budget, message } = parsed.data;
    return { ok: true, lead: { name, email, company, budget, message } };
  }
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0] as keyof FieldErrors | undefined;
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return { ok: false, errors };
}
