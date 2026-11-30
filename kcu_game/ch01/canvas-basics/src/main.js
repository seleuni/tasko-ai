import './style.css'
import { setupHiDpiCanvas } from './canvasHelper'

const canvas = document.querySelector("#stage");
const ctx = setupHiDpiCanvas(canvas, 640, 380);

ctx.fillStyle = "#f8fafc"
ctx.fillRect(0, 0, 640, 380);

ctx.strokeStyle = "#3b82f6";
ctx.lineWidth = 4;
ctx.strokeRect(30,40,120,80);


ctx.beginPath();
ctx.lineTo(190,40);
ctx.lineTo(310,120);
//ctx.moveTo(310,200);
//ctx.lineTo(400,200);

ctx.strokeStyle="#0f172a"
ctx.lineWidth = 3;
ctx.stroke();

const grad = ctx.createRadialGradient(410,68,6,420,80,40);
grad.addColorStop(0,"#ffffff");
grad.addColorStop(1,"#ef4444");

ctx.beginPath();
ctx.arc(420,80,40,0, Math.PI*2);
ctx.fillStyle = grad;
ctx.fill();

ctx.save();
ctx.translate(550,80);
ctx.rotate(Math.PI/6); //30도

ctx.fillStyle = "#10b981"
ctx.fillRect(-35,-35,70,70);
ctx.restore();

ctx.fillStyle = "#1e293b";
ctx.font = "bold 20px Malgun Gothic, sans-serif";
ctx.fillText("Canvas 2D 도형 · 회전 · 스프라이트", 30, 185);

function createCharacterSprite() {
  const sprite = document.createElement("canvas");
  sprite.width = 48;
  sprite.height = 48;
  const sctx = sprite.getContext("2d");

  //얼굴
  sctx.fillStyle = "#f59e0b";
  sctx.beginPath();
  sctx.arc(24,24,20,0, Math.PI * 2);
  sctx.fill();

  //눈 2개
  sctx.fillStyle = "#1e293b";
  sctx.beginPath();
  sctx.arc(17, 20, 3, 0, Math.PI * 2);
  sctx.arc(31, 20, 3, 0, Math.PI * 2);
  sctx.fill();

  //웃는 입
  sctx.strokeStyle = "#1e293b";
  sctx.lineWidth = 2.5;
  sctx.beginPath();
  sctx.arc(24, 25, 9, 0.15 * Math.PI, 0.85 * Math.PI);
  sctx.stroke();

  return sprite;
}

const character = createCharacterSprite();
for (let i = 0; i < 6; i =  i + 1) {
  const x = 40 + i * 95;
  const y = 230;
  ctx.drawImage(character, x, y, 64, 64);
}

function playBeep() {
  const audioCtx = new AudioContext();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  osc.type = "triangle";
  osc.frequency.value = 660;
  gain.gain.value = 0.15;

  osc.connect(gain);
  gain.connect(audioCtx.destination);

  osc.start();
  osc.stop(audioCtx.currentTime + 0.12);
}

const beepBtn = document.querySelector("#beepBtn");
beepBtn.addEventListener("click", playBeep); 