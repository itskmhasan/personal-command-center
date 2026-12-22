import { describe, expect, it } from "vitest";
import {
  formatCurrency,
  minorUnitsToDecimalString,
  parseDecimalToMinorUnits,
  sumDecimalAmounts,
} from "@/lib/utils/money";

describe("money utilities (exact minor-unit math)", () => {
  it("parses decimal strings without floating-point drift", () => {
    expect(parseDecimalToMinorUnits("0.10") + parseDecimalToMinorUnits("0.20")).toBe(BigInt(30));
    expect(minorUnitsToDecimalString(parseDecimalToMinorUnits("0.10") + parseDecimalToMinorUnits("0.20"))).toBe(
      "0.30",
    );
  });

  it("sums positive and negative amounts accurately", () => {
    const total = sumDecimalAmounts(["12500.50", "499.75", "-100.25", null]);
    expect(minorUnitsToDecimalString(total)).toBe("12900.00");
  });

  it("formats BDT currency in English and Bengali locales", () => {
    const en = formatCurrency("12500.50", "en", "BDT");
    expect(en).toContain("৳");
    expect(en).toContain("12,500.50");

    const bn = formatCurrency("12500.50", "bn", "BDT");
    expect(bn).toContain("৳");
  });

  it("throws on invalid monetary input", () => {
    expect(() => parseDecimalToMinorUnits("abc")).toThrow();
    expect(() => parseDecimalToMinorUnits("10.999")).toThrow();
  });
});
