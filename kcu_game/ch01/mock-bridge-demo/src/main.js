import "./style.css";
import { createMockBridge } from "./mockBridge.js";
import { mount } from "./twoPlayerDemo.js";

const container = document.querySelector("#gameContainer");
const playerSelect = document.querySelector("#playerSelect");
const connectBtn = document.querySelector("#connectBtn");
const disconnectBtn = document.querySelector("#disconnectBtn");
const logList = document.querySelector("#logList");


let currentGame = null;
let bridge = null;

function appendLog(text) {
  const item = document.createElement("li");
  item.textContent = text;
  logList.appendChild(item);
  logList.scrollTop = logList.scrollHeight;
}

function disconnect() {
  if (currentGame) {
    currentGame.destroy();
    currentGame = null;
  }
  if (currentBridge) {
    currentBridge.close();
    currentBridge = null;
  }
  container.textContent = "역할을 고르고 '연결 및 시작'을 누르세요.";
}

connectBtn.addEventListener("click", () => {
  disconnect();
  logList.innerHTML = "";

  const playerId = playerSelect.value;
  currentBridge = createMockBridge("demo-room", playerId, {
    onLog: appendLog,
    onResult(result) {
      appendLog(`[결과 보고] 승자: ${result.winnerId.toUpperCase()}`);
    },
  });

  currentGame = mount(container, currentBridge, { playerId });
});

disconnectBtn.addEventListener("click", disconnect);

// 안내 문구 표시
disconnect();

// 시스템 로그 한 줄 추가
// function addLog(message) {
//   const li = document.createElement("li");
//   li.textContent = message;
//   logList.prepend(li);
// }

// function connect() {
//   // 이미 연결돼 있으면 먼저 정리
//   disconnect(false);

//   const playerId = playerSelect.value;

//   bridge = createMockBridge(ROOM_ID, playerId, {
//     onLog: addLog,
//   });

//   currentGame = mount(container, bridge, { playerId });
//   addLog(`${playerId} 연결 및 시작`);


// function disconnect(log = true) {
//   if (currentGame) {
//     currentGame.destroy();
//     currentGame = null;
//   }
//   if (bridge && typeof bridge.close === "function") {
//     bridge.close();
//   }
//   bridge = null;

//   if (log) {
//     container.textContent = "연결이 해제되었습니다. '연결 및 시작' 버튼을 눌러 다시 시작하세요.";
//     addLog("연결 해제");
//   }
// }

// connectBtn.addEventListener("click", connect);
// disconnectBtn.addEventListener("click", () => disconnect(true));

// // 처음 열면 바로 연결해 보여 준다
// connect();
