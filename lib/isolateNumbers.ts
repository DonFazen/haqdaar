/** Left-to-right isolate, and the character that ends it. Both are invisible. */
const LRI = "\u2066";
const PDI = "\u2069";
/** A space that never breaks a line, so a phone number is not split over two. */
const NBSP = "\u00a0";

/** An amount with its ₹, a percentage, or a number in groups such as a phone number. */
const NUMBER_WITH_PARTS =
  /₹\s?\p{Nd}+(?:[,.]\p{Nd}+)*|\p{Nd}+(?:[,.]\p{Nd}+)*%|\p{Nd}+(?:[ -]\p{Nd}+)+/gu;

/**
 * Keeps each amount, percentage and phone number in one piece inside right-to-left text.
 *
 * After an Urdu word, a browser lays out the parts of a number separately, from the right. So
 * "₹3,000" shows as "3,000₹", and the helpline "1800 2676 888" as "888 2676 1800", which
 * is a different number to anyone dialling it. Left-to-right text is returned unchanged.
 */
export function isolateNumbers(text: string, rtl: boolean): string {
  return rtl ? text.replace(NUMBER_WITH_PARTS, (n) => LRI + n.replaceAll(" ", NBSP) + PDI) : text;
}
