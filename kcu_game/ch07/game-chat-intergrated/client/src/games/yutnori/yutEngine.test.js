// src/games/yutnori/yutEngine.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { START_WAIT, GOAL } from "./yutGraph.js";
import { YUT_TABLE } from "./yutStick.js";
import { createYutState, applyThrow, applyMove } from "./yutEngine.js";

test("윷놀이 핵심 흐름: 업기 · 잡기 · 추가 턴 · 완주 승리가 정확히 동작한다", () => {
  const state = createYutState();

  // 홍팀 말 1개를 5번(우상단)에 두고 청팀이 모(5)로 잡기
  state.pieces.find((p) => p.id === "red-0").node = 5;
  applyThrow(state, YUT_TABLE.mo);
  assert.equal(state.throwsLeft, 1); // 모 보너스 1회 추가

  applyThrow(state, YUT_TABLE.do);
  assert.equal(state.phase, "move");

  // 모(5)로 blue-0을 5번 칸에 보내 red-0을 잡는다 -> 다시 던지기(throw) 상태
  const captureRes = applyMove(state, "blue-0", 0);
  assert.equal(captureRes.capturedCount, 1);
  assert.equal(state.pieces.find((p) => p.id === "red-0").node, START_WAIT);
  assert.equal(state.phase, "throw");

  // 4개 완주 직전 시나리오 확인
  for (let i = 0; i < 3; i = i + 1) {
    state.pieces.find((p) => p.id === `blue-${i}`).node = GOAL;
  }
  state.pieces.find((p) => p.id === "blue-3").node = 0;
  state.phase = "move";
  state.throwsLeft = 0;
  state.pendingThrows = [YUT_TABLE.do];

  const winRes = applyMove(state, "blue-3", 0);
  assert.equal(winRes.winner, "blue");
  assert.equal(state.phase, "ended");
});
