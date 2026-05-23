# Gomoku AI — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete 15×15 Gomoku web app with AI opponent (DeepSeek), two-player mode, game saving, and replay.

**Architecture:** Next.js 14 App Router, single-page client component with useReducer state management, CSS Grid board, API Route proxy to DeepSeek, localStorage persistence. No router, no component library, no database.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, DeepSeek API (OpenAI-compatible)

---

## File Map

| File | Responsibility |
|------|---------------|
| `src/lib/types.ts` | All shared TypeScript types |
| `src/lib/game-logic.ts` | createEmptyBoard, checkWin, getBoardAtStep, formatMove, coordToNotation |
| `src/lib/storage.ts` | loadSavedGames, saveGame, deleteGame |
| `src/hooks/useGameState.ts` | useReducer hook — all game state + dispatch actions |
| `src/components/Board.tsx` | 15×15 CSS Grid, Cell rendering, win highlighting |
| `src/components/StatusBar.tsx` | Turn indicator, mode label, AI thinking spinner |
| `src/components/Controls.tsx` | Mode toggle, reset, undo, save, copy moves |
| `src/components/MovePanel.tsx` | Collapsible panel: MoveList (replay) + HistoryTab (saved games) |
| `src/app/api/ai-move/route.ts` | POST handler — DeepSeek API call, response parsing |
| `src/app/page.tsx` | Main page — wires all components, responsive layout |
| `src/app/layout.tsx` | Root layout with metadata |
| `src/app/globals.css` | Tailwind directives + board-specific styles |
| `.env.local` | `AI_API_KEY=sk-...` (user-provided, gitignored) |

---

### Task 1: Scaffold Next.js Project

**Files:**
- Create: entire project via `create-next-app`

- [ ] **Step 1: Create Next.js 14 project**

```bash
cd "c:/Users/14127/Desktop/Game Test"
npx create-next-app@14 . --typescript --tailwind --eslint --app --src-dir --no-import-alias
```

Expected: Project scaffolds with `src/`, `src/app/`, `tailwind.config.ts`, etc.

- [ ] **Step 2: Clean boilerplate**

Delete the demo content from `src/app/page.tsx` — replace with a minimal placeholder:

```tsx
// src/app/page.tsx
export default function Home() {
  return <main className="min-h-screen bg-amber-50" />;
}
```

Strip `src/app/globals.css` to just Tailwind directives:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 3: Verify scaffold**

```bash
npm run dev
```

Visit `http://localhost:3000` — see blank amber page, no errors.

- [ ] **Step 4: Create directory structure**

```bash
mkdir -p src/lib/__tests__ src/hooks src/components src/app/api/ai-move
```

- [ ] **Step 5: Create .env.local placeholder**

```bash
echo "# Set your DeepSeek API Key" > .env.local
echo "# AI_API_KEY=sk-your-key-here" >> .env.local
```

- [ ] **Step 6: Commit**

```bash
git init
git add -A
git commit -m "feat: scaffold Next.js 14 + TypeScript + Tailwind"
```

---

### Task 2: Types & Game Logic

**Files:**
- Create: `src/lib/types.ts`
- Create: `src/lib/game-logic.ts`
- Create: `src/lib/__tests__/game-logic.test.ts`

- [ ] **Step 1: Write types**

```ts
// src/lib/types.ts

export type CellValue = null | 'B' | 'W';

export type Board = CellValue[][];

export interface Move {
  row: number;
  col: number;
  color: 'B' | 'W';
}

export type GameMode = 'pvp' | 'pve';

export type GameStatus = 'playing' | 'black_wins' | 'white_wins' | 'draw';

export interface GameState {
  board: Board;
  moves: Move[];
  currentPlayer: 'B' | 'W';
  mode: GameMode;
  playerColor: 'B' | 'W';
  gameStatus: GameStatus;
  winLine: [number, number][] | null;
  isAiThinking: boolean;
  replayStep: number | null;
}

export interface SavedGame {
  id: string;
  date: string;
  mode: GameMode;
  moves: Move[];
  result: GameStatus;
}

export type GameAction =
  | { type: 'PLACE_PIECE'; row: number; col: number }
  | { type: 'SET_AI_THINKING'; value: boolean }
  | { type: 'SET_MODE'; mode: GameMode }
  | { type: 'SET_PLAYER_COLOR'; color: 'B' | 'W' }
  | { type: 'RESET' }
  | { type: 'UNDO' }
  | { type: 'SET_REPLAY_STEP'; step: number | null };
```

- [ ] **Step 2: Write game logic**

