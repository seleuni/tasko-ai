// src/gridDemo.js

// rows x cols 크기의 2차원 배열을 initialValue로 채워 만든다
export function createGrid(rows, cols, initialValue) {
  const grid = [];

  for (let row = 0; row < rows; row = row + 1) {
    const line = [];
    for (let col = 0; col < cols; col = col + 1) {
      line.push(initialValue);
    }
    grid.push(line);
  }

  return grid;
}

// (row, col)이 보드 범위 안에 있는지 확인한다
export function isInside(grid, row, col) {
  if (row < 0 || row >= grid.length) {
    return false;
  }
  if (col < 0 || col >= grid[0].length) {
    return false;
  }
  return true;
}

// (row, col)의 상하좌우 이웃 칸 중 보드 안에 있는 좌표만 돌려준다
export function getNeighbors(grid, row, col) {
  const directions = [
    [-1, 0], // 위
    [1, 0],  // 아래
    [0, -1], // 왼쪽
    [0, 1],  // 오른쪽
  ];

  const result = [];
  for (const dir of directions) {
    const nextRow = row + dir[0];
    const nextCol = col + dir[1];
    if (isInside(grid, nextRow, nextCol)) {
      result.push({ row: nextRow, col: nextCol });
    }
  }

  return result;
}
