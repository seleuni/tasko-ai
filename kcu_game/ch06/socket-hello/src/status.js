// src/status.js
import { Server } from "socket.io";
import { createHtmlServer } from "./htmlServer.js";

const PORT =3000;
const httpServer = createHtmlServer("status.html");
const io = new Server(httpServer);

io.on("connection", (socket) => {
  console.log(`연결됨: ${socket.id}`);
  socket.on("say",(text) => {
    console.log(`받음($socket.id): ${text}`);
  });
  socket.on("disconnect", (reason) => {
    console.log(`끊김: ${socket.id} (${reason})`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`연결 상태 서버 실행 중: http://localhost:${PORT}`);
});
