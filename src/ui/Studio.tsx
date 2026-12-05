import { useEffect, useMemo, useRef, useState } from 'react'
import {
  chooseMove,
  legalMoves,
  moveWins,
  nextWins,
  other,
  valueText,
  type Difficulty,
} from '../engine/game'
import { presets, randomPosition } from '../engine/presets'
import { nimMoves, nimValue, takeTable } from '../engine/nim'
import type { Kind, Move, Nim, Position, Side, Silver } from '../engine/model'
import { Builder, readSaved, type Saved } from './Builder'
import { PresetOptions } from './PresetOptions'
import { catalog } from './catalog'
import { GraphBoard } from './GraphBoard'
import { NimBoard, SilverBoard } from './OtherBoards'
import { Icon } from './Art'
import { MathDetails, TeachingPanel, initialTeaching } from './Teaching'
type Frame = { p: Position; side: Side; move?: Move; winner?: Side }
function reason(p: Position, m: Move, side: Side) {
  if (m.terminal === 'win')
    return 'Pocketing the leftmost Dollar wins immediately.'
  if (!moveWins(m, side))
    return (
      'No winning move here: any move loses against perfect play. ' +
      m.label +
      '. ' +
      (p.kind === 'blue-red'
        ? 'This keeps the best remaining value for your color.'
        : m.terminal === 'lose'
          ? 'This is the only legal move.'
          : 'This gives your opponent the smallest proportion of winning replies.')
    )
  if (p.kind === 'blue-red')
    return (
      m.label +
      '. The remaining value is ' +
      valueText(m.next) +
      ', so ' +
      (side ? 'Red' : 'Blue') +
      ' can win with the opponent to move.'
    )
  if (p.kind === 'nim') {
    const x = nimValue(p)
    return (
      m.label +
      '. The highest set bit of the XOR has place value ' +
      2 ** (x.toString(2).length - 1) +
      '. This move balances it and every lower column, leaving XOR 0.'
    )
  }
  return (
    m.label +
    '. ' +
    (p.kind === 'green'
      ? 'The remaining ground stresses XOR to zero.'
      : 'The remaining paired gaps XOR to zero.') +
    ' Perfect replies can return to zero after each opposing move.'
  )
}
function TakeDemo({ onAdd }: { onAdd: (n: number) => void }) {
  const [n, setN] = useState(4)
  const row = takeTable(n)
  const pile: Nim = { kind: 'nim', heaps: [], take: n }
  return (
    <section className="panel padded">
      <h2>Take 1 or 2</h2>
      <p>
        Only one or two counters may leave this pile per turn. Its Nim value is
        the smallest whole number missing from the available replies.
      </p>
      <div className="take-demo-setup">
        <NimBoard
          p={pile}
          stalks={false}
          annotations={false}
          highlights={new Set()}
          move={(id) => {
            const next = nimMoves(pile).find((m) => m.id === id)?.next
            if (next?.kind === 'nim' && next.take !== undefined) setN(next.take)
          }}
        />
        <label>
          Pile size{' '}
          <input
            className="short-input"
            type="number"
            min="0"
            max="31"
            value={n}
            onChange={(e) =>
              setN(
                Math.min(31, Math.max(0, Math.trunc(Number(e.target.value)))),
              )
            }
          />
        </label>
      </div>
      <div className="table-scroll">
        <table className="mex">
          <caption>Mex as the pile grows</caption>
          <tbody>
            <tr>
              <th>Size</th>
              {row.map((_, i) => (
                <td key={i}>{i}</td>
              ))}
            </tr>
            <tr>
              <th>Mex</th>
              {row.map((v, i) => (
                <td key={i}>{v}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <button onClick={() => onAdd(n)}>Play with this pile</button>
    </section>
  )
}
function Verify({ p }: { p: Silver }) {
  const [status, setStatus] = useState(''),
    worker = useRef<Worker | null>(null)
  useEffect(() => {
    setStatus('')
    return () => worker.current?.terminate()
  }, [p])
  function check() {
    worker.current?.terminate()
    const w = new Worker(new URL('./verify.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.current = w
    setStatus('Checking all legal replies…')
    w.onmessage = (e) => {
      setStatus(
        e.data === nextWins(p, 0)
          ? 'Verified by exact search. The player to move ' +
              (e.data ? 'can win.' : 'loses against perfect play.')
          : 'The formula and search disagree.',
      )
      w.terminate()
    }
    w.onerror = () => {
      setStatus('Verification could not finish. Try again.')
      w.terminate()
    }
    w.postMessage(p)
  }
  return (
    <div className="verify">
      <button onClick={check}>Verify this position</button>
      <span role="status">{status}</span>
    </div>
  )
}
export function Studio({ kind }: { kind: Kind }) {
  const entry = presets[kind][0],
    info = catalog[kind]
  const [tab, setTab] = useState<'play' | 'build'>('play'),
    [builtFrom, setBuiltFrom] = useState<Position | null>(null)
  const [flags, setFlags] = useState(initialTeaching),
    [saved, setSaved] = useState(() => readSaved(kind))
  const [frames, setFrames] = useState<Frame[]>([
      { p: entry.position, side: 0 },
    ]),
    [title, setTitle] = useState(entry.name)
  const [first, setFirst] = useState<Side>(0),
    [human, setHuman] = useState<Side>(0),
    [mode, setMode] = useState('cpu'),
    [level, setLevel] = useState<Difficulty>('Perfect')
  const [hint, setHint] = useState(''),
    [msg, setMsg] = useState(''),
    [stalks, setStalks] = useState(false),
    [choice, setChoice] = useState('')
  const frame = frames[frames.length - 1],
    { p, side } = frame
  const openingPreset = presets[kind].find(
    (preset) => preset.position === frames[0].p,
  )
  const moves = useMemo(
    () => (frame.winner === undefined ? legalMoves(p, side) : []),
    [frame, p, side],
  )
  const winner = frame.winner ?? (!moves.length ? other(side) : undefined)
  const cpu = mode === 'cpu' && side !== human && winner === undefined
  const sideName = (s: Side) =>
    kind === 'blue-red' ? (s ? 'Red' : 'Blue') : 'Player ' + (s + 1)
  const actor = (s: Side) =>
    sideName(s) + (mode === 'cpu' ? (s === human ? ' (you)' : ' (CPU)') : '')
  const highlights = useMemo(
    () =>
      new Set([
        ...(hint ? [hint] : []),
        ...(flags.winning
          ? moves.filter((m) => moveWins(m, side)).map((m) => m.id)
          : []),
      ]),
    [moves, side, flags.winning, hint],
  )
  function reset(next = frames[0].p, name = title, start = first) {
    setFrames([{ p: next, side: start }])
    setTitle(name)
    setHint('')
    setMsg('')
    setChoice('')
  }
  function play(m: Move) {
    const next: Frame = {
      p: m.next,
      move: m,
      side: other(side),
      winner: m.terminal
        ? m.terminal === 'win'
          ? side
          : other(side)
        : undefined,
    }
    setFrames((prev) =>
      prev[prev.length - 1] === frame ? [...prev, next] : prev,
    )
    setHint('')
    setMsg('')
    setChoice('')
  }
  useEffect(() => {
    if (tab !== 'play' || !cpu) return
    const timer = setTimeout(() => {
      const m = chooseMove(p, side, level)
      if (m) play(m)
    }, 500)
    return () => clearTimeout(timer)
  }, [tab, cpu, frame, level, human, mode])
  function requestMove(id: string) {
    if (cpu || winner !== undefined) return
    const m = moves.find((m) => m.id === id)
    if (m) play(m)
    else
      setMsg(
        'Choose an empty square to the left. A coin may not jump another coin.',
      )
  }
  function undo() {
    let i = frames.length - 2
    if (mode === 'cpu') while (i > 0 && frames[i].side !== human) i--
    setFrames(frames.slice(0, i + 1))
    setHint('')
    setMsg('')
    setChoice('')
  }
  function loadSaved(next: Saved[]) {
    try {
      localStorage.setItem('surreal.positions.' + kind, JSON.stringify(next))
      setSaved(next)
      return true
    } catch {
      return false
    }
  }
  const controls = winner === undefined && !cpu
  return (
    <main className="container studio">
      <a href="#/" className="back-link">
        <Icon name="back" size={14} /> Game library
      </a>
      <div className="game-heading">
        <div>
          <div className="eyebrow">
            <span className={'type-dot ' + kind} />
            {info.family} game
          </div>
          <h1>{info.name}</h1>
          <p>{info.rules}</p>
        </div>
      </div>
      <div className="tabs" role="group" aria-label="Game mode">
        <button aria-pressed={tab === 'play'} onClick={() => setTab('play')}>
          <Icon name="play" />
          Play
        </button>
        <button
          aria-pressed={tab === 'build'}
          onClick={() => {
            if (!builtFrom) {
              const opening = frame.winner !== undefined ? frames[0].p : p
              setBuiltFrom(
                opening.kind === 'silver' && opening.bag > 0
                  ? { ...opening, bag: 0 }
                  : opening,
              )
            }
            setTab('build')
          }}
        >
          <Icon name="build" />
          Build
        </button>
      </div>
      <div className="studio-layout">
        <div>
          {tab === 'play' && (
            <div className="studio-main">
              <section className="panel board-panel">
                <div className="board-bar">
                  <div>
                    <span className="overline">
                      {openingPreset
                        ? 'Preset · ' + openingPreset.difficulty
                        : 'Position'}
                    </span>
                    <h2>{title}</h2>
                  </div>
                  <select
                    aria-label="Choose position"
                    value=""
                    onChange={(e) => {
                      if (e.target.value === 'random') {
                        reset(randomPosition(kind), 'Random position')
                        return
                      }
                      const [type, n] = e.target.value.split('-'),
                        s = type === 'p' ? presets[kind][+n] : saved[+n]
                      if (s) reset(s.position, s.name)
                    }}
                  >
                    <option value="">Choose position</option>
                    <PresetOptions kind={kind} />
                    <option value="random">Random</option>
                    <optgroup label="Your positions">
                      {saved.map((s, i) => (
                        <option key={s.name} value={'s-' + i}>
                          {s.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
                {p.kind === 'nim' && (
                  <div className="view-row">
                    <span>Board view</span>
                    <div className="segment">
                      {['Counters', 'Stalks'].map((v, i) => (
                        <button
                          key={v}
                          aria-pressed={stalks === !!i}
                          onClick={() => setStalks(!!i)}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div
                  className={
                    'board-grid ' + (p.kind === 'silver' ? 'strip-scroll' : '')
                  }
                >
                  {(p.kind === 'green' || p.kind === 'blue-red') && (
                    <GraphBoard
                      g={p}
                      annotations={flags.annotations}
                      highlights={highlights}
                      allowed={new Set(controls ? moves.map((m) => m.id) : [])}
                      onCut={requestMove}
                    />
                  )}
                  {p.kind === 'nim' && (
                    <NimBoard
                      p={p}
                      annotations={flags.annotations}
                      highlights={highlights}
                      move={controls ? requestMove : undefined}
                      stalks={stalks}
                    />
                  )}
                  {p.kind === 'silver' && (
                    <SilverBoard
                      key={frames.length + '-' + title + '-' + p.rule}
                      p={p}
                      annotations={flags.annotations}
                      highlights={highlights}
                      move={controls ? requestMove : undefined}
                      report={setMsg}
                    />
                  )}
                </div>
                <div className="turn-line" aria-live="polite">
                  <strong>
                    <span className="live-dot" />
                    {winner !== undefined
                      ? actor(winner) + ' wins'
                      : cpu
                        ? actor(side) + ' is thinking…'
                        : actor(side) + ' to move'}
                  </strong>
                  {flags.value && (
                    <span className="value-chip">
                      {frame.move?.terminal
                        ? 'Game ended'
                        : 'Value ' + valueText(p)}
                    </span>
                  )}
                </div>
                <p className="board-instruction">
                  {frame.move?.terminal
                    ? frame.move.terminal === 'win'
                      ? 'Pocket rule · The player who bagged the Dollar wins.'
                      : 'Standard rule · The player who bagged the Dollar loses.'
                    : winner !== undefined
                      ? 'The player to move has no legal move.'
                      : p.kind === 'nim'
                        ? 'Select a counter to remove it and everything above it.' +
                          (p.take !== undefined
                            ? ' On the Take 1 or 2 pile, select the top chip for one or the chip below it for two.'
                            : '')
                        : p.kind === 'silver'
                          ? 'Select a coin, then an empty square to its left.'
                          : p.kind === 'green'
                            ? 'Select any green edge to cut it.'
                            : 'Select an edge labeled ' +
                              (side ? 'R (red)' : 'B (blue)') +
                              ' to cut it.'}
                </p>
                <div className="board-actions">
                  <button
                    disabled={!controls}
                    onClick={() => {
                      const m = chooseMove(p, side)
                      if (m) {
                        setHint(m.id)
                        setMsg(reason(p, m, side))
                      }
                    }}
                  >
                    <Icon name="hint" />
                    Hint
                  </button>
                  <button
                    disabled={
                      frames.length === 1 ||
                      (frames.length === 2 && mode === 'cpu' && first !== human)
                    }
                    onClick={undo}
                  >
                    <Icon name="undo" />
                    Undo
                  </button>
                  <button onClick={() => reset()}>
                    <Icon name="reset" />
                    {winner !== undefined ? 'Replay this position' : 'Restart'}
                  </button>
                </div>
                {msg && (
                  <p className="notice" role="status">
                    {msg}
                  </p>
                )}
                {controls && (
                  <details className="move-menu">
                    <summary>Choose a move by name</summary>
                    <div className="editor-tools">
                      <select
                        value={choice}
                        aria-label="Legal moves"
                        onChange={(e) => setChoice(e.target.value)}
                      >
                        <option value="">Select a move</option>
                        {moves.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                            {highlights.has(m.id) ? ' ✓' : ''}
                          </option>
                        ))}
                      </select>
                      <button
                        disabled={!choice}
                        onClick={() => requestMove(choice)}
                      >
                        Make move
                      </button>
                    </div>
                  </details>
                )}
              </section>
              {!frame.move?.terminal && <MathDetails p={p} flags={flags} />}
              <section className="panel padded history">
                <h2>
                  Move history <span>{frames.length - 1}</span>
                </h2>
                {frames.length === 1 ? (
                  <p>Moves will appear here as you play.</p>
                ) : (
                  <ol>
                    {frames.slice(1).map((f, i) => (
                      <li key={i}>
                        <strong>{actor(other(f.side))}</strong> ·{' '}
                        {f.move?.label}
                      </li>
                    ))}
                  </ol>
                )}
              </section>
              {p.kind === 'nim' && (
                <TakeDemo
                  onAdd={(take) => reset({ ...p, take }, 'Nim + Take 1 or 2')}
                />
              )}
              {p.kind === 'silver' && !frame.move?.terminal && <Verify p={p} />}
            </div>
          )}
          {builtFrom && (
            <div hidden={tab !== 'build'}>
              <Builder
                kind={kind}
                initial={builtFrom}
                flags={flags}
                saved={saved}
                store={loadSaved}
                onPlay={(next, name) => {
                  reset(next, name)
                  setTab('play')
                }}
              />
            </div>
          )}
        </div>
        <aside>
          <TeachingPanel flags={flags} set={setFlags} />
          {tab === 'play' && (
            <section className="panel padded settings">
              <h2>
                <Icon name="settings" /> Match settings
              </h2>
              <label>
                Opponent{' '}
                <select
                  value={mode}
                  onChange={(e) => {
                    setMode(e.target.value)
                    setMsg('')
                    setHint('')
                  }}
                >
                  <option value="cpu">vs CPU</option>
                  <option value="local">2 players (local)</option>
                </select>
              </label>
              {mode === 'cpu' && (
                <>
                  <label>
                    Difficulty{' '}
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value as Difficulty)}
                    >
                      {['Perfect', 'Medium', 'Easy'].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {kind === 'blue-red' ? 'Your color' : 'Your seat'}{' '}
                    <select
                      value={human}
                      onChange={(e) => {
                        setHuman(+e.target.value as Side)
                        setMsg('')
                        setHint('')
                      }}
                    >
                      {[0, 1].map((n) => (
                        <option key={n} value={n}>
                          {sideName(n as Side)}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <label>
                First to move{' '}
                <select
                  value={first}
                  onChange={(e) => {
                    const s = +e.target.value as Side
                    setFirst(s)
                    reset(frames[0].p, title, s)
                  }}
                >
                  {[0, 1].map((n) => (
                    <option key={n} value={n}>
                      {sideName(n as Side)}
                    </option>
                  ))}
                </select>
              </label>
              {p.kind === 'silver' && p.rule !== 'pennies' && (
                <label>
                  Moneybag rule{' '}
                  <select
                    value={p.rule}
                    onChange={(e) =>
                      reset(
                        {
                          ...(frames[0].p as Silver),
                          rule: e.target.value as Silver['rule'],
                        },
                        title,
                      )
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="pocket">Pocket</option>
                  </select>
                </label>
              )}
            </section>
          )}
          {kind === 'blue-red' && (
            <details className="panel learn">
              <summary>Learn · Beyond finite stalks</summary>
              <svg
                viewBox="0 0 220 110"
                aria-label="One blue edge below an endless stack of red edges"
              >
                <path d="M55 98h110" stroke="var(--ground)" />
                <path d="M110 98V74" stroke="var(--blue)" strokeWidth="5" />
                <path d="M110 74V24" stroke="var(--red)" strokeWidth="5" />
                {[74, 55, 43, 34, 27].map((y) => (
                  <circle
                    key={y}
                    cx="110"
                    cy={y}
                    r="2.5"
                    fill="var(--node)"
                    stroke="var(--diagram-ink)"
                  />
                ))}
                <text x="104" y="21" className="board-note">
                  ⋮
                </text>
                <text x="127" y="88" className="edge-label">
                  B
                </text>
                <text x="127" y="63" className="edge-label">
                  R, R, …
                </text>
              </svg>
              <p>
                One blue edge with infinitely many red edges above it has value
                1/ω. It is positive and smaller than every positive rational
                number.
              </p>
            </details>
          )}
        </aside>
      </div>
    </main>
  )
}
