// src/games/board-draw/drawState.js

export function normalizeRect(startX, startY, endX, endY) {
  return {
    x: Math.min(startX, endX),
    y: Math.min(startY, endY),
    width: Math.abs(endX - startX),
    height: Math.abs(endY - startY),
  };
}

export function isFarEnough(lastX, lastY, nextX, nextY, minDist = 3) {
  return Math.hypot(nextX - lastX, nextY - lastY) >= minDist;
}

export function normalizePoints(points, stageWidth, stageHeight) {
  const result = [];
  for (let i = 0; i < points.length; i = i + 2) {
    const nx = Math.round((points[i] / stageWidth) * 10000) / 10000;
    const ny = Math.round((points[i + 1] / stageHeight) * 10000) / 10000;
    result.push(nx, ny);
  }
  return result;
}

export function denormalizePoints(normPoints, stageWidth, stageHeight) {
  const result = [];
  for (let i = 0; i < normPoints.length; i = i + 2) {
    result.push(normPoints[i] * stageWidth, normPoints[i + 1] * stageHeight);
  }
  return result;
}

export function createPointBatcher(intervalMs, onFlush) {
  let buffer = [];
  let timerId = null;

  function flush() {
    if (buffer.length === 0) return;
    const chunk = buffer;
    buffer = [];
    onFlush(chunk);
  }

  function push(x, y) {
    buffer.push(x, y);
    if (timerId === null) {
      timerId = setTimeout(() => {
        timerId = null;
        flush();
      }, intervalMs);
    }
  }

  function clear() {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
    buffer = [];
  }

  return { push, flush, clear };
}
