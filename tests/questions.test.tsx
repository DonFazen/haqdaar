import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, within } from "@testing-library/react";

const push = vi.fn();
const { langRef } = vi.hoisted(() => ({ langRef: { current: "en-IN" } }));
vi.mock("next/navigation", () => ({
  useParams: () => ({ lang: langRef.current }),
  useRouter: () => ({ push }),
}));

afterEach(() => {
  cleanup();
  push.mockClear();
  takePendingResults();
  langRef.current = "en-IN";
});

import Questionnaire from "@/app/[lang]/questions/page";
import { takePendingResults } from "@/lib/resultsStore";
import { resultsFor } from "@/lib/explain/results";
import { SCHEME_TRANSLATIONS } from "@/content/schemes";

/** Walks the four leading numeric steps with fixed, valid values so each test can start
 * from the ration-card step without repeating this boilerplate. */
function answerLeadingNumericSteps() {
  fireEvent.change(screen.getByLabelText("How old are you?"), { target: { value: "67" } });
  fireEvent.click(screen.getByText("Next"));
  fireEvent.change(screen.getByLabelText(/household earn in a month/), {
    target: { value: "1000" },
  });
  fireEvent.click(screen.getByText("Next"));
  fireEvent.change(screen.getByLabelText(/farmland do you own, in acres/), { target: { value: "0" } });
  fireEvent.click(screen.getByText("Next"));
  fireEvent.change(screen.getByLabelText(/live in your home/), { target: { value: "2" } });
  fireEvent.click(screen.getByText("Next"));
  fireEvent.click(screen.getByText("Antyodaya (AAY)"));
  fireEvent.click(screen.getByText("Widowed"));
}

