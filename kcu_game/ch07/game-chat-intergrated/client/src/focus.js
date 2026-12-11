// src/focus.js
// 진짜 게임 대신 setInputEnabled 호출만 찍어 보는 가짜 게임

const currentGame = { 
  setInputEnabled(enabled) {
    console.log(` → setInputEnabled(${enabled} : ${enabled ? "게임 조작 복귀" : "게임 키 잠금"}) `);
  },
};

// main.js의 onFocusChange와 같은 연결: 채팅 포커스의 반대 값을 넘긴다
function onFocusChange(isChatFocused) {
  if (currentGame) {
    currentGame.setInputEnabled(!isChatFocused);
  }
}

// main.js의 Enter 단축키 조건: 입력 요소나 버튼에 포커스가 있으면 채팅으로 옮기지 않는다
function sholudJumpToChat(key, tag) {
  if (key !== "Enter") return false;
  return !(tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON");
}

console.log("채팅 입력창 클릭(focus)");
onFocusChange(true);
console.log("Esc로 빠져나옴(blur)");
onFocusChange(false);

console.log("게임 조작 중(BODY)에 Enter:", sholudJumpToChat("Enter", "BODY"));
console.log("버튼을 누른 직후(BUTTON)에 Enter:", sholudJumpToChat("Enter", "BUTTON"));
console.log("게임 조작 중(BODY)에 Space:", sholudJumpToChat(" ", "BODY"));