import type { Enrichment } from "../types";

// Public mailbox providers. A lead on one of these has no company domain to learn from.
export const FREE_MAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "ymail.com",
  "icloud.com",
  "me.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
  "gmx.com",
  "gmx.de",
  "mail.com",
  "zoho.com",
  "yandex.com",
]);

// Throwaway inbox services. These usually mean a bot or someone avoiding follow-up.
export const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "10minutemail.com",
  "guerrillamail.com",
  "temp-mail.org",
  "trashmail.com",
  "yopmail.com",
  "sharklasers.com",
]);

const TLD_SIGNALS: Array<{ suffix: string; signal: string; region?: string; industry?: string }> = [
  { suffix: ".co.uk", signal: "UK company domain", region: "United Kingdom" },
  { suffix: ".com.au", signal: "Australian company domain", region: "Australia" },
  { suffix: ".de", signal: "German domain", region: "Germany" },
  { suffix: ".fr", signal: "French domain", region: "France" },
  { suffix: ".nl", signal: "Dutch domain", region: "Netherlands" },
  { suffix: ".ca", signal: "Canadian domain", region: "Canada" },
  { suffix: ".edu", signal: "Education domain", industry: "Education" },
  { suffix: ".gov", signal: "Government domain", industry: "Public sector" },
  { suffix: ".org", signal: "Non-profit style domain", industry: "Non-profit" },
  { suffix: ".io", signal: "Tech-leaning TLD (.io)", industry: "Software" },
  { suffix: ".ai", signal: "Tech-leaning TLD (.ai)", industry: "Software" },
  { suffix: ".dev", signal: "Tech-leaning TLD (.dev)", industry: "Software" },
];

const INDUSTRY_WORDS: Array<{ words: string[]; industry: string }> = [
  { words: ["ortho", "dental", "clinic", "health", "care", "vet"], industry: "Healthcare" },
  { words: ["freight", "logistic", "cargo", "transport", "fleet"], industry: "Logistics" },
  { words: ["labs", "soft", "tech", "data", "cloud", "app"], industry: "Software" },
  { words: ["law", "legal", "attorney"], industry: "Legal" },
  { words: ["capital", "finance", "fund", "bank", "invest"], industry: "Finance" },
  { words: ["shop", "store", "goods", "ceramics", "market"], industry: "Retail" },
  { words: ["studio", "design", "creative", "media"], industry: "Creative" },
  { words: ["college", "school", "academy", "university"], industry: "Education" },
];

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && !["inc", "llc", "ltd", "gmbh", "the", "and", "co"].includes(t));
}

export function domainFromEmail(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

/** Everything here is derived from the email and company name. No network calls. */
export function enrichLead(email: string, company: string): Enrichment {
  const domain = domainFromEmail(email);
  const freeMail = FREE_MAIL_DOMAINS.has(domain);
  const disposable = DISPOSABLE_DOMAINS.has(domain);
  const tld = domain.includes(".") ? domain.slice(domain.lastIndexOf(".")) : "";
  const signals: string[] = [];
  let industryHint: string | null = null;
  let region: string | null = null;

  if (freeMail) signals.push("Free mailbox provider, no company domain");
  if (disposable) signals.push("Disposable inbox");

  const domainLabel = domain.split(".")[0] ?? "";
  const companyTokens = tokens(company);
  const companyDomainMatch =
    !freeMail && !disposable && companyTokens.some((t) => domainLabel.replace(/-/g, "").includes(t));
  if (companyDomainMatch) signals.push("Company name matches email domain");

  if (!freeMail && !disposable) {
    signals.push("Business email domain");
    for (const t of TLD_SIGNALS) {
      if (domain.endsWith(t.suffix)) {
        signals.push(t.signal);
        region = t.region ?? region;
        industryHint = t.industry ?? industryHint;
        break;
      }
    }
    const haystack = `${domainLabel} ${companyTokens.join(" ")}`;
    for (const entry of INDUSTRY_WORDS) {
      const hit = entry.words.find((w) => haystack.includes(w));
      if (hit) {
        // A keyword in the name is a stronger hint than the TLD.
        industryHint = entry.industry;
        signals.push(`Industry hint from "${hit}": ${entry.industry}`);
        break;
      }
    }
  }

  return { domain, freeMail, disposable, companyDomainMatch, tld, signals, industryHint, region };
}
