//1. 사각형과 사각형 충돌(AABB: 축에 나란한 경계 상자 )
export function isRectHit(a,b){
  const isLeftOutside = a.x + a.w <= b.x;
  const isRightOutside = a.x >= b.x + b.w;
  const isTopOutSide = a.y + a.h <= b.y;
  const isBottomOutside = a.y >= b.y + b.h;

  //네 방향 중 하나라도 떨어져 있으면 충돌하지 않은 것이다.
  if (isLeftOutside||isRightOutside||isTopOutSide||isBottomOutside) {
    return false;
  }
  return true;
}

//2.원과 원 충돌 (두 중심 사이의 거리 비교)
export function isCircleHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const distance = Math.hypot(dx, dy);
  return distance < a.radius + b.radius;
}

//3. 캔버스 픽셀 좌푤르 격자 칸 번호(row, col) 로 바꾼다.
export function pixelToCell(x, y, cellSize) {
  const col = Math.floor(x /cellSize);
  const row = Math.floor(y / cellSize);
  return {row, col};
}