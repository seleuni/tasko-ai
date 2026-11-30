export function clamp(value, min, max){
  if (value < min) {
    return min;
  }
  if (value > max) {
    return max;
  }
  return value;
}

//2점의 거리 계산 피타고라스 수식 활용

export function getDistance(x1, y1, x2, y2) {
  const dx = x2-x1;
  const dy = y2-y1;
  //return Math.sqrt(dx*dx+dy*dy);
  return Math.hypot(dx,dy);
}


//시작에 끝으로 몇프로 이동했을때의 값을 계산
export function lerp(start, end, t) {
  return start + (end-start)*t;
}

export function randomInt(min, max) {
  const count = max - min + 1; //범위 계산
  return Math.floor(Math.random()*count) + min;

}

//가중치 목록에서 항목을 뽑기  (1,1,2,1) //합이 5
export function pickWeighted(items) {
  let totalWeight = 0;
  for (const item of items){
    totalWeight += item.weight;
  }
  //totalWeight <=5

  let target = Math.random()*totalWeight;
  for (const item of items) {
    target = target - item.weight;
    if (target < 0) {
      return item.name;
    }
  }
  return items[items.length -1].name;
}