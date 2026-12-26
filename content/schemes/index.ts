import type { Scheme } from "@/lib/rules/types";
import bn from "./bn-IN";
import hi from "./hi-IN";
import mr from "./mr-IN";
import ta from "./ta-IN";
import te from "./te-IN";
import ur from "./ur-IN";

/**
 * Translations of the scheme details, keyed by the exact English text in `lib/rules/`.
 *
 * Keying by the English line is a safety measure. The rule files are the source of truth, so
 * when one changes, its old translation stops matching and the person sees the new English
 * instead of an out-of-date translation. Only used on the server: importing this from a
 * client component would send every translation to every phone.
 */
export const SCHEME_TRANSLATIONS: Record<
  string,
  {
    /** Must match the `Native-speaker reviewed:` line at the top of the file. */
    reviewed: boolean;
    text: Record<string, string>;
  }
> = {
  "bn-IN": { reviewed: false, text: bn },
  "hi-IN": { reviewed: false, text: hi },
  "mr-IN": { reviewed: false, text: mr },
  "ta-IN": { reviewed: false, text: ta },
  "te-IN": { reviewed: false, text: te },
  "ur-IN": { reviewed: false, text: ur },
};

export const ASK_ABOUT_SCHEME = "Take your papers there and ask about {scheme}.";
export const DOES_NOT_APPLY = "This does not apply to you right now.";
export const TRANSLATION_NOTE =
  "These scheme details were translated by a computer. Nobody who speaks this language has checked them yet. If something is unclear, ask at the office.";

/** The translation of one English line, or the English itself when there is none. */
export function schemeText(langCode: string, english: string): string {
  const table = SCHEME_TRANSLATIONS[langCode]?.text;
  if (!table || !Object.hasOwn(table, english)) return english;
  return table[english].trim() || english;
}

/** The same scheme with its words translated. Ids, rules and sources are untouched. */
export function localizeScheme(scheme: Scheme, langCode: string): Scheme {
  const tr = (english: string) => schemeText(langCode, english);
  return {
    ...scheme,
    name: tr(scheme.name),
    benefit: tr(scheme.benefit),
    documents: scheme.documents.map(tr),
    office: tr(scheme.office),
    commonRejections: scheme.commonRejections.map(tr),
    criteria: scheme.criteria.map((c) => ({ ...c, describe: tr(c.describe) })),
  };
}

/** The "translated by a computer" note for a card, or undefined when none is needed. */
export function translationNote(langCode: string): string | undefined {
  const entry = SCHEME_TRANSLATIONS[langCode];
  return entry && !entry.reviewed ? schemeText(langCode, TRANSLATION_NOTE) : undefined;
}
