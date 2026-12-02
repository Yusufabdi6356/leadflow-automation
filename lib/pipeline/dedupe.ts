/**
 * Email key used for dedupe: lower-cased, trimmed, and with any "+tag" removed
 * from the local part, so "Priya+site@Tidewater.example" and "priya@tidewater.example"
 * count as the same person.
 */
export function normalizeEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.lastIndexOf("@");
  if (at < 1) return trimmed;
  const local = trimmed.slice(0, at).split("+")[0];
  return `${local}@${trimmed.slice(at + 1)}`;
}

export interface DedupeResult {
  key: string;
  duplicate: boolean;
  duplicateOf: string | null;
  checkedAgainst: number;
}

/** `seen` maps a normalized email to the lead ID it was first stored under. */
export function dedupeLead(email: string, seen: ReadonlyMap<string, string>): DedupeResult {
  const key = normalizeEmail(email);
  const existing = seen.get(key) ?? null;
  return { key, duplicate: existing !== null, duplicateOf: existing, checkedAgainst: seen.size };
}
