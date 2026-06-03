const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const { addToQueue, handleDisconnect, activeGames, socketRooms } = require('./matchmaking');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // ── Matchmaking ────────────────────────────────────────────────────────────
  socket.on('find-game', () => {
    addToQueue(socket, io);
  });

  // ── Gameplay ───────────────────────────────────────────────────────────────
  socket.on('make-move', (payload) => {
    if (!payload || typeof payload !== 'object') return;
    const { cellIndex } = payload;
    const roomId = socketRooms.get(socket.id);
    if (!roomId) return;

    const entry = activeGames.get(roomId);
    if (!entry) return;

    const { game, players } = entry;

    // Only accept moves from the player whose turn it is
    const currentSymbol = game.getState().currentTurn;
    if (players[currentSymbol].id !== socket.id) return;

    const result = game.makeMove(cellIndex);
    if (!result.valid) return;

    // Broadcast the move to everyone in the room
    io.to(roomId).emit('move-made', {
      cellIndex,
      symbol:  result.symbol,
      board:   result.board,
    });

    // Check for game-over conditions
    if (result.winner || result.isDraw) {
      io.to(roomId).emit('game-over', {
        winner: result.winner,   // 'X', 'O', or null
        isDraw: result.isDraw,
        board:  result.board,    // needed by client to highlight winning cells
      });

      // Clean up the finished game
      activeGames.delete(roomId);
      Object.values(players).forEach((s) => socketRooms.delete(s.id));

      console.log(
        result.isDraw
          ? `Game draw — room: ${roomId}`
          : `Game over — room: ${roomId}  winner: ${result.winner}`
      );
    }
  });

  // ── Disconnection ──────────────────────────────────────────────────────────
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    handleDisconnect(socket, io);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
