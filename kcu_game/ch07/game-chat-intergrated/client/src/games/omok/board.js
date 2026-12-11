// src/games/omok/board.js
export const BOARD_SIZE = 15;
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export const PADDING = 40;
export const CELL_SIZE = 36;
export const CANVAS_SIZE = PADDING * 2 + CELL_SIZE * (BOARD_SIZE - 1); // 584px
export const COL_LABELS = "ABCDEFGHIJKLMNO";

export const STAR_POINTS = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];

export function createBoard() {
  const board = [];
  for (let row = 0; row < BOARD_SIZE; row = row + 1) {
    const line = [];
    for (let col = 0; col < BOARD_SIZE; col = col + 1) {
      line.push(EMPTY);
    }
    board.push(line);
  }
  return board;
}

export function createGameState() {
  return {
    board: createBoard(),
    turn: BLACK,
    history: [],
    winner: EMPTY,
    winLine: [],
    isDraw: false,
    hover: null,
  };
}

export function isInside(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function pixelToIntersection(x, y) {
  const col = Math.round((x - PADDING) / CELL_SIZE);
  const row = Math.round((y - PADDING) / CELL_SIZE);
  if (!isInside(row, col)) return null;

  const centerX = PADDING + col * CELL_SIZE;
  const centerY = PADDING + row * CELL_SIZE;
  if (Math.hypot(x - centerX, y - centerY) > CELL_SIZE * 0.45) {
    return null;
  }
  return { row, col };
}

export function formatCoord(row, col) {
  return `${COL_LABELS[col]}${row + 1}`;
}

export function getStoneName(stone) {
  return stone === BLACK ? "흑돌" : "백돌";
}
