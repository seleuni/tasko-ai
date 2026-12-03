// src/gameRules.test.js
import test from "node:test";
import assert from "node:assert/strict";
import { addTest, addAge, addScore, isCircleHit, judgeWinner } from "./gameRules.js";

test("더하기 함수 테스트",
  ()=>{
    assert.equal(addTest(1,2),3);  //addTest(1,2)의 결과가 3과 동일하다고 주장한다.       ==> 성공
    assert.equal(addTest(10,20),31); // addTest(10,20)의 결과가 31과 동일하다고 주장한다. ==> 실패
  }
);

test("나이올리기 함수 테스트",
  ()=> {
    assert.deepEqual(addAge({name:"홍길동",age:10},1),{name:"홍길동",age:11}); // addAge({name:"홍길동", age:10},1)의 결과가 {name}
  }
);

test("점수를 더하되 최대 점수(100)를 넘지 않는다", 
  () =>{
  assert.equal(addScore(20,30), 50);
  assert.equal(addScore(90,25),100);
  assert.equal(addScore(10,-30), 0);
});

test("두 원의 거리가 반지름 합보다 작으면 충돌한다", ()=> {
  const player = { x: 100, y: 100, radius: 20};
  const nearCoin = { x: 125, y: 100, radius: 10}; //거리 25<30
  const farCoin = { x: 200, y: 100, radius: 10}; // 거리 100 >=30

  assert.equal(isCircleHit(player, nearCoin), true);
  assert.equal(isCircleHit(player, farCoin), false);
});

test("목표 점수(50점)에 먼저 도달한 플레이어가 승리한다", ()=>{
  assert.deepEqual(judgeWinner(20,30), {
    finished: false,
    winner: null,
    isDraw: false,
  });

  assert.deepEqual(judgeWinner(50,40), {
    finished: true,
    winner: "p1",
    isDraw: false,
  });

  assert.deepEqual(judgeWinner(50,50), {
    finished: true,
    winner: null,
    isDraw: true,
  });
});