const { v4: uuidv4 } = require('uuid');
const TicTacToeGame = require('./game');

const waitingQueue = [];          // sockets waiting for an opponent
const activeGames  = new Map();   // roomId  -> { game, players: { X: socket, O: socket } }
const socketRooms  = new Map();   // socketId -> roomId

// ─── Queue helpers ────────────────────────────────────────────────────────────

function addToQueue(socket, io) {
  // Guard: ignore if this socket is already queued or in a game
  if (waitingQueue.includes(socket) || socketRooms.has(socket.id)) {
    console.log(`Duplicate find-game ignored: ${socket.id}`);
    return;
  }

  // Drain any disconnected sockets that snuck into the front of the queue
  while (waitingQueue.length > 0 && !waitingQueue[0].connected) {
    const dead = waitingQueue.shift();
    console.log(`Removed disconnected socket from queue: ${dead.id}`);
  }

  if (waitingQueue.length > 0) {
    // Pair with the first waiting socket
    const opponent = waitingQueue.shift();

    const roomId = uuidv4();
    const game   = new TicTacToeGame();

    // Assign X and O randomly
    const [symbolA, symbolB] = Math.random() < 0.5 ? ['X', 'O'] : ['O', 'X'];
    const players = {
      [symbolA]: opponent,
      [symbolB]: socket,
    };

    // Both sockets join the room
    opponent.join(roomId);
    socket.join(roomId);

    // Register in tracking maps
    activeGames.set(roomId, { game, players });
    socketRooms.set(opponent.id, roomId);
    socketRooms.set(socket.id, roomId);

    // Notify both players
    opponent.emit('game-start', { symbol: symbolA, roomId });
    socket.emit('game-start',   { symbol: symbolB, roomId });

    console.log(`Game started — room: ${roomId}  ${opponent.id}(${symbolA}) vs ${socket.id}(${symbolB})`);
  } else {
    // Nobody waiting — add to queue
    waitingQueue.push(socket);
    socket.emit('waiting');
    console.log(`Player queued: ${socket.id}  (queue length: ${waitingQueue.length})`);
  }
}

function removeFromQueue(socket) {
  const index = waitingQueue.indexOf(socket);
  if (index !== -1) {
    waitingQueue.splice(index, 1);
    console.log(`Player removed from queue: ${socket.id}  (queue length: ${waitingQueue.length})`);
    return true;
  }
  return false;
}

// ─── Disconnect handler ───────────────────────────────────────────────────────

function handleDisconnect(socket, io) {
  // Case 1: socket was still in the waiting queue
  if (removeFromQueue(socket)) return;

  // Case 2: socket was in an active game
  const roomId = socketRooms.get(socket.id);
  if (!roomId) return;

  const entry = activeGames.get(roomId);
  if (entry) {
    const { players } = entry;

    // Notify the opponent
    const opponentSymbol = Object.keys(players).find((sym) => players[sym].id !== socket.id);
    if (opponentSymbol) {
      players[opponentSymbol].emit('opponent-left');
    }

    // Clean up
    activeGames.delete(roomId);
    Object.values(players).forEach((s) => socketRooms.delete(s.id));

    console.log(`Room ${roomId} closed — player ${socket.id} disconnected`);
  } else {
    // Game entry already gone — just clean up the socket mapping
    socketRooms.delete(socket.id);
  }
}

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = { addToQueue, removeFromQueue, handleDisconnect, activeGames, socketRooms };
