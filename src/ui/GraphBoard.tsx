import { useEffect, useId, useRef, useState } from 'react'
import {
  blueValue,
  fullMask,
  greenAnalysis,
  grounded,
  stalkSigns,
} from '../engine/graph'
import { printDyadic } from '../engine/dyadic'
import { ground, type Color, type Graph, type Vertex } from '../engine/model'

export type GraphTool = 'Draw' | 'Move' | 'Delete'
type Props = {
  g: Graph
  annotations: boolean
  highlights: Set<string>
  allowed: Set<string>
  onCut: (id: string) => void
  edit?: (g: Graph) => void
  tool?: GraphTool
  color?: Color
  report?: (s: string) => void
}
function shape(g: Graph, i: number) {
  const e = g.edges[i],
    a = g.nodes[e.a],
    b = g.nodes[e.b]
  const same = g.edges
    .map((v, j) =>
      (v.a === e.a && v.b === e.b) || (v.a === e.b && v.b === e.a) ? j : -1,
    )
    .filter((j) => j >= 0)
  const rank = same.indexOf(i),
    x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2
  if (e.a === e.b) {
    const r = 22 + rank * 10
    return {
      d: `M${a.x} ${a.y}c${-r * 2} ${-r * 2} ${r * 2} ${-r * 2} 0 0`,
      x,
      y: y - r * 1.5,
    }
  }
  const amount = (rank - (same.length - 1) / 2) * 33 * (e.a > e.b ? -1 : 1),
    len = Math.hypot(a.x - b.x, a.y - b.y) || 1
  const cx = x + ((b.y - a.y) * amount) / len,
    cy = y - ((b.x - a.x) * amount) / len
  return {
    d: `M${a.x} ${a.y}Q${cx} ${cy} ${b.x} ${b.y}`,
    x: (x + cx) / 2,
    y: (y + cy) / 2,
  }
}
const colors = { R: 'var(--red)', B: 'var(--blue)', G: 'var(--green)' }
function position(svg: SVGSVGElement, cx: number, cy: number): Vertex {
  const point = new DOMPoint(cx, cy).matrixTransform(
    svg.getScreenCTM()!.inverse(),
  )
  return {
    x: Math.round(Math.max(8, Math.min(632, point.x))),
    y: point.y > ground - 13 ? ground : Math.round(Math.max(10, point.y)),
  }
}
export function GraphBoard({
  g,
  annotations,
  highlights,
  allowed,
  onCut,
  edit,
  tool = 'Draw',
  color = 'B',
  report,
}: Props) {
  const svg = useRef<SVGSVGElement>(null),
    uid = useId()
  const [anchor, setAnchor] = useState<number | null>(null),
    [cursor, setCursor] = useState<Vertex>({ x: 320, y: ground }),
    [showCursor, setShowCursor] = useState(false)
  const gesture = useRef<{ node: number; point: Vertex } | null>(null)
  const [drag, setDrag] = useState<Vertex | null>(null)
  const [fall, setFall] = useState<{ d: string; c: Color }[]>([])
  const previous = useRef(g)
  useEffect(() => {
    const old = previous.current
    previous.current = g
    setAnchor(null)
    setDrag(null)
    if (!edit && old.nodes === g.nodes && old.edges.length > g.edges.length) {
      setFall(
        old.edges.flatMap((e, i) =>
          g.edges.includes(e) ? [] : [{ d: shape(old, i).d, c: e.c }],
        ),
      )
      const timer = setTimeout(() => setFall([]), 480)
      return () => clearTimeout(timer)
    }
    setFall([])
  }, [g, !!edit])
  useEffect(() => {
    setAnchor(null)
    setDrag(null)
  }, [tool])
  const addEdge = (a: number, b: number) => {
    if (g.edges.length >= 20) {
      report?.('A board can hold up to 20 edges.')
      setAnchor(null)
      return
    }
    edit?.({
      ...g,
      edges: [...g.edges, { a, b, c: g.kind === 'green' ? 'G' : color }],
    })
    setAnchor(null)
  }
  const addNode = (v: Vertex) => {
    edit?.({ ...g, nodes: [...g.nodes, v] })
  }
  const moveNode = (i: number, v: Vertex) =>
    edit?.({ ...g, nodes: g.nodes.map((n, j) => (j === i ? v : n)) })
  const selectNode = (i: number) => {
    if (tool === 'Delete')
      edit?.({
        ...g,
        nodes: g.nodes.filter((_, j) => i !== j),
        edges: g.edges
          .filter((e) => e.a !== i && e.b !== i)
          .map((e) => ({
            ...e,
            a: e.a - Number(e.a > i),
            b: e.b - Number(e.b > i),
          })),
      })
    else if (tool === 'Draw') {
      if (anchor !== null) addEdge(anchor, i)
      else setAnchor(i)
    }
  }
  const edgeAction = (i: number) => {
    if (!edit) {
      if (allowed.has('e' + i)) onCut('e' + i)
      return
    }
    if (tool === 'Delete')
      edit({ ...g, edges: g.edges.filter((_, j) => i !== j) })
    else if (g.kind === 'blue-red')
      edit({
        ...g,
        edges: g.edges.map((e, j) =>
          j === i ? { ...e, c: e.c === 'B' ? 'R' : 'B' } : e,
        ),
      })
  }
  const stresses =
    annotations && g.kind === 'green' ? greenAnalysis(g).stresses : []
  const signs = annotations && g.kind === 'blue-red' ? stalkSigns(g) : null
  const visibleNodes = new Set(g.edges.flatMap((e) => [e.a, e.b]))
  return (
    <svg
      ref={svg}
      className={'game-svg graph-svg' + (edit ? ' editable' : '')}
      viewBox="-10 0 660 300"
      aria-label={
        edit
          ? 'Graph editor. Use the board and nodes with arrow keys, Enter and Space.'
          : 'Hackenbush board'
      }
      tabIndex={edit ? 0 : undefined}
      onKeyDown={(ev) => {
        if (!edit || ev.target !== svg.current) return
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault()
          addNode(cursor)
        } else if (ev.key.startsWith('Arrow')) {
          ev.preventDefault()
          setShowCursor(true)
          setCursor({
            x: Math.min(
              632,
              Math.max(
                8,
                cursor.x +
                  (ev.key === 'ArrowRight'
                    ? 12
                    : ev.key === 'ArrowLeft'
                      ? -12
                      : 0),
              ),
            ),
            y: Math.min(
              ground,
              Math.max(
                10,
                cursor.y +
                  (ev.key === 'ArrowDown'
                    ? 12
                    : ev.key === 'ArrowUp'
                      ? -12
                      : 0),
              ),
            ),
          })
        } else if (ev.key === 'Escape') setAnchor(null)
      }}
      onPointerDown={(ev) => {
        if (edit && ev.target === svg.current && tool === 'Draw') {
          setAnchor(null)
          addNode(position(svg.current, ev.clientX, ev.clientY))
        }
      }}
      onPointerMove={(ev) => {
        if (edit && gesture.current && tool !== 'Delete')
          setDrag(position(svg.current!, ev.clientX, ev.clientY))
      }}
      onPointerCancel={() => {
        gesture.current = null
        setDrag(null)
      }}
      onPointerUp={(ev) => {
        if (!edit || !gesture.current) return
        const { node, point } = gesture.current
        gesture.current = null
        setDrag(null)
        const v = position(svg.current!, ev.clientX, ev.clientY)
        const moved = Math.hypot(point.x - v.x, point.y - v.y) > 7
        if (tool === 'Move' && moved) moveNode(node, v)
        else if (tool === 'Draw' && moved) {
          const dest = g.nodes.findIndex(
            (n) => Math.hypot(n.x - v.x, n.y - v.y) < 18,
          )
          if (dest >= 0) addEdge(node, dest)
          else
            report?.(
              'Finish the edge on a node. Click an empty spot to add a node first.',
            )
        } else selectNode(node)
      }}
    >
      <defs>
        <pattern id={uid} width="10" height="8" patternUnits="userSpaceOnUse">
          <path d="M0 8 8 0" stroke="var(--construction)" strokeWidth="1" />
        </pattern>
      </defs>
      <g pointerEvents="none">
        <rect
          x="7"
          y={ground}
          width="626"
          height="8"
          fill={'url(#' + uid + ')'}
        />
        <path d="M7 260h626" stroke="var(--ground)" strokeWidth="2" />
        <text x="632" y="287" textAnchor="end" className="ground-label">
          GROUND
        </text>
      </g>
      {fall.map((f, i) => (
        <path
          key={i}
          className="falling"
          d={f.d}
          stroke={colors[f.c]}
          strokeWidth="5"
          fill="none"
          pointerEvents="none"
        />
      ))}
      {g.edges.map((e, i) => {
        const { d, x, y } = shape(g, i),
          active = !!edit || allowed.has('e' + i),
          highlight = highlights.has('e' + i)
        const cutValue =
          annotations && g.kind === 'blue-red'
            ? printDyadic(blueValue(g, grounded(g, fullMask(g) & ~(1 << i))))
            : ''
        return (
          <g
            key={i}
            className={active ? 'svg-action' : ''}
            role={active ? 'button' : undefined}
            tabIndex={active ? 0 : undefined}
            aria-label={
              (edit ? 'Edit ' : 'Cut ') +
              e.c +
              ' edge ' +
              (i + 1) +
              (highlight ? ', suggested move' : '')
            }
            onClick={() => edgeAction(i)}
            onKeyDown={(ev) => {
              if (active && (ev.key === 'Enter' || ev.key === ' ')) {
                ev.preventDefault()
                edgeAction(i)
              }
            }}
          >
            <path d={d} stroke="transparent" fill="none" strokeWidth="22" />
            {highlight && <path className="winning-stroke" d={d} />}
            <path
              d={d}
              stroke={colors[e.c]}
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <text x={x + 9} y={y - 3} className="edge-label">
              {e.c}
              {annotations
                ? g.kind === 'green'
                  ? ' · ' + stresses[i]
                  : ' → ' + cutValue
                : ''}
              {highlight ? ' ✓' : ''}
            </text>
          </g>
        )
      })}
      {g.nodes.map((n, i) =>
        edit || visibleNodes.has(i) ? (
          <g
            key={i}
            className={edit ? 'svg-action' : ''}
            tabIndex={edit ? 0 : undefined}
            role={edit ? 'button' : undefined}
            aria-label={
              'Node ' + (i + 1) + (n.y === ground ? ', grounded' : '')
            }
            onPointerDown={(ev) => {
              if (!edit) return
              ev.stopPropagation()
              gesture.current = {
                node: i,
                point: position(svg.current!, ev.clientX, ev.clientY),
              }
              svg.current!.setPointerCapture(ev.pointerId)
            }}
            onKeyDown={(ev) => {
              if (!edit) return
              if (ev.key === 'Escape') setAnchor(null)
              if (ev.key === ' ' || ev.key === 'Enter') {
                ev.preventDefault()
                selectNode(i)
              }
              if (tool === 'Move' && ev.key.startsWith('Arrow')) {
                ev.preventDefault()
                moveNode(i, {
                  x: Math.min(
                    632,
                    Math.max(
                      8,
                      n.x +
                        (ev.key === 'ArrowRight'
                          ? 10
                          : ev.key === 'ArrowLeft'
                            ? -10
                            : 0),
                    ),
                  ),
                  y: Math.min(
                    ground,
                    Math.max(
                      10,
                      n.y +
                        (ev.key === 'ArrowDown'
                          ? 10
                          : ev.key === 'ArrowUp'
                            ? -10
                            : 0),
                    ),
                  ),
                })
              }
            }}
          >
            <circle
              cx={n.x}
              cy={n.y}
              r={edit ? 11 : 4.4}
              fill={edit ? 'var(--surface)' : 'var(--node)'}
              stroke={anchor === i ? 'var(--blue)' : 'var(--diagram-ink)'}
              strokeWidth={anchor === i ? 4 : 1.6}
            />
            {edit && (
              <text
                x={n.x}
                y={n.y + 4}
                textAnchor="middle"
                className="node-number"
              >
                {i + 1}
              </text>
            )}
          </g>
        ) : null,
      )}
      {drag && gesture.current && (
        <path
          d={`M${g.nodes[gesture.current.node].x} ${g.nodes[gesture.current.node].y}L${drag.x} ${drag.y}`}
          stroke="var(--blue)"
          strokeDasharray="5 4"
          pointerEvents="none"
        />
      )}
      {edit && showCursor && (
        <path
          d={`M${cursor.x - 7} ${cursor.y}h14m-7 -7v14`}
          stroke="var(--blue)"
          pointerEvents="none"
        />
      )}
      {signs && (
        <text x="16" y="25" className="board-note">
          Sign expansion {signs.replaceAll('B', '+').replaceAll('R', '−')}
        </text>
      )}
    </svg>
  )
}
