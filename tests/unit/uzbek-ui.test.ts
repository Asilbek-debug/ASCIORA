import { describe, it, expect } from "vitest";
import { presets, presetDisplayName } from "../../src/lib/config";
import { formatDate, formatDateTime, formatDecimal } from "../../src/lib/uzbek-format";
import { localError, UserFacingError } from "../../src/lib/local-error";

describe("Uzbek interface text", () => {
  it("normalizes existing template records without changing their IDs", () => {
    expect(presets).toHaveLength(10);
    expect(presetDisplayName("Matrix Rain")).toBe("Raqamli yomg‘ir");
    expect(presetDisplayName("Gologramma")).toBe("Gologramma");
    expect(presetDisplayName("unmapped")).toBe("Noma’lum shablon");
  });

  it("uses the local calendar date when a UTC timestamp crosses midnight in Tashkent", () => {
    const nearMidnight = "2026-12-16T22:15:00.000Z";
    expect(formatDate(nearMidnight)).toBe("17-dekabr, 2026");
    expect(formatDateTime(nearMidnight)).toBe("17-dekabr, 2026, 03:15");
    expect(formatDateTime(null)).toBe("—");
    expect(formatDecimal(4.5)).toBe("4,50");
  });

  it("localizes upstream errors and substitutes a safe fallback for unknown details", () => {
    expect(localError({ code: "invalid_credentials" })).toBe("Elektron pochta manzili yoki parol noto‘g‘ri.");
    expect(localError(new Error("Unknown upstream message"), "Rasmni ochib bo‘lmadi.")).toBe("Rasmni ochib bo‘lmadi.");
    expect(localError(new UserFacingError("Loyiha topilmadi."))).toBe("Loyiha topilmadi.");
  });
});
