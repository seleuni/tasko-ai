// src/games/board-draw/drawState.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeRect,
  isFarEnough,
  normalizePoints,
  denormalizePoints,
  createPointBatcher,
} from "./drawState.js";

test("역방향 드래그 사각형이 양수 크기로 정규화된다", () => {
  assert.deepEqual(normalizeRect(300, 200, 100, 50), {
    x: 100,
    y: 50,
    width: 200,
    height: 150,
  });
});

test("좌표 정규화와 거리 필터링, 배처가 정확히 동작한다", () => {
  assert.equal(isFarEnough(10, 10, 11, 11, 3), false);
  assert.equal(isFarEnough(10, 10, 14, 14, 3), true);

  const norm = normalizePoints([160, 100, 640, 300], 640, 400);
  assert.deepEqual(norm, [0.25, 0.25, 1, 0.75]);
  assert.deepEqual(denormalizePoints(norm, 640, 400), [160, 100, 640, 300]);

  const chunks = [];
  const batcher = createPointBatcher(40, (c) => chunks.push(c));
  batcher.push(0.1, 0.2);
  batcher.push(0.3, 0.4);
  batcher.flush();
  batcher.clear();
  assert.deepEqual(chunks, [[0.1, 0.2, 0.3, 0.4]]);
});
