import './style.css'
import { addScore, judgeWinner } from './gameRules.js'

const scoreText = document.querySelector("#scoreText");
const scoreText2 = document.querySelector("#scoreText");
const p1PlusBtn = document.querySelector("#p1PlusBtn");
const p2PlusBtn = document.querySelector("#p2PlusBtn");
const forceWinBin = document.querySelector("#forceWinBtn");
const reset = document.querySelector("#resetBtn");

const state = {
  p1: 0,
  p2: 0,
};

function render() {
  scoreText.textContent = `1P: ${state.p1}점 | 2P ${state.p2}점 (목표: 50점)`;

  const result = judgeWinner(state.p1, state.p2, 50);

  if(!result.finised) {
    judgeText.textContent = "상태: 경기 진행 중";
  } else if (result.isDraw) {
    judgeText.textContent = "상태: 무승부!";
  } else {
    judgeText.textContent = ` 상태: ${result.winner.toUpperCase()} 승리!`;
  }
}

p1PlusBtn.addEventListener("click", () => {
  state.p1 = addScore(state.p1, 10, 50);
  render();
});

p2PlusBtn.addEventListener("click", () => {
  state.p2 = addScore(state.p2, 10, 50);
  render();
});

// 디버그 버튼: 40:40 동점 직전 상황을 클릭 한 번으로 만든다
forceWinBtn.addEventListener("click", () => {
  state.p1 = 40;
  state.p2 = 40;
  render();
});

resetBtn.addEventListener("click", () => {
  state.p1 = 0;
  state.p2 = 0;
  render();
});

render();