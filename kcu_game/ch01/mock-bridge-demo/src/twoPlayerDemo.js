export function mount(container, bridge, options = {}) {

  //객체 만들기
  const WIDTH = 560;
  const HEIGHT = 320;

  const myId = options.playerId || "p1";
  const otherId = myId === "p1" ? "p2" : "p1";

  const canvas = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  canvas.width  = WIDTH * dpr;
  canvas.height = HEIGHT * dpr;
  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;
  canvas.style.display = "block";
  canvas.style.borderRadius = "8px";

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  //객체 연결하기
  container.innerHTML = "";
  container.appendChild(canvas);

  //게임상태데이터
  const state = {
    inputEnabled: true,
    players: {
      p1: {x:100, y:150, color:"#2563eb", label:"1P"},
      p2: {x:420, y:150, color:"#f97316", label:"2P"},
    },
    coin: {x: 280, y: 160, radius:14},
    scores:{p1: 0, p2: 0},
    finished: false,
  };

  //이벤트 만들고 연결하기
  const pressedKeys = new Set();
  let lastTime = 0;
  let streamTimer = 0;
  let isDestroyed = false;

  function onKeyDown(event){
    if (!state.inputEnabled) {return;}
    //키가 방향키면 기본동작 무시
    if(event.key.startsWith("Arrow")) {
      event.preventDefault();
    }
    pressedKeys.add(event.key.toLowerCase());
  }
  window.addEventListener("keydown", onKeyDown);

  function onKeyUp(event) {
    pressedKeys.delete(event.key.toLowerCase());
  }
  window.addEventListener("keyup", onKeyUp);

    bridge.emitLog(`${myId.toUpperCase()} 플레이어가 입장했습니다.`);

  //통신이벤트처리
  const offStream = bridge.onStream(
    (type, payload, senderId) => {
      if(type === "pos" && state.players[senderId]) {
        state.players[senderId].x = payload.x;
        state.players[senderId].y = payload.y;
      }
    }
  );

  const offAction = bridge.onAction(
    (type, payload)=>{
      if(type === "eatCoin"){
        state.coin.x = payload.nextCoin.x;
        state.coin.y = payload.nextCoin.y;
        state.scores[payload.playerId] = payload.score;

        if(payload.score >= 5) {
          state.finished = true;
        }
      }

    }
  );
  //bridge.emitLog(``);

  //게임데이터 업데이트
  function update(dt) {
    if(state.finished) { return; }
    // 나의 선수개체
    const me = state.players[myId];
    const speed = 220;

    if(pressedKeys.has("arrowleft"))  { me.x = me.x - speed*dt; }
    if(pressedKeys.has("arrowright")) { me.x = me.x + speed*dt; }
    if(pressedKeys.has("arrowup"))    { me.y = me.y - speed*dt; }
    if(pressedKeys.has("arrowdown"))  { me.y = me.y + speed*dt; }

    //화면안에 가두기
    if( me.x < 20 ) { me.x = 20; }
    if( me.x > WIDTH - 20 ) { me.x = WIDTH - 20; }
    if( me.y < 20 ) { me.y = 20; }
    if( me.y > HEIGHT - 20 ) { me.y = HEIGHT - 20; }

    //코인 충돌테스트 해서 점수 얻기
    const distance = Math.hypot(me.x - state.coin.x, me.y - state.coin.y);
    if(distance < 20+ state.coin.radius) {
      //충돌이면 점수 up
      state.scores[myId] = state.scores[myId] + 1;
      //새코인 생성
      const nextCoin = {
        x: Math.round(Math.random() * (WIDTH - 80) + 40), 
        y: Math.round(Math.random() * (HEIGHT - 90) + 50),
      };
      state.coin.x = nextCoin.x;
      state.coin.y = nextCoin.y;

      //점수홍보
      bridge.sendAction("eatCoin",
        {
          playerId: myId,
          score: state.scores[myId],
          nextCoin, 
        }
      );

        bridge.emitLog(`${myId.toUpperCase()}가 코인을 먹었습니다! (${state.scores[myId]}점)`);

        if (state.scores[myId] >= 5) {
        state.finished = true;
        bridge.emitLog(`${myId.toUpperCase()} 승리!`);
        bridge.reportResult({
          winnerId: myId,
          loserId: otherId,
          scores: { ...state.scores },
          isDraw: false,
        });
        }
    }

    //초당 20회 나의 이동좌표 보내기(0.05초마다)
    streamTimer = streamTimer + dt;
    if(streamTimer >= 0.05) {
      streamTimer = 0;
      bridge.sendStream("pos", {x:Math.round(me.x), y:Math.round(me.y)});
    }
  }

  //게임화면 갱신
  function render(){
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.fillStyle = "#dc2626";
    ctx.font = "bold 22px Malgun Gothic, sans-serif";
    ctx.fillText(`id: ${myId} => p1: ${state.scores.p1}점 (${state.players.p1.x.toFixed(0)},${state.players.p1.y.toFixed(0)}) / p2: ${state.scores.p2}점 (${state.players.p2.x.toFixed(0)},${state.players.p2.y.toFixed(0)}) `, 20, HEIGHT-20);

    //코인
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(state.coin.x, state.coin.y, state.coin.radius, 0, Math.PI*2);
    ctx.fill();
  
     for( const id of ["p1","p2"]) {
      const player = state.players[id];
      ctx.fillStyle = player.color;
      ctx.beginPath()
      ctx.arc(player.x, player.y, 20,0,Math.PI*2);
      ctx.fill();
    }
    if (state.finished) {
      ctx.fillStyle = "#dc2626";
      ctx.font = "bold 22px Malgun Gothic, sans-serif";
      ctx.fillText("경기 종료! 다시 연결해 새 경기를 시작하세요.", 75, HEIGHT / 2);
    }
    
  }

  let rafId = 0;
  //게임동작
  function loop(now) {
    if(isDestroyed) {return;}
    if(lastTime === 0) {lastTime = now;}
    const dt = Math.min((now - lastTime)/1000, 0.05);
    lastTime = now;

    update(dt);
    render();

    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);

  //제어반환
  return {
    setInputEnabled(enabled) {
      state.inputEnabled = enabled;
      if (!enabled) { pressedKeys.clear(); }
    },
    destroy() {
      if (isDestroyed) { return; }
      isDestroyed = true;
      cancelAnimationFrame(rafId);
      offStream();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      pressedKeys.clear();
      container.innerHTML = "";
    },
  };
}