describe("questionnaire branching", () => {
  it("answering hasDisability=yes shows the percentage step, worded differently from the yes/no question", () => {
    render(<Questionnaire />);
    answerLeadingNumericSteps();
    expect(screen.getByText("Do you have a disability certificate?")).toBeDefined();
    fireEvent.click(screen.getByText("Yes"));
    // The percent step must not repeat the yes/no question's own text.
    expect(screen.queryByText("Do you have a disability certificate?")).toBeNull();
    expect(screen.getByText("What percentage does your disability certificate show?")).toBeDefined();
  });

  it("answering hasDisability=no skips straight past the percentage step going forward", () => {
    render(<Questionnaire />);
    answerLeadingNumericSteps();
    fireEvent.click(screen.getByText("No"));
    expect(screen.getByText("Do you already receive any government pension?")).toBeDefined();
  });

  it("skips the percentage step going backward too, once hasDisability is no", () => {
    render(<Questionnaire />);
    answerLeadingNumericSteps();
    fireEvent.click(screen.getByText("No")); // hasDisability = false, lands on existingPension
    fireEvent.click(screen.getByText("Back"));
    // Must land back on the disability yes/no question, not the (now hidden) percent step.
    expect(screen.getByText("Do you have a disability certificate?")).toBeDefined();
  });

  it("preserves a committed numeric answer when the person goes back and returns", () => {
    render(<Questionnaire />);
    fireEvent.change(screen.getByLabelText("How old are you?"), { target: { value: "72" } });
    fireEvent.click(screen.getByText("Next"));
    fireEvent.change(screen.getByLabelText(/household earn in a month/), {
      target: { value: "3500" },
    });
    fireEvent.click(screen.getByText("Next"));

    fireEvent.click(screen.getByText("Back"));
    const income = screen.getByLabelText(/household earn in a month/) as HTMLInputElement;
    expect(income.value).toBe("3500");

    fireEvent.click(screen.getByText("Back"));
    const age = screen.getByLabelText("How old are you?") as HTMLInputElement;
    expect(age.value).toBe("72");
  });

  /** Answers the rest of the form and presses the last button. */
  function finish() {
    fireEvent.click(screen.getByText("No")); // hasDisability = false, skips the percent step
    fireEvent.click(screen.getByText("No")); // alreadyReceivesGovernmentPension = false
    fireEvent.click(screen.getByText("Karnataka"));
    fireEvent.click(screen.getByText("Show what I can get"));
  }

  it("works out the results from all ten answers without sending them anywhere", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const url = window.location.href;

    render(<Questionnaire />);
    answerLeadingNumericSteps();
    finish();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/en-IN/results/"));
    expect(takePendingResults()).toEqual({
      langCode: "en-IN",
      results: await resultsFor(
        {
          ageYears: 67,
          monthlyHouseholdIncomeInr: 1000,
          landOwnedAcres: 0,
          householdSize: 2,
          rationCard: "antyodaya",
          maritalStatus: "widowed",
          hasDisability: false,
          disabilityPercent: null,
          alreadyReceivesGovernmentPension: false,
          stateCode: "KA",
        },
        "en-IN",
      ),
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(window.location.href).toBe(url);
    vi.unstubAllGlobals();
  });

  it("says so when the results cannot be worked out, and lets the person try again", async () => {
    SCHEME_TRANSLATIONS["en-IN"] = {
      reviewed: true,
      load: () => Promise.reject(new Error("the connection dropped")),
    };
    render(<Questionnaire />);
    answerLeadingNumericSteps();
    finish();

    expect((await screen.findByRole("alert")).textContent).toMatch(/Please try again/);
    expect(push).not.toHaveBeenCalled();

    delete SCHEME_TRANSLATIONS["en-IN"];
    fireEvent.click(screen.getByText("Show what I can get"));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/en-IN/results/"));
  });
});

describe("accessible choice answers", () => {
  it("exposes only the selected answer as pressed after revisiting choice questions", () => {
    render(<Questionnaire />);
    answerLeadingNumericSteps();
    fireEvent.click(screen.getByText("No")); // disability -> pension
    fireEvent.click(screen.getByText("Back"));

    const disability = within(screen.getByRole("group", { name: "Do you have a disability certificate?" }));
    expect(disability.getByRole("button", { name: "No", pressed: true })).toBeDefined();
    expect(disability.getByRole("button", { name: "Yes", pressed: false })).toBeDefined();
    expect(disability.getAllByRole("button", { pressed: true })).toHaveLength(1);

    fireEvent.click(screen.getByText("Back"));
    const marital = within(screen.getByRole("group", { name: "Are you married, widowed, or single?" }));
    expect(marital.getByRole("button", { name: "Widowed", pressed: true })).toBeDefined();
    expect(marital.getAllByRole("button", { pressed: true })).toHaveLength(1);

    fireEvent.click(screen.getByText("Back"));
    const ration = within(screen.getByRole("group", { name: "Do you have a ration card?" }));
    expect(ration.getByRole("button", { name: "Antyodaya (AAY)", pressed: true })).toBeDefined();
    expect(ration.getAllByRole("button", { pressed: true })).toHaveLength(1);
  });

  it("exposes new and changed state selections without changing the visible labels", () => {
    render(<Questionnaire />);
    answerLeadingNumericSteps();
    fireEvent.click(screen.getByText("No"));
    fireEvent.click(screen.getByText("No"));

    const state = within(screen.getByRole("group", { name: "Which state do you live in?" }));
    expect(state.queryByRole("button", { pressed: true })).toBeNull();
    fireEvent.click(state.getByRole("button", { name: "Karnataka", pressed: false }));
    expect(state.getByRole("button", { name: "Karnataka", pressed: true })).toBeDefined();
    fireEvent.click(state.getByRole("button", { name: "Kerala", pressed: false }));
    expect(state.getByRole("button", { name: "Karnataka", pressed: false })).toBeDefined();
    expect(state.getByRole("button", { name: "Kerala", pressed: true })).toBeDefined();
    expect(state.getAllByRole("button", { pressed: true })).toHaveLength(1);
  });
});

describe("numeric entry", () => {
  it("lets a person clear the box without the previous answer springing back", () => {
    render(<Questionnaire />);
    const age = () => screen.getByLabelText("How old are you?") as HTMLInputElement;

    fireEvent.change(age(), { target: { value: "67" } });
    fireEvent.click(screen.getByText("Next"));
    fireEvent.click(screen.getByText("Back"));
    expect(age().value).toBe("67");

    // Backspacing to empty must leave the field empty and the step un-confirmable, not
    // silently re-display the committed answer under the person's cursor.
    fireEvent.change(age(), { target: { value: "" } });
    expect(age().value).toBe("");
    expect((screen.getByText("Next") as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(age(), { target: { value: "72" } });
    expect(age().value).toBe("72");
    expect((screen.getByText("Next") as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("unreviewed-language label", () => {
  it("tells a Hindi speaker the translation has not been checked by a person", () => {
    langRef.current = "hi-IN";
    render(<Questionnaire />);
    expect(screen.getByText(/कंप्यूटर से अनुवाद/)).toBeDefined();
  });

  it("does not show the label in English, the reviewed source-of-truth language", () => {
    render(<Questionnaire />);
    expect(screen.queryByText(/translated by a computer/i)).toBeNull();
  });
});

/**
 * Land is the one quantity on this form whose unit is genuinely ambiguous: rural India
 * counts land in bighas, gunthas, kanals and cents depending on where you are, and the
 * schema stores acres. A bare number box invites a person to enter three bighas as "3".
 * The unit therefore has to be visible while the number is being typed, not only implied
 * by the field name in the code.
 */
describe("the land question states its unit", () => {
  it("names acres in the question and beside the field", () => {
    render(<Questionnaire />);
    fireEvent.change(screen.getByLabelText("How old are you?"), { target: { value: "67" } });
    fireEvent.click(screen.getByText("Next"));
    fireEvent.change(screen.getByLabelText(/household earn in a month/), {
      target: { value: "1000" },
    });
    fireEvent.click(screen.getByText("Next"));

    expect(screen.getByLabelText(/farmland do you own, in acres/)).toBeDefined();
    expect(screen.getByText("acres")).toBeDefined();
  });
});

describe("§11 question flow affordances", () => {
  it("announces progress to a screen reader, not only as a bar", () => {
    render(<Questionnaire />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("1");
    expect(bar.getAttribute("aria-valuemax")).toBe("9");
    // The fraction is live, so each advance is spoken.
    const live = document.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toMatch(/1\s*\/\s*9/);
  });

  it("keeps the Urdu progress counter left-to-right in the RTL page", () => {
    langRef.current = "ur-IN";
    render(<Questionnaire />);
    const live = document.querySelector('[aria-live="polite"]');
    const counter = live?.querySelector("bdi");
    expect(counter?.getAttribute("dir")).toBe("ltr");
    expect(counter?.textContent).toMatch(/1\s*\/\s*9/);
  });

  it("offers a way out to the home page from the first step", () => {
    render(<Questionnaire />);
    expect(screen.getByRole("link", { name: /Start again/i })).toBeDefined();
  });

  it("ties the example text to the input instead of using a placeholder", () => {
    render(<Questionnaire />);
    const input = screen.getByLabelText("How old are you?");
    expect(input.getAttribute("placeholder")).toBeNull();
    expect(input.getAttribute("aria-describedby")).toBe("question-example");
    expect(document.getElementById("question-example")?.textContent).toMatch(/For example/);
  });

  it("explains an unusable answer in words, not only by disabling the button", () => {
    render(<Questionnaire />);
    fireEvent.change(screen.getByLabelText("How old are you?"), { target: { value: "999" } });
    expect(screen.getByRole("status").textContent).toMatch(/Write a number/i);
  });

  it("advances on Enter, so the keypad's Go key works", () => {
    render(<Questionnaire />);
    const input = screen.getByLabelText("How old are you?");
    fireEvent.change(input, { target: { value: "67" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByLabelText(/household earn in a month/)).toBeDefined();
  });
});
