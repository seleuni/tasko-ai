// src/chat/mountChat.js
import { MAX_CHAT_LENGTH, validateMessage, canSendNow, formatTime } from "./chatRules.js";

// 재사용 가능한 채팅 모듈 (7장 게임+채팅 결합에서도 그대로 사용한다)
export function mountChat(container, socket, options = {}) {
  const roomId = options.roomId || "room-1";
  const nickname = options.nickname || "익명";

  const root = document.createElement("div");
  root.className = "chat-root";
  root.innerHTML = `
    <div class="chat-messages" data-role="list"></div>
    <button type="button" class="unread-btn" data-role="unreadBtn">새 메시지 ↓</button>
    <form class="chat-form" data-role="form">
      <input
        type="text"
        data-role="input"
        maxlength="${MAX_CHAT_LENGTH}"
        placeholder="메시지 입력 (Enter 전송, Esc 게임 복귀)"
        autocomplete="off"
      />
      <button type="submit" data-role="sendBtn">전송</button>
    </form>
    <div class="chat-footer">
      <span class="chat-error" data-role="error"></span>
      <span data-role="counter">0 / ${MAX_CHAT_LENGTH}</span>
    </div>
  `;

  container.innerHTML = "";
  container.appendChild(root);

  const listEl = root.querySelector('[data-role="list"]');
  const unreadBtn = root.querySelector('[data-role="unreadBtn"]');
  const formEl = root.querySelector('[data-role="form"]');
  const inputEl = root.querySelector('[data-role="input"]');
  const sendBtn = root.querySelector('[data-role="sendBtn"]');
  const errorEl = root.querySelector('[data-role="error"]');
  const counterEl = root.querySelector('[data-role="counter"]');

  let unreadCount = 0;
  let lastSentAt = 0;
  let isDestroyed = false;

  function isNearBottom() {
    const gap = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight;
    return gap < 48;
  }

  function scrollToBottom() {
    listEl.scrollTop = listEl.scrollHeight;
    unreadCount = 0;
    unreadBtn.style.display = "none";
  }

  // XSS를 막기 위해 모든 텍스트는 innerHTML이 아니라 textContent로 출력한다
  function renderMessage(msg) {
    const shouldStick = isNearBottom() || msg.senderId === socket.id;
    const row = document.createElement("div");

    if (msg.type === "system") {
      row.className = "msg-row system";
      const pill = document.createElement("span");
      pill.className = `msg-system-pill ${msg.level || ""}`.trim();
      pill.textContent = `[${formatTime(msg.timestamp)}] ${msg.text}`;
      row.appendChild(pill);
    } else {
      const isMine = msg.senderId === socket.id;
      row.className = isMine ? "msg-row mine" : "msg-row";

      const meta = document.createElement("div");
      meta.className = "msg-meta";
      meta.textContent = `${msg.nickname} · ${formatTime(msg.timestamp)}`;

      const bubble = document.createElement("div");
      bubble.className = "msg-bubble";
      bubble.textContent = msg.text;

      row.appendChild(meta);
      row.appendChild(bubble);
    }

    listEl.appendChild(row);

    if (shouldStick) {
      scrollToBottom();
    } else {
      unreadCount = unreadCount + 1;
      unreadBtn.textContent = `새 메시지 ${unreadCount}건 ↓`;
      unreadBtn.style.display = "block";
    }
  }

  function onScroll() {
    if (isNearBottom()) {
      unreadCount = 0;
      unreadBtn.style.display = "none";
    }
  }

  function onUnreadClick() {
    scrollToBottom();
  }

  function onInput() {
    counterEl.textContent = `${inputEl.value.length} / ${MAX_CHAT_LENGTH}`;
    errorEl.textContent = "";
  }

  function onFocus() {
    if (options.onFocusChange) options.onFocusChange(true);
  }

  function onBlur() {
    if (options.onFocusChange) options.onFocusChange(false);
  }

  function onKeyDown(event) {
    if (event.key === "Escape") {
      inputEl.blur();
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    if (!socket.connected) {
      errorEl.textContent = "서버와 연결이 끊어졌습니다.";
      return;
    }

    const now = Date.now();
    if (!canSendNow(lastSentAt, now)) {
      errorEl.textContent = "잠시 후 다시 보내세요.";
      return;
    }

    const check = validateMessage(inputEl.value);
    if (!check.ok) {
      errorEl.textContent = check.reason;
      return;
    }

    lastSentAt = now;
    socket.emit("chat:send", { roomId, text: check.text });
    inputEl.value = "";
    counterEl.textContent = `0 / ${MAX_CHAT_LENGTH}`;
    errorEl.textContent = "";
  }

  function onServerMessage(msg) {
    renderMessage(msg);
  }

  function onServerError(err) {
    errorEl.textContent = err.message || "전송 오류가 발생했습니다.";
  }

  function onConnect() {
    inputEl.disabled = false;
    sendBtn.disabled = false;
    socket.emit("chat:join", { roomId, nickname });
  }

  function onDisconnect() {
    inputEl.disabled = true;
    sendBtn.disabled = true;
  }

  listEl.addEventListener("scroll", onScroll);
  unreadBtn.addEventListener("click", onUnreadClick);
  inputEl.addEventListener("input", onInput);
  inputEl.addEventListener("focus", onFocus);
  inputEl.addEventListener("blur", onBlur);
  inputEl.addEventListener("keydown", onKeyDown);
  formEl.addEventListener("submit", onSubmit);

  socket.on("chat:message", onServerMessage);
  socket.on("chat:error", onServerError);
  socket.on("connect", onConnect);
  socket.on("disconnect", onDisconnect);

  if (socket.connected) {
    onConnect();
  }

  return {
    addSystemLog(text, level = "info") {
      renderMessage({
        id: `local-${Date.now()}`,
        type: "system",
        level,
        text,
        timestamp: Date.now(),
      });
    },
    focusInput() {
      inputEl.focus();
    },
    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;

      listEl.removeEventListener("scroll", onScroll);
      unreadBtn.removeEventListener("click", onUnreadClick);
      inputEl.removeEventListener("input", onInput);
      inputEl.removeEventListener("focus", onFocus);
      inputEl.removeEventListener("blur", onBlur);
      inputEl.removeEventListener("keydown", onKeyDown);
      formEl.removeEventListener("submit", onSubmit);

      socket.off("chat:message", onServerMessage);
      socket.off("chat:error", onServerError);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);

      container.innerHTML = "";
    },
  };
}
