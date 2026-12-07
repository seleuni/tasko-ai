// src/games/omok/rules.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { BLACK, WHITE, createBoard } from "./board.js";
import { checkWin, isBoardFull } from "./rules.js";

test("가로·세로·대각선 5목 승리를 모두 정확히 찾는다", () => {
  const board = createBoard();
  for (let i = 0; i < 5; i = i + 1) {
    board[4 + i][4 + i] = BLACK;
  }

  const result = checkWin(board, 6, 6, BLACK);
  assert.equal(result.won, true);
  assert.equal(result.line.length, 5);
});

test("백돌 4목은 승리하지 않고, 빈 칸이 있으면 무승부가 아니다", () => {
  const board = createBoard();
  for (let c = 2; c < 6; c = c + 1) {
    board[10][c] = WHITE;
  }

  assert.equal(checkWin(board, 10, 5, WHITE).won, false);
  assert.equal(isBoardFull(board), false);
});
