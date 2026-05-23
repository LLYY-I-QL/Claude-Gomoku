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
