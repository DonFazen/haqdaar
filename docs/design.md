# Entitlements Navigator — Design

**Written:** August 2026, before the first version was built. Kept because it explains *why*
the project is shaped the way it is. Where it differs from the code or the README, the code
and README are right. In particular, the tool now also covers younger adults and
farmers, and it no longer uses a language model or a server.

## The problem

India runs thousands of welfare schemes. The people they are written for routinely do not
receive them, and the reason is rarely eligibility — it is that nobody ever told them the
scheme existed, or told them wrong, or sent them to the office with the wrong papers.

The government's own answer, [myScheme](https://www.myscheme.gov.in/), lists 4,700+ central
and state schemes in 15 languages and matches them to a demographic form. It is a genuine
public good and it is not the thing this project competes with. Its output stops at *"you may
be eligible for these schemes."* The citizen is then left standing at a district office not
knowing what to carry, which counter to approach, or why the last person like them was turned
away.

**This project starts where myScheme stops.** The unit of output is not a scheme name. It is
an errand a person can actually run tomorrow.

## Who it is for

A citizen filling in the form themselves — specifically an older person with little or no
income, or a literate family member sitting beside them. Not a trained frontline worker: the
form may assume no knowledge of category codes, scheme acronyms, or bureaucratic vocabulary.

Every question must be answerable by someone who has never filled a government form
unaccompanied.

## What it is, and is not

**It is** a short plain-language questionnaire that returns, for each entitlement, what the
person gets, the documents to carry, where to go, what commonly gets people rejected, and the
rule that produced the answer.

**It is not** an application portal, a document locker, an identity system, or an advisor. It
does not submit anything on anyone's behalf, and it never claims an outcome the office alone
can decide.

## Design principles

### 1. The rules decide; the model explains

Eligibility is computed by deterministic code against hand-verified rule files. A language
model is **never** asked whether someone qualifies.

The model does two things it is genuinely good at:

- turning the person's plain answers into structured facts
- writing the explanation, checklist, and next steps in their language, plainly

The principle is **deterministic where being wrong causes harm, generative where the job is
clarity.** It also means every determination can cite the
exact rule and its official source, which is what makes the answer defensible rather than
merely fluent.

### 2. Verifiable or absent

Every rule carries a source URL and a date it was checked. A rule that cannot be verified
against an official source does not ship. This spec deliberately does not encode benefit
amounts or age thresholds — those get established during implementation, from primary
sources, with citations.

### 3. Never claim certainty that isn't ours

The honest phrasing is *"you appear to meet the stated rules"* and *"the office makes the
final decision."* Being confidently wrong costs a person earning a daily wage both that wage
and a bus fare. A near-miss is stated as a near-miss, with what would change it.

### 4. Nothing is stored

Answers live in the browser session. Nothing is persisted, nothing is logged, no account is
required. The tool asks about income, caste category, disability and household composition —
among the most sensitive personal data there is — and the only safe posture is not to hold it.

## Scope

One life situation, covered properly: **"I am old and have little or no income."**

Roughly 10–15 predominantly central schemes, chosen because their rules are documented
nationally and do not vary at every district boundary. The candidate set to research and
verify (names only — all rules to be established from primary sources during implementation):

- National Social Assistance Programme pensions: old-age, widow, and disability
- National Food Security Act entitlements / ration card categories
- Ayushman Bharat PM-JAY health cover
- Atal Pension Yojana
- PM-KISAN, where the household holds cultivable land
- The linked benefits people miss because qualifying for one quietly qualifies them for
  another — this cluster is the project's real value

**State top-ups are flagged, never guessed.** Many states add to central pensions by amounts
that change frequently; the tool names that a top-up may exist and tells the person to ask
locally. It does not invent a number.

Deliberately out of scope for the first build: the other ~4,690 schemes, state-specific
programmes, application submission, document upload, and any form of account or history.

## Languages

The full launch roster:

| Code | Language | Native label |
|---|---|---|
| hi-IN | Hindi | हिन्दी |
| bn-IN | Bengali | বাংলা |
| ta-IN | Tamil | தமிழ் |
| te-IN | Telugu | తెలుగు |
| mr-IN | Marathi | मराठी |
| kn-IN | Kannada | ಕನ್ನಡ |
| gu-IN | Gujarati | ગુજરાતી |
| ml-IN | Malayalam | മലയാളം |
| pa-IN | Punjabi | ਪੰਜਾਬੀ |
| or-IN | Odia | ଓଡ଼ିଆ |
| ur-IN | Urdu | اردو |
| as-IN | Assamese | অসমীয়া |
| en-IN | English | English |

