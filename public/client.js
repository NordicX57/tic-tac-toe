// ── Socket & DOM refs ──────────────────────────────────────────────────────
const socket = io();

const statusEl     = document.getElementById('status');
const findGameBtn  = document.getElementById('find-game-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const boardEl      = document.getElementById('board');
const cells        = Array.from(document.querySelectorAll('.cell'));

// ── Game state ─────────────────────────────────────────────────────────────
let mySymbol    = null;
let currentTurn = null;
let roomId      = null;
let gameActive  = false;

const WINNING_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

// ── Status helpers ─────────────────────────────────────────────────────────
const STATUS_CLASSES = ['turn-x', 'turn-o', 'winner', 'loser', 'draw', 'my-turn'];

function setStatus(text, ...classes) {
  statusEl.textContent = text;
  statusEl.classList.remove(...STATUS_CLASSES);
  if (classes.length) statusEl.classList.add(...classes);
}

function updateTurnStatus() {
  if (currentTurn === mySymbol) {
    setStatus('Your turn', `turn-${mySymbol.toLowerCase()}`, 'my-turn');
  } else {
    setStatus("Opponent's turn", `turn-${currentTurn.toLowerCase()}`);
  }
}

// ── Board helpers ──────────────────────────────────────────────────────────
function setBoardEnabled(enabled) {
  boardEl.classList.toggle('disabled', !enabled);
}

function resetBoard() {
  cells.forEach((cell) => {
    cell.textContent = '';
    cell.classList.remove('x', 'o', 'taken', 'winner');
  });
  setBoardEnabled(false);
}

function highlightWinner(board) {
  for (const [a, b, c] of WINNING_LINES) {
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      [a, b, c].forEach((i) => cells[i].classList.add('winner'));
      return;
    }
  }
}

// ── Button helpers ─────────────────────────────────────────────────────────
function showPlayAgain() {
  playAgainBtn.classList.remove('hidden');
  findGameBtn.disabled = false;
}

function setSearching(searching) {
  if (searching) {
    findGameBtn.disabled = true;
    findGameBtn.innerHTML = '<span class="spinner"></span> Searching…';
  } else {
    findGameBtn.disabled = false;
    findGameBtn.textContent = 'Find Game';
  }
}

// ── Find Game button ───────────────────────────────────────────────────────
findGameBtn.addEventListener('click', () => {
  socket.emit('find-game');
  setSearching(true);
  playAgainBtn.classList.add('hidden');
  resetBoard();
  setStatus('Searching for opponent…');
});

// ── Play Again button ──────────────────────────────────────────────────────
playAgainBtn.addEventListener('click', () => {
  socket.emit('find-game');
  setSearching(true);
  playAgainBtn.classList.add('hidden');
  resetBoard();
  setStatus('Searching for opponent…');
});

// ── Cell clicks ────────────────────────────────────────────────────────────
cells.forEach((cell) => {
  cell.addEventListener('click', () => {
    if (!gameActive)                      return;
    if (currentTurn !== mySymbol)         return;
    if (cell.classList.contains('taken')) return;

    const index = parseInt(cell.dataset.index, 10);
    socket.emit('make-move', { cellIndex: index, roomId });
  });
});

// ── Socket events ──────────────────────────────────────────────────────────

socket.on('waiting', () => {
  setStatus('Waiting for another player…');
});

socket.on('game-start', ({ symbol, roomId: id }) => {
  mySymbol    = symbol;
  roomId      = id;
  currentTurn = 'X';
  gameActive  = true;

  setSearching(false);
  resetBoard();
  setBoardEnabled(true);
  playAgainBtn.classList.add('hidden');
  updateTurnStatus();
});

socket.on('move-made', ({ cellIndex, symbol }) => {
  const cell = cells[cellIndex];
  cell.textContent = symbol;
  cell.classList.add(symbol.toLowerCase(), 'taken');

  currentTurn = symbol === 'X' ? 'O' : 'X';
  updateTurnStatus();
});

socket.on('game-over', ({ winner, isDraw, board }) => {
  if (!gameActive) return;
  gameActive = false;
  setBoardEnabled(false);

  if (isDraw) {
    setStatus("It's a draw!", 'draw');
  } else if (winner === mySymbol) {
    setStatus('You win! 🎉', 'winner');
    highlightWinner(board);
  } else {
    setStatus('You lose.', 'loser');
    highlightWinner(board);
  }

  showPlayAgain();
});

socket.on('opponent-left', () => {
  if (!gameActive) return;
  gameActive = false;
  setBoardEnabled(false);
  setStatus('Opponent disconnected.');
  showPlayAgain();
});
