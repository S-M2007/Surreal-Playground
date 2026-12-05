import { useId } from 'react'
import type { Kind } from '../engine/model'
type IconName =
  | 'grid'
  | 'book'
  | 'screen'
  | 'sun'
  | 'moon'
  | 'down'
  | 'play'
  | 'build'
  | 'undo'
  | 'redo'
  | 'reset'
  | 'hint'
  | 'settings'
  | 'branch'
  | 'back'
const paths: Record<IconName, React.ReactNode> = {
  grid: (
    <>
      <rect x="3" y="3" width="6.5" height="6.5" rx="1" />
      <rect x="14.5" y="3" width="6.5" height="6.5" rx="1" />
      <rect x="3" y="14.5" width="6.5" height="6.5" rx="1" />
      <rect x="14.5" y="14.5" width="6.5" height="6.5" rx="1" />
    </>
  ),
  book: (
    <>
      <path d="M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1zM12 6v14" />
    </>
  ),
  screen: (
    <>
      <rect x="2.5" y="4" width="19" height="13" rx="2" />
      <path d="M12 17v3m-5 1h10" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
    </>
  ),
  moon: <path d="M20 15.5A8.8 8.8 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z" />,
  down: <path d="m6 9 6 6 6-6" />,
  play: <path d="m7 4 13 8-13 8z" />,
  build: <path d="m4 16 12-12 4 4L8 20l-5 1zM13 7l4 4" />,
  undo: <path d="M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12" />,
  redo: <path d="m16 4 5 5-5 5m4-5H10a6 6 0 0 0 0 12" />,
  reset: <path d="M3 10a9 9 0 1 1 1 8M3 3v7h7" />,
  hint: (
    <>
      <path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9zM9 20h6m-5 2h4" />
    </>
  ),
  settings: (
    <>
      <path d="M3 6h6m5 0h7M3 17h11m5 0h2" />
      <circle cx="11" cy="6" r="2.5" />
      <circle cx="16" cy="17" r="2.5" />
    </>
  ),
  branch: (
    <>
      <path d="m5 20 6-10 8 5M11 10l4-7" />
      <circle cx="5" cy="20" r="1.5" />
      <circle cx="11" cy="10" r="1.5" />
      <circle cx="19" cy="15" r="1.5" />
      <circle cx="15" cy="3" r="1.5" />
    </>
  ),
  back: <path d="m14 5-7 7 7 7" />,
}
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
export function Mark() {
  return (
    <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
      <rect width="40" height="40" rx="8" fill="var(--ink)" />
      <g stroke="var(--paper)" strokeWidth="2.5" fill="var(--lime)">
        <path d="m10 30 8-13 12 8M18 17l8-9" fill="none" />
        {[
          [10, 30],
          [18, 17],
          [30, 25],
          [26, 8],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.1" />
        ))}
      </g>
    </svg>
  )
}
type Point = [number, number]
type Segment = [number, number, string]
function Branches({
  points,
  lines,
  r = 3.8,
  width = 4.8,
}: {
  points: Point[]
  lines: Segment[]
  r?: number
  width?: number
}) {
  return (
    <g strokeLinecap="round">
      {lines.map(([a, b, c], i) => (
        <line
          key={i}
          x1={points[a][0]}
          y1={points[a][1]}
          x2={points[b][0]}
          y2={points[b][1]}
          stroke={'var(--' + c + ')'}
          strokeWidth={width}
        />
      ))}
      {points.map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill="var(--node)"
          stroke="var(--diagram-ink)"
          strokeWidth="1.7"
        />
      ))}
    </g>
  )
}
function Baseline({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g stroke="var(--diagram-ink)" strokeWidth="1.35">
      <path d={'M' + x + ' ' + y + 'h' + w} />
      {Array.from({ length: Math.floor(w / 9) }, (_, i) => (
        <path
          key={i}
          opacity=".52"
          d={'M' + (x + 4 + i * 9) + ' ' + (y + 1) + 'l-4 5'}
        />
      ))}
    </g>
  )
}
export function HeroArt() {
  const id = useId()
  return (
    <svg
      className="hero-art"
      viewBox="0 0 590 265"
      role="img"
      aria-label="A branching blue and red Hackenbush tree on a dotted construction grid"
    >
      <defs>
        <pattern id={id} width="17" height="17" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".95" fill="var(--grid-dot)" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="590" height="265" fill={'url(#' + id + ')'} />
      <g
        fill="none"
        stroke="var(--construction)"
        strokeWidth="1"
        strokeDasharray="4 5"
      >
        <path d="M65 215H530M210 24v208M345 14v215M63 121h423" />
        <circle cx="299" cy="131" r="91" />
        <path d="M140 77 416 208" />
      </g>
      <Baseline x={102} y={211} w={345} />
      <Branches
        r={5.4}
        width={6.6}
        points={[
          [259, 210],
          [271, 155],
          [218, 115],
          [174, 125],
          [152, 91],
          [219, 66],
          [271, 94],
          [330, 105],
          [356, 52],
          [329, 28],
          [398, 35],
          [378, 140],
          [421, 112],
          [442, 74],
          [455, 126],
        ]}
        lines={[
          [0, 1, 'blue'],
          [1, 2, 'blue'],
          [2, 3, 'red'],
          [3, 4, 'blue'],
          [2, 5, 'blue'],
          [5, 6, 'red'],
          [1, 7, 'red'],
          [7, 8, 'blue'],
          [8, 9, 'red'],
          [8, 10, 'blue'],
          [7, 11, 'blue'],
          [11, 12, 'red'],
          [12, 13, 'red'],
          [12, 14, 'blue'],
        ]}
      />
      <g className="art-note" fill="var(--ink-soft)">
        <text x="83" y="57" transform="rotate(-7 83 57)">
          Blue cuts
        </text>
        <text x="445" y="37" transform="rotate(5 445 37)">
          Red cuts
        </text>
      </g>
      <g
        fill="none"
        stroke="var(--ink-soft)"
        strokeWidth="1.3"
        strokeLinecap="round"
      >
        <path d="M137 61q16 4 23 32m-6-5 6 5 2-8M472 45q-1 20-31 44m3-7-3 7 8-1" />
      </g>
      <text x="365" y="237" className="ground-label">
        GROUND
      </text>
    </svg>
  )
}
function Counter({ x, y }: { x: number; y: number }) {
  return (
    <g stroke="var(--gold-outline)" strokeWidth="1.5">
      <path
        d={`M${x - 17} ${y}v5a17 6 0 0 0 34 0v-5`}
        fill="var(--gold-shadow)"
      />
      <ellipse cx={x} cy={y} rx="17" ry="6" fill="var(--gold)" />
      <path
        d={`M${x - 10} ${y - 1}q8 -3 16 -1`}
        fill="none"
        stroke="var(--gold-glint)"
      />
    </g>
  )
}
export function CardArt({ kind }: { kind: Kind }) {
  return (
    <svg className="card-art" viewBox="0 0 270 150" aria-hidden="true">
      {kind === 'blue-red' && (
        <>
          <Baseline x={45} y={126} w={182} />
          <Branches
            points={[
              [126, 125],
              [126, 91],
              [96, 66],
              [75, 76],
              [96, 39],
              [151, 64],
              [151, 36],
              [181, 49],
            ]}
            lines={[
              [0, 1, 'blue'],
              [1, 2, 'red'],
              [2, 3, 'blue'],
              [2, 4, 'blue'],
              [1, 5, 'blue'],
              [5, 6, 'red'],
              [5, 7, 'red'],
            ]}
          />
        </>
      )}
      {kind === 'green' && (
        <>
          <Baseline x={39} y={126} w={192} />
          <Branches
            points={[
              [67, 125],
              [77, 85],
              [107, 61],
              [138, 84],
              [147, 125],
              [106, 34],
              [172, 70],
              [190, 42],
              [205, 79],
            ]}
            lines={[
              [0, 1, 'green'],
              [1, 2, 'green'],
              [2, 3, 'green'],
              [3, 4, 'green'],
              [2, 5, 'green'],
              [3, 6, 'green'],
              [6, 7, 'green'],
              [6, 8, 'green'],
            ]}
          />
        </>
      )}
      {kind === 'nim' && (
        <>
          {[2, 4, 6].map((h, i) => (
            <g key={h}>
              {Array.from({ length: h }, (_, j) => (
                <Counter key={j} x={78 + i * 56} y={112 - j * 10} />
              ))}
            </g>
          ))}
        </>
      )}
      {kind === 'silver' && (
        <g transform="translate(0 8)">
          <g
            fill="var(--strip)"
            stroke="var(--silver-outline)"
            strokeWidth="1.45"
          >
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x={22 + i * 32} y="68" width="32" height="32" />
            ))}
          </g>
          {[1, 3, 5].map((i) => (
            <g key={i} transform={'translate(' + (38 + i * 32) + ' 69)'}>
              <circle
                r={i === 3 ? 22 : 17}
                cy="-1"
                fill={i === 3 ? 'var(--silver-shadow)' : 'var(--copper-shadow)'}
                stroke="var(--silver-outline)"
                strokeWidth="1.6"
              />
              <circle
                cy="-4"
                r={i === 3 ? 21 : 16}
                fill={i === 3 ? 'var(--silver)' : 'var(--copper)'}
                stroke="var(--silver-outline)"
                strokeWidth="1.6"
              />
              <circle
                cy="-4"
                r={i === 3 ? 16 : 12}
                fill="none"
                stroke="var(--silver-outline)"
                strokeDasharray="2 2"
              />
              <text
                y={i === 3 ? 3 : 1}
                textAnchor="middle"
                fontFamily="Georgia"
                fontWeight="bold"
                fontSize={i === 3 ? 23 : 15}
                fill="var(--coin-ink)"
              >
                {i === 3 ? '$' : '1'}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  )
}
