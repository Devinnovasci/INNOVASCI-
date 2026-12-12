import { describe, expect, it } from "vitest";
import { layoutRelationshipGraph, truncateLabel } from "@/lib/graph";

const categories = [
  { slug: "a", name: "Category A", order: 1 },
  { slug: "b", name: "Category B", order: 2 },
];

const nodes = [
  { id: "1", slug: "one", name: "One", categorySlug: "a", order: 1 },
  { id: "2", slug: "two", name: "Two", categorySlug: "a", order: 2 },
  { id: "3", slug: "three", name: "Three", categorySlug: "b", order: 1 },
];

describe("layoutRelationshipGraph", () => {
  it("places categories in columns and nodes in rows", () => {
    const layout = layoutRelationshipGraph(nodes, [], categories);
    const one = layout.nodes.find((node) => node.id === "1");
    const three = layout.nodes.find((node) => node.id === "3");

    expect(one?.x).toBeLessThan(three?.x ?? 0);
    expect(one?.y).toBe(three?.y);
    expect(layout.width).toBeGreaterThan(0);
    expect(layout.height).toBeGreaterThan(0);
    expect(Number.isFinite(layout.width)).toBe(true);
  });

  it("routes edges and keeps labels from the relationship kind", () => {
    const layout = layoutRelationshipGraph(
      nodes,
      [{ id: "e1", from: "1", to: "3", kind: "provisions_compute" }],
      categories,
    );
    expect(layout.edges).toHaveLength(1);
    expect(layout.edges[0]?.path.startsWith("M ")).toBe(true);
    expect(layout.edges[0]?.label).toBe("provisions compute for");
  });

  it("uses an explicit label when present", () => {
    const layout = layoutRelationshipGraph(
      nodes,
      [{ id: "e1", from: "1", to: "3", kind: "uses", label: "feeds the model" }],
      categories,
    );
    expect(layout.edges[0]?.label).toBe("feeds the model");
  });

  it("drops edges whose endpoints are not published nodes", () => {
    const layout = layoutRelationshipGraph(
      nodes,
      [{ id: "e1", from: "1", to: "missing", kind: "uses" }],
      categories,
    );
    expect(layout.edges).toHaveLength(0);
  });

  it("handles an empty graph without NaN", () => {
    const layout = layoutRelationshipGraph([], [], []);
    expect(Number.isFinite(layout.width)).toBe(true);
    expect(Number.isFinite(layout.height)).toBe(true);
    expect(layout.nodes).toHaveLength(0);
  });

  it("truncates long labels", () => {
    expect(truncateLabel("short", 10)).toBe("short");
    expect(truncateLabel("abcdefghijkl", 10)).toBe("abcdefghi…");
  });
});
