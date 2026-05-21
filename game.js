const TILE = 20;
const COLS = 20;
const ROWS = 20;
const SPEEDS = [150, 120, 95, 75, 60];
const FOODS_PER_LEVEL = 5;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Draw grid lines once onto an offscreen canvas to avoid redrawing every frame
const gridCanvas = document.createElement('canvas');
gridCanvas.width = canvas.width;
gridCanvas.height = canvas.height;
const gridCtx = gridCanvas.getContext('2d');
gridCtx.strokeStyle = '#c8e6c9';
gridCtx.lineWidth = 0.5;
for (let x = 0; x <= COLS; x++) {
  gridCtx.beginPath();
  gridCtx.moveTo(x * TILE, 0);
  gridCtx.lineTo(x * TILE, gridCanvas.height);
  gridCtx.stroke();
}
for (let y = 0; y <= ROWS; y++) {
  gridCtx.beginPath();
  gridCtx.moveTo(0, y * TILE);
  gridCtx.lineTo(gridCanvas.width, y * TILE);
  gridCtx.stroke();
}

let tickTimeout = null;

const scoreDisplay = document.getElementById('scoreDisplay');
const levelDisplay = document.getElementById('levelDisplay');

const state = {
  snake: [],
  dir: { x: 1, y: 0 },
  nextDir: { x: 1, y: 0 },
  food: { x: 0, y: 0 },
  running: false,
  score: 0,
  foodEaten: 0,
  level: 1,
  currentTick: SPEEDS[0],
  lastEntryId: null,
};

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function placeFood() {
  const occupied = new Set(state.snake.map(s => `${s.x},${s.y}`));
  const free = [];
  for (let x = 0; x < COLS; x++)
    for (let y = 0; y < ROWS; y++)
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
  if (free.length === 0) {
    stopGame();
    return;
  }
  state.food = free[Math.floor(Math.random() * free.length)];
}

function startGame() {
  clearTimeout(tickTimeout);
  state.snake = [
    { x: 12, y: 10 },
    { x: 11, y: 10 },
    { x: 10, y: 10 },
  ];
  state.dir = { x: 1, y: 0 };
  state.nextDir = { x: 1, y: 0 };
  state.running = true;
  state.score = 0;
  state.foodEaten = 0;
  state.level = 1;
  state.currentTick = SPEEDS[0];
  state.lastEntryId = null;
  updateHUD();
  placeFood();
  scheduleNext();
}

function scheduleNext() {
  tickTimeout = setTimeout(tick, state.currentTick);
}

function updateHUD() {
  scoreDisplay.textContent = `Pontos: ${state.score}`;
  levelDisplay.textContent = `Nível: ${state.level}`;
}

function tick() {
  state.dir = state.nextDir;

  const head = state.snake[0];
  const newHead = { x: head.x + state.dir.x, y: head.y + state.dir.y };

  const hitWall = newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS;
  const hitSelf = state.snake.some(s => s.x === newHead.x && s.y === newHead.y);

  if (hitWall || hitSelf) {
    stopGame();
    return;
  }

  const ateFood = newHead.x === state.food.x && newHead.y === state.food.y;
  state.snake.unshift(newHead);
  if (!ateFood) {
    state.snake.pop();
  } else {
    state.score += 10 * state.level;
    state.foodEaten++;
    const newLevel = Math.min(5, Math.floor(state.foodEaten / FOODS_PER_LEVEL) + 1);
    if (newLevel > state.level) {
      state.level = newLevel;
      state.currentTick = SPEEDS[state.level - 1];
    }
    updateHUD();
    placeFood();
  }

  draw();
  scheduleNext();
}

function stopGame() {
  state.running = false;
  clearTimeout(tickTimeout);
  draw();
  drawGameOver();
  const entries = getLeaderboard();
  renderLeaderboard(entries);
  if (state.score > 0 && qualifiesForLeaderboard(state.score, entries)) {
    showNameModal();
  }
}

