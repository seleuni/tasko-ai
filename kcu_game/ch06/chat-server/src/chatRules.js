// src/chatRules.js

export const MAX_CHAT_LENGTH = 200;
export const COOLDOWN_MS = 600;

// 채팅 메시지 입력값을 검사하고 앞뒤 공백을 정리한다
export function validateMessage(rawText) {
  if (typeof rawText !== "string") {
    return { ok: false, reason: "문자열 메시지만 보낼 수 있습니다." };
  }

  const text = rawText.trim();
  if (text.length === 0) {
    return { ok: false, reason: "빈 메시지는 보낼 수 없습니다." };
  }

  if (text.length > MAX_CHAT_LENGTH) {
    return {
      ok: false,
      reason: `메시지는 최대 ${MAX_CHAT_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  return { ok: true, text };
}

// 도배 방지: 직전 전송 시각으로부터 COOLDOWN_MS가 지났는지 확인한다
export function canSendNow(lastSentAt, now) {
  if (!lastSentAt) return true;
  return now - lastSentAt >= COOLDOWN_MS;
}

// 타임스탬프(ms)를 "HH:MM" 문자열로 바꾼다
export function formatTime(timestamp) {
  const date = new Date(timestamp);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}
