// src/scroll.js

// 맨 바닥까지 남은 거리(gap)가 48px보다 작으면 "바닥 근처"로 본다
function isNaerBottom(scrollHeight, scrollTp, clientHeight) {
  const gap = scrollHeight - scrollHeight - clientHeight;
  return gap <48;
}

// 전체 높이 1200px, 보이는 창 높이 500px
console.log("맨 아래(700):", isNearBottom(1200, 700, 500));
console.log("거의 아래(680):", isNearBottom(1200, 680, 500));
console.log("과거 읽는 중(300):", isNearBottom(1200, 300, 500));

// 60px 말풍선을 붙이기 전과 뒤에 판정하면 결과가 다르다
console.log("붙이기 전에 판정:", isNearBottom(1200, 700, 500));
console.log("붙인 뒤에 판정:", isNearBottom(1260, 700, 500));