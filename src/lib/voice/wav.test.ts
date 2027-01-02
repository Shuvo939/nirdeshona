import { describe, expect, it } from "vitest";

import { isSilent, MAX_SECONDS, RATE, toWav, wavSeconds } from "./wav";

const tone = (seconds: number, loud = 0.3) => Float32Array.from({ length: RATE * seconds }, (_, i) => Math.sin(i / 8) * loud);

describe("a short recording", () => {
  it("is a file whose length can be read from itself", () => {
    expect(wavSeconds(toWav(tone(2)))).toBe(2);
    expect(wavSeconds(toWav(tone(MAX_SECONDS)))).toBe(MAX_SECONDS);
  });
  it("is refused when it is too long, empty, cut short or something else", () => {
    expect(wavSeconds(toWav(tone(MAX_SECONDS + 2)))).toBeNull();
    expect(wavSeconds(toWav(new Float32Array(0)))).toBeNull();
    expect(wavSeconds(toWav(tone(2)).slice(0, 5000))).toBeNull();
    expect(wavSeconds(new TextEncoder().encode("x".repeat(500)).buffer as ArrayBuffer)).toBeNull();
    const faster = toWav(tone(1));
    new DataView(faster).setUint32(24, 8000, true);
    expect(wavSeconds(faster)).toBeNull();
  });
  it("keeps the loudest sound within bounds", () => {
    const v = new DataView(toWav(Float32Array.from([2, -2, 0])));
    expect([v.getInt16(44, true), v.getInt16(46, true), v.getInt16(48, true)]).toEqual([32767, -32767, 0]);
  });
  it("knows silence from speech", () => {
    expect(isSilent(new Float32Array(RATE))).toBe(true);
    expect(isSilent(tone(1, 0.005))).toBe(true);
    const word = new Float32Array(RATE * 5);
    word.set(tone(1, 0.1), RATE * 3);
    expect(isSilent(word)).toBe(false);
  });
});
