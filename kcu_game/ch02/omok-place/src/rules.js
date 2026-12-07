// src/rules.js
import { BOARD_SIZE, EMPTY, isInside } from "./board.js";

//가로 세로 대각선 이동을 위한 방향 델타값
const DIRECTIONS = [
  [0,1], //가로
  [1,0], //세로
  [1,1], //대각선 
  [1,-1], //대각선 
];

//특정 방향으로 이동하면서 같은돌이면 배열에 추가하고, 없으면 멈춤
function collectOneSide(board, startRow, startCol, dr, dc, stone){
  const cells = [];
  let row = startRow + dr;
  let col = startCol + dc;

  //오목좌표가 유효하고, 돌이 같은색이면
  while(isInside(row,col) && board[row][col] === stone) {
    cells.push({row, col}); //동족 목록 추가
    row = row+dr; //다음으로 이동
    col = col+dc;
  }
  return cells;
}

//방금 착수한 돌의 위치로 5목완성검사 (exactFive: 6목 허용)
export function checkWin(board, row, col, stone, exactFive = false) {
  for(const dir of DIRECTIONS) {
    const dr = dir[0];
    const dc = dir[1];

    //정방향 역방향 원점과 같은 돌 목록 구하기
    const forward = collectOneSide(board, row, col, dr, dc, stone);
    const backward = collectOneSide(board, row, col, -dr, -dc, stone);

    //정방향 역방향 돌 목록 합
    const line = [...backward.reverse(),{row,col}, ...forward];

    const isWin = exactFive? line.length === 5: line.length >= 5;
    if(isWin){
      return{won:true, line};
    }

  }
  return {won:false, line:[]};
}

export function isBoardFull(board) {
  for(let row = 0; row<BOARD_SIZE; row++){
    for(let col = 0; col<BOARD_SIZE; col++){
      if(board[row][col] === EMPTY){
        return false;
      }
    }
  }
  return true;
}