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

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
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
    showToast,
  ]);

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
