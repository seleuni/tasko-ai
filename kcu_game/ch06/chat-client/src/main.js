import "./style.css";
import { io } from "socket.io-client";
import { mountChat } from "./chat/mountChat.js";

const SERVER_URL = "http://localhost:4000";

const roomInput = document.querySelector("#roomInput");
const nickInput = document.querySelector("#nickInput");
const joinBtn = document.querySelector("#joinBtn");
const leaveBtn = document.querySelector("#leaveBtn");
const connBadge = document.querySelector("#connBadge");
const chatContainer = document.querySelector("#chatContainer");

let socket = null;
let chatInstance = null;

function leaveChat() {
  if (chatInstance) {
    chatInstance.destroy();
    chatInstance=null;
  }

  if(socket) {
    socket.disconnect();
    socket=null;
  }
  connBadge.textContent = "연결 해제됨";
  chatContainer.innerHTML = `<p style="padding:20px;color:#64748b;">방 이름과 닉네임을 입력하고 입장하세요.</p>`;
}

joinBtn.addEventListener("click", 
  () => {
    //기존 채팅창 닫기
    leaveChat();

    //방이름 사용자이름 구하기
    const roomId = roomInput.value.trim() || "room-1"; 
    const nickName = nickInput.value.trim() || "익명";

    socket = io(SERVER_URL);
    connBadge.textContent = "연결중...";

    socket.on("connect", () => {
      connBadge.textContent= `연결됨 (${roomId})`;
    });

    socket.on("disconnect", () => {
      connBadge.textContent = "연결 끊김 (재연결 대기)";
    });


    chatInstance = mountChat(chatContainer, socket, {roomId, nickname: nickName});
  }
);

leaveBtn.addEventListener("click", leaveChat);
leaveChat();