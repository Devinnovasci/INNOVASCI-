import {
  layoutRelationshipGraph,
  truncateLabel,
  type GraphCategory,
  type GraphEdgeInput,
  type GraphNodeInput,
} from "@/lib/graph";
import { EmptyState } from "./empty-state";

export function RelationshipGraph({
  nodes,
  edges,
  categories,
}: {
  nodes: GraphNodeInput[];
  edges: GraphEdgeInput[];
  categories: GraphCategory[];
}) {
  if (edges.length === 0) {
    return (
      <EmptyState
        title="Relationships will be published soon"
        message="Published platform relationships will appear here as an accessible diagram and a text table."
      />
    );
  }

  const layout = layoutRelationshipGraph(nodes, edges, categories);
  const nodeById = new Map(layout.nodes.map((node) => [node.id, node]));

  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-line bg-white p-3">
        <svg
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={layout.width}
          height={layout.height}
          role="group"
          aria-labelledby="relationship-graph-title relationship-graph-desc"
          className="mx-auto h-auto min-w-[52rem] max-w-full"
        >
          <title id="relationship-graph-title">Platform relationship graph</title>
          <desc id="relationship-graph-desc">
            {`${layout.nodes.length} platforms in ${layout.categories.length} categories, connected by ${layout.edges.length} published relationships. A text table alternative follows the diagram.`}
          </desc>
          <defs>
            <marker id="relationship-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--brand-blue)" />
            </marker>
          </defs>

          {layout.categories.map((category) => (
            <text
              key={category.slug}
              x={category.x}
              y={20}
              className="fill-[var(--text-muted)] text-[10px] font-semibold uppercase"
            >
              {truncateLabel(category.name, 26)}
            </text>
          ))}

          {layout.edges.map((edge) => (
            <g key={edge.id}>
              <path
                d={edge.path}
                fill="none"
                stroke="var(--brand-blue)"
                strokeWidth={1.5}
                markerEnd="url(#relationship-arrow)"
                opacity={0.75}
              />
              <text
                x={edge.labelX}
                y={edge.labelY}
                textAnchor="middle"
                className="fill-[var(--text-muted)] text-[9px]"
                style={{ paintOrder: "stroke", stroke: "white", strokeWidth: 3 }}
              >
                {truncateLabel(edge.label, 28)}
              </text>
            </g>
          ))}

          {layout.nodes.map((node) => (
            <a key={node.id} href={`/platforms/${node.slug}`}>
              <g>
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.width}
                  height={node.height}
                  rx={8}
                  fill="var(--surface-muted)"
                  stroke="var(--border-strong)"
                />
                <text
                  x={node.x + 12}
                  y={node.y + 21}
                  className="fill-[var(--text)] text-[11px] font-semibold"
                >
                  {truncateLabel(node.name, 24)}
                </text>
                {node.acronym ? (
                  <text
                    x={node.x + 12}
                    y={node.y + 37}
                    className="fill-[var(--text-muted)] text-[9px]"
                  >
                    {node.acronym}
                  </text>
                ) : null}
              </g>
            </a>
          ))}
        </svg>
      </div>

      <details className="mt-4 rounded-lg border border-line bg-white p-4">
        <summary className="cursor-pointer rounded-sm text-sm font-semibold text-brand-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-electric">
          View as table
        </summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Published platform relationships</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4 font-semibold text-ink">From</th>
                <th scope="col" className="py-2 pr-4 font-semibold text-ink">Relationship</th>
                <th scope="col" className="py-2 font-semibold text-ink">To</th>
              </tr>
            </thead>
            <tbody>
              {layout.edges.map((edge) => {
                const from = nodeById.get(edge.from);
                const to = nodeById.get(edge.to);
                return (
                  <tr key={`table-${edge.id}`} className="border-b border-line last:border-0">
                    <td className="py-2 pr-4">{from ? from.name : "Unknown"}</td>
                    <td className="py-2 pr-4 text-ink-muted">{edge.label}</td>
                    <td className="py-2">{to ? to.name : "Unknown"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
