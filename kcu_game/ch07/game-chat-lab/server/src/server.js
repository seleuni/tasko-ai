// server/src/server.js
import http from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";

const PORT = Number(process.env.PORT) || 4000;
const MAX_CHAT_LENGTH = 200;
const COOLDOWN_MS = 600;

const app = express();
app.use(cors());

// http://localhost:4000 으로 접속했을 때 보이는 안내 페이지
app.get("/", (_req, res) => {
  res.send("게임+채팅 통합 서버 동작 중");
});

//서버 동작 테스트용 라우터
app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "kcu-game-chat-integrated-server", time: Date.now() });
});

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {origin: "*"},
}
);

let msgSeq = 0;

function createSystemMsg(text, level = "info") {
  msgSeq = msgSeq + 1;
  return {
    id: `sys-${msgSeq}`,
    type: "system",
    level,
    text,
    timestamp: Date.now(),
  };
}

io.on("connection", (socket) => {
  let currentRoom = null;
  let currentNickname = "익명";
  let lastSentAt = 0;

  socket.on("chat:join", (payload = {}) => {
    const roomId = String(payload.roomId || "room-1").trim() || "room-1";
    const nickname = String(payload.nickname || "익명").trim().slice(0, 20) || "익명";

    if (currentRoom) socket.leave(currentRoom);
    currentRoom = roomId;
    currentNickname = nickname;
    socket.join(roomId);

    io.to(roomId).emit("chat:message", createSystemMsg(`${currentNickname}님이 입장했습니다.`));
  });

  socket.on("chat:send", (payload = {}) => {
    if (!currentRoom) return;
    const now = Date.now();
    if (now - lastSentAt < COOLDOWN_MS) {
      socket.emit("chat:error", { message: "잠시 후 다시 보내세요." });
      return;
    }

    const text = String(payload.text || "").trim();
    if (!text || text.length > MAX_CHAT_LENGTH) {
      socket.emit("chat:error", { message: "메시지는 1~200자여야 합니다." });
      return;
    }

    lastSentAt = now;
    msgSeq = msgSeq + 1;

    io.to(currentRoom).emit("chat:message", {
      id: `msg-${msgSeq}`,
      type: "chat",
      senderId: socket.id,
      nickname: currentNickname,
      text,
      timestamp: now,
    });
  });

  // --- 7장 추가: 게임 브리지 4개 중계 이벤트 ---
  socket.on("game:action", (packet = {}) => {
    if (!currentRoom) return;
    // 보낸 사람을 제외한 같은 방 참여자에게 전달한다
    socket.to(currentRoom).emit("game:action", packet);
  });

  socket.on("game:stream", (packet = {}) => {
    if (!currentRoom) return;
    // volatile: 네트워크가 밀릴 때 옛날 스트림 좌표는 과감히 버려 지연을 막는다
    socket.volatile.to(currentRoom).emit("game:stream", packet);
  });

  socket.on("game:log", (payload = {}) => {
    if (!currentRoom || !payload.text) return;
    io.to(currentRoom).emit("chat:message", createSystemMsg(payload.text, payload.level || "info"));
  });

  socket.on("game:result", (payload = {}) => {
    if (!currentRoom) return;
    io.to(currentRoom).emit("game:result", payload);
  });

  socket.on("disconnect", () => {
    if (currentRoom) {
      io.to(currentRoom).emit("chat:message", createSystemMsg(`${currentNickname}님이 퇴장했습니다.`));
    }
  });
});

////////////

httpServer.listen(PORT,
  ()=> {
    console.log(`게임+채팅 통합 서버: http://localhost:${PORT}`);
  });