// src/games/raccoon/stageMap.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { parseStageMap, applyDeathPenalty, judgeRaccoonWinner } from "./stageMap.js";

test("대결 너구리: 사망 시 점수 절반이 상대에게 넘어가며 승패 판정이 정확하다", () => {
  const map = parseStageMap();
  assert.ok(map.items.length >= 10);

  const scores = { p1: 700, p2: 100 };
  const res = applyDeathPenalty(scores, "p1");

  assert.equal(res.stolen, 350);
  assert.deepEqual(scores, { p1: 350, p2: 450 });
  assert.equal(judgeRaccoonWinner(scores).winnerId, "p2");
});
