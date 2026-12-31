export function parseProductPrice(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value !== "string") return 0;

  const normalized = value
    .normalize("NFKC")
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632))
    .replace(/[\u200e\u200f\u202a-\u202e]/g, "")
    .trim()
    .replace(/\s*(?:تومان|تومن)\s*$/u, "")
    .replace(/\s/g, "");

  if (!normalized || !/^\d+(?:[.,/]\d{3})*$/.test(normalized)) return 0;

  // Product prices are integer tomans. Treat dot groups of three and comma/slash
  // separators as thousands separators (for example 1.550, 1,550, or 1/550).
  if (/^\d{1,3}(?:\.\d{3})+$/.test(normalized)) {
    return Number(normalized.replace(/\./g, ""));
  }
  if (/^\d{1,3}(?:[,/]\d{3})+$/.test(normalized)) {
    return Number(normalized.replace(/[,/]/g, ""));
  }

  const parsed = Number(normalized.replace(/[.,/]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}
