// src/board.js
export const BOARD_SIZE = 15;
export const PADDING = 40;
export const CELL_SIZE = 36;
export const CANVAS_SIZE = PADDING * 2 + CELL_SIZE * (BOARD_SIZE - 1); // 584px
export const COL_LABELS = "ABCDEFGHIJKLMNO";

// 화점(천원과 네 귀) 좌표 5개
export const STAR_POINTS = [
  [3,3], //상단 왼쪽
  [3,11], //상단 오른쪽
  [7,7], //천원
  [11,3], //하단 왼쪽
  [11,11], //하단 오른쪽
]

//캔버스 좌표를 오목좌표계로 바꿔줌
export function pixelToIntersection(x, y){
  const col = Math.round((x-PADDING)/CELL_SIZE);
  const row = Math.round((y-PADDING)/CELL_SIZE);

  //예외 처리 (교재에는 있음,여긴 없음)
  return {row, col};
}