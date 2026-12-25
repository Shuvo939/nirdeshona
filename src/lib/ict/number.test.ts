import { describe, expect, it } from "vitest";

import { bcd, binaryAdd, binarySubtract, complements, convert, isValid, signedBinary } from "./number";

describe("number systems", () => {
  it("converts between bases with the textbook results", () => {
    expect(convert("25", 10, 2).result).toBe("11001");
    expect(convert("11001", 2, 10).result).toBe("25");
    expect(convert("110101", 2, 8).result).toBe("65");
    expect(convert("11010110", 2, 16).result).toBe("D6");
    expect(convert("D6", 16, 2).result).toBe("11010110");
    expect(convert("757", 8, 10).result).toBe("495");
    expect(convert("255", 10, 16).result).toBe("FF");
    expect(convert("10.101", 2, 10).result).toBe("2.625");
    expect(convert("0.625", 10, 2).result).toBe("0.101");
    expect(convert("1F", 16, 8).result).toBe("37");
    expect(convert("0", 10, 2).result).toBe("0");
  });
  it("shows steps", () => {
    const c = convert("13", 10, 2);
    expect(c.steps[0].text).toContain("13 ÷ 2 = 6");
  });
  it("checks digits", () => {
    expect(isValid("102", 2)).toBe(false);
    expect(isValid("1A", 16)).toBe(true);
    expect(isValid("8", 8)).toBe(false);
    expect(isValid("1.0.1", 2)).toBe(false);
  });
  it("does binary arithmetic and complements", () => {
    expect(binaryAdd("1011", "110").result).toBe("10001");
    expect(complements("101", 8)).toEqual({ padded: "00000101", ones: "11111010", twos: "11111011" });
    expect(signedBinary(-5)).toBe("11111011");
    expect(signedBinary(-128)).toBe("10000000");
    expect(binarySubtract("1010", "0011").result).toBe("00000111");
    const n = binarySubtract("0011", "1010");
    expect(n.negative).toBe(true);
    expect(n.result).toBe(signedBinary(-7));
    expect(bcd("59")).toBe("0101 1001");
  });
});
