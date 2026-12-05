import { legalMoves, valueText } from '../engine/game'
import { fusedPicture, greenAnalysis, stalkSigns } from '../engine/graph'
import { GraphBoard } from './GraphBoard'
import { pairing } from '../engine/silver'
import { xor, type Position } from '../engine/model'
import { Icon } from './Art'
export const initialTeaching = {
  value: false,
  annotations: false,
  winning: false,
  working: false,
  explain: false,
}
export type Teaching = typeof initialTeaching
export function TeachingPanel({
  flags,
  set,
}: {
  flags: Teaching
  set: (t: Teaching) => void
}) {
  const labels: Record<keyof Teaching, string> = {
    value: 'Position value',
    annotations: 'Board annotations',
    winning: 'Winning moves',
    working: 'Show the working',
    explain: 'Explain the math',
  }
  return (
    <section className="panel teaching">
      <h2>
        <Icon name="book" /> Teaching panel
      </h2>
      {(Object.keys(labels) as (keyof Teaching)[]).map((k) => (
        <label className="toggle-line" key={k}>
          <span>{labels[k]}</span>
          <input
            type="checkbox"
            checked={flags[k]}
            onChange={(e) => set({ ...flags, [k]: e.target.checked })}
          />
          <span aria-hidden="true" className="switch" />
        </label>
      ))}
    </section>
  )
}
export function BinaryTable({
  values,
  labels,
}: {
  values: number[]
  labels?: string[]
}) {
  const total = xor(values),
    bits = Math.max(1, ...values.map((n) => n.toString(2).length))
  const digits = Array.from({ length: bits }, (_, i) => bits - 1 - i)
  return (
    <div className="table-scroll">
      <table className="binary">
        <caption>Binary addition without carrying</caption>
        <thead>
          <tr>
            <th>Component</th>
            {digits.map((b) => (
              <th key={b} className={total & (1 << b) ? 'odd' : ''}>
                {1 << b}s
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {values.map((v, i) => (
            <tr key={i}>
              <th>
                {labels?.[i] ?? 'Heap ' + (i + 1)} · {v}
              </th>
              {digits.map((b) => (
                <td key={b} className={total & (1 << b) ? 'odd' : ''}>
                  {(v >> b) & 1}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th>XOR · {total}</th>
            {digits.map((b) => (
              <td key={b} className={total & (1 << b) ? 'odd' : ''}>
                {(total >> b) & 1}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
export function MathDetails({ p, flags }: { p: Position; flags: Teaching }) {
  const { working, annotations, explain } = flags
  if (!working && !explain && !(annotations && p.kind !== 'blue-red'))
    return null
  const green = p.kind === 'green' ? greenAnalysis(p) : null
  const optionText = () =>
    [0, 1]
      .map(
        (side) =>
          [
            ...new Set(
              legalMoves(p, side as 0 | 1).map((m) => valueText(m.next)),
            ),
          ].join(', ') || '∅',
      )
      .join('  |  ')
  return (
    <div className="math-details">
      {explain && p.kind !== 'blue-red' && (
        <p>
          A nimber *n is the value of a Nim heap of size n. A nonzero XOR gives
          the player to move a winning reply. At zero, the second player can
          win.
          {p.kind === 'silver' && p.rule === 'pocket'
            ? ' A leftmost Dollar wins immediately under the Pocket rule.'
            : ''}
        </p>
      )}
      {p.kind === 'blue-red' && (
        <>
          {(working || explain) && (
            <section>
              <h3>Left and Right options</h3>
              <code>{'{ ' + optionText() + ' }'}</code>
              {working && stalkSigns(p) && (
                <p>
                  Ground-up signs:{' '}
                  {stalkSigns(p)!.replaceAll('B', '+').replaceAll('R', '−')}.
                </p>
              )}
            </section>
          )}
          {explain && (
            <p>
              The value is the simplest number strictly between Blue’s best
              option and Red’s best option. Positive means Blue wins whoever
              starts. Negative means Red wins. At zero, the second player wins.
              Half a move is meaningful because ½ + ½ − 1 = 0.
            </p>
          )}
        </>
      )}
      {p.kind === 'green' && green && (
        <>
          {working && (
            <section>
              <h3>Stresses at the ground</h3>
              <code>
                {green.groundEdges.map((i) => green.stresses[i]).join(' ⊕ ') ||
                  '0'}{' '}
                = {green.value}
              </code>
            </section>
          )}
          {annotations && (
            <details className="fused">
              <summary>How the computer sees it</summary>
              <div className="fusion-pair">
                {[p, fusedPicture(p, green.supports)].map((graph, i) => (
                  <figure key={i}>
                    <figcaption>
                      {i ? 'Fused tree' : 'Original graph'}
                    </figcaption>
                    <GraphBoard
                      g={graph}
                      annotations
                      highlights={new Set()}
                      allowed={new Set()}
                      onCut={() => {}}
                    />
                  </figure>
                ))}
              </div>
            </details>
          )}
          {explain && (
            <>
              <p>
                A stalk of height n is a Nim heap *n. A cut can leave any
                shorter height. An edge’s stress measures the edge and
                everything it holds up. XOR the stresses above it, then add one.
              </p>
              <p>
                Branches combine by XOR. The fusion principle collapses each
                cycle to a point with one twig per cycle edge. An isolated even
                cycle cancels to zero, and an odd one leaves *1.
              </p>
              <p>
                On a tree, climb from the ground. Choose a stress that can
                shrink to its value XOR the total. If the target is zero, cut
                that edge. Otherwise subtract one from the target and balance
                the branches above it.
              </p>
            </>
          )}
        </>
      )}
      {p.kind === 'nim' && (
        <>
          {(working || annotations) && (
            <BinaryTable
              values={[
                ...p.heaps,
                ...(p.take === undefined ? [] : [p.take % 3]),
              ]}
              labels={[
                ...p.heaps.map((_, i) => 'Heap ' + (i + 1)),
                'Take 1 or 2',
              ]}
            />
          )}
          {explain && (
            <>
              <p>
                XOR adds binary digits without carrying. A column contributes a
                1 when it contains an odd number of 1s. To win, pick a heap with
                a 1 in the highest unbalanced column and reduce h to h ⊕ X,
                where X is the total.
              </p>
              <p>
                Two equal heaps cancel. After each move, the other player can
                copy it in the matching heap. The Sprague–Grundy rule assigns
                each finite impartial normal-play game a Nim heap. Its size is
                the mex, the smallest nonnegative value missing among its
                options.
              </p>
            </>
          )}
        </>
      )}
      {p.kind === 'silver' && (
        <>
          {(working || annotations) &&
            (pairing(p).forcedPocket ? (
              <p>
                The Dollar is leftmost. Pocketing it wins immediately, so the
                pairing calculation is unnecessary.
              </p>
            ) : (
              <BinaryTable
                values={pairing(p).heaps}
                labels={pairing(p)
                  .gaps.filter((g) => g.counted)
                  .map((g) => 'Gap before ' + g.right)}
              />
            ))}
          {explain && (
            <>
              <p>
                Pair coins from the right. Each pair contributes the gap between
                its coins. A lone coin at the left pairs with the edge. Sliding
                a right-hand coin left shrinks a heap. Sliding the left-hand
                coin grows it, but the opponent can slide its partner the same
                distance and restore the original heap.
              </p>
              {p.rule !== 'pennies' && (
                <p>
                  {p.rule === 'standard'
                    ? 'Bagging the Dollar loses. Treat the bag as full when the nearest coin is the Dollar. A winning Nim move never needs a negative heap, so it never needs that losing bag move.'
                    : 'Bagging the Dollar wins immediately. When exactly one penny stands to its left, treat the bag as full because bagging that penny hands over an immediate win.'}{' '}
                  A full bag adds one phantom coin at square 0 for pairing.
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
