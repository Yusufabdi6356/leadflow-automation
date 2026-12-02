import { createSign } from "node:crypto";
import type { SheetRow } from "../types";

export interface SheetAppendResult {
  rowNumber: number | null;
  updatedRange: string | null;
  values: Array<string | number>;
}

export interface SheetAdapter {
  name: "in-memory" | "google-sheets";
  append(row: SheetRow): Promise<SheetAppendResult>;
}

/** Column order matches SHEET_COLUMNS in constants.ts. */
export function toSheetValues(row: SheetRow): Array<string | number> {
  return [
    row.timestamp,
    row.leadId,
    row.name,
    row.email,
    row.company,
    row.domain,
    row.budget,
    row.category,
    row.priority,
    row.score,
    row.tier,
    row.desk,
    row.summary,
    row.source,
  ];
}

/* Demo adapter ------------------------------------------------------- */

export function createMemorySheet(rows: SheetRow[]): SheetAdapter {
  return {
    name: "in-memory",
    async append(row) {
      rows.push(row);
      // Row 1 is the header row, like a real sheet.
      const rowNumber = rows.length + 1;
      return { rowNumber, updatedRange: `Leads!A${rowNumber}:N${rowNumber}`, values: toSheetValues(row) };
    },
  };
}

/* Live adapter: Google Sheets API with a service account ------------- */

export interface GoogleSheetConfig {
  clientEmail: string;
  privateKey: string;
  spreadsheetId: string;
  tab: string;
}

type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/spreadsheets";

const b64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

/** Signed RS256 assertion for the OAuth 2.0 JWT bearer grant. */
export function buildServiceAccountJwt(clientEmail: string, privateKey: string, nowMs: number): string {
  const iat = Math.floor(nowMs / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({ iss: clientEmail, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 }));
  const unsigned = `${header}.${claims}`;
  const signature = createSign("RSA-SHA256").update(unsigned).sign(privateKey);
  return `${unsigned}.${b64url(signature)}`;
}

/** Env files usually store the PEM with literal "\n" sequences. */
export function normalizePrivateKey(key: string): string {
  return key.includes("\\n") ? key.replace(/\\n/g, "\n") : key;
}

export function createGoogleSheet(
  config: GoogleSheetConfig,
  fetchImpl: FetchLike = fetch,
  now: () => number = Date.now,
): SheetAdapter {
  let cached: { token: string; expiresAt: number } | null = null;

  async function accessToken(): Promise<string> {
    if (cached && cached.expiresAt > now() + 60_000) return cached.token;
    const assertion = buildServiceAccountJwt(config.clientEmail, normalizePrivateKey(config.privateKey), now());
    const res = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }).toString(),
    });
    if (!res.ok) throw new Error(`Google token request failed with HTTP ${res.status}.`);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    cached = { token: body.access_token, expiresAt: now() + body.expires_in * 1000 };
    return body.access_token;
  }

  return {
    name: "google-sheets",
    async append(row) {
      const token = await accessToken();
      const values = toSheetValues(row);
      const range = encodeURIComponent(`${config.tab}!A1`);
      const url =
        `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(config.spreadsheetId)}` +
        `/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ values: [values] }),
      });
      if (!res.ok) throw new Error(`Google Sheets append failed with HTTP ${res.status}.`);
      const body = (await res.json()) as { updates?: { updatedRange?: string } };
      const updatedRange = body.updates?.updatedRange ?? null;
      const match = updatedRange?.match(/![A-Z]+(\d+)/);
      return { rowNumber: match ? Number(match[1]) : null, updatedRange, values };
    },
  };
}
