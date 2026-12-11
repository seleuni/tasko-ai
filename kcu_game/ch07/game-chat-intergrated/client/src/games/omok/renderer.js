// src/games/omok/renderer.js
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

function drawStone(ctx, row, col, stone, isPreview = false) {
  const x = PADDING + col * CELL_SIZE;
  const y = PADDING + row * CELL_SIZE;
  const radius = CELL_SIZE * 0.44;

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

export function renderOmok(ctx, state, canInteract) {
  ctx.fillStyle = "#e6be7a";
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

  ctx.strokeStyle = "#8c5a2b";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, CANVAS_SIZE - 8, CANVAS_SIZE - 8);

  const start = PADDING;
  const end = PADDING + CELL_SIZE * (BOARD_SIZE - 1);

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

  ctx.fillStyle = "#5c3d1e";
  ctx.font = "12px Malgun Gothic, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < BOARD_SIZE; i = i + 1) {
    const pos = PADDING + i * CELL_SIZE;
    ctx.fillText(COL_LABELS[i], pos, 20);
    ctx.fillText(String(i + 1), 18, pos);
  }

  for (let row = 0; row < BOARD_SIZE; row = row + 1) {
    for (let col = 0; col < BOARD_SIZE; col = col + 1) {
      const stone = state.board[row][col];
      if (stone !== EMPTY) {
        drawStone(ctx, row, col, stone);
      }
    }
  }

  if (state.history.length > 0 && state.winner === EMPTY) {
    const last = state.history[state.history.length - 1];
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(
      PADDING + last.col * CELL_SIZE,
      PADDING + last.row * CELL_SIZE,
      4.5,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  if (state.winLine.length > 0) {
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 4;
    for (const cell of state.winLine) {
      ctx.beginPath();
      ctx.arc(
        PADDING + cell.col * CELL_SIZE,
        PADDING + cell.row * CELL_SIZE,
        CELL_SIZE * 0.48,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
  }

  if (canInteract && state.hover && state.board[state.hover.row][state.hover.col] === EMPTY) {
    drawStone(ctx, state.hover.row, state.hover.col, state.turn, true);
  }
}