```ts
// src/lib/game-logic.ts
import { Board, CellValue, Move } from './types';

const BOARD_SIZE = 15;
const WIN_COUNT = 5;

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

export function checkWin(
  board: Board,
  lastMove: { row: number; col: number }
): [number, number][] | null {
  const { row, col } = lastMove;
  const color = board[row][col];
  if (!color) return null;

  const directions: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (const [dr, dc] of directions) {
    const line: [number, number][] = [[row, col]];

    for (let i = 1; i < WIN_COUNT; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
      if (board[r][c] !== color) break;
      line.push([r, c]);
    }

    for (let i = 1; i < WIN_COUNT; i++) {
      const r = row - dr * i;
      const c = col - dc * i;
      if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) break;
      if (board[r][c] !== color) break;
      line.unshift([r, c]);
    }

    if (line.length >= WIN_COUNT) {
      return line.slice(0, WIN_COUNT);
    }
  }

  return null;
}

export function isBoardFull(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell !== null));
}

export function getBoardAtStep(moves: Move[], step: number): Board {
  const board = createEmptyBoard();
  for (let i = 0; i <= step && i < moves.length; i++) {
    const m = moves[i];
    board[m.row][m.col] = m.color;
  }
  return board;
}

export function coordToNotation(row: number, col: number): string {
  const colLetter = String.fromCharCode(65 + col);
  const rowNumber = row + 1;
  return `${colLetter}${rowNumber}`;
}

export function formatMovesForClipboard(moves: Move[]): string {
  return moves
    .map((m, i) => {
      const piece = m.color === 'B' ? '⚫' : '⚪';
      const notation = coordToNotation(m.row, m.col);
      return `${i + 1}. ${piece} ${notation}`;
    })
    .join('\n');
}
```

- [ ] **Step 3: Write tests for checkWin**

```ts
// src/lib/__tests__/game-logic.test.ts
import { describe, it, expect } from 'vitest';
import { checkWin, createEmptyBoard, isBoardFull } from '../game-logic';

function boardWithMoves(moves: { row: number; col: number; color: 'B' | 'W' }[]) {
  const board = createEmptyBoard();
  for (const m of moves) {
    board[m.row][m.col] = m.color;
  }
  return board;
}

describe('checkWin', () => {
  it('returns null for single piece', () => {
    const board = createEmptyBoard();
    board[0][0] = 'B';
    expect(checkWin(board, { row: 0, col: 0 })).toBeNull();
  });

  it('detects horizontal win', () => {
    const board = boardWithMoves([
      { row: 7, col: 0, color: 'B' },
      { row: 7, col: 1, color: 'B' },
      { row: 7, col: 2, color: 'B' },
      { row: 7, col: 3, color: 'B' },
      { row: 7, col: 4, color: 'B' },
    ]);
    const result = checkWin(board, { row: 7, col: 4 });
    expect(result).not.toBeNull();
    expect(result).toHaveLength(5);
  });

  it('detects vertical win', () => {
    const board = boardWithMoves([
      { row: 3, col: 5, color: 'W' },
      { row: 4, col: 5, color: 'W' },
      { row: 5, col: 5, color: 'W' },
      { row: 6, col: 5, color: 'W' },
      { row: 7, col: 5, color: 'W' },
    ]);
    const result = checkWin(board, { row: 7, col: 5 });
    expect(result).not.toBeNull();
  });

  it('detects diagonal ↘ win', () => {
    const board = boardWithMoves([
      { row: 3, col: 3, color: 'B' },
      { row: 4, col: 4, color: 'B' },
      { row: 5, col: 5, color: 'B' },
      { row: 6, col: 6, color: 'B' },
      { row: 7, col: 7, color: 'B' },
    ]);
    const result = checkWin(board, { row: 7, col: 7 });
    expect(result).not.toBeNull();
  });

  it('detects diagonal ↙ win', () => {
    const board = boardWithMoves([
      { row: 3, col: 7, color: 'W' },
      { row: 4, col: 6, color: 'W' },
      { row: 5, col: 5, color: 'W' },
      { row: 6, col: 4, color: 'W' },
      { row: 7, col: 3, color: 'W' },
    ]);
    const result = checkWin(board, { row: 7, col: 3 });
    expect(result).not.toBeNull();
  });

  it('does not flag 4-in-a-row as win', () => {
    const board = boardWithMoves([
      { row: 0, col: 0, color: 'B' },
      { row: 0, col: 1, color: 'B' },
      { row: 0, col: 2, color: 'B' },
      { row: 0, col: 3, color: 'B' },
    ]);
    expect(checkWin(board, { row: 0, col: 3 })).toBeNull();
  });

  it('6-in-a-row returns exactly 5 coordinates', () => {
    const board = boardWithMoves([
      { row: 5, col: 0, color: 'B' },
      { row: 5, col: 1, color: 'B' },
      { row: 5, col: 2, color: 'B' },
      { row: 5, col: 3, color: 'B' },
      { row: 5, col: 4, color: 'B' },
      { row: 5, col: 5, color: 'B' },
    ]);
    const result = checkWin(board, { row: 5, col: 3 });
    expect(result).toHaveLength(5);
  });
});

describe('isBoardFull', () => {
  it('returns false for empty board', () => {
    expect(isBoardFull(createEmptyBoard())).toBe(false);
  });

  it('returns true when all 225 cells filled', () => {
    const board = createEmptyBoard();
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        board[r][c] = 'B';
      }
    }
    expect(isBoardFull(board)).toBe(true);
  });
});
```

- [ ] **Step 4: Install vitest and run tests**

