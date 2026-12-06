import { type Graph, type GraphLabel, layoutGraph, type GraphRefs } from "../core/graph.ts"

const COL = 64
const ROW = 58
const PAD_X = 28
const PAD_TOP = 44
const RADIUS = 11
const LABEL_H = 18
const CHAR_W = 7

const ROW_COLORS = ["#2563eb", "#9333ea", "#ea580c", "#0d9488", "#db2777", "#65a30d"]

const color = (row: number): string => ROW_COLORS[row % ROW_COLORS.length] ?? "#2563eb"

const x = (col: number) => PAD_X + col * COL
const y = (row: number) => PAD_TOP + row * ROW

const labelText = (l: GraphLabel): string => (l.kind === "head" ? `HEAD → ${l.text}` : l.text)

const Labels = ({ labels, cx, cy }: { readonly labels: ReadonlyArray<GraphLabel>; readonly cx: number; readonly cy: number }) => (
  <>
    {labels.map((l, i) => {
      const text = labelText(l)
      const w = text.length * CHAR_W + 12
      const top = cy - RADIUS - 6 - (i + 1) * (LABEL_H + 2)
      return (
        <g key={`${l.kind}-${l.text}`} className={`eg-label is-${l.kind}`}>
          <rect x={cx - w / 2} y={top} width={w} height={LABEL_H} rx={5} />
          <text x={cx} y={top + 13} textAnchor="middle">
            {text}
          </text>
        </g>
      )
    })}
  </>
)

const Picture = ({ graph, title }: { readonly graph: Graph; readonly title: string }) => {
  const maxLabels = Math.max(0, ...graph.nodes.filter((n) => n.row === 0).map((n) => n.labels.length))
  const shift = Math.max(0, maxLabels - 1) * (LABEL_H + 2)
  const cols = Math.max(1, ...graph.nodes.map((n) => n.col + 1))
  const width = PAD_X * 2 + (cols - 1) * COL + 60
  const height = PAD_TOP + shift + (graph.rows - 1) * ROW + 30
  const at = new Map(graph.nodes.map((n) => [n.id, n]))
  return (
    <svg className="eg-graph-svg" width={width} height={height} role="img" aria-label={title}>
      <g transform={`translate(0 ${shift})`}>
        {graph.edges.map((e) => {
          const a = at.get(e.from)
          const b = at.get(e.to)
          if (a === undefined || b === undefined) return null
          const [x1, y1, x2, y2] = [x(a.col), y(a.row), x(b.col), y(b.row)]
          const d = y1 === y2 ? `M${x1} ${y1} L${x2} ${y2}` : `M${x1} ${y1} C${x1 + COL * 0.6} ${y1}, ${x2 - COL * 0.6} ${y2}, ${x2} ${y2}`
          return <path key={`${e.from}-${e.to}`} d={d} className="eg-edge" stroke={color(b.row === a.row ? a.row : Math.max(a.row, b.row))} />
        })}
        {graph.nodes.map((n) => (
          <g key={n.id} className="eg-node">
            <title>{`${n.id} · ${n.message} · ${n.author}`}</title>
            <circle cx={x(n.col)} cy={y(n.row)} r={RADIUS} fill={n.merge ? "#fff" : color(n.row)} stroke={color(n.row)} strokeWidth={n.merge ? 4 : 2} />
            {n.labels.some((l) => l.kind === "head") && <circle cx={x(n.col)} cy={y(n.row)} r={RADIUS + 4} className="eg-head-ring" />}
            <text x={x(n.col)} y={y(n.row) + RADIUS + 14} textAnchor="middle" className="eg-node-id">
              {n.id.slice(0, 4)}
            </text>
            <Labels labels={n.labels} cx={x(n.col)} cy={y(n.row)} />
          </g>
        ))}
      </g>
    </svg>
  )
}

interface Props {
  readonly title: string
  readonly refs: GraphRefs | null
  readonly empty: string
}

/** The commit graph of one repository: circles are commits, labels are branches. */
export const GraphView = ({ title, refs, empty }: Props) => {
  const graph = refs === null ? null : layoutGraph(refs)
  const list = graph === null ? [] : [...graph.nodes].reverse()
  return (
    <section className="eg-graph" aria-label={title}>
      <h3>{title}</h3>
      {graph === null || graph.nodes.length === 0 ? (
        <p className="eg-empty">{empty}</p>
      ) : (
        <>
          <div className="eg-graph-scroll">
            <Picture graph={graph} title={`${title}: комітів ${graph.nodes.length}`} />
          </div>
          {/* The same history as text, for screen readers and for reading the messages. */}
          <details className="eg-graph-list">
            <summary>Коміти списком</summary>
            <ol>
              {list.map((n) => (
                <li key={n.id}>
                  <code>{n.id}</code> {n.message} <span className="eg-muted">— {n.author}</span>
                  {n.labels.length > 0 && <span className="eg-muted"> ({n.labels.map(labelText).join(", ")})</span>}
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
    </section>
  )
}
