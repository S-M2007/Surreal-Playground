import { useState } from 'react'
import type { Graph, Kind, Position, Silver, Color } from '../engine/model'
import { emptyGraph } from '../engine/model'
import { addArch, addStalk, presets } from '../engine/presets'
import { exportPosition, importPosition, validate } from '../engine/positions'
import { legalMoves, moveWins, valueText } from '../engine/game'
import { GraphBoard, type GraphTool } from './GraphBoard'
import { NimBoard, SilverBoard } from './OtherBoards'
import { Icon } from './Art'
import { PresetOptions } from './PresetOptions'
import { MathDetails, type Teaching } from './Teaching'
export type Saved = { name: string; position: Position }
export function readSaved(kind: Kind): Saved[] {
  try {
    const data: unknown = JSON.parse(
      localStorage.getItem('surreal.positions.' + kind) ?? '[]',
    )
    return Array.isArray(data)
      ? data.filter(
          (s) => s && typeof s.name === 'string' && !validate(s.position, kind),
        )
      : []
  } catch {
    return []
  }
}
export function Builder({
  kind,
  initial,
  flags,
  saved,
  store,
  onPlay,
}: {
  kind: Kind
  initial: Position
  flags: Teaching
  saved: Saved[]
  store: (s: Saved[]) => boolean
  onPlay: (p: Position, name: string) => void
}) {
  const [past, setPast] = useState<Position[]>([]),
    [p, setP] = useState(initial),
    [future, setFuture] = useState<Position[]>([])
  const [name, setName] = useState(''),
    [json, setJson] = useState(''),
    [msg, report] = useState('')
  const [tool, setTool] = useState<GraphTool>('Draw'),
    [color, setColor] = useState<Color>('B'),
    [shortcut, setShortcut] = useState(kind === 'green' ? '3' : 'BRR'),
    [mark, setMark] = useState(false)
  const issue = validate(p, kind)
  const currentPreset = presets[kind].find((preset) => preset.position === p)
  function change(next: Position) {
    setPast((a) => [...a, p])
    setP(next)
    setFuture([])
    report('')
  }
  function undo() {
    if (!past.length) return
    setP(past[past.length - 1])
    setPast(past.slice(0, -1))
    setFuture([p, ...future])
    report('')
  }
  function redo() {
    if (!future.length) return
    setP(future[0])
    setPast([...past, p])
    setFuture(future.slice(1))
    report('')
  }
  function clear() {
    if (p.kind === 'nim') change({ kind: 'nim', heaps: [] })
    else if (p.kind === 'silver')
      change({ ...p, coins: [], dollar: null, bag: 0 })
    else change(emptyGraph(p.kind))
  }
  function append(g: Graph, arch = false) {
    const s = shortcut.trim().toUpperCase()
    if (
      g.kind === 'green' &&
      (!/^\d+$/.test(s) || Number(s) < 1 || Number(s) > 20)
    ) {
      report('Choose a height or arch length from 1 to 20.')
      return
    }
    if (g.kind === 'blue-red' && !/^[BR]+$/.test(s)) {
      report('Enter one or more B or R letters, starting at the ground.')
      return
    }
    const length = g.kind === 'green' ? Number(s) : s.length
    if (g.edges.length + length > 20) {
      report('This addition would exceed the 20-edge limit.')
      return
    }
    const spots = [320, 147, 490, 230, 410, 79, 560]
    const x = spots.reduce((best, candidate) => {
      const distance = (at: number) =>
        Math.min(...g.nodes.map((n) => Math.abs(n.x - at)), 650)
      return distance(candidate) > distance(best) ? candidate : best
    }, spots[0])
    change(
      arch
        ? addArch(g, length, x)
        : addStalk(g, g.kind === 'green' ? 'G'.repeat(length) : s, x),
    )
  }
  function save() {
    if (issue) {
      report(issue)
      return
    }
    if (!name.trim()) {
      report('Give this position a name before saving.')
      return
    }
    const clean = name.trim(),
      entry = { name: clean, position: p }
    const next = saved.some((s) => s.name === clean)
      ? saved.map((s) => (s.name === clean ? entry : s))
      : [...saved, entry]
    if (store(next)) {
      setName(clean)
      report('Saved “' + clean + '” on this device.')
    } else
      report('Storage is unavailable. Export the JSON to keep your position.')
  }
  const hi = new Set(
    !issue && flags.winning
      ? legalMoves(p, 0)
          .filter((m) => moveWins(m, 0))
          .map((m) => m.id)
      : [],
  )
  return (
    <div className="studio-main">
      <section className="panel board-panel">
        <div className="board-bar">
          <div>
            {currentPreset && (
              <span className="overline">
                {currentPreset.name} · {currentPreset.difficulty}
              </span>
            )}
            <h2>
              <Icon name="build" /> Position builder
            </h2>
          </div>
          <select
            aria-label="Start from a preset or saved position"
            value=""
            onChange={(e) => {
              const [type, i] = e.target.value.split('-')
              const s = type === 's' ? saved[+i] : presets[kind][+i]
              if (s) {
                change(s.position)
                setName(type === 's' ? s.name : '')
              }
            }}
          >
            <option value="">Start from a preset</option>
            <PresetOptions kind={kind} />
            <optgroup label="Your positions">
              {saved.map((s, i) => (
                <option key={i} value={'s-' + i}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        {(p.kind === 'green' || p.kind === 'blue-red') && (
          <>
            <div className="editor-tools">
              <div className="segment">
                {(['Draw', 'Move', 'Delete'] as const).map((t) => (
                  <button
                    key={t}
                    aria-pressed={tool === t}
                    onClick={() => setTool(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {p.kind === 'blue-red' && (
                <label>
                  Edge color{' '}
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value as Color)}
                  >
                    <option value="B">Blue</option>
                    <option value="R">Red</option>
                  </select>
                </label>
              )}
            </div>
            <div className="board-grid">
              <GraphBoard
                g={p}
                annotations={flags.annotations && !issue}
                highlights={hi}
                allowed={new Set()}
                onCut={() => {}}
                edit={change}
                report={report}
                tool={tool}
                color={color}
              />
            </div>
            <p className="board-instruction">
              {tool === 'Draw'
                ? 'Click empty space to add a node. Drag between nodes or select two to connect them.'
                : tool === 'Move'
                  ? 'Drag a node, or focus it and use the arrow keys.'
                  : 'Select a node or an edge to remove it.'}
              {tool === 'Draw' && p.kind === 'blue-red'
                ? ' Click an edge to switch its color.'
                : ''}
            </p>
            <div className="editor-tools">
              <label>
                {p.kind === 'green' ? 'Number of edges' : 'Ground-up colors'}{' '}
                <input
                  className="short-input"
                  value={shortcut}
                  onChange={(e) => setShortcut(e.target.value)}
                />
              </label>
              <button onClick={() => append(p)}>Add stalk</button>
              {p.kind === 'green' && (
                <button onClick={() => append(p, true)}>Add arch</button>
              )}
            </div>
            <details className="keyboard-help">
              <summary>Keyboard editing</summary>
              <p>
                Tab to the board, move the crosshair with arrow keys, then press
                Enter to add a node. Tab to two nodes and press Enter on each to
                connect them. Select a node twice for a loop. In Move mode use
                the arrow keys on a focused node. Activate an edge to change its
                color or delete it in Delete mode.
              </p>
            </details>
          </>
        )}
        {p.kind === 'nim' && (
          <>
            <div className="board-grid">
              <NimBoard
                p={p}
                annotations={flags.annotations}
                highlights={hi}
                stalks={false}
              />
            </div>
            <div className="heap-list">
              {p.heaps.map((h, i) => {
                const size = (n: number) => {
                  if (!Number.isInteger(n) || n < 0 || n > 31) {
                    report('Heap sizes are whole numbers from 0 to 31.')
                    return
                  }
                  change({
                    ...p,
                    heaps: p.heaps.map((v, j) => (j === i ? n : v)),
                  })
                }
                return (
                  <div className="heap-row" key={i}>
                    <label htmlFor={'heap-' + i}>Heap {i + 1}</label>
                    <button
                      aria-label={'Decrease heap ' + (i + 1)}
                      disabled={h === 0}
                      onClick={() => size(h - 1)}
                    >
                      −
                    </button>
                    <input
                      id={'heap-' + i}
                      type="number"
                      min="0"
                      max="31"
                      value={h}
                      onChange={(e) => size(Number(e.target.value))}
                    />
                    <button
                      aria-label={'Increase heap ' + (i + 1)}
                      disabled={h === 31}
                      onClick={() => size(h + 1)}
                    >
                      +
                    </button>
                    <button
                      onClick={() =>
                        change({
                          ...p,
                          heaps: p.heaps.filter((_, j) => i !== j),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                )
              })}
              <button
                disabled={p.heaps.length >= 8}
                onClick={() => change({ ...p, heaps: [...p.heaps, 1] })}
              >
                Add heap
              </button>
              {p.take !== undefined && (
                <div className="heap-row">
                  Take 1 or 2 · {p.take}
                  <button
                    onClick={() => {
                      const { take: _, ...next } = p
                      change(next)
                    }}
                  >
                    Remove pile
                  </button>
                </div>
              )}
            </div>
          </>
        )}
        {p.kind === 'silver' && (
          <>
            <div className="editor-tools">
              <label>
                Variant{' '}
                <select
                  value={p.rule === 'pennies' ? 'A' : 'B'}
                  onChange={(e) => {
                    const withDollar = e.target.value === 'B',
                      coins = withDollar
                        ? p.coins.filter((n) => n > 0)
                        : p.coins
                    change({
                      ...p,
                      coins,
                      rule: withDollar ? 'standard' : 'pennies',
                      dollar: null,
                      bag: 0,
                    })
                    setMark(false)
                  }}
                >
                  <option value="A">A · Pennies only</option>
                  <option value="B">B · With Dollar</option>
                </select>
              </label>
              {p.rule !== 'pennies' && (
                <label>
                  Bag rule{' '}
                  <select
                    value={p.rule}
                    onChange={(e) =>
                      change({ ...p, rule: e.target.value as Silver['rule'] })
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="pocket">Pocket</option>
                  </select>
                </label>
              )}
              <label>
                Strip length{' '}
                <select
                  value={p.length}
                  onChange={(e) => {
                    const n = Number(e.target.value)
                    if (p.coins.some((c) => c >= n))
                      report(
                        'Remove coins beyond the new end of the strip first.',
                      )
                    else change({ ...p, length: n })
                  }}
                >
                  {Array.from({ length: 13 }, (_, i) => (
                    <option key={i + 8}>{i + 8}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="board-grid strip-scroll">
              <SilverBoard
                p={p}
                annotations={flags.annotations}
                highlights={hi}
                edit={change}
                mark={mark}
                report={report}
              />
            </div>
            <div className="editor-tools">
              <span>Click a square to add or remove a penny.</span>
              {p.rule !== 'pennies' && (
                <button aria-pressed={mark} onClick={() => setMark(!mark)}>
                  Make Dollar
                </button>
              )}
            </div>
          </>
        )}
        {flags.value && (
          <div className="value-line">
            Position value{' '}
            <strong>{issue ? 'Incomplete' : valueText(p)}</strong>
          </div>
        )}
        {issue && (
          <p className="notice" role="status">
            {issue}
          </p>
        )}
        <div className="board-actions">
          <button disabled={!past.length} onClick={undo}>
            <Icon name="undo" />
            Undo
          </button>
          <button disabled={!future.length} onClick={redo}>
            <Icon name="redo" />
            Redo
          </button>
          <button onClick={clear}>Clear</button>
          <button
            className="primary push"
            disabled={!!issue}
            onClick={() => onPlay(p, name.trim() || 'Custom position')}
          >
            <Icon name="play" />
            Play this position
          </button>
        </div>
      </section>
      {msg && (
        <p className="notice" role="status">
          {msg}
        </p>
      )}
      {!issue && <MathDetails p={p} flags={flags} />}
      <section className="panel padded">
        <h2>Save and share</h2>
        <div className="editor-tools">
          <label>
            Position name{' '}
            <input
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name your position"
            />
          </label>
          <button onClick={save}>Save</button>
          <button
            disabled={!saved.some((s) => s.name === name.trim())}
            onClick={() => {
              if (store(saved.filter((s) => s.name !== name.trim()))) {
                setName('')
                report('Saved position deleted.')
              } else report('Storage is unavailable.')
            }}
          >
            Delete
          </button>
        </div>
        <label className="block-label">
          Position JSON
          <textarea
            value={json}
            onChange={(e) => setJson(e.target.value)}
            placeholder="Paste an exported position here"
            rows={2}
          />
        </label>
        <div className="button-row">
          <button
            disabled={!!issue}
            onClick={async () => {
              const text = exportPosition(p)
              setJson(text)
              try {
                await navigator.clipboard.writeText(text)
                report('Position JSON copied.')
              } catch {
                report('Select the exported JSON above to copy it.')
              }
            }}
          >
            Export JSON
          </button>
          <button
            onClick={() => {
              try {
                change(importPosition(json, kind))
                setName('')
                report('Position imported.')
              } catch (e) {
                report((e as Error).message)
              }
            }}
          >
            Import JSON
          </button>
        </div>
      </section>
    </div>
  )
}