function draw() {
  ctx.fillStyle = '#e8f5e9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.drawImage(gridCanvas, 0, 0);

  const fx = state.food.x * TILE + TILE / 2;
  const fy = state.food.y * TILE + TILE / 2;
  ctx.fillStyle = '#ef5350';
  ctx.beginPath();
  ctx.arc(fx, fy, TILE / 2 - 3, 0, Math.PI * 2);
  ctx.fill();

  state.snake.forEach((seg, i) => {
    ctx.fillStyle = i === 0 ? '#2e7d32' : '#66bb6a';
    ctx.beginPath();
    ctx.roundRect(seg.x * TILE + 2, seg.y * TILE + 2, TILE - 4, TILE - 4, 3);
    ctx.fill();
  });
}

function drawOverlay(title, subtitle) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(40, canvas.height / 2 - 55, canvas.width - 80, 110);
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 10);
  ctx.fillStyle = '#37474f';
  ctx.font = '14px monospace';
  ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 22);
}

function drawGameOver() {
  drawOverlay('Game Over', 'Pressione seta para jogar novamente');
}

function drawWelcome() {
  draw();
  drawOverlay('Jogo da Cobra', 'Pressione uma seta para começar');
}

// --- Leaderboard ---

const nameModal = document.getElementById('nameModal');
const playerNameInput = document.getElementById('playerName');
const submitNameBtn = document.getElementById('submitName');

function getLeaderboard() {
  return JSON.parse(localStorage.getItem('snakeLeaderboard') || '[]');
}

function saveLeaderboard(entries) {
  localStorage.setItem('snakeLeaderboard', JSON.stringify(entries));
}

function qualifiesForLeaderboard(score, entries) {
  return entries.length < 10 || score > entries[entries.length - 1].score;
}

function insertScore(name, score, level) {
  const entries = getLeaderboard();
  const id = Date.now();
  state.lastEntryId = id;
  entries.push({ id, name: name.toUpperCase().padEnd(3, ' ').slice(0, 3), score, level, date: new Date().toISOString().slice(0, 10) });
  entries.sort((a, b) => b.score - a.score);
  entries.splice(10);
  saveLeaderboard(entries);
}

function renderLeaderboard(entries) {
  if (!entries) entries = getLeaderboard();
  const list = document.getElementById('scoreList');
  if (entries.length === 0) {
    list.innerHTML = '<li style="color:#aaa;font-size:0.8rem;text-align:center;grid-column:1/-1">Nenhum recorde ainda</li>';
    return;
  }
  list.innerHTML = entries.map((e, i) => {
    const isCurrent = e.id != null && e.id === state.lastEntryId;
    return `<li class="${isCurrent ? 'highlight' : ''}">
      <span class="rank">${i + 1}.</span>
      <span class="name">${escapeHtml(e.name)}</span>
      <span class="pts">${e.score}</span>
      <span class="lvl">Nv${e.level}</span>
    </li>`;
  }).join('');
}

function showNameModal() {
  playerNameInput.value = '';
  nameModal.classList.remove('hidden');
  playerNameInput.focus();
}

function submitName() {
  const name = playerNameInput.value.trim() || 'AAA';
  insertScore(name, state.score, state.level);
  nameModal.classList.add('hidden');
  renderLeaderboard();
}

playerNameInput.addEventListener('input', () => {
  playerNameInput.value = playerNameInput.value.toUpperCase();
});

playerNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitName();
});

submitNameBtn.addEventListener('click', submitName);

// --- Keyboard handler ---

document.addEventListener('keydown', (e) => {
  const dirs = {
    ArrowUp:    { x: 0, y: -1 },
    ArrowDown:  { x: 0, y: 1 },
    ArrowLeft:  { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
  };

  const newDir = dirs[e.key];
  if (!newDir) return;
  e.preventDefault();

  if (!state.running) {
    startGame();
    return;
  }

  const reverses180 = newDir.x === -state.dir.x && newDir.y === -state.dir.y;
  if (!reverses180) {
    state.nextDir = newDir;
  }
});

// --- Touch / swipe support ---

let touchStart = null;

canvas.addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  touchStart = { x: t.clientX, y: t.clientY };
  e.preventDefault();
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  touchStart = null;

  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;

  const newDir = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 })
    : (dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });

  if (!state.running) {
    startGame();
    return;
  }

  const reverses180 = newDir.x === -state.dir.x && newDir.y === -state.dir.y;
  if (!reverses180) {
    state.nextDir = newDir;
  }
}, { passive: false });

renderLeaderboard();
drawWelcome();
