import type { Scheme } from "@/lib/rules/types";

/** The central schemes, plus those run by the given state, in their original order. */
export function schemesForState(schemes: Scheme[], stateCode: string): Scheme[] {
  return schemes.filter((s) => s.authority === "central" || s.stateCode === stateCode);
}
