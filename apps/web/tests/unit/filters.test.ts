import { describe, expect, it } from "vitest";
import { filtersToQuery, hasActiveFilters, parseFilters } from "@/lib/filters";

describe("parseFilters", () => {
  it("normalises valid values", () => {
    expect(
      parseFilters({
        q: "  compute  ",
        category: "ai-model-developer",
        type: "model_serving",
        featured: "true",
      }),
    ).toEqual({
      q: "compute",
      category: "ai-model-developer",
      type: "model_serving",
      featured: true,
    });
  });

  it("accepts 1 as featured", () => {
    expect(parseFilters({ featured: "1" }).featured).toBe(true);
  });

  it("drops unknown types and unsafe categories", () => {
    expect(parseFilters({ type: "not_a_type", category: "Bad Slug!" })).toEqual({
      q: "",
      category: "",
      type: "",
      featured: false,
    });
  });

  it("takes the first value of repeated params", () => {
    expect(parseFilters({ q: ["first", "second"] }).q).toBe("first");
  });

  it("caps search length", () => {
    expect(parseFilters({ q: "x".repeat(500) }).q).toHaveLength(120);
  });
});

describe("filter helpers", () => {
  it("detects active filters", () => {
    expect(hasActiveFilters(parseFilters({}))).toBe(false);
    expect(hasActiveFilters(parseFilters({ q: "a" }))).toBe(true);
    expect(hasActiveFilters(parseFilters({ featured: "true" }))).toBe(true);
  });

  it("serialises a query string", () => {
    expect(
      filtersToQuery({
        q: "compute",
        category: "ai-model-developer",
        type: "model_serving",
        featured: true,
      }),
    ).toBe("?q=compute&category=ai-model-developer&type=model_serving&featured=true");
    expect(filtersToQuery({})).toBe("");
  });
});
