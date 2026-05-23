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
