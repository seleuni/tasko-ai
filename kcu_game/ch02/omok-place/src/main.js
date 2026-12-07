// src/main.js
import "./style.css";
import {
  createGameState,
  pixelToIntersection,
  placeStone,
  undoMove,
  getStoneName,
  EMPTY,
} from "./board.js";
import { setupHiDpiCanvas, renderOmok } from "./renderer.js";
import { checkWin } from "./rules.js";

//객체 연결하기
const canvas = document.querySelector("#omokCanvas");
const turnText = document.querySelector("#turnText");
const undoBtn = document.querySelector("#undoBtn");
const resetBtn = document.querySelector("#resetBtn");

const ctx = setupHiDpiCanvas(canvas);
let state = createGameState(); //새 게임 만들기

function render() {
  renderOmok(ctx, state);
  turnText.textContent = `현재차례: ${getStoneName(state.turn)}(${state.history.length}수)`;
}

//이벤트 처리: 한수 무르기
undoBtn.addEventListener("click", 
(event) => {
  if(undoMove(state)) {
    render();
  }
}
);

//이벤트 처리: 다시 시작
resetBtn.addEventListener("click",
  (event)=> {
    state = createGameState();
    render();
  }
);

//이벤트 처리: 마우스 착수
canvas.addEventListener("click",
  (event)=> {
    if(state.winner !== EMPTY) return;
    const p = getCanvasPoint(event);
    const pos = pixelToIntersection(p.x, p.y);
    if(!pos) return;

    if(placeStone(state,pos.row, pos.col)) {
      //방금 놓은 돌 (placeStone이 turn을 이미 바꿨으므로 history에서 가져옴)
      const stone = state.history[state.history.length - 1].stone;
      let winState = checkWin(state.board, pos.row, pos.col, stone);
      if(winState.won === true){
        //승리했다면
        state.winner = stone;
        state.winLine = winState.line;
      }
      render();
    }
  }
)

function getCanvasPoint(event){
  const rect = canvas.getBoundingClientRect();
  return{
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}
//이벤트 처리: 마우스 이동
canvas.addEventListener("mousemove",
  (event)=> {
    const p = getCanvasPoint(event);
    state.hover = pixelToIntersection(p.x, p.y);
    render();
  }
)
//이벤트 처리: 오목판 떠나기
render();