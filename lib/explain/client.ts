import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { MAX_TOKENS, MODEL_ID } from "@/lib/config";
import type { Determination, Scheme } from "@/lib/rules/types";
import { getLanguage } from "@/lib/languages";
import { ASK_ABOUT_SCHEME, DOES_NOT_APPLY, localizeScheme, schemeText } from "@/content/schemes";

export const ExplanationSchema = z.object({
  headline: z.string(),
  whatYouGet: z.string(),
  documents: z.array(z.string()),
  whereToGo: z.string(),
  whyRejected: z.array(z.string()),
  nextStep: z.string(),
});

export type Explanation = z.infer<typeof ExplanationSchema>;

export type ExplainInput = {
  scheme: Scheme;
  determination: Determination;
  langCode: string;
};

export function isStub(): boolean {
  return !process.env.ANTHROPIC_API_KEY;
}

const SYSTEM = `You explain Indian government welfare entitlements to an older person with
little schooling, in their own language.

You are given a scheme and a decision that has ALREADY been made by verified rules. Your job
is only to put that decision into plain words. You must never decide eligibility, never add a
scheme, and never state a benefit amount that is not in the input.

Rules for your writing:
- Sixth-grade reading level. Short sentences. No official vocabulary.
- Never say the person "is eligible" or "will receive". Say they "appear to meet the rules"
  and that the office decides.
- Keep every document from the input list. Do not add documents.
- Write entirely in the requested language, including numbers of rupees.`;

export function stubNextStep(input: ExplainInput): string {
  const { determination, langCode } = input;
  const scheme = localizeScheme(input.scheme, langCode);
  const doesNotApply = schemeText(langCode, DOES_NOT_APPLY);

  if (determination.outcome === "qualifies") {
    // `office` is a full sentence in every rule file ("Apply through your Gram
    // Panchayat…"), not the noun phrase an earlier template assumed — "Take your papers to
    // the Apply through your Gram Panchayat… and ask about…" is what that produced. Read
    // it as its own sentence and follow it with the instruction.
    const office = scheme.office.trim();
    const officeSentence = /[.!?।۔]$/.test(office) ? office : `${office}.`;
    const ask = schemeText(langCode, ASK_ABOUT_SCHEME).replace("{scheme}", () => scheme.name);
    return `${officeSentence} ${ask}`;
  }

  if (determination.outcome === "near_miss") {
    const blocking = determination.blocking?.describe;
    return blocking ? schemeText(langCode, blocking) : doesNotApply;
  }

  // not_eligible: the engine never sets `blocking` for this outcome, so fall back to the
  // failed criteria's own plain-language descriptions instead of a content-free message.
  const failedDescriptions = scheme.criteria
    .filter((c) => determination.failed.includes(c.id))
    .map((c) => c.describe);
  if (failedDescriptions.length > 0) {
    return failedDescriptions.join(" ");
  }
  return doesNotApply;
}

export function stubExplanation(input: ExplainInput): Explanation {
  const scheme = localizeScheme(input.scheme, input.langCode);
  return {
    headline: scheme.name,
    whatYouGet: scheme.benefit,
    documents: [...scheme.documents],
    whereToGo: scheme.office,
    whyRejected: [...scheme.commonRejections],
    nextStep: stubNextStep(input),
  };
}

export async function explain(input: ExplainInput): Promise<Explanation> {
  if (isStub()) return stubExplanation(input);

  const { scheme, determination, langCode } = input;

  try {
    const language = getLanguage(langCode);
    const client = new Anthropic();

    const payload = {
      language: language.englishName,
      outcome: determination.outcome,
      scheme: {
        name: scheme.name,
        benefit: scheme.benefit,
        documents: scheme.documents,
        office: scheme.office,
        commonRejections: scheme.commonRejections,
        stateTopUpPossible: scheme.stateTopUpPossible,
      },
      criteriaPassed: scheme.criteria
        .filter((c) => !determination.failed.includes(c.id))
        .map((c) => c.describe),
      criteriaFailed: scheme.criteria
        .filter((c) => determination.failed.includes(c.id))
        .map((c) => c.describe),
    };

    const response = await client.messages.parse({
      model: MODEL_ID,
      max_tokens: MAX_TOKENS,
      system: SYSTEM,
      messages: [{ role: "user", content: JSON.stringify(payload) }],
      output_config: { format: zodOutputFormat(ExplanationSchema) },
    });
    return response.parsed_output ?? stubExplanation(input);
  } catch {
    // A model failure must degrade to the rule file's own words, never to nothing.
    return stubExplanation(input);
  }
}
