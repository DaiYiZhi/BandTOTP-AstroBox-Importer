export type TotpEntry = {
  name: string;
  usr: string;
  key: string;
  algorithm: "SHA1";
  digits: 6;
  period: 30;
};

export type ParseIssue = {
  line: number;
  reason: string;
};

export type ParseResult = {
  entries: TotpEntry[];
  skipped: ParseIssue[];
};

type OtpAuthUri = {
  type: string;
  label: string;
  params: Record<string, string>;
};

export function parseImportText(content: string): ParseResult {
  const entries: TotpEntry[] = [];
  const skipped: ParseIssue[] = [];

  content.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) return;

    try {
      entries.push(parseTotpUri(line));
    } catch (error: unknown) {
      skipped.push({ line: index + 1, reason: formatError(error) });
    }
  });

  return { entries, skipped };
}

export function parseTotpUri(input: string): TotpEntry {
  const uri = parseOtpAuthUri(input);

  if (uri.type !== "totp") {
    throw new Error("only otpauth://totp/... is supported");
  }

  const rawLabel = uri.label.replace(/^\/+/, "");
  if (!rawLabel) throw new Error("missing account label");

  const secret = normalizeSecret(uri.params.secret ?? "");
  if (!secret) throw new Error("missing secret");

  const { issuerFromPath, account } = parseLabel(rawLabel);
  if (!account) throw new Error("missing account");

  const name =
    nonEmpty(uri.params.issuer) ??
    nonEmpty(uri.params.name) ??
    nonEmpty(issuerFromPath) ??
    (account.toLowerCase() === "steam" ? "Steam" : "TOTP");

  const algorithm = (uri.params.algorithm ?? "SHA1").toUpperCase();
  const digits = parseNumber(uri.params.digits ?? null, 6, "digits");
  const period = parseNumber(uri.params.period ?? null, 30, "period");

  if (name.toLowerCase() !== "steam") {
    if (algorithm !== "SHA1") throw new Error("only SHA1 is supported by the band app");
    if (digits !== 6) throw new Error("only 6 digits are supported by the band app");
    if (period !== 30) throw new Error("only 30 seconds are supported by the band app");
  }

  return {
    name,
    usr: account,
    key: secret,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
  };
}

function parseOtpAuthUri(input: string): OtpAuthUri {
  const prefix = "otpauth://";
  if (!input.toLowerCase().startsWith(prefix)) throw new Error("invalid URI");

  const rest = input.slice(prefix.length);
  const queryIndex = rest.indexOf("?");
  const path = queryIndex >= 0 ? rest.slice(0, queryIndex) : rest;
  const query = queryIndex >= 0 ? rest.slice(queryIndex + 1) : "";
  const slashIndex = path.indexOf("/");
  if (slashIndex < 0) throw new Error("invalid URI");

  return {
    type: path.slice(0, slashIndex).toLowerCase(),
    label: path.slice(slashIndex + 1),
    params: parseQuery(query),
  };
}

function parseQuery(query: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (!query) return params;

  query.split("&").forEach((pair) => {
    if (!pair) return;
    const eqIndex = pair.indexOf("=");
    const rawKey = eqIndex >= 0 ? pair.slice(0, eqIndex) : pair;
    const rawValue = eqIndex >= 0 ? pair.slice(eqIndex + 1) : "";
    const key = decodeQueryPart(rawKey);
    if (!key) return;
    params[key] = decodeQueryPart(rawValue);
  });

  return params;
}

function decodeQueryPart(value: string): string {
  return decodeURIComponent(value.replace(/\+/g, " "));
}

function parseLabel(rawLabel: string) {
  const [issuer, ...accountParts] = rawLabel.split(":");
  if (accountParts.length === 0) {
    return { issuerFromPath: "", account: decodeURIComponent(rawLabel) };
  }

  return {
    issuerFromPath: decodeURIComponent(issuer),
    account: decodeURIComponent(accountParts.join(":")),
  };
}

function normalizeSecret(secret: string): string {
  const normalized = secret.replace(/\s+/g, "").replace(/=+$/g, "").toUpperCase();
  if (!normalized) return "";
  if (!/^[A-Z2-7]+$/.test(normalized)) throw new Error("secret is not valid Base32");
  return normalized;
}

function parseNumber(value: string | null, fallback: number, name: string): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`${name} is not a valid number`);
  return parsed;
}

function nonEmpty(value?: string | null): string | undefined {
  return value && value.length > 0 ? value : undefined;
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
