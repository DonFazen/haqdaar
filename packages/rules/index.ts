/** The public surface of the `haqdaar-rules` package. The code itself lives in `lib/`. */
export { SCHEMES } from "@/lib/rules";
export { schemesForState } from "@/lib/rules/forState";
export { evaluate } from "@/lib/engine/evaluate";
export { AnswersSchema } from "@/lib/answers";
export type { Answers } from "@/lib/answers";
export type { Criterion, Determination, Outcome, Scheme, Source } from "@/lib/rules/types";
