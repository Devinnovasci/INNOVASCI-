import { describe, expect, it } from "vitest";
import { buildPlatformJsonLd, buildPlatformsCollectionJsonLd } from "@/lib/seo";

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
