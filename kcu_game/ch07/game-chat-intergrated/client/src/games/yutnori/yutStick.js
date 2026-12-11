// src/games/yutnori/yutStick.js

export const YUT_TABLE = {
  backdo: { code: "backdo", name: "빽도", steps: -1, bonus: false },
  do:     { code: "do",     name: "도",   steps: 1,  bonus: false },
  gae:    { code: "gae",    name: "개",   steps: 2,  bonus: false },
  geol:   { code: "geol",   name: "걸",   steps: 3,  bonus: false },
  yut:    { code: "yut",    name: "윷",   steps: 4,  bonus: true },
  mo:     { code: "mo",     name: "모",   steps: 5,  bonus: true },
};

export function evaluateSticks(sticks) {
  let flatCount = 0;
  for (const isFlat of sticks) {
    if (isFlat) flatCount = flatCount + 1;
  }

  if (flatCount === 0) return YUT_TABLE.mo;
  if (flatCount === 4) return YUT_TABLE.yut;
  if (flatCount === 3) return YUT_TABLE.geol;
  if (flatCount === 2) return YUT_TABLE.gae;

  return sticks[0] === true ? YUT_TABLE.backdo : YUT_TABLE.do;
}

export function throwYut() {
  const sticks = [];
  for (let i = 0; i < 4; i = i + 1) {
    sticks.push(Math.random() < 0.5);
  }
  return { sticks, result: evaluateSticks(sticks) };
}
