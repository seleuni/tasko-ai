// src/mockBridge.js

// 서버 없이 같은 브라우저의 여러 탭이 통신할 수 있게 해 주는 Mock Bridge
export function createMockBridge(roomId, playerId, callbacks = {}) {
  const channel = new BroadcastChannel(`kcu-game-${roomId}`);
  //여기에 룸아이디 표시해서 보기
  console.log(`[bridge] room=${roomId}, channel=kcu-game-${roomId}, me=${playerId}`);
  const actionHandlers = new Set();
  const streamHandlers = new Set();

  channel.onmessage = (event) => {
    const packet = event.data;
    if (!packet || packet.senderId === playerId) {
      //통신데이터가 없거나 내가 나한테 보낸거면 무시
      return;
    }
    if (packet.kind === "action") {
      for (const handler of actionHandlers) {
        handler(packet.type, packet.payload, packet.senderId);
      }
    } else if (packet.kind === "stream") {
      for (const handler of streamHandlers) {
        handler(packet.type, packet.payload, packet.senderId);
      }
    } else if (packet.kind === "log") {
      if (callbacks.onLog) {
        callbacks.onLog(packet.text, packet.level);
      }
    }
  };

  return {
    sendAction(type, payload) {
      channel.postMessage(
        { kind: "action", senderId: playerId, type, payload }
      );
    },
    onAction(handler) {
      actionHandlers.add(handler);
      return () => actionHandlers.delete(handler);
    },
    sendStream(type, payload) {
      channel.postMessage({ kind: "stream", senderId: playerId, type, payload });
    },
    onStream(handler) {
      streamHandlers.add(handler);
      return () => streamHandlers.delete(handler);
    },
    emitLog(text, level = "info") {
      if (callbacks.onLog) { callbacks.onLog(text, level); 
      }
        channel.postMessage({ kind: "log", senderId: playerId, text, level });
    },

    
    reportResult(result) {
      if (callbacks.onResult) { callbacks.onResult(result); }
    },
    close() {
      actionHandlers.clear();
      streamHandlers.clear();
      channel.close();
    },
  };
}
