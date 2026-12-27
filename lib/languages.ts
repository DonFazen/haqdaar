export type Language = {
  code: string;         // BCP-47
  englishName: string;
  nativeLabel: string;  // shown in the picker, in its own script
  rtl: boolean;
  /**
   * False until a native speaker has actually read `content/i18n/<code>.ts` end to end and
   * the file's own `Native-speaker reviewed:` header has been flipped to YES. The spec is
   * explicit that unreviewed languages are labelled as such, and a comment at the top of a
   * source file labels nothing for the person reading the screen — so this flag is what
   * the questionnaire and results screens render the `language.unreviewed` notice from.
   * English is the source of truth and needs no review.
   */
  nativeSpeakerReviewed: boolean;
};

export const LANGUAGES: Language[] = [
  { code: "hi-IN", englishName: "Hindi",     nativeLabel: "हिन्दी",   rtl: false, nativeSpeakerReviewed: false },
  { code: "bn-IN", englishName: "Bengali",   nativeLabel: "বাংলা",    rtl: false, nativeSpeakerReviewed: false },
  { code: "ta-IN", englishName: "Tamil",     nativeLabel: "தமிழ்",    rtl: false, nativeSpeakerReviewed: false },
  { code: "te-IN", englishName: "Telugu",    nativeLabel: "తెలుగు",   rtl: false, nativeSpeakerReviewed: false },
  { code: "mr-IN", englishName: "Marathi",   nativeLabel: "मराठी",    rtl: false, nativeSpeakerReviewed: false },
  { code: "kn-IN", englishName: "Kannada",   nativeLabel: "ಕನ್ನಡ",    rtl: false, nativeSpeakerReviewed: false },
  { code: "gu-IN", englishName: "Gujarati",  nativeLabel: "ગુજરાતી",  rtl: false, nativeSpeakerReviewed: false },
  { code: "ml-IN", englishName: "Malayalam", nativeLabel: "മലയാളം",  rtl: false, nativeSpeakerReviewed: false },
  { code: "pa-IN", englishName: "Punjabi",   nativeLabel: "ਪੰਜਾਬੀ",   rtl: false, nativeSpeakerReviewed: false },
  { code: "or-IN", englishName: "Odia",      nativeLabel: "ଓଡ଼ିଆ",     rtl: false, nativeSpeakerReviewed: false },
  { code: "ur-IN", englishName: "Urdu",      nativeLabel: "اردو",     rtl: true, nativeSpeakerReviewed: false },
  { code: "as-IN", englishName: "Assamese",  nativeLabel: "অসমীয়া",   rtl: false, nativeSpeakerReviewed: false },
  { code: "en-IN", englishName: "English",   nativeLabel: "English",  rtl: false, nativeSpeakerReviewed: true },
];

export const DEFAULT_LANGUAGE_CODE = "hi-IN";

const BY_CODE = new Map(LANGUAGES.map((l) => [l.code, l]));

export function getLanguage(code: string | null): Language {
  return (code && BY_CODE.get(code)) || BY_CODE.get(DEFAULT_LANGUAGE_CODE)!;
}

export function isSupported(code: string): boolean {
  return BY_CODE.has(code);
}
