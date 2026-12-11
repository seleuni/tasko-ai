// src/games/omok/rules.js
import { BOARD_SIZE, EMPTY, isInside } from "./board.js";

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

function collectOneSide(board, startRow, startCol, dr, dc, stone) {
  const cells = [];
  let row = startRow + dr;
  let col = startCol + dc;

  while (isInside(row, col) && board[row][col] === stone) {
    cells.push({ row, col });
    row = row + dr;
    col = col + dc;
  }

  return cells;
}

export function checkWin(board, row, col, stone, exactFive = false) {
  for (const dir of DIRECTIONS) {
    const dr = dir[0];
    const dc = dir[1];

    const forward = collectOneSide(board, row, col, dr, dc, stone);
    const backward = collectOneSide(board, row, col, -dr, -dc, stone);
    const line = [...backward.reverse(), { row, col }, ...forward];

    const isWin = exactFive ? line.length === 5 : line.length >= 5;
    if (isWin) {
      return { won: true, line };
    }
  }

  return { won: false, line: [] };
}

export function isBoardFull(board) {
  for (let row = 0; row < BOARD_SIZE; row = row + 1) {
    for (let col = 0; col < BOARD_SIZE; col = col + 1) {
      if (board[row][col] === EMPTY) {
        return false;
      }
    }
  }
  return true;
}
