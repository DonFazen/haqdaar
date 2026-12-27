import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";

const layout = readFileSync("app/SiteLayout.tsx", "utf8");

/**
 * A preloaded font downloads ahead of the JavaScript on every page, in every language. On a
 * slow phone that leaves the questionnaire on screen but not working.
 */
describe("fonts on a slow connection", () => {
  it("never preloads a font for one script", () => {
    const calls = [...layout.matchAll(/= (Noto_Sans_\w+)\(\{([\s\S]*?)\}\);/g)];
    expect(calls).toHaveLength(10);
    for (const [, name, options] of calls) expect(options, name).toContain("preload: false");
  });

  it("does not use a web font for the Hindi letters in the header", () => {
    const uses = [...layout.matchAll(/className="([^"]*)"\s*>\s*(?:ह|हक़दार)/g)];
    expect(uses).toHaveLength(2);
    for (const [, className] of uses) expect(className).toMatch(/\bfont-system\b/);
  });
});
