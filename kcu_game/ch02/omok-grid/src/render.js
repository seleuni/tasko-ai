// src/renderer.js
import {
  BOARD_SIZE,
  PADDING,
  CELL_SIZE,
  CANVAS_SIZE,
  COL_LABELS,
  STAR_POINTS,
} from "./board.js";

//모니터 최적화된 컨텍스트 구하기 (붓 구하기)
export function setupHiDpiCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = CANVAS_SIZE * dpr;
  canvas.height = CANVAS_SIZE * dpr;
  canvas.style.width = `${CANVAS_SIZE}px`;
  canvas.style.height = `${CANVAS_SIZE}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
//오목판 배경 그리기
export function drawBoardBackground(ctx, hoverPoint) {
  //배경색 그리기
  ctx.fillStyle = "#e6be7a";
  ctx.fillRect(0,0,CANVAS_SIZE,CANVAS_SIZE);

  //외곽선 
ctx.strokeStyle = "#8c5a2d";
ctx.lineWidth = 3;
ctx.strokeRect(4,4, CANVAS_SIZE-8, CANVAS_SIZE-8);

  //내부선 가로 세로
  const start = PADDING;
  const end = CANVAS_SIZE - PADDING;
  
  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 1;
  for(let i =0; i < BOARD_SIZE; i++) {
    const pos = PADDING + (i* CELL_SIZE);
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
  for(const point of STAR_POINTS) {
    const x = PADDING + point[1] * CELL_SIZE;
    const y = PADDING + point[0] * CELL_SIZE;

    ctx.beginPath();
    ctx.arc(x,y, 4.5,0, Math.PI*2);
    ctx.fill();
  }

  //A3그리기
  ctx.fillStyle = "#5c3d1e";
  ctx.font = "12px Malgun Gothic, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for(let i = 0; i<BOARD_SIZE; i++) {
    const pos = PADDING + i*CELL_SIZE;
    ctx.fillText(COL_LABELS[i], pos, 20);
    ctx.fillText(String(i+1), 18, pos);
  }

  if(hoverPoint) {
    //캔버스좌표계(화면좌표계)로 바꾸기
    const x = PADDING + hoverPoint.col * CELL_SIZE;
    const y = PADDING + hoverPoint.row * CELL_SIZE;

    ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
    ctx.beginPath();
    ctx.arc(x,y,CELL_SIZE*0.43,0,Math.PI*2);
    ctx.fill();
  }

}
