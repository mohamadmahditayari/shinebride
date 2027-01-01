const DIGIT_TRANSLATION: Record<string, string> = {
  "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
  "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9",
  "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
  "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
};

const GROUP_SEPARATOR_PATTERN = /[.,/٬،'’]/u;

function toAsciiDigits(value: string) {
  return value
    .normalize("NFKC")
    .replace(/[۰-۹٠-٩]/g, (digit) => DIGIT_TRANSLATION[digit] || digit)
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "");
}

/** Parse a positive whole-toman price, or return null for invalid input. */
export function parseProductPriceValue(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value !== "string") return null;

  let normalized = toAsciiDigits(value)
    .trim()
    .replace(/\s*(?:تومان|تومن)\s*$/u, "")
    .trim();

  if (!normalized || /[\u066b]/u.test(normalized)) return null;

  // Ordinary spaces are accepted as visual grouping, but all groups must still
  // be three digits. Other separator kinds cannot be mixed in one value.
  if (/\s/u.test(normalized)) {
    if (!/^\d{1,3}(?:\s+\d{3})+$/u.test(normalized)) return null;
    normalized = normalized.replace(/\s+/g, "");
  }

  let digits = normalized;
  if (!/^\d+$/u.test(normalized)) {
    if (!GROUP_SEPARATOR_PATTERN.test(normalized)) return null;
    const groups = normalized.split(GROUP_SEPARATOR_PATTERN);
    if (
      groups.length < 2 ||
      !/^\d{1,3}$/u.test(groups[0]) ||
      groups.slice(1).some((group) => !/^\d{3}$/u.test(group))
    ) return null;
    digits = groups.join("");
  }

  const parsed = Number(digits);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/** Backwards-compatible numeric parser used by totals and the order endpoint. */
export function parseProductPrice(value: unknown): number {
  return parseProductPriceValue(value) ?? 0;
}

/** Canonical storage representation: an integer string in the current toman unit. */
export function normalizeProductPrice(value: unknown): string | null {
  const parsed = parseProductPriceValue(value);
  return parsed === null ? null : String(parsed);
}

function formatIntegerToman(parsed: number) {
  return String(parsed)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")
    .replace(/\d/g, (digit) => String.fromCharCode(0x06f0 + Number(digit)));
}

/** Format a non-negative integer amount, including zero-valued order totals. */
export function formatTomanAmount(value: unknown): string {
  const parsed = typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : parseProductPriceValue(value);
  return parsed === null ? "مبلغ نامعتبر" : formatIntegerToman(parsed);
}

/** Persian digits and dot-separated thousands for all storefront price labels. */
export function formatProductPrice(value: unknown): string {
  const parsed = parseProductPriceValue(value);
  if (parsed === null) {
    if (typeof value !== "string") return "قیمت نامعتبر";
    return value.trim().replace(/\s*(?:تومان|تومن)\s*$/u, "") || "قیمت نامعتبر";
  }
  return formatIntegerToman(parsed);
}

/** Format a valid price in the admin input while preserving invalid legacy text. */
export function formatProductPriceInput(value: unknown): string {
  return formatProductPrice(value);
}

/** Safely sum integer-toman line prices; null means a price/quantity is invalid or unsafe. */
export function calculatePriceTotal(
  items: Array<{ price: unknown; quantity: number }>
): number | null {
  let total = 0;

  for (const item of items) {
    const unitPrice = parseProductPriceValue(item.price);
    if (unitPrice === null || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
      return null;
    }

    const lineTotal = unitPrice * item.quantity;
    if (!Number.isSafeInteger(lineTotal) || !Number.isSafeInteger(total + lineTotal)) {
      return null;
    }
    total += lineTotal;
  }

  return total;
}
