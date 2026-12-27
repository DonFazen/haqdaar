# haqdaar-rules

Eligibility rules for 11 Indian central government schemes, as plain TypeScript data, and a small function that checks a person's answers against them. Every scheme links to the official pages its rules came from, with the date each page was checked.

These are the same rules the [Haqdaar](https://github.com/sattiku/haqdaar) app uses. It is a pure function: no network, no AI, nothing stored.

> [!IMPORTANT]
> **This is not a government service, and its answers are not a final decision.** Please say so in your app too, and tell people to confirm with the local office before they travel or pay anything.

## Install

It is **not on npm yet**. For now, build it from the repository:

```bash
git clone https://github.com/sattiku/haqdaar.git
cd haqdaar
npm ci
npm pack ./packages/rules
```

Then, in your own project, run `npm install` with the path to the `haqdaar-rules-0.1.0.tgz` file that this makes. The package is ESM only and is tested with Node.js 24. Its one dependency is [zod](https://zod.dev).

## Example

```js
import { AnswersSchema, SCHEMES, evaluate } from "haqdaar-rules";

// A made-up person. parse() throws if an answer is missing or out of range.
const answers = AnswersSchema.parse({
  ageYears: 65,
  monthlyHouseholdIncomeInr: 4000,
  landOwnedAcres: 0,
  householdSize: 2,
  rationCard: "priority", // "antyodaya", "priority", "other" or "none"
  maritalStatus: "widowed", // "married", "widowed" or "single"
  hasDisability: false,
  disabilityPercent: null, // a number if hasDisability is true
  alreadyReceivesGovernmentPension: false,
  stateCode: "KA",
});

for (const result of evaluate(answers, SCHEMES)) {
  const scheme = SCHEMES.find((s) => s.id === result.schemeId);
  console.log(`${result.outcome}: ${scheme.name}`);
  if (result.outcome === "qualifies") {
    console.log(`  Source: ${scheme.sources[0].url} (checked ${scheme.sources[0].checkedOn})`);
  }
}
```

`evaluate` does not check its input, so pass answers through `AnswersSchema` first.

## What you get back

One result for each scheme, in the same order:

| `outcome` | Meaning |
|---|---|
| `qualifies` | The person appears to meet every rule we can check. For the schemes people pay into, it means they may join. |
| `near_miss` | They miss a rule, but it could change or needs checking, such as being 58 when the limit is 60. `blocking` is the first such rule. |
| `not_eligible` | They miss at least one rule that is not close. |

`failed` lists the ids of the rules they miss. Each scheme also has its benefit, the papers to carry, where to apply and why people are turned away, all in English. **Show `commonRejections` with every result**: it holds the conditions the questions don't cover.

The types `Answers`, `Scheme`, `Criterion`, `Source`, `Outcome` and `Determination` are exported too.

## Sources and dates

- Every scheme has `sources`: official pages, each with a `checkedOn` date. Show both to your users.
- The comment at the top of each rule file explains how the source was read and what was left out. The comments are included in the package.
- What we could not verify is in the [research notes](https://github.com/sattiku/haqdaar/tree/main/docs/research).

## Limits

- **Rules change.** An installed version does not update itself. `checkedOn` tells you how old a rule is, not whether it is still right.
- **Central schemes only.** States run their own schemes and often add to these amounts. No rule uses `stateCode` yet.
- **Ten answers are not a full application.** Offices check things this package doesn't ask about, such as the official BPL list, income tax and land records. A ration card stands in for the BPL list here.
- **Not legal or financial advice**, and not connected to any government body.

Found a wrong rule? [Report it](https://github.com/sattiku/haqdaar/issues/new/choose) with a link to the official page.

## License

[MIT](https://github.com/sattiku/haqdaar/blob/main/LICENSE)
