// src/echo.js
import {Server, Socket} from "socket.io";
import { createHtmlServer } from "./htmlServer.js";

const PROT = 3000;
const httpServer = createHtmlServer("echo.html");
const io = new Server(httpServer);

//브라우저 하나가 연결될 때마다 이 함수가 한 번 실행됨
io.on("connection", (socket) => {
  console.log(`연결됨: ${socket.id}`);

//브라우저가 "ping:send" 이벤트를 보내면 받음
socket.on("ping:send", (text) =>{
  console.log(`받음(${socket.id}: ${text}`);
});

socket.on("disconnect", ()=> {
  console.log(`끊김: ${socket.id}`);
});

});


httpServer.list(PROT,(){
  console.log(`에코 서버 실행 중 : httl://localhost:${PROT}`);
});