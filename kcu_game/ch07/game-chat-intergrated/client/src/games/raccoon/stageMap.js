// src/games/raccoon/stageMap.js

export const TILE_SIZE = 40;
export const STAGE_COLS = 18;
export const STAGE_ROWS = 12;
export const STAGE_WIDTH = STAGE_COLS * TILE_SIZE;
export const STAGE_HEIGHT = STAGE_ROWS * TILE_SIZE;
export const ROUND_SECONDS = 60;

export const DEFAULT_STAGE_ROWS = [
  "..................",
  "..F...B....B...F..",
  "###H####..####H###",
  "...H....E.....H...",
  "..FH..F....F..HF..",
  "####..##HH##..####",
  "........HH........",
  ".F..E...HH...E..F.",
  "#####H######H#####",
  ".....H......H.....",
  ".1...H..BB..H...2.",
  "##################",
];

export function parseStageMap(rows = DEFAULT_STAGE_ROWS) {
  const walls = [];
  const ladders = [];
  const items = [];
  const enemies = [];
  const spawns = { p1: { x: 60, y: 400 }, p2: { x: 660, y: 400 } };
  let itemSeq = 0;

  for (let row = 0; row < rows.length; row = row + 1) {
    const line = rows[row];
    for (let col = 0; col < line.length; col = col + 1) {
      const ch = line[col];
      const x = col * TILE_SIZE + TILE_SIZE / 2;
      const y = row * TILE_SIZE + TILE_SIZE / 2;

      if (ch === "#") walls.push({ row, col, x, y });
      else if (ch === "H") ladders.push({ row, col, x, y });
      else if (ch === "F") {
        itemSeq = itemSeq + 1;
        items.push({ id: `item-${itemSeq}`, kind: "fruit", points: 100, x, y });
      } else if (ch === "B") {
        itemSeq = itemSeq + 1;
        items.push({ id: `item-${itemSeq}`, kind: "bonus", points: 250, x, y });
      } else if (ch === "E") enemies.push({ x, y, dir: col % 2 === 0 ? 1 : -1 });
      else if (ch === "1") spawns.p1 = { x, y };
      else if (ch === "2") spawns.p2 = { x, y };
    }
  }

  return { walls, ladders, items, enemies, spawns };
}

// 대결 규칙: 죽은 선수의 현재 점수 절반을 상대에게 빼앗긴다
export function applyDeathPenalty(scores, victimId) {
  const otherId = victimId === "p1" ? "p2" : "p1";
  const stolen = Math.floor(scores[victimId] / 2);
  scores[victimId] = scores[victimId] - stolen;
  scores[otherId] = scores[otherId] + stolen;
  return { stolen, victimId, otherId };
}

export function judgeRaccoonWinner(scores) {
  if (scores.p1 > scores.p2) {
    return { winnerId: "p1", loserId: "p2", isDraw: false };
  }
  if (scores.p2 > scores.p1) {
    return { winnerId: "p2", loserId: "p1", isDraw: false };
  }
  return { winnerId: null, loserId: null, isDraw: true };
}
