// client/src/main.js
import "./style.css";
import { io } from "socket.io-client";
import { createSocketBridge } from "./socketBridge.js";
import { mountChat } from "./mountChat.js";
import { mount as mountOmok } from "./games/omok/index.js";
import { mount as mountBoardDraw } from "./games/board-draw/index.js";
import { mount as mountYutnori } from "./games/yutnori/index.js";
import { mount as mountRaccoon } from "./games/raccoon/index.js";

const SERVER_URL = "http://localhost:4000";

const GAME_MOUNTERS = {
  omok: mountOmok,
  "board-draw": mountBoardDraw,
  yutnori: mountYutnori,
  raccoon: mountRaccoon,
};

const roomInput = document.querySelector("#roomInput");
const nickInput = document.querySelector("#nickInput");
const gameSelect = document.querySelector("#gameSelect");
const roleSelect = document.querySelector("#roleSelect");
const startBtn = document.querySelector("#startBtn");
const stopBtn = document.querySelector("#stopBtn");
const focusBadge = document.querySelector("#focusBadge");
const gameContainer = document.querySelector("#gameContainer");
const chatContainer = document.querySelector("#chatContainer");

let socket = null;
let currentBridge = null;
let currentGame = null;
let currentChat = null;

function updateFocusBadge(isChatFocused) {
  if (isChatFocused) {
    focusBadge.textContent = "포커스: 채팅 입력 중 (게임 키 잠금)";
    focusBadge.classList.add("chat-focus");
  } else {
    focusBadge.textContent = "포커스: 게임 조작 중";
    focusBadge.classList.remove("chat-focus");
  }
}

function getGameRole(gameId, seat) {
  if (gameId === "omok") return seat === "p1" ? "black" : "white";
  if (gameId === "yutnori") return seat === "p1" ? "blue" : "red";
  return seat; // "p1" | "p2"
}

function stopAll() {
  if (currentGame) {
    currentGame.destroy();
    currentGame = null;
  }
  if (currentBridge) {
    currentBridge.close();
    currentBridge = null;
  }
  if (currentChat) {
    currentChat.destroy();
    currentChat = null;
  }
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  updateFocusBadge(false);
  gameContainer.textContent = "게임과 역할을 고르고 '연결 및 게임 시작'을 누르세요.";
  chatContainer.innerHTML = `<p style="padding:16px;color:#64748b;">게임에 연결하면 채팅과 시스템 로그가 여기에 표시됩니다.</p>`;
}

startBtn.addEventListener("click", () => {
  stopAll();

  const roomId = roomInput.value.trim() || "room-1";
  const nickname = nickInput.value.trim() || "익명";
  const gameId = gameSelect.value;
  const seat = roleSelect.value; // "p1" | "p2"

  socket = io(SERVER_URL);

  // 1. 채팅 마운트: 채팅창에 포커스가 들어가면 게임 입력을 자동으로 잠근다!
  currentChat = mountChat(chatContainer, socket, {
    roomId,
    nickname,
    onFocusChange(isChatFocused) {
      updateFocusBadge(isChatFocused);
      if (currentGame) {
        currentGame.setInputEnabled(!isChatFocused);
      }
    },
  });

  // 2. 실제 Socket Bridge 생성 (2~5장 게임 코드는 수정 0줄!)
  currentBridge = createSocketBridge(socket, roomId, seat, {
    onResult(result) {
      if (currentChat) {
        const text = result.isDraw
          ? "경기가 무승부로 종료되었습니다."
          : `최종 승자: ${result.winnerId}`;
        currentChat.addSystemLog(`[결과 수신] ${text}`, "win");
      }
    },
  });

  // 3. 선택한 게임 마운트
  const mountGame = GAME_MOUNTERS[gameId];
  currentGame = mountGame(gameContainer, currentBridge, {
    roomId,
    playerId: seat,
    role: getGameRole(gameId, seat),
    nickname,
    defaultColor: seat === "p1" ? "#2563eb" : "#ea580c",
  });
});

stopBtn.addEventListener("click", stopAll);

// 전역 Enter 단축키: 게임 중 Enter를 누르면 채팅 입력창으로 바로 이동한다
window.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || !currentChat) return;
  const tag = document.activeElement?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON") {
    return;
  }
  event.preventDefault();
  currentChat.focusInput();
});

stopAll();
