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
