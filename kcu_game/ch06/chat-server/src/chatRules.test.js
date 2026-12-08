// src/chatRules.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_CHAT_LENGTH,
  validateMessage,
  canSendNow,
  formatTime,
} from "./chatRules.js";

test("빈 공백 메시지와 최대 글자 수 초과는 차단한다", () => {
  assert.equal(validateMessage("   ").ok, false);
  assert.equal(validateMessage("a".repeat(MAX_CHAT_LENGTH + 1)).ok, false);

  const good = validateMessage("  안녕하세요!  ");
  assert.equal(good.ok, true);
  assert.equal(good.text, "안녕하세요!");
});

test("전송 쿨다운(600ms) 미만이면 도배로 차단한다", () => {
  assert.equal(canSendNow(0, 1000), true);
  assert.equal(canSendNow(1000, 1300), false);
  assert.equal(canSendNow(1000, 1600), true);
});

test("타임스탬프가 HH:MM 형식으로 변환된다", () => {
  const sample = new Date(2026, 10, 28, 9, 5, 0).getTime();
  assert.equal(formatTime(sample), "09:05");
});
