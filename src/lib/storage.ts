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
