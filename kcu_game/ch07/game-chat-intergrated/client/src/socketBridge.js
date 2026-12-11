// client/src/bridge/socketBridge.js

// Mock Bridge와 100% 동일한 메서드를 제공하는 실제 Socket.IO 브리지
export function createSocketBridge(socket, roomId, playerId, callbacks = {}) {
  const actionHandlers = new Set();
  const streamHandlers = new Set();

  function handleAction(packet) {
    if (!packet || packet.senderId === playerId) return;
    for (const handler of actionHandlers) {
      handler(packet.type, packet.payload, packet.senderId);
    }
  }

  function handleStream(packet) {
    if (!packet || packet.senderId === playerId) return;
    for (const handler of streamHandlers) {
      handler(packet.type, packet.payload, packet.senderId);
    }
  }

  function handleResult(result) {
    if (callbacks.onResult) {
      callbacks.onResult(result);
    }
  }

  socket.on("game:action", handleAction);
  socket.on("game:stream", handleStream);
  socket.on("game:result", handleResult);

  return {
    sendAction(type, payload) {
      socket.emit("game:action", { roomId, senderId: playerId, type, payload });
    },

    onAction(handler) {
      actionHandlers.add(handler);
      return () => actionHandlers.delete(handler);
    },

    sendStream(type, payload) {
      socket.emit("game:stream", { roomId, senderId: playerId, type, payload });
    },

    onStream(handler) {
      streamHandlers.add(handler);
      return () => streamHandlers.delete(handler);
    },

    emitLog(text, level = "info") {
      socket.emit("game:log", { roomId, text, level });
    },

    reportResult(result) {
      socket.emit("game:result", { roomId, ...result });
    },

    close() {
      actionHandlers.clear();
      streamHandlers.clear();
      socket.off("game:action", handleAction);
      socket.off("game:stream", handleStream);
      socket.off("game:result", handleResult);
    },
  };
}
