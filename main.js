const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 24;

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");

canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

ctx.scale(BLOCK_SIZE, BLOCK_SIZE);

const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const restartBtn = document.getElementById("restart");

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
};

const COLORS = {
  I: "#06b6d4",
  J: "#3b82f6",
  L: "#f97316",
  O: "#eab308",
  S: "#22c55e",
  T: "#8b5cf6",
  Z: "#ef4444",
};

let board;
let current;
let score;
let lines;
let level;
let dropInterval;
let lastTime = 0;
let dropCounter = 0;

function createBoard() {
  const grid = [];
  for (let y = 0; y < ROWS; y++) {
    grid.push(new Array(COLS).fill(null));
  }
  return grid;
}

function createPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  const matrix = SHAPES[type].map(row => row.slice());
  return {
    type,
    matrix,
    x: Math.floor(COLS / 2) - Math.ceil(matrix[0].length / 2),
    y: 0,
  };
}

function collide(board, piece) {
  const m = piece.matrix;
  const o = { x: piece.x, y: piece.y };
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (m[y][x]) {
        const ny = y + o.y;
        const nx = x + o.x;
        if (
          ny < 0 ||
          ny >= ROWS ||
          nx < 0 ||
          nx >= COLS ||
          board[ny][nx]
        ) {
          return true;
        }
      }
    }
  }
  return false;
}

function merge(board, piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        board[y + piece.y][x + piece.x] = piece.type;
      }
    });
  });
}

function rotate(matrix) {
  const N = matrix.length;
  const res = [];
  for (let y = 0; y < N; y++) {
    res[y] = [];
    for (let x = 0; x < N; x++) {
      res[y][x] = matrix[N - 1 - x][y];
    }
  }
  return res;
}

function clearLines() {
  let rowCount = 0;
  outer: for (let y = ROWS - 1; y >= 0; y--) {
    for (let x = 0; x < COLS; x++) {
      if (!board[y][x]) {
        continue outer;
      }
    }
    const row = board.splice(y, 1)[0].fill(null);
    board.unshift(row);
    rowCount++;
    y++;
  }

  if (rowCount > 0) {
    const points = [0, 40, 100, 300, 1200][rowCount] * (level || 1);
    score += points;
    lines += rowCount;
    level = 1 + Math.floor(lines / 10);
    updateScore();
    updateSpeed();
  }
}

function drawCell(x, y, type) {
  ctx.fillStyle = type ? COLORS[type] || "#6b7280" : "#020617";
  ctx.fillRect(x, y, 1, 1);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 0.03;
  ctx.strokeRect(x, y, 1, 1);
}

function drawBoard() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      drawCell(x, y, board[y][x]);
    }
  }
}

function drawPiece(piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) {
        drawCell(piece.x + x, piece.y + y, piece.type);
      }
    });
  });
}

function updateScore() {
  scoreEl.textContent = score;
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function updateSpeed() {
  dropInterval = Math.max(150, 1000 - (level - 1) * 75);
}

function reset() {
  board = createBoard();
  current = createPiece();
  score = 0;
  lines = 0;
  level = 1;
  updateScore();
  updateSpeed();
}

function gameOver() {
  alert("ゲームオーバー！ スコア: " + score);
  reset();
}

function drop() {
  current.y++;
  if (collide(board, current)) {
    current.y--;
    merge(board, current);
    clearLines();
    current = createPiece();
    if (collide(board, current)) {
      gameOver();
    }
  }
}

function move(dir) {
  current.x += dir;
  if (collide(board, current)) {
    current.x -= dir;
  }
}

function softDrop() {
  current.y++;
  if (collide(board, current)) {
    current.y--;
  }
}

function hardDrop() {
  do {
    current.y++;
  } while (!collide(board, current));
  current.y--;
}

function rotateCurrent() {
  const old = current.matrix;
  const rotated = rotate(old);
  current.matrix = rotated;
  if (collide(board, current)) {
    current.x++;
    if (collide(board, current)) {
      current.x -= 2;
      if (collide(board, current)) {
        current.x++;
        current.matrix = old;
      }
    }
  }
}

function update(time = 0) {
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;

  if (dropCounter > dropInterval) {
    drop();
    dropCounter = 0;
  }

  ctx.clearRect(0, 0, COLS, ROWS);
  drawBoard();
  drawPiece(current);

  requestAnimationFrame(update);
}

window.addEventListener("keydown", (e) => {
  switch (e.code) {
    case "ArrowLeft":
      move(-1);
      break;
    case "ArrowRight":
      move(1);
      break;
    case "ArrowDown":
      softDrop();
      break;
    case "ArrowUp":
      rotateCurrent();
      break;
    case "Space":
      hardDrop();
      drop();
      dropCounter = 0;
      break;
  }
});

restartBtn.addEventListener("click", () => {
  reset();
});

reset();
update();
