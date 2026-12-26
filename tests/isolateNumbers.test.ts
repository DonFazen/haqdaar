import { describe, it, expect } from "vitest";
import { isolateNumbers } from "@/lib/isolateNumbers";

const marked = (text: string) => isolateNumbers(text, true).replaceAll("\u2066", "[").replaceAll("\u2069", "]");

describe("numbers inside right-to-left text", () => {
  it.each([
    ["an amount, without the comma after it", "₹3,000, پھر ₹55", "[₹3,000], پھر [₹55]"],
    ["an amount in lakh", "₹5 لاکھ", "[₹5] لاکھ"],
    ["a percentage", "حد 40%، اور", "حد [40%]، اور"],
    ["a phone number in groups", "لائن: 1800 2676 888۔", "لائن: [1800\u00a02676\u00a0888]۔"],
    ["Urdu digits", "₹۳,۰۰۰", "[₹۳,۰۰۰]"],
    ["a plain number, which needs nothing", "60 سے 79 سال", "60 سے 79 سال"],
  ])("keeps %s in one piece", (_name, text, expected) => {
    expect(marked(text)).toBe(expected);
  });

  it("leaves left-to-right text alone", () => {
    expect(isolateNumbers("₹3,000 a month, 40%", false)).toBe("₹3,000 a month, 40%");
  });
});
