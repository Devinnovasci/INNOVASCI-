import { RELATIONSHIP_LABELS } from "./site";

export type GraphCategory = {
  slug: string;
  name: string;
  order: number;
};

export type GraphNodeInput = {
  id: string;
  slug: string;
  name: string;
  acronym?: string | null;
  categorySlug: string;
  order: number;
};

export type GraphEdgeInput = {
  id: string;
  from: string;
  to: string;
  kind: keyof typeof RELATIONSHIP_LABELS;
  label?: string | null;
};

export type PositionedNode = GraphNodeInput & {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PositionedEdge = GraphEdgeInput & {
  path: string;
  labelX: number;
  labelY: number;
  label: string;
};

export type GraphLayout = {
  width: number;
  height: number;
  nodes: PositionedNode[];
  edges: PositionedEdge[];
  categories: Array<GraphCategory & { x: number; width: number }>;
};

const PADDING = 28;
const NODE_WIDTH = 184;
const NODE_HEIGHT = 52;
const COLUMN_GAP = 76;
const ROW_GAP = 22;
const HEADER_HEIGHT = 34;

export function edgeLabel(edge: GraphEdgeInput): string {
  const label = edge.label?.trim();
  return label || RELATIONSHIP_LABELS[edge.kind] || edge.kind;
}

/**
 * Deterministic layered layout: one column per category (category order), one
 * row per platform (platform display order). No simulation, so server render
 * is stable and the same SVG is produced on every request.
 */
export function layoutRelationshipGraph(
  nodes: GraphNodeInput[],
  edges: GraphEdgeInput[],
  categories: GraphCategory[],
): GraphLayout {
  const categoriesInOrder = [...categories].sort((a, b) => a.order - b.order);
  const usedCategorySlugs = new Set(nodes.map((node) => node.categorySlug));
  const columns = categoriesInOrder.filter((category) =>
    usedCategorySlugs.has(category.slug),
  );

  // Any node whose category was not supplied still renders, in its own column.
  for (const node of nodes) {
    if (!columns.some((category) => category.slug === node.categorySlug)) {
      columns.push({
        slug: node.categorySlug,
        name: node.categorySlug,
        order: Number.MAX_SAFE_INTEGER,
      });
    }
  }

  const columnIndex = new Map(columns.map((category, index) => [category.slug, index]));
  const rowsPerColumn = new Map<string, number>();

  const sortedNodes = [...nodes].sort((a, b) => {
    const aColumn = columnIndex.get(a.categorySlug) ?? 0;
    const bColumn = columnIndex.get(b.categorySlug) ?? 0;
    if (aColumn !== bColumn) return aColumn - bColumn;
    if (a.order !== b.order) return a.order - b.order;
    return a.name.localeCompare(b.name);
  });

  const positioned: PositionedNode[] = [];
  for (const node of sortedNodes) {
    const column = columnIndex.get(node.categorySlug) ?? 0;
    const row = rowsPerColumn.get(node.categorySlug) ?? 0;
    rowsPerColumn.set(node.categorySlug, row + 1);

    positioned.push({
      ...node,
      x: PADDING + column * (NODE_WIDTH + COLUMN_GAP),
      y: PADDING + HEADER_HEIGHT + row * (NODE_HEIGHT + ROW_GAP),
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    });
  }

  const maxRows = Math.max(1, ...rowsPerColumn.values());
  const width =
    PADDING * 2 +
    Math.max(1, columns.length) * NODE_WIDTH +
    Math.max(0, columns.length - 1) * COLUMN_GAP;
  const height =
    PADDING * 2 + HEADER_HEIGHT + maxRows * NODE_HEIGHT + Math.max(0, maxRows - 1) * ROW_GAP;

  const byId = new Map(positioned.map((node) => [node.id, node]));

  const positionedEdges: PositionedEdge[] = [];
  for (const edge of edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) continue;

    const x1 = from.x + from.width;
    const y1 = from.y + from.height / 2;
    const x2 = to.x;
    const y2 = to.y + to.height / 2;
    const bend = Math.max(36, Math.abs(x2 - x1) / 2);

    const c1x = x1 + bend;
    const c2x = x2 - bend;

    positionedEdges.push({
      ...edge,
      path: `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`,
      labelX: (x1 + x2) / 2,
      labelY: (y1 + y2) / 2 - 6,
      label: edgeLabel(edge),
    });
  }

  return {
    width,
    height,
    nodes: positioned,
    edges: positionedEdges,
    categories: columns.map((category, index) => ({
      ...category,
      x: PADDING + index * (NODE_WIDTH + COLUMN_GAP),
      width: NODE_WIDTH,
    })),
  };
}

export function truncateLabel(label: string, max = 30): string {
  return label.length <= max ? label : `${label.slice(0, max - 1)}…`;
}
