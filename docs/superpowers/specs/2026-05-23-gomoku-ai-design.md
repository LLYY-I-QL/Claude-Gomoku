# Gomoku AI — Design Spec

## Overview

Gomoku (五子棋) web app with AI opponent support. Player vs AI, player vs player, game saving, and replay. Next.js 14 + TypeScript + Tailwind CSS. No auth, no database — all persistence via localStorage.

## Decisions Made

| Decision | Choice | Rationale |
|----------|--------|-----------|
| AI provider | DeepSeek (OpenAI-compatible) | Same code path as OpenAI, no extra adapter |
| API key | `.env.local` only | Security — key never reaches frontend |
| Page structure | Single page | Game-like UX, no navigation overhead |
| Layout | Centered board + collapsible sidebar | Board is the visual focus; sidebar available when needed |
| Board format to AI | 15×15 2D array `(null\|'B'\|'W')[][]` | LLMs reason best over grid/matrix input |
| Game storage | Move sequence only `[{row,col,color}]` | Minimal; full board state is replayable from moves |
| Board rendering | CSS Grid | 225 DOM nodes is fine; native accessibility, simpler than Canvas |

## Component Tree

```
GamePage
├── StatusBar         — turn indicator, mode label, AI thinking state
├── Board             — 15×15 CSS Grid, each intersection is a <button>
│   └── Cell × 225    — empty / black / white / win-highlighted
├── Controls          — mode toggle, reset, undo, save, copy moves
└── MovePanel (collapsible)
    ├── MoveList      — step-by-step move list, click to jump in replay
    └── HistoryTab    — saved games from localStorage
        └── HistoryItem — load replay / delete
```

All on one page, no router, no component library.

## Core State (useReducer)

```ts
{
  board: (null | 'B' | 'W')[][],  // 15×15
  moves: { row: number, col: number, color: 'B' | 'W' }[],
  currentPlayer: 'B' | 'W',
  mode: 'pvp' | 'pve',
  playerColor: 'B' | 'W',         // player's assigned color in PvE
  gameStatus: 'playing' | 'black_wins' | 'white_wins' | 'draw',
  winLine: [number, number][] | null,
  isAiThinking: boolean,
  replayStep: number | null,      // non-null = in replay mode, viewing this step
}
```

## Data Flow

1. Player clicks Cell → Board calls `onMove(row, col)`
2. `useReducer` dispatch updates `board`, appends to `moves`, toggles `currentPlayer`
3. Win check runs against the last placed piece (8-directional scan)
4. If win → set `gameStatus`, `winLine`; disable all cells
5. If PvE and now AI's turn → set `isAiThinking=true`, fetch `/api/ai-move`
6. On response → dispatch AI move; win check again; `isAiThinking=false`
7. While `isAiThinking` or game over → all cells disabled

## API Route

**`POST /api/ai-move`**

Request:
```json
{
  "board": [[null, "B", null, ...], ...],
  "currentPlayer": "W",
  "history": [{"row": 7, "col": 7, "color": "B"}, ...]
}
```

Response (200):
```json
{ "row": 7, "col": 8 }
```

Error (400/500):
```json
{ "error": "Illegal move / timeout / no API key" }
```

Behavior:
- Calls DeepSeek chat completions with system prompt instructing valid Gomoku strategy
- Prompt includes current board as 2D array and move history
- Parses AI response for coordinate pair; validates it's on-board and unoccupied
- Timeout 15s; retry once on failure
- If `AI_API_KEY` env var is missing → returns 400 with descriptive error

## localStorage Schema

**`savedGames`**: Array of:
```ts
{
  id: string,            // crypto.randomUUID()
  date: string,          // ISO timestamp
  mode: 'pvp' | 'pve',
  moves: { row: number, col: number, color: 'B' | 'W' }[],
  result: 'black_wins' | 'white_wins' | 'draw',
}
```

- Max 50 entries; oldest evicted on overflow
- Corrupted data silently ignored on read
- Storage-full errors caught and shown to user

## Error Handling

| Scenario | Behavior |
|----------|----------|
| No API key configured | AI mode button disabled with hover tooltip |
| API timeout (15s) / illegal response | Retry once; fail → show error toast, suggest switching to PvP |
| Network lost | Fall back to PvP mode silently |
| Click occupied cell | No-op |
| Click during AI turn | Cells disabled, no-op |
| Click after game over | Cells disabled |
| Undo in PvP | Remove last 1 move |
| Undo in PvE | Remove last 2 moves (player + AI) |
| localStorage full | Catch on save, show error toast |
| Corrupted localStorage data | Silently skip, game unaffected |

## Mobile Responsiveness

- Board cell minimum touch target: 44×44px (WCAG)
- Desktop: centered board, sidebar on right
- Mobile (< 768px): board on top, controls below, sidebar slides up from bottom
- Extra small (< 360px): board scales to container width, no overflow
- Landscape phone: centered board, sidebar as bottom drawer

## Coordinate System

Internal: 0-indexed `{row: 0-14, col: 0-14}`. Row 0 = top edge, col 0 = left edge.
Display: traditional Gomoku notation — col as letter A-O, row as number 1-15. `{row: 7, col: 7}` → "H8".
API communication uses internal 0-indexed format (more natural for LLM parsing). Copy moves uses display notation.

## AI System Prompt (Key Requirements)

Sent to DeepSeek as system message. Must instruct:
- You are playing Gomoku on a 15×15 board
- The board is a 2D array; `null` = empty, `"B"` = black, `"W"` = white
- You are playing as `currentPlayer`
- Respond with ONLY a JSON object: `{"row": <0-14>, "col": <0-14>}`
- The move must be on an empty cell
- Play to win — block opponent's four-in-a-row, extend your own lines
- No explanation, no markdown, just the JSON

User message carries the current board state and move history.

## Win Detection

Scan from last placed piece in 8 directions. Five-in-a-row in any direction (horizontal, vertical, two diagonals) triggers win. Return the 5 winning coordinates for highlighting.

## Replay

- Click a move in MoveList → set `replayStep` → board renders state at that step by replaying moves 0..replayStep
- Board is non-interactive during replay
- Click "back to live" or the last move to exit replay (`replayStep=null`)
- Saved games load into replay mode from move 0, user steps forward

## Copy Moves

Copies move sequence as plain text to clipboard, one move per line with step numbers:

```
1. ⚫ H8
2. ⚪ H7
3. ⚫ G9
...
```

Uses `navigator.clipboard.writeText()`. Shows brief "已复制" toast on success.

## Mode & Color Switching

- Mode toggle (PvP ↔ PvE): if game is in progress, show confirm dialog ("切换模式将重置当前对局"). On confirm → reset.
- Player color toggle in PvE: switches `playerColor` between 'B' and 'W'. If switching would put AI on move (e.g., player switches to white mid-game), trigger AI move after reset.
- Both controls in the Controls bar; neither available during AI thinking or replay.

## Draw Condition

Board is full (225 moves placed) with no five-in-a-row → game ends in draw. `gameStatus = 'draw'`. Extremely rare in practice but must be handled to avoid infinite play.
