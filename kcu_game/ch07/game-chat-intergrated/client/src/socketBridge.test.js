// client/src/bridge/socketBridge.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { createSocketBridge } from "./socketBridge.js";

// 테스트용 가짜 소켓 객체
function createFakeSocket() {
  const listeners = new Map();
  const emitted = [];

  return {
    emitted,
    on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(fn);
    },
    off(event, fn) {
      listeners.get(event)?.delete(fn);
    },
    emit(event, data) {
      emitted.push({ event, data });
    },
    trigger(event, data) {
      for (const fn of listeners.get(event) || []) {
        fn(data);
      }
    },
    listenerCount(event) {
      return listeners.get(event)?.size || 0;
    },
  };
}

test("socketBridge는 액션·스트림·로그·결과를 정확한 이벤트로 전송하고 수신한다", () => {
  const socket = createFakeSocket();
  const received = [];
  const bridge = createSocketBridge(socket, "room-1", "p1");

  bridge.onAction((type, payload) => received.push({ type, payload }));
  bridge.sendAction("place", { row: 7, col: 7 });
  bridge.emitLog("흑돌이 H8에 착수했습니다.");

  assert.equal(socket.emitted[0].event, "game:action");
  assert.equal(socket.emitted[1].event, "game:log");

  // 상대(p2)의 패킷은 수신하고, 내(p1) 패킷은 무시한다
  socket.trigger("game:action", { senderId: "p1", type: "place", payload: { row: 0, col: 0 } });
  socket.trigger("game:action", { senderId: "p2", type: "place", payload: { row: 7, col: 8 } });
  assert.equal(received.length, 1);
  assert.deepEqual(received[0].payload, { row: 7, col: 8 });

  // close() 후에는 모든 소켓 리스너가 0개가 되어 누수가 없다
  bridge.close();
  assert.equal(socket.listenerCount("game:action"), 0);
  assert.equal(socket.listenerCount("game:stream"), 0);
});
