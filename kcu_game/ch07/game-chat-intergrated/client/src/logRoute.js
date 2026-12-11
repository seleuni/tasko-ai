// src/logRoute.js
import { createSocketBridge } from "./socketBridge.js";
import { createFakeSocket } from "./fakeSocket.js";

// 게임 코드: 채팅창이 있는지 모르고 emitLog만 부른다
function finishOmok(bridge) {
  bridge.emitLog("흑돌이 H8에 착수했습니다.");
  bridge.emitLog("흑돌 5목 완성! 승리했습니다!", "win");
}

// 1~5장 테스트 하네스: 로그를 화면 아래 목록에 그대로 쌓는다
const harnessList = [];
finishOmok({ emitLog: (text, level = "info") => harnessList.push(`[${level}] ${text}`) });
console.log("하네스 목록:", harnessList.join(" / "));

// 7장 socketBridge: 같은 로그를 game:log 이벤트로 서버에 보낸다
const socket = createFakeSocket();
finishOmok(createSocketBridge(socket, "room-1", "p1"));
for (const { event, data } of socket.emitted) {
  console.log("서버로:", event, JSON.stringify(data));
}