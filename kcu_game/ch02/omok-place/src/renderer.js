// src/renderer.js
import {
  BOARD_SIZE,
  EMPTY,
  BLACK,
  PADDING,
  CELL_SIZE,
  CANVAS_SIZE,
  COL_LABELS,
  STAR_POINTS,
} from "./board.js";

export function setupHiDpiCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = CANVAS_SIZE * dpr;
  canvas.height = CANVAS_SIZE * dpr;
  canvas.style.width = `${CANVAS_SIZE}px`;
  canvas.style.height = `${CANVAS_SIZE}px`;

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

//착수한 돌 그리기
function drawStone(ctx, row, col, stone, isPreview = false){
  //오목좌표계 => 캔버스 좌표계
  const x = PADDING + col * CELL_SIZE;
  const y = PADDING + row * CELL_SIZE;
  //바둑돌의 지름은 셀의 88%
  const radius = CELL_SIZE * 0.44;

  //입체감 있게 바둑알 그리기
  ctx.save();
  if (isPreview) {
    ctx.globalAlpha = 0.4;
  } else {
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
  }

  const grad = ctx.createRadialGradient(
    x - radius * 0.3,
    y - radius * 0.3,
    radius * 0.1,
    x,
    y,
    radius
  );

  if (stone === BLACK) {
    grad.addColorStop(0, "#52525b");
    grad.addColorStop(1, "#09090b");
  } else {
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#cbd5e1");
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

//오목판 그리기
export function renderOmok(ctx, state){
//오목판 배경
  ctx.fillStyle = "#e6be7a";
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

//오목판 테두리
  ctx.strokeStyle = "#8c5a2b";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, CANVAS_SIZE - 8, CANVAS_SIZE - 8);

//오목판 격자
  const start = PADDING;
  const end = PADDING + CELL_SIZE * (BOARD_SIZE - 1);

//눈금표
  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 1;
  for (let i = 0; i < BOARD_SIZE; i = i + 1) {
    const pos = PADDING + i * CELL_SIZE;
    ctx.beginPath();
    ctx.moveTo(start, pos);
    ctx.lineTo(end, pos);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(pos, start);
    ctx.lineTo(pos, end);
    ctx.stroke();
  }

//화점
  ctx.fillStyle = "#3b2610";
  for (const point of STAR_POINTS) {
    ctx.beginPath();
    ctx.arc(
      PADDING + point[1] * CELL_SIZE,
      PADDING + point[0] * CELL_SIZE,
      4.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

//착수한 돌
for(let row=0; row<BOARD_SIZE; row++){
  for(let col=0; col<BOARD_SIZE; col++){
    const stone = state.board[row][col];
    if (stone !==EMPTY){
      drawStone(ctx, row, col, stone);
    }
  }
}
//마지막 착수돌 빨강 표시
if (state.history.length > 0) {
  const last = state.history[state.history.length -1];
  const x = PADDING + last.col*CELL_SIZE;
  const y = PADDING + last.row*CELL_SIZE;
  ctx.fillStyle = "red";
  ctx.beginPath();
  ctx.arc(x,y,4.5,0,Math.PI*2);
  ctx.fill();
}

//승부가 결정나면 
if (state.winner !== EMPTY){
  ctx.strokeStyle = "#f59e0b"
  ctx.lineWidth = 4;
  for(const cell of state.winLine){
    const x = PADDING + cell.col * CELL_SIZE;
    const y = PADDING + cell.row * CELL_SIZE;
    ctx.beginPath();
    ctx.arc(x,y, CELL_SIZE * 0.48, 0, Math.PI *2);
    ctx.stroke();
  }
}

//hover
 if (state.hover && state.board[state.hover.row][state.hover.col] === EMPTY) {
    drawStone(ctx, state.hover.row, state.hover.col, state.turn, true);
  }
}
