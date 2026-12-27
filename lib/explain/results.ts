import { loadSchemeText, localizeScheme, translationNote } from "@/content/schemes";
import type { Answers } from "@/lib/answers";
import { evaluate } from "@/lib/engine/evaluate";
import { explanationFor } from "@/lib/explain/explanation";
import type { SchemeResult } from "@/lib/resultsStore";
import { SCHEMES } from "@/lib/rules";

const ORDER = { qualifies: 0, near_miss: 1, not_eligible: 2 } as const;

/**
 * One result per scheme, the ones the person appears to qualify for first.
 *
 * This runs on the person's own device. The only thing it may fetch is the translation file for
 * `langCode`, so no answer is ever sent anywhere.
 */
export async function resultsFor(answers: Answers, langCode: string): Promise<SchemeResult[]> {
  const text = await loadSchemeText(langCode);

  const results = evaluate(answers, SCHEMES).map((determination): SchemeResult => {
    const scheme = SCHEMES.find((s) => s.id === determination.schemeId)!;
    return {
      schemeId: scheme.id,
      outcome: determination.outcome,
      explanation: explanationFor({ scheme, determination, text }),
      sources: scheme.sources,
      stateTopUpPossible: scheme.stateTopUpPossible,
      translationNote: translationNote(langCode, text),
      // Every failed criterion's own words, not just `determination.blocking` (which is only
      // the first of them). This is what lets the card tell a near-miss person the whole
      // reason they are a near miss instead of one arbitrary part of it.
      failedCriteria: localizeScheme(scheme, text)
        .criteria.filter((c) => determination.failed.includes(c.id))
        .map((c) => c.describe),
    };
  });

  return results.sort((a, b) => ORDER[a.outcome] - ORDER[b.outcome]);
}
