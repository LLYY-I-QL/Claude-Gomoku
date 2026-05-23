// src/app/api/ai-move/route.ts
import { NextResponse } from 'next/server';

const BOARD_SIZE = 15;
const TIMEOUT_MS = 15000;

const SYSTEM_PROMPT = `You are playing Gomoku (五子棋) on a 15×15 board.
The board is a 2D array where null = empty, "B" = black, "W" = white.
You are playing as the current player shown.

Rules:
- You must place your piece on an empty cell (null).
- Win by getting five in a row (horizontal, vertical, or diagonal).
- Block your opponent's four-in-a-row threats.
- Extend your own lines toward five.

Respond with ONLY a JSON object:
{"row": <0-14>, "col": <0-14>}

No explanation. No markdown. Just the JSON.`;

export async function POST(request: Request) {
  const apiKey = process.env.AI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'AI_API_KEY not configured' },
      { status: 400 }
    );
  }

  let body: {
    board: (null | 'B' | 'W')[][];
    currentPlayer: 'B' | 'W';
    history: unknown[];
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { board, currentPlayer, history } = body;

  if (!board || !Array.isArray(board) || board.length !== BOARD_SIZE) {
    return NextResponse.json({ error: 'Invalid board' }, { status: 400 });
  }

  const userMessage = JSON.stringify({
    board,
    currentPlayer,
    moveHistory: history,
    instruction: `You are ${currentPlayer}. Choose your next move.`,
  });

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(
      'https://api.deepseek.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
          ],
          temperature: 0.3,
          max_tokens: 100,
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    if (!response.ok) {
      return NextResponse.json(
        { error: `AI API error: ${response.status}` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim() || '';

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json(
        { error: 'AI response did not contain valid JSON' },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const { row, col } = parsed;

    if (
      typeof row !== 'number' ||
      typeof col !== 'number' ||
      row < 0 ||
      row >= BOARD_SIZE ||
      col < 0 ||
      col >= BOARD_SIZE
    ) {
      return NextResponse.json(
        { error: `AI returned invalid coordinates: (${row}, ${col})` },
        { status: 502 }
      );
    }

    if (board[row][col] !== null) {
      return NextResponse.json(
        { error: `AI chose occupied cell: (${row}, ${col})` },
        { status: 502 }
      );
    }

    return NextResponse.json({ row, col });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      return NextResponse.json(
        { error: 'AI request timed out' },
        { status: 504 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to reach AI service' },
      { status: 502 }
    );
  }
}
