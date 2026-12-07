// src/main.js
import "./style.css";
import { createMockBridge } from "./mockBridge.js";
import { mount, getActiveInstanceCount } from "./games/omok/index.js";

const roleSelect = document.querySelector("#roleSelect");
const mountBtn = document.querySelector("#mountBtn");
const unmountBtn = document.querySelector("#unmountBtn");
const lockBtn = document.querySelector("#lockBtn");
const instanceBadge = document.querySelector("#instanceBadge");
const container = document.querySelector("#gameContainer");
const logList = document.querySelector("#logList");

let currentGame = null;
let currentBridge = null;
let inputLocked = false;

function updateBadge(count){
  instanceBadge.textContent  = `활성인스턴스 ${count}개`;
}

function unmountAll(){
  if(currentGame) {
    //현재 게임이 존재하면
    //게임파괴자 호출
    currentGame.destroy();
    //게임 null
    currentGame= null;
  }
  if(currentBridge){
    currentBridge.close();
    currentBridge = null;
  }
}

//로그 목록에 한 줄 추가 (level: "info" | "win" 등)
function appendLog(text, level = "info"){
  const li = document.createElement("li");
  li.textContent = text;
  li.className = `log-${level}`;
  logList.appendChild(li);
}

//접속 사용자 아이디
mountBtn.addEventListener("click",
  () => {
    unmountAll();
    logList.innerHTML = "";

    //목브릿지 생성
    const role = roleSelect.value;
    currentBridge = createMockBridge(
      "omok-room-1", role, {
      onLog: appendLog,
      onResult(result) {
        if(result.isDraw) {
          appendLog(`[결과보고] 무승부 (${result.moves}수)`)
        } else {
          appendLog(`[결과보고] 승자 ${result.winnerId} (${result.moves}수)`);
        }
      }
    }

    );

    //게임 시작
    currentGame = mount(container, currentBridge, {
      role,
      playerId: role, //선수
      onInstanceChange: updateBadge,
    });

    currentGame.setInputEnabled( !inputLocked);

  }
);

unmountBtn.addEventListener("click", unmountAll);

lockBtn.addEventListener("click",
  ()=>{
    inputLocked = !inputLocked; //!: 반전시키다
    lockBtn.textContent = inputLocked? "입력잠금: 잠김": "입력잠금: 해제됨";
    currentGame.setInputEnabled(!inputLocked);
  }
);

unmountAll();