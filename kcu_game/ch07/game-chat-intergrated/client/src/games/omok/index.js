// src/games/omok/index.js
import {
  EMPTY,
  BLACK,
  WHITE,
  createGameState,
  pixelToIntersection,
  formatCoord,
  getStoneName,
} from "./board.js";
import { checkWin, isBoardFull } from "./rules.js";
import { setupHiDpiCanvas, renderOmok } from "./renderer.js";

let activeInstanceCount = 0;

export function getActiveInstanceCount() {
  return activeInstanceCount;
}

export function mount(container, bridge, options = {}) {
  const myRole = options.role === "white" ? "white" : "black";
  const myStone = myRole === "black" ? BLACK : WHITE;
  const myId = options.playerId || myRole;
  const otherId = myRole === "black" ? "white" : "black";

  // 1. UI 조립 (상단 상태줄 + 캔버스)
  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.justifyContent = "space-between";
  header.style.alignItems = "center";
  header.style.width = "584px";
  header.style.marginBottom = "10px";

  const statusText = document.createElement("strong");
  const resetBtn = document.createElement("button");
  resetBtn.type = "button";
  resetBtn.textContent = "새 판 시작";
  resetBtn.style.cssText =
    "background:#334155;color:#ffffff;padding:6px 12px;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;";

  header.appendChild(statusText);
  header.appendChild(resetBtn);

  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.borderRadius = "10px";
  canvas.style.cursor = "pointer";

  container.innerHTML = "";
  container.appendChild(header);
  container.appendChild(canvas);

  const ctx = setupHiDpiCanvas(canvas);

  let state = createGameState();
  let inputEnabled = true;
  let isDestroyed = false;

  function canIPlay() {
    if (!inputEnabled) return false;
    if (state.winner !== EMPTY || state.isDraw) return false;
    return state.turn === myStone;
  }

  function render() {
    renderOmok(ctx, state, canIPlay());

    if (state.winner !== EMPTY) {
      statusText.textContent = `${getStoneName(state.winner)} 승리! (${state.history.length}수)`;
    } else if (state.isDraw) {
      statusText.textContent = "무승부입니다.";
    } else {
      const turnHint = state.turn === myStone ? "내 차례" : "상대 차례";
      statusText.textContent = `내 돌: ${getStoneName(myStone)} | ${getStoneName(state.turn)} 차례 (${turnHint})`;
    }
  }

  // 착수 처리 (내 클릭과 상대 액션 모두 같은 함수를 통과한다)
  function applyMove(row, col, fromLocal) {
    if (state.winner !== EMPTY || state.isDraw) return false;
    if (state.board[row][col] !== EMPTY) return false;

    const stone = state.turn;
    state.board[row][col] = stone;
    state.history.push({ row, col, stone });

    if (fromLocal) {
      bridge.sendAction("place", { row, col });
      bridge.emitLog(`${getStoneName(stone)}이 ${formatCoord(row, col)}에 착수했습니다.`);
    }

    const result = checkWin(state.board, row, col, stone);
    if (result.won) {
      state.winner = stone;
      state.winLine = result.line;

      if (fromLocal) {
        bridge.emitLog(`${getStoneName(stone)} 5목 완성! 승리했습니다.`, "win");
        bridge.reportResult({
          winnerId: myId,
          loserId: otherId,
          moves: state.history.length,
          isDraw: false,
        });
      }
    } else if (isBoardFull(state.board)) {
      state.isDraw = true;
      if (fromLocal) {
        bridge.emitLog("225수가 모두 차서 무승부로 종료되었습니다.");
        bridge.reportResult({
          winnerId: null,
          loserId: null,
          moves: state.history.length,
          isDraw: true,
        });
      }
    } else {
      state.turn = stone === BLACK ? WHITE : BLACK;
    }

    render();
    return true;
  }

  function getCanvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onMouseMove(event) {
    const p = getCanvasPoint(event);
    state.hover = pixelToIntersection(p.x, p.y);
    render();
  }

  function onMouseLeave() {
    state.hover = null;
    render();
  }

  function onClick(event) {
    if (!canIPlay()) return;
    const p = getCanvasPoint(event);
    const pos = pixelToIntersection(p.x, p.y);
    if (pos) {
      applyMove(pos.row, pos.col, true);
    }
  }

  function onResetClick() {
    state = createGameState();
    bridge.sendAction("reset", {});
    bridge.emitLog(`${getStoneName(myStone)}이 새 판을 시작했습니다.`);
    render();
  }

  canvas.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mouseleave", onMouseLeave);
  canvas.addEventListener("click", onClick);
  resetBtn.addEventListener("click", onResetClick);

  const offAction = bridge.onAction((type, payload) => {
    if (type === "place") {
      applyMove(payload.row, payload.col, false);
    } else if (type === "reset") {
      state = createGameState();
      render();
    }
  });

  activeInstanceCount = activeInstanceCount + 1;
  if (options.onInstanceChange) {
    options.onInstanceChange(activeInstanceCount);
  }

  bridge.emitLog(`${getStoneName(myStone)} 플레이어가 오목판에 입장했습니다.`);
  render();

  return {
    setInputEnabled(enabled) {
      inputEnabled = enabled;
      if (!enabled) {
        state.hover = null;
      }
      render();
    },
    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;

      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("click", onClick);
      resetBtn.removeEventListener("click", onResetClick);
      offAction();
      container.innerHTML = "";

      activeInstanceCount = activeInstanceCount - 1;
      if (options.onInstanceChange) {
        options.onInstanceChange(activeInstanceCount);
      }
    },
  };
}