```bash
npm install -D vitest
```

Add to `package.json` scripts: `"test": "vitest run"`

```bash
npm test
```

Expected: 8 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/lib/types.ts src/lib/game-logic.ts src/lib/__tests__/game-logic.test.ts package.json package-lock.json
git commit -m "feat: add types and game logic with tests"
```

---

### Task 3: localStorage Utilities

**Files:**
- Create: `src/lib/storage.ts`

- [ ] **Step 1: Write storage utilities**

```ts
// src/lib/storage.ts
import { SavedGame, Move, GameStatus, GameMode } from './types';

const STORAGE_KEY = 'gomoku_savedGames';
const MAX_GAMES = 50;

export function loadSavedGames(): SavedGame[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (g: unknown) =>
        g &&
        typeof g === 'object' &&
        typeof (g as SavedGame).id === 'string' &&
        Array.isArray((g as SavedGame).moves)
    );
  } catch {
    return [];
  }
}

export function saveGame(
  moves: Move[],
  mode: GameMode,
  result: GameStatus
): SavedGame[] {
  const games = loadSavedGames();
  const newGame: SavedGame = {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    mode,
    moves,
    result,
  };
  games.unshift(newGame);
  const trimmed = games.slice(0, MAX_GAMES);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch {
    throw new Error('存储空间不足');
  }
}

export function deleteGame(id: string): SavedGame[] {
  const games = loadSavedGames();
  const filtered = games.filter((g) => g.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  return filtered;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/storage.ts
git commit -m "feat: add localStorage utilities for saved games"
```

---

### Task 4: useGameState Hook

**Files:**
- Create: `src/hooks/useGameState.ts`

- [ ] **Step 1: Write the reducer and hook**

```ts
// src/hooks/useGameState.ts
'use client';

import { useReducer, useCallback } from 'react';
import {
  GameState,
  GameAction,
  Board,
  Move,
  GameMode,
  GameStatus,
} from '@/lib/types';
import { createEmptyBoard, checkWin, isBoardFull } from '@/lib/game-logic';

const initialState: GameState = {
  board: createEmptyBoard(),
  moves: [],
  currentPlayer: 'B',
  mode: 'pve',
  playerColor: 'B',
  gameStatus: 'playing',
  winLine: null,
  isAiThinking: false,
  replayStep: null,
};

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'PLACE_PIECE': {
      if (state.gameStatus !== 'playing') return state;
      if (state.isAiThinking) return state;
      if (state.replayStep !== null) return state;

      const { row, col } = action;
      if (state.board[row][col] !== null) return state;

      const newBoard = state.board.map((r) => [...r]);
      newBoard[row][col] = state.currentPlayer;

      const newMoves: Move[] = [
        ...state.moves,
        { row, col, color: state.currentPlayer },
      ];

      const winLine = checkWin(newBoard, { row, col });
      const boardFull = isBoardFull(newBoard);

      let gameStatus: GameStatus = 'playing';
      if (winLine) {
        gameStatus =
          state.currentPlayer === 'B' ? 'black_wins' : 'white_wins';
      } else if (boardFull) {
        gameStatus = 'draw';
      }

      return {
        ...state,
        board: newBoard,
        moves: newMoves,
        currentPlayer: state.currentPlayer === 'B' ? 'W' : 'B',
        gameStatus,
        winLine,
      };
    }

    case 'SET_AI_THINKING': {
      return { ...state, isAiThinking: action.value };
    }

    case 'SET_MODE': {
      return {
        ...initialState,
        mode: action.mode,
        playerColor: state.playerColor,
      };
    }

    case 'SET_PLAYER_COLOR': {
      return {
        ...initialState,
        mode: state.mode,
        playerColor: action.color,
      };
    }

    case 'RESET': {
      return {
        ...initialState,
        mode: state.mode,
        playerColor: state.playerColor,
      };
    }

    case 'UNDO': {
      if (state.gameStatus !== 'playing') return state;
      if (state.isAiThinking) return state;
      if (state.moves.length === 0) return state;

      const stepsToUndo =
        state.mode === 'pve' && state.moves.length >= 2 ? 2 : 1;
      const newMoves = state.moves.slice(0, state.moves.length - stepsToUndo);

      const newBoard = createEmptyBoard();
      for (const m of newMoves) {
        newBoard[m.row][m.col] = m.color;
      }

      return {
        ...state,
        board: newBoard,
        moves: newMoves,
        currentPlayer: newMoves.length % 2 === 0 ? 'B' : 'W',
        winLine: null,
        gameStatus: 'playing',
      };
    }

    case 'SET_REPLAY_STEP': {
      return { ...state, replayStep: action.step };
    }

    default:
      return state;
  }
}

