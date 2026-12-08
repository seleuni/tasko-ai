import { Server } from "socket.io";
import { createHtmlServer } from "./htmlServer.js";

const PORT = 3000;

const httpServer = createHtmlServer("targets.html");
const io = new Server(httpServer); //결국 열어야하는거

io.on("connection",
  (socket)=>{
    let room = null;
    const name = socket.id.slice(0,4);
    socket.on("room:join",
      (roomId) => {
        if(room) socket.leave(room);
        room = roomId;
        socket.join(room);
        socket.emit("note",`[${name}] ${room}에 들어왔다`);
      }
    );

    socket.on("send:me",
      ()=>{
        socket.emit("note", `[${name}] 나에게만`);
        console.log(`send:me ${name} 받음`);
      }
    );

    socket.on("send:all", ()=>{
      io.emit("note", `${name}: io.emit → 모두에게`);
    });

    socket.on("send:room",
      ()=> {
        if(!room) return;
        io.to(room).emit("note",`${name}: io.to(${room}).emit → 방 전원에게`);
      }
    );

    socket.on("send:others",
      () => {
        if(!room) return;
        socket.to(room).emit("note", `${name}: socket.to(${room}).emit → 나 빼고 방 사람에게`);
      }
    );
  }
);

httpServer.listen(PORT, () => {
  console.log(`대상 비교 서버 실행 중: http://localhost:${PORT}`);
});
