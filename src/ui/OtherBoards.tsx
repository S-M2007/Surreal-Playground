import { useState } from 'react'
import { pairing } from '../engine/silver'
import type { Nim, Silver } from '../engine/model'
const actionKey = (ev: React.KeyboardEvent, handle: () => void) => {
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault()
    handle()
  }
}
export function NimBoard({
  p,
  annotations,
  highlights,
  move,
  stalks,
}: {
  p: Nim
  annotations: boolean
  highlights: Set<string>
  move?: (id: string) => void
  stalks: boolean
}) {
  const max = Math.max(1, ...p.heaps),
    step = Math.min(22, 185 / max)
  return (
    <svg
      className="game-svg"
      viewBox="0 0 650 295"
      aria-label="Nim heaps. Choose the lowest counter you wish to remove."
    >
      {p.heaps.map((h, i) => {
        const x =
          325 +
          (i - (p.heaps.length - 1) / 2) * Math.min(122, 610 / p.heaps.length)
        return (
          <g key={i}>
            <path
              d={`M${x - 26} 229h52`}
              stroke="var(--ground)"
              strokeWidth="1.6"
            />
            {Array.from({ length: h }, (_, j) => {
              const id = 'h' + i + '-' + j,
                y = 220 - j * step,
                hi = highlights.has(id)
              return (
                <g
                  key={j}
                  role={move ? 'button' : undefined}
                  tabIndex={move ? 0 : undefined}
                  className={move ? 'svg-action' : ''}
                  aria-label={
                    'Reduce heap ' +
                    (i + 1) +
                    ' from ' +
                    h +
                    ' to ' +
                    j +
                    (hi ? ', suggested move' : '')
                  }
                  onClick={() => move?.(id)}
                  onKeyDown={(e) => actionKey(e, () => move?.(id))}
                >
                  <title>{'Leave ' + j + ' in heap ' + (i + 1)}</title>
                  <rect
                    x={x - 29}
                    y={y - step / 2}
                    width="58"
                    height={step}
                    fill="transparent"
                  />
                  {stalks ? (
                    <>
                      <line
                        x1={x}
                        y1={y + step / 2}
                        x2={x}
                        y2={y - step / 2}
                        stroke={hi ? 'var(--highlight)' : 'var(--green)'}
                        strokeWidth={hi ? 8 : 5}
                      />
                      <circle
                        cx={x}
                        cy={y - step / 2}
                        r="3.6"
                        fill="var(--node)"
                        stroke="var(--diagram-ink)"
                      />
                    </>
                  ) : (
                    <>
                      <rect
                        x={x - 22}
                        y={y - step * 0.38}
                        width="44"
                        height={step * 0.85}
                        rx={Math.min(6, step / 3)}
                        fill={hi ? 'var(--highlight)' : 'var(--gold-shadow)'}
                        stroke="var(--gold-outline)"
                      />
                      <ellipse
                        cx={x}
                        cy={y - step * 0.31}
                        rx="22"
                        ry={Math.min(5, step * 0.2)}
                        fill="var(--gold)"
                        stroke="var(--gold-outline)"
                      />
                    </>
                  )}
                  {hi && (
                    <text x={x + 24} y={y + 3} className="edge-label">
                      ✓
                    </text>
                  )}
                </g>
              )
            })}
            <text x={x} y="253" textAnchor="middle" className="board-note">
              Heap {i + 1}
            </text>
            <text x={x} y="276" textAnchor="middle" className="board-sub">
              {annotations ? h.toString(2) + '₂' : h}
            </text>
          </g>
        )
      })}
      {!p.heaps.length && (
        <text x="325" y="145" textAnchor="middle" className="board-note">
          No heaps on the board
        </text>
      )}
    </svg>
  )
}
export function SilverBoard({
  p,
  annotations,
  highlights,
  move,
  edit,
  mark = false,
  report,
}: {
  p: Silver
  annotations: boolean
  highlights: Set<string>
  move?: (id: string) => void
  edit?: (p: Silver) => void
  mark?: boolean
  report?: (s: string) => void
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const { full, gaps } = pairing(p),
    step = Math.min(60, 730 / p.length),
    left = (760 - step * p.length) / 2
  const x = (sq: number) => left + (sq + 0.5) * step
  function click(sq: number, shift = false) {
    if (edit) {
      if (!sq && p.rule !== 'pennies') {
        report?.(
          'Square 0 is the moneybag. Place starting coins on squares 1 and above.',
        )
        return
      }
      if ((shift || mark) && p.rule !== 'pennies') {
        edit({
          ...p,
          coins: p.coins.includes(sq)
            ? p.coins
            : [...p.coins, sq].sort((a, b) => a - b),
          dollar: sq,
        })
        return
      }
      edit({
        ...p,
        coins: p.coins.includes(sq)
          ? p.coins.filter((c) => c !== sq)
          : [...p.coins, sq].sort((a, b) => a - b),
        dollar: p.dollar === sq ? null : p.dollar,
      })
    } else if (move) {
      if (p.coins.includes(sq)) setSelected(sq === selected ? null : sq)
      else if (selected !== null) {
        move('c' + selected + '-' + sq)
        setSelected(null)
      } else report?.('Select a coin first, then choose a square to its left.')
    }
  }
  return (
    <svg
      viewBox="0 0 760 280"
      className="game-svg silver-svg"
      aria-label="Coin strip. Select a coin, then its destination."
    >
      {Array.from({ length: p.length }, (_, sq) => {
        const bag = sq === 0 && p.rule !== 'pennies',
          coin = p.coins.includes(sq),
          dollar = p.dollar === sq,
          ghost = bag && full && annotations
        const uncounted =
          annotations &&
          gaps.some((g) => !g.counted && g.left < sq && sq < g.right)
        const wins = [...highlights].some((id) =>
          selected !== null
            ? id === 'c' + selected + '-' + sq
            : id.startsWith('c' + sq + '-'),
        )
        const radius = step * (dollar ? 0.39 : 0.32),
          cx = x(sq),
          cy = 132
        return (
          <g
            key={sq}
            role={edit || move ? 'button' : undefined}
            tabIndex={edit || move ? 0 : undefined}
            className="svg-action"
            onClick={(e) => click(sq, e.shiftKey)}
            onKeyDown={(e) => actionKey(e, () => click(sq, e.shiftKey))}
            aria-label={
              'Square ' +
              sq +
              ', ' +
              (bag
                ? 'moneybag with ' + p.bag + ' coins'
                : dollar
                  ? 'Silver Dollar'
                  : coin
                    ? 'penny'
                    : 'empty') +
              (wins ? ', suggested' : '')
            }
          >
            <rect
              x={cx - step / 2}
              y={cy - step / 2}
              width={step}
              height={step}
              rx="2"
              fill={
                sq === selected
                  ? 'var(--selection)'
                  : bag
                    ? 'var(--mint)'
                    : uncounted
                      ? 'var(--border)'
                      : 'var(--strip)'
              }
              stroke={wins ? 'var(--highlight)' : 'var(--silver-outline)'}
              strokeWidth={wins ? 4 : 1.4}
            />
            {bag && (
              <text x={cx} y={cy + 5} textAnchor="middle" className="board-sub">
                Bag
              </text>
            )}
            {(coin || ghost) && (
              <g>
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill={
                    ghost
                      ? 'var(--surface)'
                      : dollar
                        ? 'var(--silver)'
                        : 'var(--copper)'
                  }
                  stroke="var(--silver-outline)"
                  strokeWidth="2"
                  strokeDasharray={ghost ? '4 3' : undefined}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius - 4}
                  stroke="var(--silver-outline)"
                  strokeDasharray="2 2"
                  fill="none"
                />
                <text
                  x={cx}
                  y={cy + 5}
                  textAnchor="middle"
                  fill={ghost ? 'var(--ink)' : 'var(--coin-ink)'}
                  fontWeight="bold"
                >
                  {ghost ? 'F' : dollar ? '$' : '1'}
                </text>
              </g>
            )}
            <text
              x={cx}
              y={cy + step / 2 + 20}
              textAnchor="middle"
              className="board-sub"
            >
              {sq}
              {wins ? ' ✓' : ''}
            </text>
            {bag && (
              <text
                x={cx}
                y={cy - step / 2 - 12}
                textAnchor="middle"
                className="board-sub"
              >
                {p.bag} in bag
              </text>
            )}
          </g>
        )
      })}
      {annotations &&
        gaps.map((g) => (
          <g key={g.right} className="gap" opacity={g.counted ? 1 : 0.66}>
            {g.counted && (
              <path
                d={`M${Math.max(left + 1, x(g.left))} 200v7H${x(g.right)}v-7`}
                fill="none"
                stroke="var(--violet)"
                strokeWidth="2"
              />
            )}
            <text
              x={(Math.max(left + 1, x(g.left)) + x(g.right)) / 2}
              y={g.counted ? 226 : 73}
              textAnchor="middle"
              className="board-sub"
            >
              {g.counted ? g.size + ' · ' + g.size.toString(2) + '₂' : g.size}
            </text>
          </g>
        ))}
      {annotations && full && (
        <text x="380" y="260" className="board-note" textAnchor="middle">
          Ghost coin · bag counts as full
        </text>
      )}
    </svg>
  )
}
