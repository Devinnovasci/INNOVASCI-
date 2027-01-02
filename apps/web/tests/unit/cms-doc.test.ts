import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateAboutContent } from "@innovasci/db/about-content";

/**
 * The content schema document is a reference people paste from. Its examples are
 * parsed and validated here so the document cannot drift away from
 * `validateAboutContent()`.
 */
const DOC_URL = new URL("../../../../docs/README-CMS-JSON-SCHEMA.md", import.meta.url);
const source = readFileSync(DOC_URL, "utf8");

const blocks = [...source.matchAll(/```json about:([a-z_]+)\n([\s\S]*?)```/g)].map((match) => ({
  sectionType: match[1] ?? "",
  body: match[2] ?? "",
}));

describe("CMS JSON schema documentation", () => {
  it("contains documented examples", () => {
    expect(blocks.length).toBeGreaterThan(10);
  });

  for (const block of blocks) {
    it(`example for about.${block.sectionType} validates`, () => {
      const parsed: unknown = JSON.parse(block.body);
      const result = validateAboutContent(block.sectionType, parsed, {
        mediaHost: "127.0.0.1:54321",
      });
      expect(result.ok ? [] : result.errors).toEqual([]);
    });
  }
});
