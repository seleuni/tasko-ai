// src/games/yutnori/yutEngine.js
import { START_WAIT, GOAL, calculatePath } from "./yutGraph.js";

export function createYutState() {
  const pieces = [];
  for (let i = 0; i < 4; i = i + 1) {
    pieces.push({ id: `blue-${i}`, team: "blue", node: START_WAIT, prevNode: null });
    pieces.push({ id: `red-${i}`, team: "red", node: START_WAIT, prevNode: null });
  }

  return {
    turn: "blue",
    phase: "throw",
    throwsLeft: 1,
    pendingThrows: [],
    lastSticks: [false, true, false, false],
    pieces,
    winner: null,
  };
}

export function getTeamName(team) {
  return team === "blue" ? "청팀" : "홍팀";
}

export function getMovablePieceIds(state, throwIndex) {
  const yut = state.pendingThrows[throwIndex];
  if (!yut) return [];

  const movable = [];
  for (const piece of state.pieces) {
    if (piece.team !== state.turn) continue;
    const plan = calculatePath(piece.node, yut.steps, piece.prevNode);
    if (plan !== null) {
      movable.push(piece.id);
    }
  }
  return movable;
}

export function applyThrow(state, yutResult, sticks) {
  if (state.phase !== "throw" || state.throwsLeft <= 0) {
    return { ok: false, message: "지금은 윷을 던질 수 없습니다." };
  }

  if (sticks) {
    state.lastSticks = sticks;
  }
  state.throwsLeft = state.throwsLeft - 1;
  state.pendingThrows.push(yutResult);

  if (yutResult.bonus) {
    state.throwsLeft = state.throwsLeft + 1;
    return { ok: true, skipped: false, message: `${yutResult.name}! 한 번 더 던지세요.` };
  }

  if (state.throwsLeft > 0) {
    return { ok: true, skipped: false, message: `${yutResult.name}! 남은 던지기 기회가 있습니다.` };
  }

  const canMoveAny = state.pendingThrows.some((_, idx) => getMovablePieceIds(state, idx).length > 0);
  if (!canMoveAny) {
    state.pendingThrows = [];
    state.turn = state.turn === "blue" ? "red" : "blue";
    state.phase = "throw";
    state.throwsLeft = 1;
    return { ok: true, skipped: true, message: "판 위에 말이 없어 빽도가 넘어갔습니다." };
  }

  state.phase = "move";
  return { ok: true, skipped: false, message: `${yutResult.name}! 이동할 말을 선택하세요.` };
}

export function applyMove(state, pieceId, throwIndex = 0) {
  if (state.phase !== "move") {
    return { ok: false, message: "말을 이동할 차례가 아닙니다." };
  }

  const yut = state.pendingThrows[throwIndex];
  const leader = state.pieces.find((p) => p.id === pieceId && p.team === state.turn);
  if (!yut || !leader) {
    return { ok: false, message: "잘못된 말 또는 윷 결과입니다." };
  }

  const plan = calculatePath(leader.node, yut.steps, leader.prevNode);
  if (!plan) {
    return { ok: false, message: "이 말은 선택한 윷으로 움직일 수 없습니다." };
  }

  const movingPieces = [];
  if (leader.node === START_WAIT) {
    movingPieces.push(leader);
  } else {
    for (const p of state.pieces) {
      if (p.team === state.turn && p.node === leader.node) {
        movingPieces.push(p);
      }
    }
  }

  for (const p of movingPieces) {
    p.node = plan.destination;
    p.prevNode = plan.prevNode;
  }

  state.pendingThrows.splice(throwIndex, 1);

  let stackedCount = 0;
  let capturedCount = 0;

  if (plan.destination !== GOAL) {
    for (const p of state.pieces) {
      if (p.node !== plan.destination) continue;
      if (p.team === state.turn) {
        stackedCount = stackedCount + 1;
      } else {
        p.node = START_WAIT;
        p.prevNode = null;
        capturedCount = capturedCount + 1;
      }
    }
  }

  if (capturedCount > 0) {
    state.throwsLeft = state.throwsLeft + 1;
  }

  const finishedCount = state.pieces.filter(
    (p) => p.team === state.turn && p.node === GOAL
  ).length;

  if (finishedCount === 4) {
    state.winner = state.turn;
    state.phase = "ended";
    state.pendingThrows = [];
    return {
      ok: true,
      path: plan.path,
      destination: plan.destination,
      movedCount: movingPieces.length,
      stackedCount,
      capturedCount,
      winner: state.winner,
    };
  }

  if (state.throwsLeft > 0) {
    state.phase = "throw";
  } else if (state.pendingThrows.length > 0) {
    const canStillMove = state.pendingThrows.some((_, idx) => getMovablePieceIds(state, idx).length > 0);
    if (canStillMove) {
      state.phase = "move";
    } else {
      state.pendingThrows = [];
      state.turn = state.turn === "blue" ? "red" : "blue";
      state.phase = "throw";
      state.throwsLeft = 1;
    }
  } else {
    state.turn = state.turn === "blue" ? "red" : "blue";
    state.phase = "throw";
    state.throwsLeft = 1;
  }

  return {
    ok: true,
    path: plan.path,
    destination: plan.destination,
    movedCount: movingPieces.length,
    stackedCount,
    capturedCount,
    winner: null,
  };
}
