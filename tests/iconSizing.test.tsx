import { readFileSync } from "node:fs";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/(home)/page";
import ResultsPage from "@/app/[lang]/results/page";
import ThemeToggle from "@/components/ThemeToggle";
import Question from "@/components/Question";
import Notice from "@/components/Notice";
import { setPendingResults, takePendingResults } from "@/lib/resultsStore";

vi.mock("next/navigation", () => ({
  useParams: () => ({ lang: "en-IN" }),
  useRouter: () => ({ push: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  takePendingResults();
});

const css = readFileSync("app/globals.css", "utf8");
const customSpacing = new Set(
  [...css.matchAll(/--spacing-(\d+): var\(--space-\d+\);/g)].map(([, step]) => step),
);

describe("decorative icon dimensions", () => {
  it("does not size Lucide icons using the larger layout spacing scale", async () => {
    expect(customSpacing.size).toBeGreaterThan(0);
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    setPendingResults({
      langCode: "en-IN",
      results: [{
        schemeId: "fixture",
        outcome: "near_miss",
        explanation: {
          headline: "Fixture",
          whatYouGet: "Fixture benefit",
          documents: ["Fixture document"],
          whereToGo: "Fixture office",
          whyRejected: ["Fixture reason"],
          nextStep: "Fixture next step",
        },
        sources: [{ url: "https://example.gov.in/", checkedOn: "2026-08-19" }],
        stateTopUpPossible: true,
        failedCriteria: ["Fixture criterion"],
      }],
    });
    const { container } = render(
      <>
        <Home />
        <ThemeToggle langCode="en-IN" />
        <Question
          dir="ltr"
          langCode="en-IN"
          label="Fixture question"
          example="Fixture example"
          backLabel="Back"
          exitLabel="Start again"
          onBack={() => {}}
          primary={{ label: "Next", onClick: () => {}, disabled: false }}
          step={2}
          stepTotal={9}
          progressLabel="Progress"
        >
          <input aria-label="Fixture answer" />
        </Question>
        <Notice>Fixture notice</Notice>
        <ResultsPage />
      </>,
    );
    await waitFor(() => expect(container.querySelector("button.btn-secondary svg.lucide")).not.toBeNull());

    const icons = [...container.querySelectorAll("svg.lucide")];
    expect(icons.length).toBeGreaterThan(15);
    const offenders = icons.flatMap((icon) =>
      [...icon.classList].filter((token) => {
        const match = /^size-(\d+)$/.exec(token);
        return match !== null && customSpacing.has(match[1]);
      }),
    );
    expect(offenders).toEqual([]);
  });
});
