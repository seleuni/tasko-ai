//현재 살아있는 게임 루프 개수를 확인 하기 위한 카운터
let activeLoopCount = 0; //2가 되면 안됨

export function getActiveLoopCount() {
  return activeLoopCount;
}

// 게임 영역(container)에 새 게임을 생성하고 연결해줌
export function mount(container, options = {}) {
  const WIDTH = 560;
  const HEIGHT = 320;

  // dom 객체 생성 
  const canvas = document.createElement("canvas");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = WIDTH*dpr;
  canvas.height = HEIGHT*dpr;

  canvas.style.width = `${WIDTH}px`;
  canvas.style.height = `${HEIGHT}px`;

  canvas.style.border = "2px solid #cbd5e1";
  canvas.style.borderRadius = "8px";

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const startBtn = document.createElement("button");
  startBtn.textContent = "게임 시작 (Space)";
  startBtn.style.marginTop = "10px";

  container.innerHTML = "";
  container.appendChild(canvas);
  container.appendChild(startBtn);

  //2. 게임 상태관리 객체 (게임 한판의 정보)
  const state = {
    phase : "idle", // idle(대기), playing, paused(일시정지), ended
    inputEnabled : true, // true: 입력 가능, false: 입력 불가능

    score: 0,
    player: {x:WIDTH/2-20, y:HEIGHT-40, w:40, h:24, speed: 280},
    balls: [],
    spawnTimer: 0, 
  };

  const pressedKeys = new Set();
  let rafld = 0; // requestAnimationFrame을 받고 나중에 cancelAnimationFrame(rafId)을 호출하기 위한 변수
  let lastTime = 0; // 마지막으로 requestAnimationFrame이 호출된 시간 => 다른 화면 이동시 일시정지 효과
  let isDestroyed = false; //객체 파괴 여부를 표시

  function startGame() {
    state.phase = "playing"; // idle(대기), playing, paused(일시정지), ended
    state.score= 0;
    state.player.x = WIDTH/2-20;
    state.balls = [];
    state.spawnTimer = 0;
    startBtn.textContent= "일시정지 (p)";
  }

  function togglePause() {
    if(state.phase === "playing") {
      state.phase = "paused";
      startBtn.textContent = "계속하기 (p)";
    } else if(state.phase === "paused") {
      state.phase = "playing";
      startBtn.textContent = "일시정지 (p)";
    }
  }

  //3.이벤트 연결
  function onStartClick() {
    if (state.phase === "idle" || state.phase === "ended") {
      startGame();
    } else {
      togglePause();
    }
  }
  startBtn.addEventListener("click", onStartClick);

  //키보드 처리 
  function onKeyDown(event) {
    //pressedKeys에 입력된 키값 누적하기
    if(!state.inputEnabled) {
      //키 입력이 불가상태이면
      return;
    } 
    //입력받은 키가 좌우방향키이면
    if(event.key === "ArrowLeft" || event.key == "ArrowRight") {
      event.preventDefault();//방향키의 기본동작을 무시
    }

    //대기와 종료중 스페이스바가 눌리면 게임시작
    if(event.code === "Space" && (state.phase === "idle" || state.phase === "ended")) {
      event.preventDefault(); //스페이스바의 기본동작을 무시
      startGame();
      return;
    }

    //p를 누르면 토글
    if(event.key.toLowerCase() === "p") {
      togglePause(); return;
    }

    pressedKeys.add(event.key.toLowerCase());
  }

  window.addEventListener("keydown", onKeyDown);

  function onKeyUp(event) {
    //pressedKeys에 입력된 키값 제거하기

    pressedKeys.delete(event.key.toLowerCase());
  }

  window.addEventListener("keyup", onKeyUp);

  //mount() 안, canvas 만든 곳 근처에 한번만 생성
  const info = document.createElement("div");
  container.appendChild(info);

  //게임 데이터 갱신
  function update(dt) {
    //게임 중이 아니면 중지 
    if (state.phase != "playing") {return;}
    state.score = state.score + dt * 10;

    if(pressedKeys.has("arrowleft") || pressedKeys.has("a")) {
      state.player.x = state.player.x - state.player.speed * dt;
    }

    if(pressedKeys.has("arrowright") || pressedKeys.has("d")) {
      state.player.x = state.player.x + state.player.speed * dt;
    }

    if(state.player.x < 0) { state.player.x = 0;}
    if(state.player.x + state.player.w > WIDTH) { 
      state.player.x = WIDTH - state.player.w;}

    //0.6초마다 빨간 공을 생성 추가
    state.spawnTimer =  state.spawnTimer + dt;
    if(state.spawnTimer >= 0.6) {
      state.spawnTimer = 0;
      state.balls.push({
        x: Math.random() * (WIDTH - 40) + 20,
        y: -12,
        radius: 12,
        speed: 140 + Math.random() * 90
      });
    }
    
    //공이 이동, 플레이어 충돌, 바닥에 떨어짐
    const nextBalls = [];
    for(const ball of state.balls) {
      //공이 이동
      ball.y = ball.y + ball.speed * dt;

      //충돌테스트
      //공이 player의 좌우 폭 안에 있으면 
      const hitX = ball.x + ball.radius > state.player.x && 
      state.player.x + state.player.w > ball.x - ball.radius;
      
      const hitY = ball.y + ball.radius > state.player.y && 
      state.player.y + state.player.h > ball.y - ball.radius;
      
      if(hitX && hitY) {
        //충돌
        state.phase = "ended";
        startBtn.textContent = "다시시작(Space)";
        pressedKeys.clear();
        break;
      }


      //공이 바닥에 떨어지면 처리
      //아직 남아있는 공 (화면에 보이는 공)
      if(ball.y - ball.radius < HEIGHT) { 
        nextBalls.push(ball);
      }
    }
    state.balls = nextBalls; //남은 공만 상태에 갱신
  }


  //갱신된 데이터로 화면 표시
  function render(){
    //게임중 상태를 문자로 표시
    let bx = 0;
    let by = 0;
    if(state.balls.length > 0) {
      bx= state.balls[0].x;
      by= state.balls[0].y;
    }
   info.textContent = ` bx/by: ${bx.toFixed(1)}/${by.toFixed(1)}, 상태: ${state.phase} / 점수: ${state.score.toFixed(2)}`;

   ctx.fillStyle = "#f8fafc";
   ctx.fillRect(0, 0, WIDTH, HEIGHT);

   //player 그리기
   ctx.fillStyle = state.inputEnabled? "#2563eb": "#94a3b8";
   ctx.fillRect(state.player.x, state.player.y, state.player.w, state.player.h);

   //공 그리기 
   ctx.fillStyle = "#ef4444";
   for(const ball of state.balls) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI*2);
    ctx.fill();
   }

   // 상태랑 점수표시
   ctx.fillStyle = "#1e293b";
   ctx.font = "bold 15px Malgun Gothic, sans-serif";
   ctx.fillText(`상태: ${state.phase} | 점수: ${Math.floor(state.score)}`, 14, 24);

   if(state.phase === "idle") {
    ctx.fillText("시작 버튼 또는 Space를 눌러 공을 피하세요!", 125, HEIGHT/2);
   } else if(state.phase === "paused") {
    ctx.fillText("일시정지 중 (P 키로 계속)", 190, HEIGHT /2 );
   } else if(state.phase === "ended") {
    ctx.fillText(`게임 오버! 최종 점수: ${Math.floor(state.score)}`, 170, HEIGHT / 2);
   }
  }


  // 6. 게임루프

  function loop(now){
    if(isDestroyed) {return;}
    if(lastTime === 0) {lastTime = now;}
    const dt = Math.min((now-lastTime)/1000, 0.05);
    lastTime= now;
    update(dt);
    render();
    rafld = requestAnimationFrame(loop);
  }

  activeLoopCount = activeLoopCount + 1;
  if(options.onLoopChange) {
    options.onLoopChange(activeLoopCount);
  }

  rafld = requestAnimationFrame(loop); //루프 자동실행
  
  return {
    setInputEnabled(enabled) {
      state.inputEnabled = enabled;
      if(!enabled) {
        pressedKeys.clear();
      }

    },
    destroy() {
      if(isDestroyed) {return;}
      isDestroyed = true;

      cancelAnimationFrame(rafld);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      startBtn.removeEventListener("click", onStartClick);
      pressedKeys.clear();
      container.innerHTML= "";
      activeLoopCount = activeLoopCount - 1;
      if(options.onLoopChange){
        options.onLoopChange(activeLoopCount);
      }
    },
  }
}


