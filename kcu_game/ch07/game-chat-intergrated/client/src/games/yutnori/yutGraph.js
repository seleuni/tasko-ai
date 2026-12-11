// src/games/yutnori/yutGraph.js

export const START_WAIT = -1;
export const GOAL = 99;

const M = 56;
const S = 368;
const STEP = S / 5;

export const NODES = {
  0:  { x: M + S,        y: M + S,        big: true,  label: "출발" },
  1:  { x: M + S,        y: M + STEP * 4, big: false },
  2:  { x: M + S,        y: M + STEP * 3, big: false },
  3:  { x: M + S,        y: M + STEP * 2, big: false },
  4:  { x: M + S,        y: M + STEP * 1, big: false },
  5:  { x: M + S,        y: M,            big: true,  label: "분기" },
  6:  { x: M + STEP * 4, y: M,            big: false },
  7:  { x: M + STEP * 3, y: M,            big: false },
  8:  { x: M + STEP * 2, y: M,            big: false },
  9:  { x: M + STEP * 1, y: M,            big: false },
  10: { x: M,            y: M,            big: true,  label: "분기" },
  11: { x: M,            y: M + STEP * 1, big: false },
  12: { x: M,            y: M + STEP * 2, big: false },
  13: { x: M,            y: M + STEP * 3, big: false },
  14: { x: M,            y: M + STEP * 4, big: false },
  15: { x: M,            y: M + S,        big: true },
  16: { x: M + STEP * 1, y: M + S,        big: false },
  17: { x: M + STEP * 2, y: M + S,        big: false },
  18: { x: M + STEP * 3, y: M + S,        big: false },
  19: { x: M + STEP * 4, y: M + S,        big: false },

  20: { x: M + S * 5 / 6, y: M + S * 1 / 6, big: false },
  21: { x: M + S * 4 / 6, y: M + S * 2 / 6, big: false },
  22: { x: M + S / 2,     y: M + S / 2,     big: true,  label: "중앙" },
  23: { x: M + S * 2 / 6, y: M + S * 4 / 6, big: false },
  24: { x: M + S * 1 / 6, y: M + S * 5 / 6, big: false },

  25: { x: M + S * 1 / 6, y: M + S * 1 / 6, big: false },
  26: { x: M + S * 2 / 6, y: M + S * 2 / 6, big: false },
  27: { x: M + S * 4 / 6, y: M + S * 4 / 6, big: false },
  28: { x: M + S * 5 / 6, y: M + S * 5 / 6, big: false },
};

const NORMAL_NEXT = {
  0: GOAL, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6,
  6: 7, 7: 8, 8: 9, 9: 10, 10: 11, 11: 12,
  12: 13, 13: 14, 14: 15, 15: 16, 16: 17, 17: 18,
  18: 19, 19: 0,
  20: 21, 21: 22, 22: 27, 23: 24, 24: 15,
  25: 26, 26: 22, 27: 28, 28: 0,
};

const BRANCH_FIRST_STEP = { 5: 20, 10: 25, 22: 27 };

const DEFAULT_PREV = {
  0: 19, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4,
  6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10,
  12: 11, 13: 12, 14: 13, 15: 14, 16: 15, 17: 16,
  18: 17, 19: 18,
  20: 5, 21: 20, 22: 21, 23: 22, 24: 23,
  25: 10, 26: 25, 27: 22, 28: 27,
};

export function calculatePath(startNode, steps, lastPrevNode = null) {
  if (startNode === GOAL) return null;

  if (steps === -1) {
    if (startNode === START_WAIT) return null;
    const target = lastPrevNode !== null && startNode !== 1
      ? lastPrevNode
      : DEFAULT_PREV[startNode];
    return { path: [target], destination: target, prevNode: DEFAULT_PREV[target] };
  }

  const path = [];
  let current = startNode;
  let prev = lastPrevNode;

  for (let i = 0; i < steps; i = i + 1) {
    let next;
    if (current === START_WAIT) {
      next = 1;
    } else if (i === 0 && BRANCH_FIRST_STEP[current] !== undefined) {
      next = BRANCH_FIRST_STEP[current];
    } else if (current === 22 && prev === 21) {
      next = 23;
    } else {
      next = NORMAL_NEXT[current];
    }

    path.push(next);
    prev = current;
    current = next;
    if (current === GOAL) break;
  }

  return { path, destination: current, prevNode: prev };
}
