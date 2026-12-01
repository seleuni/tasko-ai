import "./style.css";
import { createMockBridge } from "./mockBridge.js";
import { mount } from "./twoPlayerDemo.js";

const container = document.querySelector("#gameContainer");
const playerSelect = document.querySelector("#playerSelect");
const connectBtn = document.querySelector("#connectBtn");
const disconnectBtn = document.querySelector("#disconnectBtn");
const logList = document.querySelector("#logList");

const ROOM_ID = "room-1";

let currentGame = null;
let bridge = null;

// 시스템 로그 한 줄 추가
function addLog(message) {
  const li = document.createElement("li");
  li.textContent = message;
  logList.prepend(li);
}

function connect() {
  // 이미 연결돼 있으면 먼저 정리
  disconnect(false);

  const playerId = playerSelect.value;

  bridge = createMockBridge(ROOM_ID, playerId, {
    onLog: addLog,
  });

  currentGame = mount(container, bridge, { playerId });
  addLog(`${playerId} 연결 및 시작`);
}

function disconnect(log = true) {
  if (currentGame) {
    currentGame.destroy();
    currentGame = null;
  }
  if (bridge && typeof bridge.close === "function") {
    bridge.close();
  }
  bridge = null;

  if (log) {
    container.textContent = "연결이 해제되었습니다. '연결 및 시작' 버튼을 눌러 다시 시작하세요.";
    addLog("연결 해제");
  }
}

connectBtn.addEventListener("click", connect);
disconnectBtn.addEventListener("click", () => disconnect(true));

// 처음 열면 바로 연결해 보여 준다
connect();