Breadth is affordable here **because the rules are language-neutral.** A scheme's eligibility
predicate, thresholds and document list are written once; only the prose around them is
per-language, and that prose is generated rather than hand-translated. Adding a language is a
row in the roster plus a translation of the UI strings — not a re-verification of any rule.

Three consequences the implementation must respect:

- **Hindi is the default**, and language is chosen on the first screen
  before any question is asked.
- **UI strings are keyed, with English as the source of truth**, and a test enforces that every
  key exists in every language. This is the pattern that keeps a 13-language interface from
  silently rotting.
- **Verification cost scales with languages, not with schemes.** Native-speaker review is the
  one thing that does not get cheaper with breadth, and it is what stands between a
  well-intentioned tool and one that tells a Malayalam speaker something subtly wrong. Ship
  breadth; review honestly; mark unreviewed languages as unreviewed.

Urdu is right-to-left, and several of these need a font that ships the right script — both are
real work in the interface, not a config flag.

## User flow

1. **Choose a language.** Asked first, before anything else, so every subsequent question is
   read in a language the person actually reads.
2. **Six or seven questions**, one screen each, large type, with a concrete example under
   each: age; monthly household income; land; who lives with you; ration card and its colour;
   disability; whether any government payment already arrives.
3. **Results**, ordered by value to the person, split into *you appear to qualify*, *you
   nearly qualify*, and *not now*.

Per qualifying scheme:

| Field | Content |
|---|---|
| What you get | In rupees and plain words |
| Documents to carry | A physical checklist, in order |
| Where to go | Office type, and what to say on arrival |
| Common rejections | Why people like you get turned away |
| The rule | Plain-language restatement + source link + date checked |

For near-misses: the single fact that disqualified them, and what would change it — *"if your
income drops below X"*, *"when you turn 60 in March"*.

## Architecture

**Next.js + TypeScript.** One language across the whole stack.

```
app/                 questionnaire UI, results page
lib/rules/           one file per scheme: eligibility predicate + metadata + sources
lib/engine/          deterministic evaluation over the answer set → determinations
lib/explain/         Claude API: structured determination → plain-language output per language
content/i18n/        every UI string, keyed, English as source of truth, all 13 languages
```

**The rule file is the core asset.** Each scheme is one versioned file holding: a machine-
evaluable eligibility predicate, the benefit description, the document list, the office, known
rejection reasons, source URLs, and a `checkedOn` date. A wrong rule is then a diff with a
git blame, not a mystery inside a prompt.

**The engine is pure and synchronous** — answers in, determinations out, no network, no model.
It is trivially unit-testable, and it must be tested exhaustively, because it is the part that
can hurt someone.

**The explanation layer** takes a determination and produces prose. It is given the rule and
the outcome and asked to explain, never to decide. It runs per language. If it fails, the
interface degrades to the English rule text rather than showing nothing.

## Accuracy and safety

- Engine determinations are covered by unit tests per scheme, including boundary cases at
  every threshold.
- The explanation layer gets a verification pass — a second model call checking the prose
  against the determination it came from, so no explanation can promise something the rules
  did not grant. Best-effort: it must never raise, and must fall back to the original text.
- Reading level target: sixth grade, checked by a native speaker in every language before it
  goes in front of a real person in that language. Unreviewed languages are labelled as such.
- The interface never renders a benefit amount that is not present in a rule file.

## Open questions

- Whether the near-miss list risks giving false hope, and whether it should be collapsed by
  default
- Whether the offline case matters for the first build (probably not — but the audience's
  connectivity is genuinely poor)

## Risks

| Risk | Mitigation |
|---|---|
| A wrong rule sends someone on a wasted journey | Sources + dates on every rule; exhaustive engine tests; cautious phrasing |
| Rules go stale after the build | `checkedOn` surfaced in the UI; staleness is visible, not hidden |
| Overlap with myScheme reads as duplication | Output is an errand list, not a scheme list — the difference has to be obvious in ten seconds |
| Sensitive data collected | Nothing stored, nothing logged, no account |
| Scope creep toward all 4,700 schemes | One life situation only; the breadth version is a different project |
