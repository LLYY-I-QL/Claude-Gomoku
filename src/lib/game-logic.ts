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
