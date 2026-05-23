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
