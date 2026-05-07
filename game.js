const WINNING_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // שורות
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // עמודות
  [0, 4, 8], [2, 4, 6],            // אלכסונים
];

const AGENT_SERVER = "http://localhost:3001";

let board = Array(9).fill(null);
let gameOver = false;
let scores = { X: 0, O: 0, tie: 0 };
let agentThinking = false;

const cells = document.querySelectorAll('.cell');
const statusEl = document.getElementById('status');
const btnReset = document.getElementById('btn-reset');
const scoreX = document.getElementById('score-x-val');
const scoreO = document.getElementById('score-o-val');
const scoreTie = document.getElementById('score-tie-val');

cells.forEach(cell => cell.addEventListener('click', handleClick));
btnReset.addEventListener('click', resetGame);

function handleClick(e) {
  const idx = parseInt(e.target.dataset.index);
  if (gameOver || agentThinking || board[idx]) return;

  // Human plays as X
  board[idx] = 'X';
  renderCell(e.target, 'X');

  if (checkEndGame('X')) return;

  // Agent plays as O
  requestAgentMove();
}

async function requestAgentMove() {
  agentThinking = true;
  statusEl.innerHTML = `הסוכן חושב... <span class="o-color">O</span>`;

  try {
    const response = await fetch(`${AGENT_SERVER}/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ board }),
    });
    const data = await response.json();

    if (data.move !== null && data.move !== undefined && board[data.move] === null) {
      board[data.move] = 'O';
      renderCell(cells[data.move], 'O');
      checkEndGame('O');
    }
  } catch (err) {
    console.error('Agent request failed:', err);
    // Fallback: pick first empty cell
    const fallback = board.findIndex(c => c === null);
    if (fallback !== -1) {
      board[fallback] = 'O';
      renderCell(cells[fallback], 'O');
      checkEndGame('O');
    }
  } finally {
    agentThinking = false;
  }
}

function checkEndGame(player) {
  const winCombo = getWinner(player);
  if (winCombo) {
    winCombo.forEach(i => cells[i].classList.add('winner'));
    statusEl.innerHTML = `השחקן <span class="${player.toLowerCase()}-color">${player}</span> ניצח! 🎉`;
    scores[player]++;
    updateScoreboard();
    gameOver = true;
    return true;
  }

  if (board.every(cell => cell)) {
    statusEl.textContent = 'תיקו! 🤝';
    scores.tie++;
    updateScoreboard();
    gameOver = true;
    return true;
  }

  if (player === 'X') {
    statusEl.innerHTML = `תור הסוכן: <span class="o-color">O</span>`;
  } else {
    statusEl.innerHTML = `תור השחקן: <span class="x-color">X</span>`;
  }
  return false;
}

function renderCell(cellEl, player) {
  cellEl.textContent = player;
  cellEl.classList.add(player.toLowerCase(), 'taken');
}

function getWinner(player) {
  return WINNING_COMBOS.find(combo =>
    combo.every(i => board[i] === player)
  ) || null;
}

function updateScoreboard() {
  scoreX.textContent = scores.X;
  scoreO.textContent = scores.O;
  scoreTie.textContent = scores.tie;
}

function resetGame() {
  board = Array(9).fill(null);
  gameOver = false;
  agentThinking = false;
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });
  statusEl.innerHTML = `תור השחקן: <span class="x-color">X</span>`;
}
