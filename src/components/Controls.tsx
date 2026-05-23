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
