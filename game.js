const WINNING_LINES = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left column
  [1, 4, 7], // middle column
  [2, 5, 8], // right column
  [0, 4, 8], // diagonal top-left → bottom-right
  [2, 4, 6], // diagonal top-right → bottom-left
];

class TicTacToeGame {
  constructor() {
    this.board = Array(9).fill(null);
    this.currentTurn = 'X';
  }

  makeMove(cellIndex) {
    const invalid = (reason) => ({ valid: false, reason, board: this.board });

    if (cellIndex < 0 || cellIndex > 8 || !Number.isInteger(cellIndex)) {
      return invalid('Cell index must be an integer between 0 and 8.');
    }

    if (this.board[cellIndex] !== null) {
      return invalid('Cell is already occupied.');
    }

    const symbol = this.currentTurn;
    this.board[cellIndex] = symbol;

    const winner = this._checkWinner();
    const isDraw = !winner && this.board.every((cell) => cell !== null);

    if (!winner && !isDraw) {
      this.currentTurn = symbol === 'X' ? 'O' : 'X';
    }

    return {
      valid: true,
      symbol,
      winner,       // 'X', 'O', or null
      isDraw,
      board: [...this.board],   // snapshot — never expose the live array
    };
  }

  getState() {
    return {
      board: [...this.board],   // snapshot
      currentTurn: this.currentTurn,
    };
  }

  _checkWinner() {
    for (const [a, b, c] of WINNING_LINES) {
      if (
        this.board[a] !== null &&
        this.board[a] === this.board[b] &&
        this.board[b] === this.board[c]
      ) {
        return this.board[a]; // 'X' or 'O'
      }
    }
    return null;
  }
}

module.exports = TicTacToeGame;
