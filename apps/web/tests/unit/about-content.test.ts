import { describe, expect, it } from "vitest";
import {
  ABOUT_CONTENT_EXAMPLES,
  ABOUT_DATA_DRIVEN_TYPES,
  exampleFor,
  validateAboutContent,
} from "@innovasci/db/about-content";
import { GOVERNING_PRINCIPLE, MISSION, VISION } from "@/lib/about-owner-text";

function errorsOf(type: string, content: unknown, options?: { mediaHost?: string }) {
  const result = validateAboutContent(type, content, options);
  return result.ok ? [] : result.errors;
}

describe("About content validation", () => {
  it("accepts the owner-approved Mission, Vision and Governing Principle unchanged", () => {
    expect(validateAboutContent("mission", { body: MISSION }).ok).toBe(true);
    expect(validateAboutContent("vision", { body: VISION }).ok).toBe(true);
    expect(validateAboutContent("rich_text", { body: GOVERNING_PRINCIPLE }).ok).toBe(true);

    const result = validateAboutContent("mission", { body: MISSION });
    expect(result.ok && result.value.body).toBe(MISSION);
  });

  it("keeps unknown keys", () => {
    const content = { body: MISSION, future_field: { nested: true } };
    const result = validateAboutContent("mission", content);
    expect(result.ok).toBe(true);
    expect(result.ok && result.value).toEqual(content);
  });

  it("has an example for every editable section type and every example passes", () => {
    for (const [type, example] of Object.entries(ABOUT_CONTENT_EXAMPLES)) {
      expect(errorsOf(type, example), `example for ${type}`).toEqual([]);
    }
    for (const type of ABOUT_DATA_DRIVEN_TYPES) {
      expect(errorsOf(type, {}), `empty content for ${type}`).toEqual([]);
    }
  });

  it("rejects content that is not an object", () => {
    expect(errorsOf("mission", [])).toContain("Content must be a JSON object");
    expect(errorsOf("mission", "text")).toContain("Content must be a JSON object");
    expect(errorsOf("mission", null)).toContain("Content must be a JSON object");
  });

  it("rejects wrong field types with a clear path", () => {
    expect(errorsOf("mission", { body: 42 })).toContain("content.body must be text");
    expect(errorsOf("what_we_build", { items: "cards" })).toContain("content.items must be a list");
    expect(errorsOf("what_we_build", { items: [{ label: 5 }] })).toContain(
      "content.items[0].label must be text",
    );
    expect(errorsOf("hero", { visual_steps: "Education" })).toContain(
      "content.visual_steps must be a list of text values",
    );
  });

  it("rejects bad links but allows https where the design allows external targets", () => {
    expect(errorsOf("cta", { primary_cta: { label: "Go", href: "javascript:alert(1)" } })).toEqual([
      "content.primary_cta.href must be an internal path starting with / or an https:// address",
    ]);
    expect(errorsOf("cta", { primary_cta: { label: "Go", href: "https://example.com" } })).toEqual([]);
    expect(errorsOf("what_we_build", { items: [{ label: "Card", href: "https://example.com" }] })).toEqual([
      "content.items[0].href must be an internal path starting with /",
    ]);
    expect(errorsOf("what_we_build", { items: [{ label: "Card", href: "//evil.example" }] })).toEqual([
      "content.items[0].href must be an internal path starting with /",
    ]);
  });

  it("requires a label and href when a call to action is set", () => {
    expect(errorsOf("cta", { primary_cta: { label: "Go" } })).toContain(
      "content.primary_cta.href is required when primary_cta is set",
    );
    expect(errorsOf("cta", { secondary_cta: { href: "/contact" } })).toContain(
      "content.secondary_cta.label is required when secondary_cta is set",
    );
  });

  it("rejects over-long text without touching the owner statements", () => {
    expect(errorsOf("mission", { body: "x".repeat(4001) })).toContain(
      "content.body must be 4000 characters or fewer",
    );
    expect(MISSION.length).toBeLessThan(4000);
    expect(VISION.length).toBeLessThan(4000);
    expect(GOVERNING_PRINCIPLE.length).toBeLessThan(4000);
  });

  it("requires alt text whenever an image is set", () => {
    expect(errorsOf("image_text", { body: "Text", image: { src: "/images/about/x.webp" } })).toContain(
      "content.image.alt is required when an image is set",
    );
    expect(errorsOf("image_text", { body: "Text", image: { src: "x.webp", alt: "A blue field" } })).toContain(
      "content.image.src must be a site path starting with / or an https:// address",
    );
    expect(errorsOf("hero", { images: [{ src: "/images/about/x.webp", alt: "Blue nodes" }] })).toEqual([]);
  });

  it("restricts remote image hosts when the media host is known", () => {
    const options = { mediaHost: "127.0.0.1:54321" };
    expect(
      errorsOf("hero", { images: [{ src: "https://127.0.0.1:54321/storage/v1/x.webp", alt: "Nodes" }] }, options),
    ).toEqual([]);
    expect(
      errorsOf("hero", { images: [{ src: "https://cdn.example.com/x.webp", alt: "Nodes" }] }, options),
    ).toContain(
      "content.images[0].src host must be the project media host (127.0.0.1:54321) or a *.supabase.co host",
    );
  });

  it("caps list sizes and image counts", () => {
    const many = Array.from({ length: 4 }, () => ({ src: "/images/about/x.webp", alt: "Blue nodes" }));
    expect(errorsOf("hero", { images: many })).toContain("content.images must have 3 images or fewer");
    const cards = Array.from({ length: 9 }, (_, index) => ({ label: `Card ${index}` }));
    expect(errorsOf("what_we_build", { items: cards })).toContain("content.items must have 8 items or fewer");
  });

  it("accepts content for data-driven sections without inspecting it", () => {
    for (const type of ABOUT_DATA_DRIVEN_TYPES) {
      expect(validateAboutContent(type, { anything: true }).ok).toBe(true);
    }
  });

  it("warns instead of failing for an unknown section type", () => {
    const result = validateAboutContent("future_section", { body: "Text" });
    expect(result.ok).toBe(true);
    expect(result.ok && result.warnings[0]).toContain("future_section");
  });

  it("returns an empty example for data-driven and unknown types", () => {
    expect(exampleFor("values_grid")).toEqual({});
    expect(exampleFor("not_a_type")).toEqual({});
  });
});
