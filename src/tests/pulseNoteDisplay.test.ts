import { describe, expect, it } from "vitest";
import { calculateFreeNote } from "@/src/ui/shared/pulseNoteDisplay";
import type { PulseConfig } from "@/src/types/domain";

const config: PulseConfig = { reductionPotentialV: -1.5, reductionDurationS: 300, recoveryPotentialV: 0, recoveryDurationS: 40 };
describe("calculate-only pulse note presentation", () => {
  it.each(["-1.5v 300s 0v 40s", " −1.500 V · 300.00 S / -0.00 v · 40.0 s ", "-1.5V300s·0V40s", "-1.5 V 300 s\n0 V 40 s", "-15e-1 V 3e2 s / 0 V 4e1 s"])("hides only a complete equivalent pair: %s", note => {
    expect(calculateFreeNote(note, config)).toBeUndefined();
  });
  it.each(["-1.5v 300s 0v 40s；电极脱落", "-1.5v 300s / 0v 40s\n电极脱落", "-1.5v 300s / 0v 40s; 电极脱落"])("separates only an unambiguous prefix/line: %s", note => {
    expect(calculateFreeNote(note, config)).toBe("电极脱落");
  });
  it.each(["-1.4v 300s 0v 40s", "-1.5v 301s 0v 40s", "0v 40s -1.5v 300s", "-1.5v 300s", "-1.5v 300s 0v", "脉冲 -1.5v 300s 0v 40s", "-1.5v 300s 0v 40s 电极脱落", "-1.5v 300s 0v 40seconds", "-1.5v 300s 0v 40s/2cycles", "-1.5v 300s 0v 40s，电极脱落", "电极脱落\n-1.5v 300s 0v 40s", "-1.5v 300s0v 40s", "-1.5v 300s / 0v 40s更多文字"])("preserves uncertain, incomplete or different text: %s", note => {
    expect(calculateFreeNote(note, config)).toBe(note);
  });
  it("never infers a pulse or mutates raw data", () => {
    const note = "-1.5v 300s 0v 40s";
    expect(calculateFreeNote(note, undefined)).toBe(note);
    expect(calculateFreeNote(note, { ...config, recoveryDurationS: 0 })).toBe(note);
    const before = structuredClone(config); calculateFreeNote(note, config); expect(config).toEqual(before);
    expect(calculateFreeNote(undefined, config)).toBeUndefined();
  });
});
