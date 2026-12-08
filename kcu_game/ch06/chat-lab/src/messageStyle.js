// src/messageStyle.js

// 메시지 한 줄을 어떤 모양으로 그릴지 정한다
function getMessageStyle(msg, myId) {
  if (msg.type === "system") {
    return "가운데 배지";
  }
  if (msg.senderId === myId) {
    return "오른쪽 파란 말풍선";
  }
  return "왼쪽 회색 말풍선";
}

// 두 사람의 닉네임이 둘 다 "익명"이어도 senderId는 다르다
const myId = "AbCd1234";
const messages = [
  { type: "chat", senderId: "AbCd1234", nickname: "익명", text: "안녕!" },
  { type: "chat", senderId: "XyZw5678", nickname: "익명", text: "반가워!" },
  { type: "system", text: "흑돌이 H8에 착수했습니다." },
];

for (const msg of messages) {
  console.log(`${getMessageStyle(msg, myId)} | ${msg.text}`);
}
