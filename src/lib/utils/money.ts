import { DEFAULT_CURRENCY, type AppLocale } from "@/lib/constants";

/**
 * Exact decimal money utilities using integer minor units (paisa/cents).
 * Avoids floating-point rounding drift when aggregating PostgreSQL NUMERIC(14,2) values.
 */
const DECIMAL_PATTERN = /^([+-])?(\d+)(?:\.(\d{1,2}))?$/;

export function parseDecimalToMinorUnits(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return BigInt(0);
  const raw = typeof value === "number" ? value.toFixed(2) : value.trim();
  if (!raw) return BigInt(0);

  const match = DECIMAL_PATTERN.exec(raw);
  if (!match) {
    throw new Error(`Invalid monetary amount: "${raw}"`);
  }

  const sign = match[1] === "-" ? BigInt(-1) : BigInt(1);
  const wholePart = BigInt(match[2]);
  const fractionRaw = match[3] ?? "";
  const fractionPart = BigInt(fractionRaw.padEnd(2, "0"));

  return sign * (wholePart * BigInt(100) + fractionPart);
}

export function minorUnitsToDecimalString(minorUnits: bigint): string {
  const negative = minorUnits < BigInt(0);
  const abs = negative ? -minorUnits : minorUnits;
  const whole = abs / BigInt(100);
  const fraction = (abs % BigInt(100)).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${whole.toString()}.${fraction}`;
}

export function sumDecimalAmounts(values: Array<string | number | null | undefined>): bigint {
  return values.reduce<bigint>((acc, value) => acc + parseDecimalToMinorUnits(value), BigInt(0));
}

export function formatCurrency(
  amount: string | number | bigint,
  locale: AppLocale = "en",
  currency: string = DEFAULT_CURRENCY,
): string {
  const minor = typeof amount === "bigint" ? amount : parseDecimalToMinorUnits(amount);
  const negative = minor < BigInt(0);
  const abs = negative ? -minor : minor;
  const whole = abs / BigInt(100);
  const fraction = (abs % BigInt(100)).toString().padStart(2, "0");
  const numericValue = Number(`${whole.toString()}.${fraction}`);

  const intlLocale = locale === "bn" ? "bn-BD" : "en-BD";
  const formatter = new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formatted = formatter.format(negative ? -numericValue : numericValue);
  // Keep BDT symbol crisp and consistent across locales where Node ICU outputs "BDT"
  if (currency === "BDT") {
    return formatted.replace("BDT\u00a0", "৳").replace("BDT ", "৳").replace("BDT", "৳");
  }
  return formatted;
}
