// src/board.js
export const BOARD_SIZE = 15;
export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export const PADDING = 40;
export const CELL_SIZE = 36;
export const CANVAS_SIZE = PADDING * 2 + CELL_SIZE * (BOARD_SIZE - 1); // 584px
export const COL_LABELS = "ABCDEFGHIJKLMNO";

export const STAR_POINTS = [
  [3, 3],
  [3, 11],
  [7, 7],
  [11, 3],
  [11, 11],
];

//오목판 2차배열값(0:빈칸, 1: 흑돌, 2:백돌)
export function createBoard() {
  const board = [];
  for (let row = 0; row < BOARD_SIZE; row = row + 1) {
    const line = [];
    for (let col = 0; col < BOARD_SIZE; col = col + 1) {
      line.push(EMPTY);
    }
    board.push(line);
  }
  return board;
}

//오목한판정보
export function createGameState() {
  return {
    board: createBoard(), //2차배열
    turn: BLACK, //현재 턴
    history: [], //무르기 가능, 돌표시
    winner: EMPTY,
    winLine: [],
    isDraw: false,
  }
}

//오목좌표 유효성 
export function isInside(row,col){
  if(BOARD_SIZE > row && row >=0){
    if(BOARD_SIZE > col && col >=0) {
      return true;
    }
  }
  return false;
}

//화면(캔버스)좌표 => 오목좌표
export function pixelToIntersection(x, y) {
  const col = Math.round((x - PADDING) / CELL_SIZE);
  const row = Math.round((y - PADDING) / CELL_SIZE);
  //판 밖이면 null (main.js의 if(!pos) 처리와 renderer의 state.hover 검사가 받음)
  if (!isInside(row, col)) return null;
  return { row, col };
}

//오목좌표=>문자열표시 A3, H7
export function formatCoord(row, col){
  return `${COL_LABELS[col]}${row + 1}`
}

///BLACK:흑돌, WHITE:백돌
export function getStoneName(stone) {
  return stone === BLACK ? "흑돌" : "백돌";
}

//흑돌 백돌 전환
export function placeStone(state, row, col){
  //1.돌을 놓을 수 있는지 확인
  if(!isInside(row,col)) {return false;}
  //빈자리가 아니면 
  if(state.board[row][col] !== EMPTY) {return false;}

  const stone = state.turn;
  state.board[row][col] = stone;
  state.history.push({row,col,stone});
  state.turn = stone === BLACK? WHITE:BLACK;
  return true;
}

//무르기
export function undoMove(state){
  if(state.history.length === 0) {return false;}
  const last = state.history.pop(); //마지막 입력값을 얻어오고, 리스트에서 삭제.
  state.board[last.row][last.col] = EMPTY;
  state.turn = last.stone;
  return true;
}

