import { describe, expect, it } from "vitest";
import { formatNumber } from "@/src/utils/format";

describe("Phase 7G formatter cache preserves public behavior", () => {
  it("deep-equals prior locale strings across the complete cached precision range", () => {
    const values = [0, -0, 0.0049, -0.005, 1.235, -12.345, 1000000.1234, Number.MAX_SAFE_INTEGER, Number.MIN_VALUE];
    const reference = values.flatMap((value) => Array.from({ length: 21 }, (_, digits) => value.toLocaleString("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits })));
    const actual = values.flatMap((value) => Array.from({ length: 21 }, (_, digits) => formatNumber(value, digits)));
    expect(actual).toEqual(reference);
    expect(values.map((value) => formatNumber(value))).toEqual(values.map((value) => value.toLocaleString("zh-CN", { maximumFractionDigits: 2, minimumFractionDigits: 2 })));
  });
  it("retains missing/nonfinite placeholders and unusual argument coercion/errors", () => {
    expect([null, undefined, NaN, Infinity, -Infinity].map((value) => formatNumber(value))).toEqual(["—", "—", "—", "—", "—"]);
    const outcome = (operation: () => string) => {
      try { return { value: operation() }; }
      catch (error) { return { error: (error as Error).name, message: (error as Error).message }; }
    };
    for (const digits of [NaN, 1.5, 21, 100, -1, 101, Infinity]) {
      expect(outcome(() => formatNumber(1.2, digits))).toEqual(outcome(() => (1.2).toLocaleString("zh-CN", { maximumFractionDigits: digits, minimumFractionDigits: digits })));
    }
  });
});