export function useGameState() {
  const [state, dispatch] = useReducer(gameReducer, initialState);

  const placePiece = useCallback(
    (row: number, col: number) => dispatch({ type: 'PLACE_PIECE', row, col }),
    []
  );

  const setAiThinking = useCallback(
    (value: boolean) => dispatch({ type: 'SET_AI_THINKING', value }),
    []
  );

  const setMode = useCallback(
    (mode: GameMode) => dispatch({ type: 'SET_MODE', mode }),
    []
  );

  const setPlayerColor = useCallback(
    (color: 'B' | 'W') => dispatch({ type: 'SET_PLAYER_COLOR', color }),
    []
  );

  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  const undo = useCallback(() => dispatch({ type: 'UNDO' }), []);

  const setReplayStep = useCallback(
    (step: number | null) => dispatch({ type: 'SET_REPLAY_STEP', step }),
    []
  );

  return {
    state,
    placePiece,
    setAiThinking,
    setMode,
    setPlayerColor,
    reset,
    undo,
    setReplayStep,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add src/hooks/useGameState.ts
git commit -m "feat: add useGameState hook with reducer"
```

---

### Task 5: Board Component

**Files:**
- Create: `src/components/Board.tsx`
- Modify: `tailwind.config.ts`

- [ ] **Step 1: Add custom grid to Tailwind config**

```ts
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      gridTemplateColumns: {
        '15': 'repeat(15, minmax(0, 1fr))',
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 2: Write Board component**

```tsx
// src/components/Board.tsx
'use client';

import { getBoardAtStep } from '@/lib/game-logic';
import { Board as BoardType, Move } from '@/lib/types';

interface BoardProps {
  board: BoardType;
  moves: Move[];
  winLine: [number, number][] | null;
  replayStep: number | null;
  disabled: boolean;
  onCellClick: (row: number, col: number) => void;
}

function isWinCell(
  row: number,
  col: number,
  winLine: [number, number][] | null
): boolean {
  if (!winLine) return false;
  return winLine.some(([r, c]) => r === row && c === col);
}

export default function Board({
  board,
  moves,
  winLine,
  replayStep,
  disabled,
  onCellClick,
}: BoardProps) {
  const displayBoard =
    replayStep !== null ? getBoardAtStep(moves, replayStep) : board;

  return (
    <div className="inline-grid grid-cols-15 gap-0 bg-amber-800 p-1 rounded-sm shadow-lg">
      {displayBoard.map((row, r) =>
        row.map((cell, c) => {
          const isWin = isWinCell(r, c, winLine);
          const isEmpty = cell === null;

          return (
            <button
              key={`${r}-${c}`}
              onClick={() => onCellClick(r, c)}
              disabled={disabled || !isEmpty}
              className={`
                w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10
                flex items-center justify-center
                relative
                ${isEmpty && !disabled ? 'cursor-pointer hover:bg-amber-700/30' : 'cursor-default'}
              `}
              aria-label={`Row ${r + 1}, Column ${String.fromCharCode(65 + c)}${isEmpty ? ' (empty)' : ''}`}
            >
              {/* Grid lines */}
              <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="w-full h-px bg-amber-900/60" />
                <span className="absolute w-px h-full bg-amber-900/60" />
              </span>

              {/* Piece */}
              {cell && (
                <span
                  className={`
                    relative rounded-full shadow-md
                    ${cell === 'B' ? 'bg-gray-900' : 'bg-white border-2 border-gray-300'}
                    ${isWin ? 'ring-2 ring-red-500 ring-offset-1' : ''}
                  `}
                  style={{ width: '80%', height: '80%' }}
                />
              )}
            </button>
          );
        })
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Board.tsx tailwind.config.ts
git commit -m "feat: add Board component with 15x15 CSS Grid"
```

---

### Task 6: StatusBar & Controls

**Files:**
- Create: `src/components/StatusBar.tsx`
- Create: `src/components/Controls.tsx`

- [ ] **Step 1: Write StatusBar**

```tsx
// src/components/StatusBar.tsx
'use client';

import { GameMode, GameStatus } from '@/lib/types';

interface StatusBarProps {
  currentPlayer: 'B' | 'W';
  mode: GameMode;
  playerColor: 'B' | 'W';
  gameStatus: GameStatus;
  isAiThinking: boolean;
  replayStep: number | null;
}

export default function StatusBar({
  currentPlayer,
  mode,
  playerColor,
  gameStatus,
  isAiThinking,
  replayStep,
}: StatusBarProps) {
  const isPlayerTurn = mode === 'pvp' || currentPlayer === playerColor;

  let statusText: string;

  if (replayStep !== null) {
    statusText = `复盘模式 — 第 ${replayStep + 1} 步`;
  } else if (gameStatus === 'black_wins') {
    statusText = '黑棋获胜！';
  } else if (gameStatus === 'white_wins') {
    statusText = '白棋获胜！';
  } else if (gameStatus === 'draw') {
    statusText = '平局！';
  } else if (isAiThinking) {
    statusText = 'AI 思考中…';
  } else if (isPlayerTurn) {
    statusText = '你的回合';
  } else {
    statusText = 'AI 回合';
  }

  const piece = currentPlayer === 'B' ? '⚫' : '⚪';
  const modeLabel = mode === 'pve' ? 'AI 对弈' : '双人模式';
  const colorLabel =
    mode === 'pve' ? (playerColor === 'B' ? '你执黑' : '你执白') : '';

  return (
    <div className="flex items-center gap-3 text-sm font-medium text-gray-700">
      <span className="text-lg">{piece}</span>
      <span>{statusText}</span>
      <span className="text-xs bg-gray-200 px-2 py-0.5 rounded-full">
        {modeLabel}
      </span>
      {colorLabel && (
        <span className="text-xs text-gray-500">{colorLabel}</span>
      )}
      {isAiThinking && (
        <span className="inline-block w-4 h-4 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Write Controls**

```tsx
// src/components/Controls.tsx
'use client';

import { GameMode, GameStatus } from '@/lib/types';

interface ControlsProps {
  mode: GameMode;
  gameStatus: GameStatus;
  isAiThinking: boolean;
  replayStep: number | null;
  canUndo: boolean;
  hasApiKey: boolean;
  movesCount: number;
  onModeToggle: () => void;
  onPlayerColorToggle: () => void;
  onReset: () => void;
  onUndo: () => void;
  onSave: () => void;
  onCopyMoves: () => void;
}

export default function Controls({
  mode,
  gameStatus,
  isAiThinking,
  replayStep,
  canUndo,
  hasApiKey,
  movesCount,
  onModeToggle,
  onPlayerColorToggle,
  onReset,
  onUndo,
  onSave,
  onCopyMoves,
}: ControlsProps) {
  const isPlaying = gameStatus === 'playing';
  const isReplay = replayStep !== null;

  return (
    <div className="flex flex-wrap gap-2">
      {/* Mode toggle */}
      <button
        onClick={onModeToggle}
        disabled={isAiThinking}
        title={
          !hasApiKey && mode === 'pvp'
            ? '请在 .env.local 中设置 AI_API_KEY'
            : undefined
        }
        className={`
          px-3 py-1.5 text-xs rounded-md font-medium transition-colors
          ${!hasApiKey
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
            : mode === 'pve'
            ? 'bg-amber-600 text-white hover:bg-amber-700'
            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }
          disabled:opacity-50
        `}
      >
        {!hasApiKey ? '⚠️ 未配置 API Key' : mode === 'pve' ? 'AI 模式' : '双人模式'}
      </button>

      {/* Player color toggle */}
      {mode === 'pve' && (
        <button
          onClick={onPlayerColorToggle}
          disabled={isAiThinking || isReplay}
          className="px-3 py-1.5 text-xs rounded-md font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50"
        >
          切换先后手
        </button>
      )}

      <div className="w-px h-6 bg-gray-300 self-center hidden sm:block" />

      {/* Undo */}
      <button
        onClick={onUndo}
        disabled={!canUndo || isAiThinking || isReplay}
        className="px-3 py-1.5 text-xs rounded-md font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50"
      >
        悔棋
      </button>

      {/* Reset */}
      <button
        onClick={onReset}
        disabled={isAiThinking}
        className="px-3 py-1.5 text-xs rounded-md font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50"
      >
        重置
      </button>

      <div className="w-px h-6 bg-gray-300 self-center hidden sm:block" />

      {/* Save */}
      <button
        onClick={onSave}
        disabled={isPlaying || movesCount === 0}
        className="px-3 py-1.5 text-xs rounded-md font-medium bg-amber-100 text-amber-800 hover:bg-amber-200 disabled:opacity-50"
      >
        收藏棋局
      </button>

      {/* Copy moves */}
      <button
        onClick={onCopyMoves}
        disabled={movesCount === 0}
        className="px-3 py-1.5 text-xs rounded-md font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50"
      >
        复制棋步
      </button>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/StatusBar.tsx src/components/Controls.tsx
git commit -m "feat: add StatusBar and Controls components"
```

---

### Task 7: MovePanel Component

**Files:**
- Create: `src/components/MovePanel.tsx`

- [ ] **Step 1: Write MovePanel**

```tsx
// src/components/MovePanel.tsx
'use client';

import { useState } from 'react';
import { Move, SavedGame } from '@/lib/types';
import { coordToNotation } from '@/lib/game-logic';

interface MovePanelProps {
  moves: Move[];
  replayStep: number | null;
  savedGames: SavedGame[];
  onReplayStep: (step: number | null) => void;
  onLoadGame: (moves: Move[]) => void;
  onDeleteGame: (id: string) => void;
}

export default function MovePanel({
  moves,
  replayStep,
  savedGames,
  onReplayStep,
  onLoadGame,
  onDeleteGame,
}: MovePanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<'moves' | 'history'>('moves');

  return (
    <>
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed right-0 top-1/2 -translate-y-1/2 z-20 bg-amber-700 text-white px-2 py-4 rounded-l-md shadow-md hover:bg-amber-800 transition-colors text-xs"
        style={{ writingMode: 'vertical-rl' }}
      >
        {isOpen ? '收起' : '棋步'}
      </button>

      {/* Panel */}
      <aside
        className={`
          fixed right-0 top-0 h-full z-30 w-72 bg-white shadow-xl
          transform transition-transform duration-200
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}
          flex flex-col
        `}
      >
        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => setTab('moves')}
            className={`flex-1 py-3 text-sm font-medium ${
              tab === 'moves'
                ? 'text-amber-700 border-b-2 border-amber-700'
                : 'text-gray-500'
            }`}
          >
            棋步记录
          </button>
          <button
            onClick={() => setTab('history')}
            className={`flex-1 py-3 text-sm font-medium ${
              tab === 'history'
                ? 'text-amber-700 border-b-2 border-amber-700'
                : 'text-gray-500'
            }`}
          >
            历史对局
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-3">
          {tab === 'moves' && (
            <div>
              {moves.length === 0 ? (
                <p className="text-sm text-gray-400 text-center mt-8">
                  暂无棋步
                </p>
              ) : (
                <div className="space-y-0.5">
                  {replayStep !== null && (
                    <button
                      onClick={() => onReplayStep(null)}
                      className="w-full text-xs py-1.5 mb-2 bg-amber-100 text-amber-800 rounded hover:bg-amber-200"
                    >
                      ← 返回当前对局
                    </button>
                  )}
                  {moves.map((move, i) => {
                    const piece = move.color === 'B' ? '⚫' : '⚪';
                    const notation = coordToNotation(move.row, move.col);
                    const isActive = replayStep === i;

                    return (
                      <button
                        key={i}
                        onClick={() => onReplayStep(i)}
                        className={`
                          w-full text-left px-2 py-1 rounded text-sm
                          ${isActive ? 'bg-amber-100 font-medium' : 'hover:bg-gray-100'}
                        `}
                      >
                        <span className="text-gray-400 w-6 inline-block">
                          {i + 1}.
                        </span>
                        {piece} {notation}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div>
              {savedGames.length === 0 ? (
                <p className="text-sm text-gray-400 text-center mt-8">
                  暂无收藏对局
                </p>
              ) : (
                <div className="space-y-2">
                  {savedGames.map((game) => (
                    <div
                      key={game.id}
                      className="border rounded-lg p-3 text-sm"
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-medium text-xs">
                          {game.mode === 'pve' ? 'AI 对弈' : '双人模式'}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(game.date).toLocaleDateString('zh-CN')}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 mb-2">
                        结果：
                        {game.result === 'black_wins'
                          ? '黑胜'
                          : game.result === 'white_wins'
                          ? '白胜'
                          : '平局'}
                        {' · '}
                        {game.moves.length} 手
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => onLoadGame(game.moves)}
                          className="flex-1 text-xs py-1 rounded bg-amber-100 text-amber-800 hover:bg-amber-200"
                        >
                          复盘
                        </button>
                        <button
                          onClick={() => onDeleteGame(game.id)}
                          className="flex-1 text-xs py-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200"
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-20 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/MovePanel.tsx
git commit -m "feat: add MovePanel with move list and history tabs"
```

---

### Task 8: API Route

**Files:**
- Create: `src/app/api/ai-move/route.ts`

- [ ] **Step 1: Write API Route**

```ts
// src/app/api/ai-move/route.ts
import { NextResponse } from 'next/server';

const BOARD_SIZE = 15;
const TIMEOUT_MS = 15000;

const SYSTEM_PROMPT = `You are playing Gomoku (五子棋) on a 15×15 board. 
The board is a 2D array where null = empty, "B" = black, "W" = white.
You are playing as the current player shown.

Rules:
- You must place your piece on an empty cell (null).
- Win by getting five in a row (horizontal, vertical, or diagonal).
- Block your opponent's four-in-a-row threats.
- Extend your own lines toward five.

Respond with ONLY a JSON object:
{"row": <0-14>, "col": <0-14>}

No explanation. No markdown. Just the JSON.`;

export async function POST(request: Request) {
  const apiKey = process.env.AI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'AI_API_KEY not configured' },
      { status: 400 }
    );
  }

  let body: {
    board: (null | 'B' | 'W')[][];
    currentPlayer: 'B' | 'W';
    history: unknown[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { board, currentPlayer, history } = body;

  if (!board || !Array.isArray(board) || board.length !== BOARD_SIZE) {
    return NextResponse.json({ error: 'Invalid board' }, { status: 400 });
  }

  const userMessage = JSON.stringify({
    board,
    currentPlayer,
    moveHistory: history,
    instruction: `You are ${currentPlayer}. Choose your next move.`,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(
      'https://api.deepseek.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
          ],
          temperature: 0.3,
          max_tokens: 100,
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      return NextResponse.json(
        { error: `AI API error: ${response.status}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim() || '';

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'AI response did not contain valid JSON' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const { row, col } = parsed;

    if (
      typeof row !== 'number' ||
      typeof col !== 'number' ||
      row < 0 ||
      row >= BOARD_SIZE ||
      col < 0 ||
      col >= BOARD_SIZE
    ) {
      return NextResponse.json(
        { error: `AI returned invalid coordinates: (${row}, ${col})` },
        { status: 502 }
      );
    }

    if (board[row][col] !== null) {
      return NextResponse.json(
        { error: `AI chose occupied cell: (${row}, ${col})` },
        { status: 502 }
      );
    }

    return NextResponse.json({ row, col });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        { error: 'AI request timed out' },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to reach AI service' },
      { status: 502 }
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/api/ai-move/route.ts
git commit -m "feat: add AI move API route with DeepSeek integration"
```

---

### Task 9: Main Page Integration

**Files:**
- Create/Replace: `src/app/page.tsx`
- Create/Replace: `src/app/layout.tsx`
- Create/Replace: `src/app/globals.css`

- [ ] **Step 1: Write main page**

```tsx
// src/app/page.tsx
'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import Board from '@/components/Board';
import StatusBar from '@/components/StatusBar';
import Controls from '@/components/Controls';
import MovePanel from '@/components/MovePanel';
import { useGameState } from '@/hooks/useGameState';
import { formatMovesForClipboard } from '@/lib/game-logic';
import { loadSavedGames, saveGame, deleteGame } from '@/lib/storage';
import { Move, SavedGame } from '@/lib/types';

export default function Home() {
  const {
    state,
    placePiece,
    setAiThinking,
    setMode,
    setPlayerColor,
    reset,
    undo,
    setReplayStep,
  } = useGameState();

  const [savedGames, setSavedGames] = useState<SavedGame[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState<(() => void) | null>(null);
  const [hasApiKey, setHasApiKey] = useState(true);
  const aiRetryRef = useRef(0);

  // Check for API key
  useEffect(() => {
    async function checkApiKey() {
      try {
        const res = await fetch('/api/ai-move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            board: Array(15)
              .fill(null)
              .map(() => Array(15).fill(null)),
            currentPlayer: 'B',
            history: [],
          }),
        });
        const data = await res.json();
        if (data.error?.includes('not configured')) {
          setHasApiKey(false);
        }
      } catch {
        // Network error doesn't mean no key
      }
    }
    checkApiKey();
  }, []);

  // Load saved games on mount
  useEffect(() => {
    setSavedGames(loadSavedGames());
  }, []);

  // Trigger AI move
  useEffect(() => {
    if (
      state.mode !== 'pve' ||
      state.currentPlayer === state.playerColor ||
      state.gameStatus !== 'playing' ||
      state.isAiThinking
    ) {
      return;
    }

    setAiThinking(true);
    aiRetryRef.current = 0;

    async function requestAiMove() {
      try {
        const res = await fetch('/api/ai-move', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            board: state.board,
            currentPlayer: state.currentPlayer,
            history: state.moves,
          }),
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        placePiece(data.row, data.col);
      } catch (err) {
        if (aiRetryRef.current === 0) {
          aiRetryRef.current = 1;
          return requestAiMove();
        }
        showToast(
          `AI 响应异常: ${err instanceof Error ? err.message : '请重试或切换双人模式'}`
        );
      } finally {
        setAiThinking(false);
      }
    }

    requestAiMove();
  }, [
    state.currentPlayer,
    state.mode,
    state.playerColor,
    state.gameStatus,
    state.isAiThinking,
    state.board,
    state.moves,
    placePiece,
    setAiThinking,
  ]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }, []);

  const handleCellClick = useCallback(
    (row: number, col: number) => {
      if (
        state.mode === 'pve' &&
        state.currentPlayer !== state.playerColor
      ) {
        return;
      }
      placePiece(row, col);
    },
    [state.mode, state.playerColor, state.currentPlayer, placePiece]
  );

  const handleModeToggle = useCallback(() => {
    if (!hasApiKey) return;
    if (state.moves.length > 0) {
      setShowConfirm(() => () => {
        setMode(state.mode === 'pvp' ? 'pve' : 'pvp');
        setShowConfirm(null);
      });
    } else {
      setMode(state.mode === 'pvp' ? 'pve' : 'pvp');
    }
  }, [state.mode, state.moves.length, setMode, hasApiKey]);

  const handlePlayerColorToggle = useCallback(() => {
    if (state.moves.length > 0) {
      setShowConfirm(() => () => {
        setPlayerColor(state.playerColor === 'B' ? 'W' : 'B');
        setShowConfirm(null);
      });
    } else {
      setPlayerColor(state.playerColor === 'B' ? 'W' : 'B');
    }
  }, [state.playerColor, state.moves.length, setPlayerColor]);

  const handleReset = useCallback(() => {
    if (state.moves.length > 0) {
      setShowConfirm(() => () => {
        reset();
        setShowConfirm(null);
      });
    } else {
      reset();
    }
  }, [state.moves.length, reset]);

  const handleSave = useCallback(() => {
    try {
      const updated = saveGame(state.moves, state.mode, state.gameStatus);
      setSavedGames(updated);
      showToast('棋局已收藏');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '收藏失败');
    }
  }, [state.moves, state.mode, state.gameStatus, showToast]);

  const handleCopyMoves = useCallback(async () => {
    try {
      const text = formatMovesForClipboard(state.moves);
      await navigator.clipboard.writeText(text);
      showToast('已复制');
    } catch {
      showToast('复制失败');
    }
  }, [state.moves, showToast]);

  const handleDeleteGame = useCallback((id: string) => {
    const updated = deleteGame(id);
    setSavedGames(updated);
  }, []);

  const handleLoadGame = useCallback(
    (moves: Move[]) => {
      reset();
      // Replay each move
      for (const move of moves) {
        placePiece(move.row, move.col);
      }
    },
    [reset, placePiece]
  );

  const isBoardDisabled =
    state.gameStatus !== 'playing' ||
    state.isAiThinking ||
    state.replayStep !== null;

  return (
    <main className="min-h-screen bg-amber-50 flex flex-col items-center p-4">
      <h1 className="text-xl font-bold text-amber-900 mb-4">五子棋</h1>

      <StatusBar
        currentPlayer={state.currentPlayer}
        mode={state.mode}
        playerColor={state.playerColor}
        gameStatus={state.gameStatus}
        isAiThinking={state.isAiThinking}
        replayStep={state.replayStep}
      />

      <div className="my-3">
        <Controls
          mode={state.mode}
          gameStatus={state.gameStatus}
          isAiThinking={state.isAiThinking}
          replayStep={state.replayStep}
          canUndo={state.moves.length > 0 && state.gameStatus === 'playing'}
          hasApiKey={hasApiKey}
          movesCount={state.moves.length}
          onModeToggle={handleModeToggle}
          onPlayerColorToggle={handlePlayerColorToggle}
          onReset={handleReset}
          onUndo={undo}
          onSave={handleSave}
          onCopyMoves={handleCopyMoves}
        />
      </div>

      <div className="flex-1 flex items-start justify-center pr-0 md:pr-8">
        <Board
          board={state.board}
          moves={state.moves}
          winLine={state.winLine}
          replayStep={state.replayStep}
          disabled={isBoardDisabled}
          onCellClick={handleCellClick}
        />
      </div>

      <MovePanel
        moves={state.moves}
        replayStep={state.replayStep}
        savedGames={savedGames}
        onReplayStep={setReplayStep}
        onLoadGame={handleLoadGame}
        onDeleteGame={handleDeleteGame}
      />

      {/* Confirm dialog */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-lg p-6 shadow-xl max-w-sm mx-4">
            <p className="text-sm text-gray-700 mb-4">
              切换模式将重置当前对局，确定继续？
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowConfirm(null)}
                className="px-4 py-2 text-sm rounded-md bg-gray-100 hover:bg-gray-200"
              >
                取消
              </button>
              <button
                onClick={() => showConfirm()}
                className="px-4 py-2 text-sm rounded-md bg-amber-600 text-white hover:bg-amber-700"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-gray-800 text-white text-sm px-4 py-2 rounded-lg shadow-lg animate-fade-in">
          {toast}
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 2: Write layout**

```tsx
// src/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '五子棋 · AI 对弈',
  description: '支持大模型 AI 对弈的现代五子棋',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 3: Write globals.css**

```css
/* src/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translate(-50%, 10px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}

.animate-fade-in {
  animation: fade-in 0.2s ease-out;
}
```

- [ ] **Step 4: Verify build**

```bash
npm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 5: Start dev server and test manually**

```bash
npm run dev
```

Visit `http://localhost:3000`:
- Board renders as 15×15 grid
- Click to place black piece
- Status bar shows turn indicator
- Sidebar toggles open/close
- Controls visible and functional

- [ ] **Step 6: Commit**

```bash
git add src/app/page.tsx src/app/layout.tsx src/app/globals.css
git commit -m "feat: integrate main page with all components"
```

---

### Task 10: Final Polish

**Files:**
- Modify: `.gitignore`

- [ ] **Step 1: Update .gitignore**

```bash
# Check .gitignore covers sensitive files
grep -q ".env.local" .gitignore || echo ".env.local" >> .gitignore
grep -q ".superpowers" .gitignore || echo ".superpowers/" >> .gitignore
```

- [ ] **Step 2: Final verification**

```bash
npm run build
npm test
```

Expected: Clean build, all tests pass.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: update gitignore and final polish"
```

---

## Verification Checklist

After implementation, verify manually:

- [ ] PvP mode: alternating black/white pieces work
- [ ] PvE mode: AI responds after player move (requires API key in `.env.local`)
- [ ] Win detection: five in a row highlights with red ring, game stops
- [ ] Undo: removes 1 move (PvP) or 2 moves (PvE)
- [ ] Reset: clears board, same mode preserved
- [ ] Mode toggle: confirm dialog if game in progress
- [ ] Player color toggle: switches player color (resets game)
- [ ] Save game: appears in history tab after game ends
- [ ] Load replay from history: board replays moves
- [ ] Delete history: removes from list
- [ ] Copy moves: clipboard has formatted notation
- [ ] Sidebar: opens, closes, tabs switch correctly
- [ ] No API key: AI mode button shows "⚠️ 未配置 API Key", disabled
- [ ] Mobile (< 768px): board fits screen width, sidebar overlays
- [ ] Cell size >= 44×44px on touch devices
- [ ] AI error with retry: shows toast, doesn't crash
