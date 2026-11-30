import {clamp, getDistance, lerp, randomInt, pickWeighted} from "./mathUtil.js";

console.log("==1.수학유틸==");
console.log("clamp(120, 0, 100", clamp (120,0,100));

// src/runAll.js
import { clamp, getDistance, lerp, randomInt, pickWeighted } from "./mathUtil.js";
import { createGrid, isInside, getNeighbors } from "./gridDemo.js";
import { createScoreBoard } from "./stateDemo.js";

console.log("=== 1. 수학 유틸 ===");
console.log("clamp(120, 0, 100) =", clamp(120, 0, 100));
console.log("getDistance(0, 0, 3, 4) =", getDistance(0, 0, 3, 4));
console.log("lerp(10, 20, 0.25) =", lerp(10, 20, 0.25));
console.log("randomInt(1, 6) =", randomInt(1, 6));

const yutWeights = [
  { name: "도", weight: 25 },
  { name: "개", weight: 37 },
  { name: "걸", weight: 25 },
  { name: "윷", weight: 6 },
  { name: "모", weight: 7 },
];
console.log("pickWeighted 결과 =", pickWeighted(yutWeights));

console.log("\n=== 2. 2차원 배열 보드 ===");
const board = createGrid(5, 5, 0);
board[2][2] = 1; // 중앙에 돌 놓기
console.log("중앙 값:", board[2][2]);
console.log("(5, 0)은 보드 안인가?", isInside(board, 5, 0));
console.log("(0, 0)의 이웃 칸:", getNeighbors(board, 0, 0));

console.log("\n=== 3. 클로저 상태와 JSON 직렬화 ===");
const scoreBoard = createScoreBoard();
scoreBoard.join("p1");
scoreBoard.join("p2");
scoreBoard.addScore("p1", 10);
scoreBoard.addScore("p2", 25);
scoreBoard.toggleReady("p1");

const snapshot = scoreBoard.getSnapshot();
const jsonText = JSON.stringify(snapshot);
console.log("JSON 문자열:", jsonText);

const restored = JSON.parse(jsonText);
console.log("복원된 p2 점수:", restored.scores.p2);
