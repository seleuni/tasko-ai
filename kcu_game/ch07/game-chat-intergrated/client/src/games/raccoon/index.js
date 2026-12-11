// src/games/raccoon/index.js
import * as Phaser from "phaser";
import { STAGE_WIDTH, STAGE_HEIGHT } from "./stageMap.js";
import { RaccoonScene } from "./RaccoonScene.js";

let activeGameCount = 0;

export function getActiveGameCount() {
  return activeGameCount;
}

export function mount(container, bridge, options = {}) {
  const host = document.createElement("div");
  host.style.width = `${STAGE_WIDTH}px`;
  host.style.height = `${STAGE_HEIGHT}px`;

  container.innerHTML = "";
  container.appendChild(host);

  let isDestroyed = false;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
    parent: host,
    backgroundColor: "#1e293b",
    physics: {
      default: "arcade",
      arcade: { gravity: { y: 760 }, debug: false },
    },
    scene: [RaccoonScene],
  });

  // Scene이 create()에서 꺼내 쓸 수 있게 registry에 bridge와 playerId를 저장한다
  game.registry.set("bridge", bridge);
  game.registry.set("playerId", options.playerId || "p1");

  activeGameCount = activeGameCount + 1;
  if (options.onGameChange) {
    options.onGameChange(activeGameCount);
  }

  return {
    setInputEnabled(enabled) {
      if (isDestroyed) return;
      const scene = game.scene.getScene("RaccoonScene");
      if (scene && scene.setInputEnabled) {
        scene.setInputEnabled(enabled);
      }
    },
    destroy() {
      if (isDestroyed) return;
      isDestroyed = true;

      const scene = game.scene.getScene("RaccoonScene");
      if (scene && scene.cleanupBridge) {
        scene.cleanupBridge();
      }

      game.destroy(true); // true: 캔버스 DOM 요소까지 완전히 제거
      container.innerHTML = "";

      activeGameCount = activeGameCount - 1;
      if (options.onGameChange) {
        options.onGameChange(activeGameCount);
      }
    },
  };
}
