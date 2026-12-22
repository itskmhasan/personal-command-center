import { describe, expect, it } from "vitest";
import { formatBytes, getInitials } from "@/lib/utils";
import { formatMonthRangeUtc } from "@/lib/utils/date";

describe("shared utilities", () => {
  it("computes user initials safely", () => {
    expect(getInitials("Rahim Uddin")).toBe("RU");
    expect(getInitials("Nafis")).toBe("NA");
    expect(getInitials("")).toBe("PC");
  });

  it("formats byte sizes cleanly", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1024 * 1024 * 2.5)).toBe("2.5 MB");
  });

  it("computes month boundaries in Asia/Dhaka timezone", () => {
    // 2026-12-31T20:00:00Z is already 2027-01-01 02:00 in Asia/Dhaka (UTC+6)
    const range = formatMonthRangeUtc(new Date("2026-12-31T20:00:00Z"), "Asia/Dhaka");
    expect(range.startDate).toBe("2027-01-01");
    expect(range.endDate).toBe("2027-01-31");
  });
});
