export interface QuoteCandidate {
  price: number;
  prev_close: number;
  asOfUtc: string;
}

export type QuoteValidation = { ok: true } | { ok: false; reason: "INVALID_PRICE" | "INVALID_TIMESTAMP" | "IMPLAUSIBLE_JUMP" };

export function validateQuote(candidate: QuoteCandidate, previousAcceptedPrice?: number, nowMs = Date.now()): QuoteValidation {
  if (!Number.isFinite(candidate.price) || candidate.price <= 0 || !Number.isFinite(candidate.prev_close) || candidate.prev_close <= 0) {
    return { ok: false, reason: "INVALID_PRICE" };
  }
  const asOf = Date.parse(candidate.asOfUtc);
  if (!Number.isFinite(asOf) || asOf > nowMs + 60_000 || asOf < nowMs - 86_400_000) {
    return { ok: false, reason: "INVALID_TIMESTAMP" };
  }
  const baseline = previousAcceptedPrice ?? candidate.prev_close;
  if (baseline > 0 && Math.abs(candidate.price / baseline - 1) > 0.25) {
    return { ok: false, reason: "IMPLAUSIBLE_JUMP" };
  }
  return { ok: true };
}
