// src/games/yutnori/index.js
import Konva from "konva";
import { START_WAIT, GOAL, NODES, calculatePath } from "./yutGraph.js";
import { evaluateSticks, throwYut } from "./yutStick.js";
import {
  createYutState,
  getTeamName,
  getMovablePieceIds,
  applyThrow,
  applyMove,
} from "./yutEngine.js";

let activeStageCount = 0;

export function getActiveStageCount() {
  return activeStageCount;
}

export function mount(container, bridge, options = {}) {
  const BOARD_PX = 480;
  const myTeam = options.role === "red" ? "red" : "blue";
  const otherTeam = myTeam === "blue" ? "red" : "blue";
  const myId = options.playerId || myTeam;

  // 1. 게임 내부 레이아웃 조립 (좌측 Konva 윷판 + 우측 조작 패널)
  const root = document.createElement("div");
  root.style.display = "flex";
  root.style.gap = "16px";
  root.style.alignItems = "flex-start";

  const boardHost = document.createElement("div");
  boardHost.style.width = `${BOARD_PX}px`;
  boardHost.style.height = `${BOARD_PX}px`;
  boardHost.style.border = "2px solid #b45309";
  boardHost.style.borderRadius = "12px";
  boardHost.style.overflow = "hidden";
  boardHost.style.backgroundColor = "#fef3c7";

  const panel = document.createElement("div");
  panel.style.width = "220px";
  panel.style.display = "flex";
  panel.style.flexDirection = "column";
  panel.style.gap = "10px";

  const myTeamLabel = myTeam === "blue" ? "청팀 (파랑 · 1P)" : "홍팀 (빨강 · 2P)";
  const myTeamBg = myTeam === "blue" ? "#2563eb" : "#dc2626";
  const myNick = options.nickname ? ` · ${options.nickname}` : "";

  panel.innerHTML = `
    <div style="background:${myTeamBg};color:#ffffff;padding:8px 12px;border-radius:8px;font-weight:800;font-size:13px;text-align:center;">
      내 팀: ${myTeamLabel}${myNick}
    </div>
    <div data-role="status" style="font-weight:bold;font-size:14px;padding:8px 10px;border-radius:8px;border:2px solid #cbd5e1;text-align:center;"></div>
    <div data-role="score" style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;padding:4px 2px;"></div>
    <div data-role="sticks" style="display:flex;gap:8px;justify-content:center;padding:8px;background:#fffbeb;border:1px solid #fcd34d;border-radius:8px;"></div>
    <button data-role="throwBtn" type="button" style="background:#2563eb;color:#ffffff;padding:10px 12px;border:none;border-radius:8px;font-weight:700;font-size:14px;cursor:pointer;">윷 던지기</button>
    <button data-role="spawnBtn" type="button" style="background:#0f766e;color:#ffffff;padding:9px 12px;border:none;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;">대기 말 새로 출발</button>
    <div>
      <div style="font-size:12px;color:#475569;margin-bottom:4px;">사용할 윷 결과 (클릭해 선택):</div>
      <div data-role="pending" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
    </div>
    <div style="display:flex;gap:6px;">
      <button data-role="debugYut" type="button" style="flex:1;background:#64748b;color:#ffffff;padding:7px 8px;border:none;border-radius:8px;font-weight:600;font-size:12px;cursor:pointer;">강제 윷</button>
      <button data-role="debugBackdo" type="button" style="flex:1;background:#64748b;color:#ffffff;padding:7px 8px;border:none;border-radius:8px;font-weight:600;font-size:12px;cursor:pointer;">강제 빽도</button>
    </div>
    <button data-role="resetBtn" type="button" style="background:#475569;color:#ffffff;padding:8px 12px;border:none;border-radius:8px;font-weight:600;font-size:13px;cursor:pointer;">새 판 시작</button>
  `;

  root.appendChild(boardHost);
  root.appendChild(panel);
  container.innerHTML = "";
  container.appendChild(root);

  const statusEl = panel.querySelector('[data-role="status"]');
  const scoreEl = panel.querySelector('[data-role="score"]');
  const sticksEl = panel.querySelector('[data-role="sticks"]');
  const pendingEl = panel.querySelector('[data-role="pending"]');
  const throwBtn = panel.querySelector('[data-role="throwBtn"]');
  const spawnBtn = panel.querySelector('[data-role="spawnBtn"]');
  const debugYutBtn = panel.querySelector('[data-role="debugYut"]');
  const debugBackdoBtn = panel.querySelector('[data-role="debugBackdo"]');
  const resetBtn = panel.querySelector('[data-role="resetBtn"]');

  // 2. Konva Stage와 3개 레이어 (윷판 배경 · 도착 힌트 · 말)
  const stage = new Konva.Stage({
    container: boardHost,
    width: BOARD_PX,
    height: BOARD_PX,
  });

  const bgLayer = new Konva.Layer({ listening: false });
  const hintLayer = new Konva.Layer({ listening: false });
  const pieceLayer = new Konva.Layer();

  // 윷판 선 그리기 (외곽 사각형 + 대각선 2개)
  const lines = [
    [NODES[0], NODES[5]],
    [NODES[5], NODES[10]],
    [NODES[10], NODES[15]],
    [NODES[15], NODES[0]],
    [NODES[5], NODES[15]],
    [NODES[10], NODES[0]],
  ];
  for (const pair of lines) {
    bgLayer.add(
      new Konva.Line({
        points: [pair[0].x, pair[0].y, pair[1].x, pair[1].y],
        stroke: "#b45309",
        strokeWidth: 3,
      })
    );
  }

  // 29개 노드 원 그리기
  for (const key of Object.keys(NODES)) {
    const node = NODES[key];
    bgLayer.add(
      new Konva.Circle({
        x: node.x,
        y: node.y,
        radius: node.big ? 20 : 13,
        fill: "#fffbeb",
        stroke: "#92400e",
        strokeWidth: node.big ? 3 : 2,
      })
    );
    if (node.label) {
      bgLayer.add(
        new Konva.Text({
          x: node.x - 16,
          y: node.y - 6,
          width: 32,
          align: "center",
          text: node.label,
          fontSize: 10,
          fontStyle: "bold",
          fill: "#92400e",
        })
      );
    }
  }

  stage.add(bgLayer);
  stage.add(hintLayer);
  stage.add(pieceLayer);

  let state = createYutState();
  let selectedThrowIdx = 0;
  let inputEnabled = true;
  let isDestroyed = false;

  function isMyTurn() {
    return inputEnabled && state.phase !== "ended" && state.turn === myTeam;
  }

  function showHint(destination) {
    hintLayer.destroyChildren();
    if (destination === null || destination === undefined) {
      hintLayer.batchDraw();
      return;
    }
    if (destination === GOAL) {
      const startNode = NODES[0];
      hintLayer.add(
        new Konva.Circle({
          x: startNode.x,
          y: startNode.y,
          radius: 26,
          stroke: "#16a34a",
          strokeWidth: 4,
          dash: [6, 4],
        })
      );
    } else {
      const target = NODES[destination];
      hintLayer.add(
        new Konva.Circle({
          x: target.x,
          y: target.y,
          radius: 24,
          stroke: "#f59e0b",
          strokeWidth: 4,
        })
      );
    }
    hintLayer.batchDraw();
  }

  function handleMove(pieceId, throwIdx, fromLocal) {
    const usedYut = state.pendingThrows[throwIdx];
    const moverTeam = state.turn;
    const res = applyMove(state, pieceId, throwIdx);
    if (!res.ok) return;

    if (selectedThrowIdx >= state.pendingThrows.length) {
      selectedThrowIdx = 0;
    }
    showHint(null);

    if (fromLocal) {
      bridge.sendAction("move", { pieceId, throwIndex: throwIdx });
      const destText = res.destination === GOAL ? "완주!" : `${res.destination}번 칸`;
      bridge.emitLog(`${getTeamName(moverTeam)} 말 ${res.movedCount}개가 ${usedYut.name}로 ${destText}`);

      if (res.stackedCount > res.movedCount) {
        bridge.emitLog(`${getTeamName(moverTeam)} 말 ${res.stackedCount}개 업기!`);
      }
      if (res.capturedCount > 0) {
        bridge.emitLog(`${getTeamName(moverTeam)}이 상대 말 ${res.capturedCount}개를 잡았습니다! 한 번 더!`, "action");
      }
      if (res.winner) {
        bridge.emitLog(`${getTeamName(res.winner)} 4개 말 완주! 승리했습니다!`, "win");
        bridge.reportResult({
          winnerId: myId,
          loserId: otherTeam,
          isDraw: false,
        });
      }
    }

    render();
  }

  function handleThrow(sticks, result, fromLocal) {
    const throwerTeam = state.turn;
    const res = applyThrow(state, result, sticks);
    if (!res.ok) return;

    selectedThrowIdx = 0;
    if (fromLocal) {
      bridge.sendAction("throw", { sticks, result });
      bridge.emitLog(`${getTeamName(throwerTeam)} 윷 결과: ${result.name} (${res.message})`);
    }
    render();
  }

  function render() {
    // 1. 상단 텍스트 및 점수
    const blueGoal = state.pieces.filter((p) => p.team === "blue" && p.node === GOAL).length;
    const redGoal = state.pieces.filter((p) => p.team === "red" && p.node === GOAL).length;
    const myWait = state.pieces.filter((p) => p.team === myTeam && p.node === START_WAIT);

    scoreEl.innerHTML = `<span style="color:#2563eb;">● 청팀 ${blueGoal}/4</span><span style="color:#dc2626;">● 홍팀 ${redGoal}/4</span>`;

    if (state.phase === "ended") {
      const winBlue = state.winner === "blue";
      statusEl.style.backgroundColor = winBlue ? "#dbeafe" : "#fee2e2";
      statusEl.style.borderColor = winBlue ? "#2563eb" : "#dc2626";
      statusEl.style.color = winBlue ? "#1d4ed8" : "#b91c1c";
      statusEl.textContent = `${getTeamName(state.winner)} 승리!`;
    } else {
      const turnBlue = state.turn === "blue";
      const turnHint = state.turn === myTeam ? "내 차례" : "상대 차례";
      const phaseHint = state.phase === "throw" ? "윷 던지기" : "말 선택";
      statusEl.style.backgroundColor = turnBlue ? "#eff6ff" : "#fef2f2";
      statusEl.style.borderColor = turnBlue ? "#2563eb" : "#dc2626";
      statusEl.style.color = turnBlue ? "#1d4ed8" : "#b91c1c";
      statusEl.textContent = `${getTeamName(state.turn)} (${turnHint}) · ${phaseHint}`;
    }

    // 2. 윷가락 4개 표시
    sticksEl.innerHTML = "";
    for (let i = 0; i < 4; i = i + 1) {
      const isFlat = state.lastSticks[i];
      const stick = document.createElement("div");
      stick.style.width = "26px";
      stick.style.height = "64px";
      stick.style.borderRadius = "13px";
      stick.style.display = "flex";
      stick.style.alignItems = "center";
      stick.style.justifyContent = "center";
      stick.style.fontWeight = "bold";
      stick.style.fontSize = "12px";
      stick.style.border = "2px solid #92400e";
      stick.style.backgroundColor = isFlat ? "#fef3c7" : "#b45309";
      stick.style.color = isFlat ? "#92400e" : "#fef3c7";
      stick.textContent = i === 0 && isFlat ? "빽" : isFlat ? "배" : "등";
      sticksEl.appendChild(stick);
    }

    // 3. 대기 중인 윷 결과 버튼
    pendingEl.innerHTML = "";
    for (let i = 0; i < state.pendingThrows.length; i = i + 1) {
      const yut = state.pendingThrows[i];
      const pill = document.createElement("button");
      pill.type = "button";
      pill.textContent = `${yut.name}(${yut.steps})`;
      pill.style.padding = "5px 10px";
      pill.style.fontSize = "12px";
      pill.style.fontWeight = "700";
      pill.style.border = "none";
      pill.style.borderRadius = "6px";
      pill.style.cursor = "pointer";
      pill.style.backgroundColor = i === selectedThrowIdx ? "#d97706" : "#cbd5e1";
      pill.style.color = i === selectedThrowIdx ? "#ffffff" : "#0f172a";
      pill.addEventListener("click", () => {
        selectedThrowIdx = i;
        render();
      });
      pendingEl.appendChild(pill);
    }

    // 4. 버튼 활성화 여부
    const canThrow = isMyTurn() && state.phase === "throw";
    throwBtn.disabled = !canThrow;
    throwBtn.style.opacity = canThrow ? "1" : "0.45";
    debugYutBtn.disabled = !canThrow;
    debugBackdoBtn.disabled = !canThrow;

    const movableIds = isMyTurn() && state.phase === "move"
      ? getMovablePieceIds(state, selectedThrowIdx)
      : [];

    const spawnCandidate = myWait.find((p) => movableIds.includes(p.id));
    spawnBtn.disabled = !spawnCandidate;
    spawnBtn.style.opacity = spawnCandidate ? "1" : "0.45";
    spawnBtn.textContent = `대기 말 새로 출발 (남은 말 ${myWait.length}개)`;

    // 5. Konva 말 레이어 다시 그리기 (같은 노드·같은 팀 말을 그룹으로 묶어 표시)
    pieceLayer.destroyChildren();
    const groupsByNode = new Map();

    for (const p of state.pieces) {
      if (p.node === START_WAIT || p.node === GOAL) continue;
      const key = `${p.team}-${p.node}`;
      if (!groupsByNode.has(key)) {
        groupsByNode.set(key, []);
      }
      groupsByNode.get(key).push(p);
    }

    for (const list of groupsByNode.values()) {
      const leader = list[0];
      const pos = NODES[leader.node];
      const canClick = movableIds.includes(leader.id);

      const group = new Konva.Group({ x: pos.x, y: pos.y });
      group.add(
        new Konva.Circle({
          radius: 16,
          fill: leader.team === "blue" ? "#2563eb" : "#dc2626",
          stroke: canClick ? "#facc15" : "#ffffff",
          strokeWidth: canClick ? 4 : 2,
        })
      );
      group.add(
        new Konva.Text({
          x: -14,
          y: -6,
          width: 28,
          align: "center",
          text: list.length > 1 ? `×${list.length}` : leader.team === "blue" ? "청" : "홍",
          fontSize: 12,
          fontStyle: "bold",
          fill: "#ffffff",
        })
      );

      if (canClick) {
        group.on("mouseenter", () => {
          boardHost.style.cursor = "pointer";
          const yut = state.pendingThrows[selectedThrowIdx];
          const plan = calculatePath(leader.node, yut.steps, leader.prevNode);
          if (plan) showHint(plan.destination);
        });
        group.on("mouseleave", () => {
          boardHost.style.cursor = "default";
          showHint(null);
        });
        group.on("click", () => {
          handleMove(leader.id, selectedThrowIdx, true);
        });
      }

      pieceLayer.add(group);
    }

    pieceLayer.batchDraw();
  }

  // 3. 버튼 및 브리지 이벤트 등록
  function onThrowClick() {
    if (!isMyTurn() || state.phase !== "throw") return;
    const { sticks, result } = throwYut();
    handleThrow(sticks, result, true);
  }

  function onSpawnClick() {
    if (!isMyTurn() || state.phase !== "move") return;
    const movableIds = getMovablePieceIds(state, selectedThrowIdx);
    const waiting = state.pieces.find(
      (p) => p.team === myTeam && p.node === START_WAIT && movableIds.includes(p.id)
    );
    if (waiting) {
      handleMove(waiting.id, selectedThrowIdx, true);
    }
  }

  function onDebugYut() {
    if (!isMyTurn() || state.phase !== "throw") return;
    const sticks = [true, true, true, true];
    handleThrow(sticks, evaluateSticks(sticks), true);
  }

  function onDebugBackdo() {
    if (!isMyTurn() || state.phase !== "throw") return;
    const sticks = [true, false, false, false];
    handleThrow(sticks, evaluateSticks(sticks), true);
  }

  function onResetClick() {
    state = createYutState();
    selectedThrowIdx = 0;
    showHint(null);
    bridge.sendAction("reset", {});
    bridge.emitLog(`${getTeamName(myTeam)}이 새 판을 시작했습니다.`);
    render();
  }

  throwBtn.addEventListener("click", onThrowClick);
  spawnBtn.addEventListener("click", onSpawnClick);
  debugYutBtn.addEventListener("click", onDebugYut);
  debugBackdoBtn.addEventListener("click", onDebugBackdo);
  resetBtn.addEventListener("click", onResetClick);

  const offAction = bridge.onAction((type, payload) => {
    if (type === "throw") {
      handleThrow(payload.sticks, payload.result, false);
    } else if (type === "move") {
      handleMove(payload.pieceId, payload.throwIndex, false);
    } else if (type === "reset") {
      state = createYutState();
      selectedThrowIdx = 0;
      showHint(null);
      render();
    }
  });

  activeStageCount = activeStageCount + 1;
  if (options.onStageChange) {
    options.onStageChange(activeStageCount);
  }

  bridge.emitLog(`${getTeamName(myTeam)}이 윷판에 입장했습니다.`);
  render();

  return {
    setInputEnabled(enabled) {
      inputEnabled = enabled;
      render();
    },
    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;

      offAction();
      throwBtn.removeEventListener("click", onThrowClick);
      spawnBtn.removeEventListener("click", onSpawnClick);
      debugYutBtn.removeEventListener("click", onDebugYut);
      debugBackdoBtn.removeEventListener("click", onDebugBackdo);
      resetBtn.removeEventListener("click", onResetClick);
      stage.destroy();
      container.innerHTML = "";

      activeStageCount = activeStageCount - 1;
      if (options.onStageChange) {
        options.onStageChange(activeStageCount);
      }
    },
  };
}
