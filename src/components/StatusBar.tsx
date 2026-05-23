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
