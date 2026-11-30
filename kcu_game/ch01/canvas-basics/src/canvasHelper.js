// src/canvasHelper.js

// 고해상도 모니터에서도 선명하게 보이도록 캔버스 크기를 맞춘다
export function setupHiDpiCanvas(canvas, width, height) {
  const dpr = window.devicePixelRatio || 1;

  // 실제 픽셀 해상도는 dpr 배로 키운다
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);

  // 화면에 보이는 CSS 크기는 원래 크기로 고정한다
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext("2d");
  // 좌표 단위는 원래 크기(width x height) 그대로 쓸 수 있게 배율을 맞춘다
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  return ctx;
}
