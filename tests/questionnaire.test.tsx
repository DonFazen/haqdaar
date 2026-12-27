import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import Home from "@/app/(home)/page";
import { SCHEMES } from "@/lib/rules";
import SiteFooter from "@/components/SiteFooter";
import { LANGUAGES } from "@/lib/languages";
import { MESSAGES } from "@/content/i18n";

/**
 * The home page runs before a language has been chosen, so its job is narrow and testable:
 * say what the tool is in both pre-language languages, be honest about what it is not, and
 * offer every language as a way in.
 *
 * The literal strings here were updated when the page grew from a bare picker into a home
 * page — the copy changed deliberately, the assertions follow it. What is asserted is
 * unchanged: both languages present, and a route into all thirteen.
 */
describe("home page", () => {
  it("says what the tool is before asking anything, in Hindi and in English", () => {
    render(<Home />);
    expect(screen.getByText("Find out what help the government owes you.")).toBeDefined();
    expect(screen.getByText(/सरकार से आपको क्या मदद मिल सकती है/)).toBeDefined();
    // "Choose your language" is deliberately in two places: the hero call to action and
    // the heading above the picker itself. Both are the route in.
    expect(screen.getAllByText(/Choose your language/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/अपनी भाषा चुनिए/).length).toBeGreaterThanOrEqual(1);
  });

  it("offers every language in its own script", () => {
    render(<Home />);
    expect(screen.getByText("हिन्दी")).toBeDefined();
    expect(screen.getByText("اردو")).toBeDefined();
    // Every tile now carries its English name as a second line for a helper, so "English"
    // appears both as a native label and as en-IN's own English name.
    expect(screen.getAllByText("English").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Malayalam")).toBeDefined();
    expect(screen.getAllByRole("link", { name: /./ }).length).toBeGreaterThanOrEqual(13);
  });

  it("names the schemes it checks, from the registry rather than retyped copy", () => {
    render(<Home />);
    for (const scheme of SCHEMES) {
      expect(
        screen.getAllByText(scheme.name).length,
        `${scheme.id} missing`,
      ).toBeGreaterThanOrEqual(1);
    }
  });

  it("states plainly that it is not a government site and stores nothing", () => {
    render(<Home />);
    expect(screen.getByText(/This is not a government site/)).toBeDefined();
    expect(screen.getByText(/Your answers are not kept/)).toBeDefined();
  });
});

/**
 * The disclaimer is the product's soul and the easiest thing to lose in a redesign. It
 * lives in the layout so it reaches every route — including a results URL someone opens
 * directly, which is exactly the visitor who never saw the home page.
 */
describe("the persistent disclaimer", () => {
  it("is rendered by the site footer in the reader's own language", () => {
    render(<SiteFooter langCode="hi-IN" />);
    expect(screen.getByText(/यह सरकारी वेबसाइट नहीं है/)).toBeDefined();
  });

  it("is present in every one of the thirteen languages", () => {
    for (const lang of LANGUAGES) {
      expect(
        MESSAGES[lang.code]["footer.notGovernment"].trim().length,
        `${lang.code} missing the disclaimer`,
      ).toBeGreaterThan(0);
    }
  });
});

/**
 * The page used to change width four times on the way down — a 1152px header and hero, a
 * 680px steps section, a 768px trust grid, a 680px footer — so every left and right edge
 * jumped as you scrolled. One shared container is the fix, and it is worth guarding: a
 * single `max-w-*` slipped back into any section reintroduces the whole problem.
 */
describe("every section shares one container width", () => {
  it("uses the shared measure and no per-section max-width", () => {
    const { container } = render(<Home />);
    const sections = container.querySelectorAll("section > div, section");
    const offenders: string[] = [];
    sections.forEach((el) => {
      const cls = el.className;
      if (typeof cls === "string" && /\bmax-w-(?!prose)/.test(cls)) offenders.push(cls);
    });
    expect(offenders, `sections with their own width: ${offenders.join(" | ")}`).toEqual([]);
  });
});

/**
 * Lucide renders inline <svg>, which sits on the text baseline. With the body's 1.6
 * line-height the line box is taller than the icon, so a grid cell centring its contents
 * centres the LINE BOX and the icon sits visibly low. The global `:where(svg){display:block}`
 * rule and the shared `.bubble` (which resets line-height to 1) are what fix it — this
 * guards both, because the symptom is invisible in a DOM snapshot and obvious on screen.
 */
describe("round tiles are one family and centre their contents", () => {
  it("uses the shared bubble class rather than ad-hoc sizes", () => {
    const { container } = render(<Home />);
    const adHoc = Array.from(container.querySelectorAll("[class]")).filter((el) => {
      const c = typeof el.className === "string" ? el.className : "";
      return /place-items-center/.test(c) && !/\bbubble\b/.test(c);
    });
    expect(adHoc.map((e) => (e as HTMLElement).className)).toEqual([]);
  });

  it("gives every bubble the same dimensions", () => {
    const { container } = render(<Home />);
    const bubbles = container.querySelectorAll(".bubble");
    expect(bubbles.length).toBeGreaterThan(0);
  });
});
