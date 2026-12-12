import { describe, expect, it } from "vitest";
import { buildPlatformJsonLd, buildPlatformsCollectionJsonLd, buildProgramJsonLd } from "@/lib/seo";

const platform = {
  name: "LifeSynthara™",
  slug: "lifesynthara",
  short_description: null,
  tagline: "Computational life sciences",
  platform_type: "scientific_discovery" as const,
};

describe("platform JSON-LD", () => {
  it("uses only the documented SoftwareApplication fields", () => {
    const json = buildPlatformJsonLd(platform, "SCIENTIFIC & DISCOVERY PLATFORMS");
    const application = json["@graph"][0] as Record<string, unknown>;

    expect(application["@type"]).toBe("SoftwareApplication");
    expect(application.applicationCategory).toBe("Scientific discovery platform");
    expect(application.applicationSubCategory).toBe("SCIENTIFIC & DISCOVERY PLATFORMS");
    expect(application.description).toBe("Computational life sciences");
    expect(application).not.toHaveProperty("offers");
    expect(application).not.toHaveProperty("aggregateRating");
    expect(application).not.toHaveProperty("operatingSystem");
  });

  it("emits a breadcrumb trail", () => {
    const json = buildPlatformJsonLd(platform, null);
    const breadcrumbs = json["@graph"][1] as Record<string, unknown> & { itemListElement: unknown[] };
    expect(breadcrumbs["@type"]).toBe("BreadcrumbList");
    expect(breadcrumbs.itemListElement).toHaveLength(3);
  });
});

describe("collection JSON-LD", () => {
  it("lists published platforms", () => {
    const json = buildPlatformsCollectionJsonLd([
      { name: "One", slug: "one" },
      { name: "Two", slug: "two" },
    ]);
    const list = json["@graph"][1] as { numberOfItems: number; itemListElement: unknown[] };
    expect(list.numberOfItems).toBe(2);
    expect(list.itemListElement).toHaveLength(2);
  });
});


describe("program JSON-LD", () => {
  const program = {
    name: "Seed Development Program",
    slug: "seed-development-program",
    description: "A fixture program.",
    domain_slug: "seed-development",
    scientific_domain: ["Seed Development"],
  };
  const platform = { name: "AgriIntelliX™", slug: "agriintellix" };

  it("does not emit ResearchProject before legal review", () => {
    const json = buildProgramJsonLd(program, platform, null);
    const types = json["@graph"].map((item) => item["@type"]);
    expect(types).toContain("WebPage");
    expect(types).not.toContain("ResearchProject");
  });

  it("emits ResearchProject only after legal review", () => {
    const json = buildProgramJsonLd(program, platform, null, true);
    const project = json["@graph"].find((item) => item["@type"] === "ResearchProject");
    expect(project?.name).toBe("Seed Development Program");
    expect(project?.funder).toMatchObject({ name: "AgriIntelliX™" });
  });
});
