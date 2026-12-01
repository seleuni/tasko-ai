import './style.css'
import {isRectHit, isCircleHit, pixelToCell} from "./collision.js";

const WIDTH = 640;
const HEIGHT = 400;
const CELL_SIZE = 40;

const canvas = document.querySelector("#stage");
const dpr = window.devicePixelRatio || 1;
canvas.width = WIDTH * dpr;
canvas.height = HEIGHT * dpr;
canvas.style.width = `${WIDTH}px`;
canvas.style.height = `${HEIGHT}px`;

const ctx = canvas.getContext("2d");
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

const statusEl = document.querySelector("#status");

//현재 눌려 있는 키를 저장하는 집합
const pressedKeys = new Set();

const state = {
  player: { x: 60, y: 60, w: 36, h: 36, speed: 240},
  wall: {x: 260, y:120, w:120, h:160},
  coins: [
    {x: 480, y: 100, radius: 14},
    {x: 520, y:280, radius: 14},
  ],
  hoverCell: null,
  score: 0,
  hitWall:false,
};

//마우스 이벤트의 화면 자표를 캔버스 논리 좌표로 변환한다.
function getCanvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  return{x,y};
}
 
window.addEventListener("keydown", (event) => {
  if (
    event.key === "ArrowUp"||
    event.key === "ArrowDown"||
    event.key === "ArrowLeft"||
    event.key === "ArrowRight"
  ) {
    event.preventDefault(); //방향키로 화면이 스크롤되는 것을 막는다.
  }
  pressedKeys.add(event.key.toLowerCase());
});

window.addEventListener("keyup", (event)=> {
  pressedKeys.delete(event.key.toLowerCase());
});

canvas.addEventListener("mousemove", (event)=> {
  const point = getCanvasPoint(event);
  state.hoverCell = pixelToCell(point.x, point.y, CELL_SIZE);
});

canvas.addEventListener("mouseleave", ()=> {
  state.hoverCell = null;
});

canvas.addEventListener("click", (event)=> {
  const point = getCanvasPoint(event);
  state.coins.push({ x:point.x, y:point.y, radius:14});
});

function update(dt) {
  let moveX = 0;
  let moveY = 0;

  if (pressedKeys.has("arrowleft")|| pressedKeys.has("a")) {
    moveX = moveX -1;
  }
  if (pressedKeys.has("arrowright")|| pressedKeys.has("d")) {
    moveX = moveX + 1;
  }
  if (pressedKeys.has("arrowup")|| pressedKeys.has("w")) {
    moveY = moveY -1;
  }
  if (pressedKeys.has("arrowdown")|| pressedKeys.has("s")) {
    moveY = moveY +1;
  }

//이동 후 위치를 먼저 계산해보고 벽과 부딪히지 않을 때만 반영한다.
const nextPlayer = {
  x: state.player.x + moveX * state.player.speed * dt,
  y: state.player.y + moveY * state.player.speed * dt,
  w: state.player.w,
  h: state.player.h,
};

//화면 바깥으로 나가지 않게 가둔다.
if (nextPlayer.x <0) nextPlayer.x = 0;
if (nextPlayer.x + nextPlayer.w > WIDTH) nextPlayer.x = WIDTH - nextPlayer.w;
if (nextPlayer.y <0) nextPlayer.y = 0;
if (nextPlayer.y + nextPlayer.h > HEIGHT) nextPlayer.y = HEIGHT - nextPlayer.h;

//장애물 벽과 사각형(AABB) 충돌 검사
if (isRectHit(nextPlayer, state.wall)) {
  state.hitWall = true; 
} else {
  state.hitWall = false;
  state.player.x = nextPlayer.x;
  state.player.y = nextPlayer.y;
}

// 플레이어 중심을 원으로 보고 코인과 원 충돌 검사
const playerCircle = {
  x: state.player.x + state.player.w /2,
  y: state.player.y + state.player.h /2,
  radius: state.player.w /2,
};

const remainingCoins =[];
for (const coin of state.coins) {
  if (isCircleHit(playerCircle, coin)) {
    state.score = state.score + 10;
  } else {
    remainingCoins.push(coin);
  }
}
state.coins = remainingCoins;
}

function render() {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // 배경 격자 그리기
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 1;
  for (let x = 0; x <= WIDTH; x = x + CELL_SIZE) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= HEIGHT; y = y + CELL_SIZE) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  // 마우스가 올라간 격자 칸 강조
  if (state.hoverCell) {
    ctx.fillStyle = "rgba(59, 130, 246, 0.12)";
    ctx.fillRect(
      state.hoverCell.col * CELL_SIZE,
      state.hoverCell.row * CELL_SIZE,
      CELL_SIZE,
      CELL_SIZE
    );
  }

  // 벽 장애물 그리기 (충돌 중이면 빨간색으로 강조)
  ctx.fillStyle = state.hitWall ? "#ef4444" : "#64748b";
  ctx.fillRect(state.wall.x, state.wall.y, state.wall.w, state.wall.h);

  // 코인 그리기
  for (const coin of state.coins) {
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, coin.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 플레이어 그리기
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(state.player.x, state.player.y, state.player.w, state.player.h);

  const cellText = state.hoverCell
    ? `(${state.hoverCell.row}, ${state.hoverCell.col})`
    : "(-, -)";
  statusEl.textContent = `점수: ${state.score} | 마우스 칸: ${cellText}`;
}

let lastTime = 0;
function gameLoop(now) {
  if (lastTime === 0) lastTime = now;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);