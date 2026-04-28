const WINNING_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // שורות
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // עמודות
  [0, 4, 8], [2, 4, 6],            // אלכסונים
];

let board = Array(9).fill(null);
let currentPlayer = 'X';
let gameOver = false;
let scores = { X: 0, O: 0, tie: 0 };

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
  if (gameOver || board[idx]) return;

  board[idx] = currentPlayer;
  renderCell(e.target, currentPlayer);

  const winCombo = getWinner();
  if (winCombo) {
    winCombo.forEach(i => cells[i].classList.add('winner'));
    statusEl.innerHTML = `השחקן <span class="${currentPlayer.toLowerCase()}-color">${currentPlayer}</span> ניצח! 🎉`;
    scores[currentPlayer]++;
    updateScoreboard();
    gameOver = true;
    return;
  }

  if (board.every(cell => cell)) {
    statusEl.textContent = 'תיקו! 🤝';
    scores.tie++;
    updateScoreboard();
    gameOver = true;
    return;
  }

  currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
  statusEl.innerHTML = `תור השחקן: <span class="${currentPlayer.toLowerCase()}-color">${currentPlayer}</span>`;
}

function renderCell(cellEl, player) {
  cellEl.textContent = player;
  cellEl.classList.add(player.toLowerCase(), 'taken');
}

function getWinner() {
  return WINNING_COMBOS.find(combo =>
    combo.every(i => board[i] === currentPlayer)
  ) || null;
}

function updateScoreboard() {
  scoreX.textContent = scores.X;
  scoreO.textContent = scores.O;
  scoreTie.textContent = scores.tie;
}

function resetGame() {
  board = Array(9).fill(null);
  currentPlayer = 'X';
  gameOver = false;
  cells.forEach(cell => {
    cell.textContent = '';
    cell.className = 'cell';
  });
  statusEl.innerHTML = `תור השחקן: <span class="x-color">X</span>`;
}
