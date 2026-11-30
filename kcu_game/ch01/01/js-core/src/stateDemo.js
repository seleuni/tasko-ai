// src/stateDemo.js

// 클로저로 게임 상태를 감싸 외부에서 직접 덮어쓰지 못하게 만든다
export function createScoreBoard() {
  const state = {
    round: 1,
    scores: new Map(), // playerId -> 점수
    readyPlayers: new Set(), // 준비 완료한 playerId 집합
  };

  function join(playerId) {
    state.scores.set(playerId, 0);
  }

  function addScore(playerId, points) {
    const current = state.scores.get(playerId) || 0;
    state.scores.set(playerId, current + points);
  }

  function toggleReady(playerId) {
    if (state.readyPlayers.has(playerId)) {
      state.readyPlayers.delete(playerId);
    } else {
      state.readyPlayers.add(playerId);
    }
  }

  // 네트워크로 보낼 수 있게 일반 객체로 바꾼 스냅샷을 돌려준다
  function getSnapshot() {
    return {
      round: state.round,
      scores: Object.fromEntries(state.scores),
      readyPlayers: Array.from(state.readyPlayers),
    };
  }

  return { join, addScore, toggleReady, getSnapshot };
}
