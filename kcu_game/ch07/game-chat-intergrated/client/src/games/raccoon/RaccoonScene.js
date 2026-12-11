// src/games/raccoon/RaccoonScene.js
import * as Phaser from "phaser";
import {
  STAGE_WIDTH,
  STAGE_HEIGHT,
  ROUND_SECONDS,
  parseStageMap,
  applyDeathPenalty,
  judgeRaccoonWinner,
} from "./stageMap.js";
import { createRaccoonTextures } from "./textures.js";

export class RaccoonScene extends Phaser.Scene {
  constructor() {
    super("RaccoonScene");
  }

  create() {
    createRaccoonTextures(this);

    // registry를 통해 외부 mount()가 넣어 둔 bridge와 options를 꺼낸다
    this.bridge = this.registry.get("bridge");
    this.myId = this.registry.get("playerId") === "p2" ? "p2" : "p1";
    this.otherId = this.myId === "p1" ? "p2" : "p1";

    const map = parseStageMap();
    this.spawns = map.spawns;

    // 1. 벽돌 · 사다리 · 아이템 · 적 배치
    this.walls = this.physics.add.staticGroup();
    for (const w of map.walls) {
      this.walls.create(w.x, w.y, "brick");
    }

    this.ladders = this.physics.add.staticGroup();
    for (const l of map.ladders) {
      this.ladders.create(l.x, l.y, "ladder");
    }

    // itemId -> 스프라이트 맵 (원격 플레이어가 먼저 먹은 아이템을 즉시 제거하기 위함)
    this.itemMap = new Map();
    this.items = this.physics.add.staticGroup();
    for (const item of map.items) {
      const sprite = this.items.create(item.x, item.y, item.kind);
      sprite.setData("itemId", item.id);
      sprite.setData("points", item.points);
      this.itemMap.set(item.id, sprite);
    }

    this.enemies = this.physics.add.group();
    for (const e of map.enemies) {
      const enemy = this.enemies.create(e.x, e.y, "enemy");
      enemy.setCollideWorldBounds(true);
      enemy.setVelocityX(e.dir * 95);
    }

    // 2. 내 너구리(물리 적용) & 상대 너구리(원격 보간 스프라이트)
    const mySpawn = this.spawns[this.myId];
    const otherSpawn = this.spawns[this.otherId];

    this.me = this.physics.add.sprite(mySpawn.x, mySpawn.y, `raccoon-${this.myId}`);
    this.me.setCollideWorldBounds(true);

    this.remote = this.add.image(otherSpawn.x, otherSpawn.y, `raccoon-${this.otherId}`);
    this.remoteTarget = { x: otherSpawn.x, y: otherSpawn.y };

    // 3. 대결 상태
    this.scores = { p1: 0, p2: 0 };
    this.timeLeft = ROUND_SECONDS;
    this.isClimbing = false;
    this.invincibleUntil = 0;
    this.finished = false;
    this.streamAccum = 0;

    // 4. 충돌 연결
    this.physics.add.collider(this.me, this.walls);
    this.physics.add.collider(this.enemies, this.walls);

    this.physics.add.overlap(this.me, this.items, (_, itemSprite) => {
      if (this.finished) return;
      const itemId = itemSprite.getData("itemId");
      const points = itemSprite.getData("points");
      this.collectItem(itemId, this.myId, points, true);
    });

    this.physics.add.overlap(this.me, this.enemies, () => {
      this.handleLocalDeath();
    });

    // 5. 1초 타이머
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.finished) return;
        this.timeLeft = this.timeLeft - 1;
        this.updateHud();
        if (this.timeLeft <= 0) {
          this.finishRound("제한 시간 종료!");
        }
      },
    });

    // 6. 키보드와 HUD
    this.cursors = this.input.keyboard.createCursorKeys();
    this.hudText = this.add.text(14, 10, "", {
      fontSize: "15px",
      color: "#f8fafc",
      fontStyle: "bold",
    });
    this.bannerText = this.add
      .text(STAGE_WIDTH / 2, STAGE_HEIGHT / 2, "", {
        fontSize: "24px",
        color: "#fde047",
        backgroundColor: "#0f172a",
        padding: { x: 16, y: 10 },
      })
      .setOrigin(0.5);

    // 7. 브리지 구독 (상대 위치 스트림 & 아이템/사망 액션)
    this.offStream = this.bridge.onStream((type, payload) => {
      if (type === "player:pos") {
        this.remoteTarget.x = payload.x;
        this.remoteTarget.y = payload.y;
      }
    });

    this.offAction = this.bridge.onAction((type, payload) => {
      if (type === "item:collect") {
        this.collectItem(payload.itemId, payload.playerId, payload.points, false);
      } else if (type === "player:died") {
        applyDeathPenalty(this.scores, payload.victimId);
        this.updateHud();
      }
    });

    this.events.once("shutdown", () => this.cleanupBridge());
    this.events.once("destroy", () => this.cleanupBridge());

    this.bridge.emitLog(`${this.myId.toUpperCase()} 너구리가 스테이지에 입장했습니다.`);
    this.updateHud();
  }

  cleanupBridge() {
    if (this.offStream) {
      this.offStream();
      this.offStream = null;
    }
    if (this.offAction) {
      this.offAction();
      this.offAction = null;
    }
  }

  setInputEnabled(enabled) {
    if (!this.input || !this.input.keyboard) return;
    this.input.keyboard.enabled = enabled;
    if (!enabled) {
      this.input.keyboard.resetKeys();
      if (this.me) {
        this.me.setVelocityX(0);
      }
    }
  }

  updateHud() {
    const leftItems = this.itemMap.size;
    this.hudText.setText(
      `1P: ${this.scores.p1}점  |  2P: ${this.scores.p2}점  |  남은 시간: ${this.timeLeft}초  |  아이템: ${leftItems}`
    );
  }

  collectItem(itemId, collectorId, points, fromLocal) {
    const sprite = this.itemMap.get(itemId);
    if (!sprite) return; // 이미 상대가 먼저 먹은 아이템이면 무시한다

    sprite.destroy();
    this.itemMap.delete(itemId);
    this.scores[collectorId] = this.scores[collectorId] + points;
    this.updateHud();

    if (fromLocal) {
      this.bridge.sendAction("item:collect", { itemId, playerId: collectorId, points });
      if (points >= 250) {
        this.bridge.emitLog(`${collectorId.toUpperCase()}가 보너스 항아리(+${points})를 획득!`);
      }
    }

    if (this.itemMap.size === 0) {
      this.finishRound("모든 아이템 수집 완료!");
    }
  }

  handleLocalDeath() {
    if (this.finished || this.time.now < this.invincibleUntil) return;

    const penalty = applyDeathPenalty(this.scores, this.myId);
    this.invincibleUntil = this.time.now + 1500; // 1.5초 무적 부활

    const spawn = this.spawns[this.myId];
    this.me.setPosition(spawn.x, spawn.y);
    this.me.setVelocity(0, 0);
    this.updateHud();

    this.bridge.sendAction("player:died", {
      victimId: this.myId,
      stolen: penalty.stolen,
    });
    this.bridge.emitLog(
      `${this.myId.toUpperCase()}가 적에게 당해 ${penalty.stolen}점을 ${this.otherId.toUpperCase()}에게 빼앗기고 부활했습니다!`,
      "warn"
    );
  }

  finishRound(reason) {
    if (this.finished) return;
    this.finished = true;
    this.me.setVelocity(0, 0);

    const outcome = judgeRaccoonWinner(this.scores);
    const label = outcome.isDraw
      ? "무승부!"
      : `${outcome.winnerId.toUpperCase()} 승리!`;

    this.bannerText.setText(`${reason} ${label} (1P ${this.scores.p1} : 2P ${this.scores.p2})`);

    // 중복 보고를 피하기 위해 1P 측에서만 최종 결과를 보고한다
    if (this.myId === "p1") {
      this.bridge.emitLog(`경기 종료! ${label} (1P ${this.scores.p1} : 2P ${this.scores.p2})`, "win");
      this.bridge.reportResult({
        winnerId: outcome.winnerId,
        loserId: outcome.loserId,
        scores: { ...this.scores },
        isDraw: outcome.isDraw,
      });
    }
  }

  update(_time, delta) {
    if (this.finished) return;

    // 1. 무적 깜빡임 표시
    this.me.setAlpha(this.time.now < this.invincibleUntil ? 0.5 : 1);

    // 2. 원격 플레이어 부드러운 보간 이동
    this.remote.x = Phaser.Math.Linear(this.remote.x, this.remoteTarget.x, 0.25);
    this.remote.y = Phaser.Math.Linear(this.remote.y, this.remoteTarget.y, 0.25);

    // 3. 키보드가 활성화되어 있을 때만 이동 처리
    if (this.input.keyboard.enabled) {
      const onLadder = this.physics.overlap(this.me, this.ladders);
      if (onLadder && (this.cursors.up.isDown || this.cursors.down.isDown)) {
        this.isClimbing = true;
      } else if (!onLadder) {
        this.isClimbing = false;
      }

      if (this.cursors.left.isDown) {
        this.me.setVelocityX(-180);
      } else if (this.cursors.right.isDown) {
        this.me.setVelocityX(180);
      } else {
        this.me.setVelocityX(0);
      }

      if (this.isClimbing) {
        this.me.body.allowGravity = false;
        if (this.cursors.up.isDown) {
          this.me.setVelocityY(-150);
        } else if (this.cursors.down.isDown) {
          this.me.setVelocityY(150);
        } else {
          this.me.setVelocityY(0);
        }
      } else {
        this.me.body.allowGravity = true;
        if (this.cursors.space.isDown && this.me.body.blocked.down) {
          this.me.setVelocityY(-370);
        }
      }
    }

    // 4. 적 순찰 AI
    for (const enemy of this.enemies.getChildren()) {
      if (enemy.body.blocked.left) enemy.setVelocityX(95);
      else if (enemy.body.blocked.right) enemy.setVelocityX(-95);
    }

    // 5. 50ms(초당 20회)마다 내 위치를 sendStream으로 전송
    this.streamAccum = this.streamAccum + delta;
    if (this.streamAccum >= 50) {
      this.streamAccum = 0;
      this.bridge.sendStream("player:pos", {
        x: Math.round(this.me.x),
        y: Math.round(this.me.y),
      });
    }
  }
}
