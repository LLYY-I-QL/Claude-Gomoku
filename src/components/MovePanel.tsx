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
