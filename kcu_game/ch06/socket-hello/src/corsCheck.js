// src/corsCheck.js
import http from "node:http";
import {Server} from "socket.io";
import {createHtmlServer} from "./htmlServer.js";

//이 값을 바꿔 가며 어느 출처의 페이지가 허락되는지 확인한다.
const ALLOWED_ORIGIN = "http://localhost:3000";

// 1)페이지 서버(3000번): cors.html을 보내준다
createHtmlServer("cors.html").listen(3000,()=> {
  console.log("페이지 서버: http://localhost:3000");
});

// 2) API 서버(4001번): 3000번에서 온 페이지가 이 서버에 요청한다
const apiServer = http.createServer((req, res) => {
  console.log(`/health 요청 받음 (출처: ${req.headers.origin})`);
  res.writeHead(200, {
    "Content-Type": "application/json; charset=utf-8",
    //이 출처의 페이지만 응답을 읽어도 된다고 브라우저에게 알려 주는 헤더
    "Access-Control-Allow-Origin":ALLOWED_ORIGIN,
  });
  res.end(JSON.stringify({ok: true, from: "4001번 서버"}));
});

// Socket.IO는 위의 헤더와 상관없이 CORS를 따로 설정한다
const io = new Server(apiServer, {
  cors: {origin: ALLOWED_ORIGIN},
});

io.on("connection", (socket)=>{
  console.log(`소켓 연결됨: ${socket.id}`);
});

apiServer.listen(4001, ()=> {
  console.log(`API 서버: http://localhost:4001 (허락한 출처: ${ALLOWED_ORIGIN})`);
});

