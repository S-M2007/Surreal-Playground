# Surreal Playground

Play Blue-Red Hackenbush, Green Hackenbush, Nim, and the Silver Dollar Game in a browser. Each game has an SVG board, a local two-player mode, a computer opponent, and a position builder. All game calculations and saves happen on the device.

## Run locally

Use Node.js 22.12 or later and npm. From this directory run:

```sh
npm ci
npm run dev
```

Open the local address Vite prints. To run the tests, create a production build, and preview that build:

```sh
npm test
npm run build
npm run preview
```

The production site is in `dist/`. Serve that directory with a static web server. Relative assets and hash routes support hosting in a subdirectory.

## Play

Choose a card in the game library. **Choose position** loads any preset, a random board, or a named save. Match settings control the opponent, difficulty, first player, and your seat or color. Changing the first player or moneybag rule restarts the opening position.

Each game has ten numbered presets in Play and Build. The three **Easy** openings introduce the rules. The four **Medium** openings combine ideas such as pairing and XOR. The three **Hard** openings use more intricate positions or an extra rule. Try preset **4** with hints off: in each game, the default first player has exactly one winning opening move. You can choose the CPU difficulty separately.

**Perfect** takes a winning move whenever one exists. **Medium** uses the perfect policy on 60% of turns and otherwise chooses randomly. **Easy** chooses randomly. In Standard Silver Dollar, the computer avoids bagging the Dollar whenever another move is available.

The five teaching switches start off. Turn them on independently to see the value, annotations, winning moves, calculations, and explanations. A check mark identifies each highlighted move. **Hint** picks one move and explains the result. In a losing Blue-Red position it preserves the best value for the mover. In a losing impartial position it chooses a move that minimizes the fraction of winning replies available to the opponent. This is a practical tie-break for situations where every legal move loses to perfect play.

**Undo** returns to the previous decision, taking back the computer reply as well when appropriate. **Restart** and **Replay this position** restore the opening board. Play normally until the player to move has no legal move. Bagging the Dollar has the special ending described below.

### Blue-Red Hackenbush

Blue cuts an edge marked B and Red cuts an edge marked R. Cutting removes all edges that lose every path to ground. Blue wins from a positive value and Red wins from a negative one, regardless of who starts. From zero, the second player can win.

Every position is the simplest dyadic number strictly between its Left and Right options. A stalk’s colors, read upward, give its surreal signs. Blue followed by red is 1/2. Two such stalks and a lone red edge sum to zero.

### Green Hackenbush

Either player may cut any edge. The value is a nimber, written *n. A stalk of height n acts like a Nim heap of size n. The engine merges the ground nodes, finds bridges, fuses the cyclic components, and counts each loop as a twig. A bridge has stress equal to one plus the XOR of stresses above it. XOR the ground stresses to get the whole value. A cut to zero wins against perfect play. With annotations on, open **How the computer sees it** to compare the original graph and its fused tree.

### Nim

Remove any positive number of counters from one heap. Select the lowest counter you want to remove, or use the move menu to choose the exact reduction. Both counter and stalk views play the same position.

XOR the heap sizes to find the value. At a nonzero total X, reduce a heap h to h XOR X whenever that is smaller. The binary table shows the columns with odd parity. The purple **Take 1 or 2** pile cycles through Nim values 0, 1, 2. Select its top chip to take one, or the chip just below it to take two. Try this in the demo, then add the pile to the match with **Play with this pile**.

### The Silver Dollar Game

Move one coin left without landing on or jumping another coin. Variant A uses only pennies. Number the squares from zero, pair the coins from the right, and XOR the gaps within pairs. An unpaired leftmost coin contributes the number of empty squares before it.

Variant B places a moneybag on square 0. Only the leftmost coin can enter it. Under **Standard**, the player who bags the Dollar loses. Under **Pocket**, that player wins immediately. In Standard, model the bag as occupied when the Dollar is leftmost. In Pocket, model it as occupied when exactly one penny precedes the Dollar. Handle a leftmost Pocket Dollar as an immediate win before calculating any gaps. Annotations display the effective pairs, binary gaps, and a phantom coin when the bag counts as full.

**Verify this position** runs an independent memoized win/loss search in a browser worker. It checks the outcome against the formula without blocking the board.

## Build and share

Open **Build** to edit the current position. Load a preset or saved position, or choose **Clear** for an empty board. Undo and redo step through edits. Enable **Position value** for live feedback. Validation explains what must be fixed before playing, saving, or exporting.

- **Hackenbush** supports up to 20 edges. Click empty space to place a node. Nodes near the ground snap onto it. Drag from one node to another, or select two nodes in sequence, to connect them. Select the same node twice for a loop. Click a blue or red edge to flip its color. Use Move to reposition nodes and Delete to remove an edge or a node and its incident edges. Add an entire stalk from a ground-up color string, such as BRR. Green boards accept numeric stalk heights and arch lengths.
- **Nim** supports up to eight heaps of 0–31 counters. Type a size or use the plus and minus buttons. Remove a heap or add another one.
- **Silver Dollar** supports strips of 8–20 squares. Choose a variant and bag rule. Click a square to place or remove a penny. Shift-click a square or enable Make Dollar to place the unique Dollar. Choose the Dollar variant in the builder to create a moneybag position.

Name the board and choose **Save**. Saving again under the same name updates that entry. **Delete** removes the selected named save. **Play this position** opens the edited board as a new match. **Export JSON** fills the text field and copies the position if clipboard access is available. Paste the complete string and choose **Import JSON** in the matching game’s builder. Invalid imports leave the current board available for editing.

## Keyboard and appearance

Tab to controls, coins, counters, and legal edges. Press Enter or Space to activate them. Every Play board also has a **Choose a move by name** menu. In a graph builder, focus the canvas, move its crosshair with the arrow keys, and press Enter to place a node. Activate two nodes to connect them. In Move mode, focus a node and use the arrows to change its coordinates.

The header offers Light, Dark, and System. System follows the operating system, including changes while the app is open. Theme and named saves use local storage. When storage is unavailable the app uses the system theme and position JSON remains available.

## Engine and tests

All modules in `src/engine/` are pure TypeScript with no React dependencies.

| Module           | Responsibility                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `model.ts`       | Position and move types, XOR, mex, ground coordinates                                                                       |
| `dyadic.ts`      | Normalized bigint dyadics, exact addition and comparison, surreal signs, simplicity rule                                    |
| `graph.ts`       | Ground connectivity, cuts, memoized bitmask Blue-Red values, bridge fusion and green stresses, independent green mex solver |
| `nim.ts`         | Legal heap reductions, XOR values, and the restricted subtraction pile                                                      |
| `silver.ts`      | Coin moves, pairing, phantom bag, both terminal rules, independent exact search                                             |
| `game.ts`        | Turn outcomes, winning moves, computer policy, and hint tie-breaks                                                          |
| `presets.ts`     | Forty difficulty-rated presets, random positions, stalks and arches                                                         |
| `positions.ts`   | Position validation, compact JSON export and validated import                                                               |
| `engine.test.ts` | Dyadic examples, stalks, preset outcomes, round trips, malformed input, and solver cross-checks                             |

The suite checks fusion against mex on 200 seeded small graphs including loops, parallel edges, and cycles. It exhaustively enumerates penny positions with up to five coins on squares 0–11 and dollar positions with up to four coins on squares 1–10 for both rules. Winning computer moves are checked against independent search across all four games.
