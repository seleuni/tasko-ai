// src/games/omok/index.js
import {
  EMPTY,
  BLACK,
  WHITE,
  createGameState,
  pixelToIntersection,
  formatCoord,
  getStoneName,
} from "./board.js";
import { checkWin, isBoardFull } from "./rules.js";
import { setupHiDpiCanvas, renderOmok } from "./renderer.js";

let activeInstanceCount = 0;

export function getActiveInstanceCount() {
  return activeInstanceCount;
}


//마운트
export function mount(container, bridge, options={}) {
  const myRole = options.role === "white"? "white":"black";
  const myStone = myRole === "black"? BLACK: WHITE;
  const myId = options.playerId || myRole;
  const otherId = myRole === "black"? "white":"black";

//화면 생성한다.(상단 상태줄 + 캔버스)
const header = document.createElement("div");
header.style.display = "flex";
header.style.justifyContent = "space-between";
header.style.alignItems = "center";
header.style.width = "574px";
header.style.marginBottom = "10px";

const statusText = document.createElement("strong");
const resetBtn = document.createElement("button");
resetBtn.type = "button";
resetBtn.textContent = "새 판 시작";
resetBtn.style.cssText = "background:#334155;color:#ffffff;padding:6px 12px;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;";

header.appendChild(statusText);
header.appendChild(resetBtn);

const canvas = document.createElement("canvas");
canvas.style.display = "block";
canvas.style.borderRadius = "10px";
canvas.style.cursor = "pointer";

container.innerHTML = "";
container.appendChild(header);
container.appendChild(canvas);

const ctx = setupHiDpiCanvas(canvas);

//새게임 만들기
let state = createGameState();
let inputEnabled = true;
let isDestroyed = false;

//내 차례인가?
function canIPlay(){
  if(!inputEnabled){return false;}
  if(state.winner !== EMPTY || state.isDraw){return false;} //무승부면
  return state.turn === myStone; //내차례인가?
}

function render() {
  renderOmok(ctx, state, canIPlay());
  if(state.winner !==EMPTY){
    statusText.textContent = `${state.winner}님이 승리했습니다.`;
  } else if (state.isDraw){
    statusText.textContent = "무승부입니다.";
  } else {
    //오목 진행중
    const turnHint = state.turn === myStone ? "내차례":"상대차례";
    statusText.textContent= `${turnHint}${state.turn}님의 차례입니다.`;

  }
}

//오목판 착수처리
function applyMove(row, col, fromLocal){
  //승부가 났으면 무승부인 경우 멈춤
  if(state.winner !==EMPTY || state.isDraw) return false;
  //이미 다른 돌이 있으면 멈춤
  if(state.board[row][col] !==EMPTY) return false;

  const stone = state.turn; //놓여진 돌의 색상
  state.board[row][col] = stone;
  state.history.push({row,col, stone}); //기보에 기록

  if(fromLocal) { 
    bridge.sendAction("place", {row,col});
    bridge.emitLog(`${getStoneName(stone)}이 ${formatCoord(row,col)}에 착수했습니다.`);
  }

  //5목이 되었으면
  const result = checkWin(state.board, row, col, stone);
  if(result.won) {
    state.winner = stone;
    state.winLine = result.line;

    if(fromLocal) {
      bridge.emitLog(`${getStoneName(stone)} 5목 완성! 승리했습니다.`, "win");
      bridge.reportResult(
        {
          winnerId: myId,
          loserId: otherId,
          moves: state.history.length,
          isDraw:false,
        }
      );
    }
  } else if(isBoardFull(state.board)) { 
    state.isDraw = true;
    if(fromLocal) {
      bridge.emitLog("225수가 모두 차서 무승부")
      bridge.reportResult(
        {
          winnerId: null, loserId: null, moves: state.history.length, isDraw: true,
        }
      );
    }

  } else{
    //아직 안끝났으면
    //차례바꿈
    state.turn = stone === BLACK ? WHITE : BLACK;
  }
  render();
  return true;
}

//마우스좌표 => 캔버스 좌표 구하기
function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX-rect.left, y: event.clientY-rect.top};
}

//마우스 이동함수
function onMouseMove(event){
  const p = getCanvasPoint(event);
  state.hover = pixelToIntersection(p.x, p.y);
  render();
}

//마우스 영역떠나기
function onMouseLeave(){
  state.hover = null;
  render();
}

//클릭함수
function onClick(event) {
  if(!canIPlay()) return;
  const p = getCanvasPoint(event);
  const pos = pixelToIntersection(p.x, p.y);
  if(pos) {
    applyMove(pos.row, pos.col, true);
  }
}

//재시작함수
function onResetClick() {
  state = createGameState();
  bridge.sendAction("reset", {});
  bridge.emitLog(`${getStoneName(myStone)}이 새판을 시작했습니다.`)
  render();
}

//이벤트처리 마우스 이동
canvas.addEventListener("mousemove", onMouseMove);
//이벤트 마우스 떠나기
canvas.addEventListener("mouseleave", onMouseLeave);
//이벤트 오목판 클릭
canvas.addEventListener("click", onClick);
//이벤트 재시작 클릭
resetBtn.addEventListener("click", onResetClick);

//브릿지로 action 받기
const offAction = bridge.onAction (
  (type, payload) => { 
    if(type === "place") { //돌을 놓으면
      applyMove(payload.row, payload.col, false);
    } else {
      state = createGameState();
      render();
    }
  }
);

//처음 한 번 그리기
render();

//인스턴스 관리
return {
  setInputEnabled(enabled) {

  },
  destroy() {

  },
};

}