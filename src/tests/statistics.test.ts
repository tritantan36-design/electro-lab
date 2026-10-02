import { describe, expect, it } from "vitest";
import { linearRegression, mean, relativeStandardDeviationPercent, sampleStandardDeviation } from "@/src/statistics";

describe("shared descriptive statistics", () => {
  it("calculates means without mutating the input and makes empty or invalid samples explicit", () => {
    const values = [1, 2, 3];
    expect(mean([])).toBeUndefined();
    expect(mean([1])).toBe(1);
    expect(mean([1, 2])).toBe(1.5);
    expect(mean(values)).toBe(2);
    expect(mean([-2, 0.5])).toBe(-0.75);
    expect(mean([0.1, 0.2])).toBeCloseTo(0.15, 12);
    expect(mean([1, Number.NaN])).toBeUndefined();
    expect(values).toEqual([1, 2, 3]);
  });

  it("uses sample SD and leaves n=0/n=1 without a statistical SD", () => {
    expect(sampleStandardDeviation([])).toBeUndefined();
    expect(sampleStandardDeviation([1])).toBeUndefined();
    expect(sampleStandardDeviation([1, 1])).toBe(0);
    expect(sampleStandardDeviation([1, 2])).toBeCloseTo(Math.SQRT1_2, 12);
    expect(sampleStandardDeviation([1, 2, 3])).toBe(1);
    expect(sampleStandardDeviation([1, Number.POSITIVE_INFINITY])).toBeUndefined();
  });

  it("returns sample RSD as a percent and avoids a zero-mean division", () => {
    expect(relativeStandardDeviationPercent([1, 2, 3])).toBeCloseTo(50, 12);
    expect(relativeStandardDeviationPercent([1])).toBeUndefined();
    expect(relativeStandardDeviationPercent([0, 0])).toBeUndefined();
    expect(relativeStandardDeviationPercent([-1, -2, -3])).toBeCloseTo(50, 12);
  });
});

describe("shared linear regression", () => {
  it("fits two-point and multi-point lines with an intercept", () => {
    expect(linearRegression([{ x: 0, y: 1 }, { x: 2, y: 5 }])).toMatchObject({
      slope: 2,
      intercept: 1,
      rSquared: 1,
      residualVariance: undefined,
    });
    expect(linearRegression([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }])).toMatchObject({
      slope: 2,
      intercept: 1,
      rSquared: 1,
      residualSumOfSquares: 0,
      residualVariance: 0,
      regressionStandardError: 0,
    });
  });

  it("rejects insufficient, degenerate and invalid points without NaN propagation", () => {
    expect(linearRegression([])).toBeUndefined();
    expect(linearRegression([{ x: 1, y: 2 }])).toBeUndefined();
    expect(linearRegression([{ x: 1, y: 2 }, { x: 1, y: 3 }])).toBeUndefined();
    expect(linearRegression([{ x: 1, y: Number.NaN }, { x: 2, y: 3 }])).toBeUndefined();
  });
});
