// src/mockBridge.js

export function createMockBridge(roomId, playerId, callbacks = {}) {
  const channel = new BroadcastChannel(`kcu-omok-${roomId}`);
  const actionHandlers = new Set();
  const streamHandlers = new Set();

  channel.onmessage = (event) => {
    const packet = event.data;
    if (!packet || packet.senderId === playerId) return;

    if (packet.kind === "action") {
      for (const handler of actionHandlers) {
        handler(packet.type, packet.payload, packet.senderId);
      }
    } else if (packet.kind === "stream") {
      for (const handler of streamHandlers) {
        handler(packet.type, packet.payload, packet.senderId);
      }
    } else if (packet.kind === "log" && callbacks.onLog) {
      callbacks.onLog(packet.text, packet.level);
    }
  };

  return {
    sendAction(type, payload) {
      channel.postMessage({ kind: "action", senderId: playerId, type, payload });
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
      if (callbacks.onLog) callbacks.onLog(text, level);
      channel.postMessage({ kind: "log", senderId: playerId, text, level });
    },
    reportResult(result) {
      if (callbacks.onResult) callbacks.onResult(result);
    },
    close() {
      actionHandlers.clear();
      streamHandlers.clear();
      channel.close();
    },
  };
}
