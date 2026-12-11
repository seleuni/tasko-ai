// src/games/raccoon/textures.js

export function createRaccoonTextures(scene) {
  if (scene.textures.exists("brick")) return;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  g.fillStyle(0xb45309, 1);
  g.fillRect(0, 0, 40, 40);
  g.lineStyle(2, 0x78350f, 1);
  g.strokeRect(1, 1, 38, 18);
  g.strokeRect(1, 21, 38, 18);
  g.generateTexture("brick", 40, 40);
  g.clear();

  g.fillStyle(0xfbbf24, 1);
  g.fillRect(6, 0, 5, 40);
  g.fillRect(29, 0, 5, 40);
  g.fillRect(6, 8, 28, 4);
  g.fillRect(6, 20, 28, 4);
  g.fillRect(6, 32, 28, 4);
  g.generateTexture("ladder", 40, 40);
  g.clear();

  g.fillStyle(0x2563eb, 1);
  g.fillRoundedRect(2, 4, 28, 28, 8);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(11, 15, 3);
  g.fillCircle(21, 15, 3);
  g.fillStyle(0x0f172a, 1);
  g.fillCircle(11, 15, 1.5);
  g.fillCircle(21, 15, 1.5);
  g.generateTexture("raccoon-p1", 32, 34);
  g.clear();

  g.fillStyle(0xf97316, 1);
  g.fillRoundedRect(2, 4, 28, 28, 8);
  g.fillStyle(0xffffff, 1);
  g.fillCircle(11, 15, 3);
  g.fillCircle(21, 15, 3);
  g.fillStyle(0x0f172a, 1);
  g.fillCircle(11, 15, 1.5);
  g.fillCircle(21, 15, 1.5);
  g.generateTexture("raccoon-p2", 32, 34);
  g.clear();

  g.fillStyle(0xef4444, 1);
  g.fillCircle(12, 14, 9);
  g.fillStyle(0x22c55e, 1);
  g.fillRect(11, 2, 4, 5);
  g.generateTexture("fruit", 24, 24);
  g.clear();

  g.fillStyle(0xf59e0b, 1);
  g.fillRoundedRect(3, 6, 20, 18, 6);
  g.fillStyle(0xfef08a, 1);
  g.fillRect(6, 2, 14, 5);
  g.generateTexture("bonus", 26, 26);
  g.clear();

  g.fillStyle(0xa855f7, 1);
  g.fillRoundedRect(2, 6, 28, 22, 10);
  g.fillStyle(0xfef08a, 1);
  g.fillCircle(10, 14, 3);
  g.fillCircle(22, 14, 3);
  g.generateTexture("enemy", 32, 30);

  g.destroy();
}
