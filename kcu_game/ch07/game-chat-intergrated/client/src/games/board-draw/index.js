// src/games/board-draw/index.js
import Konva from "konva";
import {
  normalizeRect,
  isFarEnough,
  normalizePoints,
  denormalizePoints,
  createPointBatcher,
} from "./drawState.js";

let activeStageCount = 0;

export function getActiveStageCount() {
  return activeStageCount;
}

export function mount(container, bridge, options = {}) {
  const WIDTH = 660;
  const HEIGHT = 420;
  const playerId = options.playerId || "guest";
  const nickname = options.nickname || playerId;

  // 1. 툴바와 캔버스 컨테이너 생성
  const toolBar = document.createElement("div");
  toolBar.style.display = "flex";
  toolBar.style.flexWrap = "wrap";
  toolBar.style.alignItems = "center";
  toolBar.style.gap = "6px";
  toolBar.style.marginBottom = "10px";

  toolBar.innerHTML = `
    <button data-tool="pen" type="button" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;">자유선</button>
    <button data-tool="line" type="button" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;">직선</button>
    <button data-tool="rect" type="button" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;">사각형</button>
    <button data-tool="eraser" type="button" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;color:#0f172a;font-size:13px;font-weight:600;cursor:pointer;">지우개</button>
    <input data-role="color" type="color" value="${options.defaultColor || "#2563eb"}" style="height:32px;width:36px;cursor:pointer;" />
    <select data-role="width" style="padding:5px 8px;border:1px solid #cbd5e1;border-radius:6px;background:#ffffff;color:#0f172a;font-size:13px;">
      <option value="3">3px</option>
      <option value="6" selected>6px</option>
      <option value="12">12px</option>
    </select>
    <button data-role="undo" type="button" style="padding:6px 10px;border:none;border-radius:6px;background:#475569;color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;">실행 취소</button>
    <button data-role="clear" type="button" style="padding:6px 10px;border:none;border-radius:6px;background:#dc2626;color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;">전체 지우기</button>
    <button data-role="save" type="button" style="padding:6px 10px;border:none;border-radius:6px;background:#0f766e;color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;">PNG 저장</button>
  `;

  const stageHost = document.createElement("div");
  stageHost.style.width = `${WIDTH}px`;
  stageHost.style.height = `${HEIGHT}px`;
  stageHost.style.border = "2px solid #cbd5e1";
  stageHost.style.borderRadius = "8px";
  stageHost.style.overflow = "hidden";
  stageHost.style.cursor = "crosshair";

  container.innerHTML = "";
  container.appendChild(toolBar);
  container.appendChild(stageHost);

  const colorInput = toolBar.querySelector('[data-role="color"]');
  const widthSelect = toolBar.querySelector('[data-role="width"]');
  const undoBtn = toolBar.querySelector('[data-role="undo"]');
  const clearBtn = toolBar.querySelector('[data-role="clear"]');
  const saveBtn = toolBar.querySelector('[data-role="save"]');
  const toolButtons = toolBar.querySelectorAll("[data-tool]");

  // 2. Konva Stage와 3개 Layer (배경 · 드로잉 · 원격 커서)
  const stage = new Konva.Stage({
    container: stageHost,
    width: WIDTH,
    height: HEIGHT,
  });

  const bgLayer = new Konva.Layer({ listening: false });
  bgLayer.add(new Konva.Rect({ x: 0, y: 0, width: WIDTH, height: HEIGHT, fill: "#ffffff" }));
  for (let x = 0; x <= WIDTH; x = x + 33) {
    bgLayer.add(new Konva.Line({ points: [x, 0, x, HEIGHT], stroke: "#f1f5f9", strokeWidth: 1 }));
  }
  for (let y = 0; y <= HEIGHT; y = y + 33) {
    bgLayer.add(new Konva.Line({ points: [0, y, WIDTH, y], stroke: "#f1f5f9", strokeWidth: 1 }));
  }

  const drawLayer = new Konva.Layer();
  const cursorLayer = new Konva.Layer({ listening: false });

  stage.add(bgLayer);
  stage.add(drawLayer);
  stage.add(cursorLayer);

  // 3. 내부 상태
  const state = {
    tool: "pen",
    color: colorInput.value,
    strokeWidth: Number(widthSelect.value),
    inputEnabled: true,
    isDrawing: false,
    strokeSeq: 0,
    activeStrokeId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    myStrokeIds: [],
  };

  // shapeId -> Konva 도형 객체 (여러 사용자가 동시에 그려도 서로 섞이지 않는다)
  const shapeMap = new Map();
  // senderId -> Konva.Group (원격 사용자 커서 배지)
  const cursorMap = new Map();
  let lastCursorSentAt = 0;
  let isDestroyed = false;

  // 40ms마다 점 좌표를 묶어서 sendStream으로 보낸다
  const batcher = createPointBatcher(40, (chunk) => {
    if (!state.activeStrokeId) return;
    bridge.sendStream("stroke:points", {
      strokeId: state.activeStrokeId,
      tool: state.tool,
      color: state.color,
      strokeWidth: state.strokeWidth,
      points: normalizePoints(chunk, WIDTH, HEIGHT),
    });
  });

  function updateToolButtons() {
    for (const btn of toolButtons) {
      const isSelected = btn.dataset.tool === state.tool;
      btn.style.backgroundColor = isSelected ? "#1d4ed8" : "#e2e8f0";
      btn.style.color = isSelected ? "#ffffff" : "#0f172a";
    }
  }
  updateToolButtons();

  // 도형 ID로 Konva.Line을 찾거나 새로 만든다
  function getOrCreateLine(strokeId, tool, color, strokeWidth) {
    if (shapeMap.has(strokeId)) {
      return shapeMap.get(strokeId);
    }
    const isEraser = tool === "eraser";
    const line = new Konva.Line({
      points: [],
      stroke: isEraser ? "#000000" : color,
      strokeWidth: isEraser ? strokeWidth * 3 : strokeWidth,
      lineCap: "round",
      lineJoin: "round",
      tension: tool === "pen" || tool === "eraser" ? 0.4 : 0,
      globalCompositeOperation: isEraser ? "destination-out" : "source-over",
    });
    drawLayer.add(line);
    shapeMap.set(strokeId, line);
    return line;
  }

  // 도형 ID로 Konva.Rect를 찾거나 새로 만든다
  function getOrCreateRect(strokeId, color, strokeWidth) {
    if (shapeMap.has(strokeId)) {
      return shapeMap.get(strokeId);
    }
    const rect = new Konva.Rect({
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      stroke: color,
      strokeWidth: strokeWidth,
    });
    drawLayer.add(rect);
    shapeMap.set(strokeId, rect);
    return rect;
  }

  // 원격 사용자의 실시간 커서 표시
  function updateRemoteCursor(senderId, label, nx, ny, color) {
    let group = cursorMap.get(senderId);
    if (!group) {
      group = new Konva.Group();
      group.add(new Konva.Circle({ radius: 5, fill: color || "#ef4444" }));
      group.add(
        new Konva.Text({
          x: 8,
          y: -6,
          text: label || senderId,
          fontSize: 12,
          fill: color || "#ef4444",
          fontStyle: "bold",
        })
      );
      cursorLayer.add(group);
      cursorMap.set(senderId, group);
    }
    group.position({ x: nx * WIDTH, y: ny * HEIGHT });
    cursorLayer.batchDraw();
  }

  // 4. 포인터 드로잉 이벤트
  stage.on("pointerdown", () => {
    if (!state.inputEnabled) return;
    const pos = stage.getPointerPosition();
    if (!pos) return;

    state.isDrawing = true;
    state.strokeSeq = state.strokeSeq + 1;
    state.activeStrokeId = `${playerId}-${state.strokeSeq}`;
    state.startX = pos.x;
    state.startY = pos.y;
    state.lastX = pos.x;
    state.lastY = pos.y;

    if (state.tool === "pen" || state.tool === "eraser") {
      const line = getOrCreateLine(state.activeStrokeId, state.tool, state.color, state.strokeWidth);
      line.points([pos.x, pos.y]);
      batcher.push(pos.x, pos.y);
    } else if (state.tool === "line") {
      const line = getOrCreateLine(state.activeStrokeId, "line", state.color, state.strokeWidth);
      line.points([pos.x, pos.y, pos.x, pos.y]);
    } else if (state.tool === "rect") {
      const rect = getOrCreateRect(state.activeStrokeId, state.color, state.strokeWidth);
      rect.position({ x: pos.x, y: pos.y });
    }
    drawLayer.batchDraw();
  });

  stage.on("pointermove", () => {
    if (!state.inputEnabled) return;
    const pos = stage.getPointerPosition();
    if (!pos) return;

    // 커서 위치는 50ms마다 전송한다
    const now = Date.now();
    if (now - lastCursorSentAt >= 50) {
      lastCursorSentAt = now;
      bridge.sendStream("cursor", {
        nickname,
        color: state.color,
        x: Math.round((pos.x / WIDTH) * 10000) / 10000,
        y: Math.round((pos.y / HEIGHT) * 10000) / 10000,
      });
    }

    if (!state.isDrawing || !state.activeStrokeId) return;

    if (state.tool === "pen" || state.tool === "eraser") {
      if (!isFarEnough(state.lastX, state.lastY, pos.x, pos.y, 3)) return;
      state.lastX = pos.x;
      state.lastY = pos.y;

      const line = shapeMap.get(state.activeStrokeId);
      line.points(line.points().concat([pos.x, pos.y]));
      batcher.push(pos.x, pos.y);
    } else if (state.tool === "line") {
      const line = shapeMap.get(state.activeStrokeId);
      line.points([state.startX, state.startY, pos.x, pos.y]);
      bridge.sendStream("shape:preview", {
        strokeId: state.activeStrokeId,
        tool: "line",
        color: state.color,
        strokeWidth: state.strokeWidth,
        points: normalizePoints([state.startX, state.startY, pos.x, pos.y], WIDTH, HEIGHT),
      });
    } else if (state.tool === "rect") {
      const box = normalizeRect(state.startX, state.startY, pos.x, pos.y);
      const rect = shapeMap.get(state.activeStrokeId);
      rect.position({ x: box.x, y: box.y });
      rect.size({ width: box.width, height: box.height });
      bridge.sendStream("shape:preview", {
        strokeId: state.activeStrokeId,
        tool: "rect",
        color: state.color,
        strokeWidth: state.strokeWidth,
        rect: {
          x: box.x / WIDTH,
          y: box.y / HEIGHT,
          width: box.width / WIDTH,
          height: box.height / HEIGHT,
        },
      });
    }

    drawLayer.batchDraw();
  });

  function finishStroke() {
    if (!state.isDrawing || !state.activeStrokeId) return;
    batcher.flush();

    const strokeId = state.activeStrokeId;
    const shape = shapeMap.get(strokeId);
    state.myStrokeIds.push(strokeId);

    // 확정된 도형은 유실되지 않게 sendAction으로 보낸다
    if (state.tool === "rect" && shape) {
      bridge.sendAction("shape:commit", {
        strokeId,
        tool: "rect",
        color: state.color,
        strokeWidth: state.strokeWidth,
        rect: {
          x: shape.x() / WIDTH,
          y: shape.y() / HEIGHT,
          width: shape.width() / WIDTH,
          height: shape.height() / HEIGHT,
        },
      });
    } else if (shape) {
      bridge.sendAction("shape:commit", {
        strokeId,
        tool: state.tool,
        color: state.color,
        strokeWidth: state.strokeWidth,
        points: normalizePoints(shape.points(), WIDTH, HEIGHT),
      });
    }

    state.isDrawing = false;
    state.activeStrokeId = null;
  }

  stage.on("pointerup", finishStroke);
  stage.on("pointerleave", finishStroke);

  // 5. 원격 스트림 & 액션 수신
  const offStream = bridge.onStream((type, payload, senderId) => {
    if (type === "cursor") {
      updateRemoteCursor(senderId, payload.nickname, payload.x, payload.y, payload.color);
    } else if (type === "stroke:points") {
      const line = getOrCreateLine(payload.strokeId, payload.tool, payload.color, payload.strokeWidth);
      const added = denormalizePoints(payload.points, WIDTH, HEIGHT);
      line.points(line.points().concat(added));
      drawLayer.batchDraw();
    } else if (type === "shape:preview") {
      if (payload.tool === "line") {
        const line = getOrCreateLine(payload.strokeId, "line", payload.color, payload.strokeWidth);
        line.points(denormalizePoints(payload.points, WIDTH, HEIGHT));
      } else if (payload.tool === "rect") {
        const rect = getOrCreateRect(payload.strokeId, payload.color, payload.strokeWidth);
        rect.position({ x: payload.rect.x * WIDTH, y: payload.rect.y * HEIGHT });
        rect.size({ width: payload.rect.width * WIDTH, height: payload.rect.height * HEIGHT });
      }
      drawLayer.batchDraw();
    }
  });

  const offAction = bridge.onAction((type, payload) => {
    if (type === "shape:commit") {
      if (payload.tool === "rect") {
        const rect = getOrCreateRect(payload.strokeId, payload.color, payload.strokeWidth);
        rect.position({ x: payload.rect.x * WIDTH, y: payload.rect.y * HEIGHT });
        rect.size({ width: payload.rect.width * WIDTH, height: payload.rect.height * HEIGHT });
      } else {
        const line = getOrCreateLine(payload.strokeId, payload.tool, payload.color, payload.strokeWidth);
        line.points(denormalizePoints(payload.points, WIDTH, HEIGHT));
      }
      drawLayer.batchDraw();
    } else if (type === "shape:remove") {
      const target = shapeMap.get(payload.strokeId);
      if (target) {
        target.destroy();
        shapeMap.delete(payload.strokeId);
        drawLayer.batchDraw();
      }
    } else if (type === "board:clear") {
      drawLayer.destroyChildren();
      shapeMap.clear();
      state.myStrokeIds = [];
      drawLayer.batchDraw();
    }
  });

  // 6. 툴바 이벤트
  function onToolClick(event) {
    const btn = event.target.closest("[data-tool]");
    if (!btn) return;
    state.tool = btn.dataset.tool;
    updateToolButtons();
  }

  function onColorInput() {
    state.color = colorInput.value;
  }

  function onWidthChange() {
    state.strokeWidth = Number(widthSelect.value);
  }

  function onUndoClick() {
    if (state.myStrokeIds.length === 0) return;
    const strokeId = state.myStrokeIds.pop();
    const shape = shapeMap.get(strokeId);
    if (shape) {
      shape.destroy();
      shapeMap.delete(strokeId);
      drawLayer.batchDraw();
    }
    bridge.sendAction("shape:remove", { strokeId });
    bridge.emitLog(`${nickname}님이 마지막 도형을 취소했습니다.`);
  }

  function onClearClick() {
    drawLayer.destroyChildren();
    shapeMap.clear();
    state.myStrokeIds = [];
    drawLayer.batchDraw();
    bridge.sendAction("board:clear", {});
    bridge.emitLog(`${nickname}님이 칠판을 모두 지웠습니다.`);
  }

  function onSaveClick() {
    const link = document.createElement("a");
    link.download = "whiteboard.png";
    link.href = stage.toDataURL({ pixelRatio: 2 });
    link.click();
  }

  toolBar.addEventListener("click", onToolClick);
  colorInput.addEventListener("input", onColorInput);
  widthSelect.addEventListener("change", onWidthChange);
  undoBtn.addEventListener("click", onUndoClick);
  clearBtn.addEventListener("click", onClearClick);
  saveBtn.addEventListener("click", onSaveClick);

  activeStageCount = activeStageCount + 1;
  if (options.onStageChange) {
    options.onStageChange(activeStageCount);
  }

  bridge.emitLog(`${nickname}님이 판서 방에 입장했습니다.`);

  return {
    setInputEnabled(enabled) {
      state.inputEnabled = enabled;
      if (!enabled) {
        finishStroke();
      }
      stageHost.style.opacity = enabled ? "1" : "0.65";
    },
    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;

      batcher.clear();
      offStream();
      offAction();
      toolBar.removeEventListener("click", onToolClick);
      colorInput.removeEventListener("input", onColorInput);
      widthSelect.removeEventListener("change", onWidthChange);
      undoBtn.removeEventListener("click", onUndoClick);
      clearBtn.removeEventListener("click", onClearClick);
      saveBtn.removeEventListener("click", onSaveClick);
      shapeMap.clear();
      cursorMap.clear();
      stage.destroy();
      container.innerHTML = "";

      activeStageCount = activeStageCount - 1;
      if (options.onStageChange) {
        options.onStageChange(activeStageCount);
      }
    },
  };
}
