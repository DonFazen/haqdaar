import { describe, it, expect } from "vitest";
import { explanationFor } from "@/lib/explain/explanation";
import type { Scheme } from "@/lib/rules/types";

const scheme: Scheme = {
  id: "fixture",
  name: "Fixture Pension",
  authority: "central",
  benefitHeadline: "₹1,000 a month",
  benefit: "₹1,000 a month",
  documents: ["Aadhaar card", "Bank passbook"],
  office: "Block Development Office",
  commonRejections: ["Name spelled differently on Aadhaar and passbook"],
  stateTopUpPossible: true,
  sources: [{ url: "https://example.gov.in/f", checkedOn: "2026-08-19" }],
  criteria: [
    { id: "age60", describe: "You are 60 or older", test: () => true },
    { id: "income", describe: "Your household income is below the limit", test: () => true },
  ],
};

describe("explanationFor", () => {
  it("returns the rule file's own content as the explanation", () => {
    const out = explanationFor({
      scheme,
      determination: { schemeId: "fixture", outcome: "qualifies", failed: [], blocking: null },
      text: {},
    });
    expect(out.whatYouGet).toContain("₹1,000");
    expect(out.documents).toEqual(["Aadhaar card", "Bank passbook"]);
    expect(out.whereToGo).toContain("Block Development Office");
  });

  it("never returns an empty document list when the scheme has documents", () => {
    const out = explanationFor({
      scheme,
      determination: { schemeId: "fixture", outcome: "qualifies", failed: [], blocking: null },
      text: {},
    });
    expect(out.documents.length).toBe(2);
  });

  it("next step for qualifies composes with a sentence-form office, not a noun phrase", () => {
    // Every rule file writes `office` as a full sentence ("Apply through your Gram
    // Panchayat..."), so a template of the form "Take your papers to the ${office}" reads
    // as "Take your papers to the Apply through your Gram Panchayat...".
    const sentenceOffice = {
      ...scheme,
      office: "Apply through your Gram Panchayat (rural) or Municipality (urban).",
    };
    const out = explanationFor({
      scheme: sentenceOffice,
      determination: { schemeId: "fixture", outcome: "qualifies", failed: [], blocking: null },
      text: {},
    });
    expect(out.nextStep).toBe(
      "Apply through your Gram Panchayat (rural) or Municipality (urban). " +
        "Take your papers there and ask about Fixture Pension.",
    );
    expect(out.nextStep).not.toMatch(/to the Apply/);
  });

  it("next step for qualifies still reads as a sentence when office has no full stop", () => {
    const out = explanationFor({
      scheme,
      determination: { schemeId: "fixture", outcome: "qualifies", failed: [], blocking: null },
      text: {},
    });
    expect(out.nextStep).toBe(
      "Block Development Office. Take your papers there and ask about Fixture Pension.",
    );
  });

  it("next step for near_miss uses the blocking criterion's own description", () => {
    const blocking = scheme.criteria[1];
    const out = explanationFor({
      scheme,
      determination: {
        schemeId: "fixture",
        outcome: "near_miss",
        failed: [blocking.id],
        blocking,
      },
      text: {},
    });
    expect(out.nextStep).toBe("Your household income is below the limit");
  });

  it("next step for not_eligible falls back to the failed criteria's own descriptions, not a content-free message", () => {
    const out = explanationFor({
      scheme,
      determination: {
        schemeId: "fixture",
        outcome: "not_eligible",
        failed: ["age60", "income"],
        blocking: null,
      },
      text: {},
    });
    expect(out.nextStep).toBe("You are 60 or older Your household income is below the limit");
  });

  it("next step for not_eligible with no failed ids falls back to the generic message", () => {
    const out = explanationFor({
      scheme,
      determination: { schemeId: "fixture", outcome: "not_eligible", failed: [], blocking: null },
      text: {},
    });
    expect(out.nextStep).toBe("This does not apply to you right now.");
  });
});
