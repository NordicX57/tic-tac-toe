# Tic Tac Toe

A real-time two-player Tic Tac Toe game played in the browser over WebSockets.

---

## How to Play

1. Open the game in two browser tabs (or on two devices on the same network).
2. Click **Find Game** in both tabs — the server pairs you automatically.
3. Take turns clicking empty cells. **X always goes first.**
4. First to get three in a row (across, down, or diagonal) wins. If all nine cells fill with no winner, it's a draw.
5. Click **Play Again** to start a new match.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| HTTP server | Express |
| Real-time communication | Socket.io |
| Frontend | Vanilla HTML, CSS, JavaScript |

---

## Run Locally

```bash
# 1. Clone the repo
git clone https://github.com/your-username/tic-tac-toe.git
cd tic-tac-toe

# 2. Install dependencies
npm install

# 3. Start the server
node server.js

# 4. Open the game
# Visit http://localhost:3000 in two browser tabs
```

> Set the `PORT` environment variable to use a different port: `PORT=8080 node server.js`

---

## How It Works

```
Browser A                  Server                  Browser B
   │── find-game ─────────────▶│◀──────────── find-game ──│
   │◀─ game-start (X) ─────────│─ game-start (O) ────────▶│
   │── make-move(index) ───────▶│                          │
   │◀─ move-made ──────────────│─ move-made ─────────────▶│
   │◀─ game-over ──────────────│─ game-over ─────────────▶│
```

- **Matchmaking** — sockets are held in a waiting queue. When two players are ready, they're paired into a shared Socket.io room with randomly assigned symbols.
- **Game state** — all move validation and win detection happen on the server (`game.js`). The client only renders what the server confirms.
- **Cleanup** — when a player disconnects mid-game, their opponent receives an `opponent-left` event and the room is deleted from memory.
