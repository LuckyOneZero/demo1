class GomokuGame {
    constructor() {
        this.boardSize = 15;
        this.cellSize = 40;
        this.board = [];
        this.currentPlayer = 1; // 1 for human, 2 for computer
        this.gameOver = false;
        this.winner = null;
        this.difficulty = 'medium';
        this.playerScore = 0;
        this.computerScore = 0;
        
        this.canvas = document.getElementById('game-board');
        this.ctx = this.canvas.getContext('2d');
        
        this.initializeBoard();
        this.bindEvents();
        this.drawBoard();
        this.updateUI();
    }
    
    initializeBoard() {
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(0));
        this.gameOver = false;
        this.winner = null;
        this.currentPlayer = 1;
    }
    
    bindEvents() {
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        document.getElementById('new-game').addEventListener('click', () => this.newGame());
        document.getElementById('reset-game').addEventListener('click', () => this.resetGame());
        document.getElementById('difficulty').addEventListener('change', (e) => {
            this.difficulty = e.target.value;
        });
    }
    
    handleClick(event) {
        if (this.gameOver || this.currentPlayer !== 1) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        const col = Math.floor(x / this.cellSize);
        const row = Math.floor(y / this.cellSize);
        
        if (this.isValidMove(row, col)) {
            this.makeMove(row, col, 1);
            this.drawBoard();
            
            if (this.checkWin(row, col, 1)) {
                this.endGame(1);
                return;
            }
            
            if (this.isBoardFull()) {
                this.endGame(0);
                return;
            }
            
            this.currentPlayer = 2;
            this.updateUI();
            
            setTimeout(() => {
                this.computerMove();
            }, 500);
        }
    }
    
    isValidMove(row, col) {
        return row >= 0 && row < this.boardSize && 
               col >= 0 && col < this.boardSize && 
               this.board[row][col] === 0;
    }
    
    makeMove(row, col, player) {
        this.board[row][col] = player;
    }
    
    computerMove() {
        if (this.gameOver) return;
        
        let move;
        switch (this.difficulty) {
            case 'easy':
                move = this.getRandomMove();
                break;
            case 'medium':
                move = this.getMediumMove();
                break;
            case 'hard':
                move = this.getHardMove();
                break;
        }
        
        if (move) {
            this.makeMove(move.row, move.col, 2);
            this.drawBoard();
            
            if (this.checkWin(move.row, move.col, 2)) {
                this.endGame(2);
                return;
            }
            
            if (this.isBoardFull()) {
                this.endGame(0);
                return;
            }
            
            this.currentPlayer = 1;
            this.updateUI();
        }
    }
    
    getRandomMove() {
        const emptyCells = [];
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 0) {
                    emptyCells.push({row, col});
                }
            }
        }
        return emptyCells.length > 0 ? emptyCells[Math.floor(Math.random() * emptyCells.length)] : null;
    }
    
    getMediumMove() {
        // Check for immediate win
        let move = this.findWinningMove(2);
        if (move) return move;
        
        // Block opponent's win
        move = this.findWinningMove(1);
        if (move) return move;
        
        // Look for good attacking positions
        move = this.findBestAttackMove();
        if (move) return move;
        
        return this.getRandomMove();
    }
    
    getHardMove() {
        // Check for immediate win
        let move = this.findWinningMove(2);
        if (move) return move;
        
        // Block opponent's win
        move = this.findWinningMove(1);
        if (move) return move;
        
        // Look for multiple threats
        move = this.findMultipleThreatMove();
        if (move) return move;
        
        // Use minimax for best strategic move
        move = this.minimax(2, 2, -Infinity, Infinity).move;
        if (move) return move;
        
        return this.findBestAttackMove() || this.getRandomMove();
    }
    
    findWinningMove(player) {
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 0) {
                    this.board[row][col] = player;
                    if (this.checkWin(row, col, player)) {
                        this.board[row][col] = 0;
                        return {row, col};
                    }
                    this.board[row][col] = 0;
                }
            }
        }
        return null;
    }
    
    findBestAttackMove() {
        const moves = [];
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 0) {
                    const score = this.evaluatePosition(row, col, 2);
                    if (score > 0) {
                        moves.push({row, col, score});
                    }
                }
            }
        }
        
        if (moves.length > 0) {
            moves.sort((a, b) => b.score - a.score);
            return moves[0];
        }
        return null;
    }
    
    findMultipleThreatMove() {
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 0) {
                    this.board[row][col] = 2;
                    let threats = 0;
                    
                    // Count potential wins after this move
                    for (let r = 0; r < this.boardSize; r++) {
                        for (let c = 0; c < this.boardSize; c++) {
                            if (this.board[r][c] === 0) {
                                this.board[r][c] = 2;
                                if (this.checkWin(r, c, 2)) {
                                    threats++;
                                }
                                this.board[r][c] = 0;
                            }
                        }
                    }
                    
                    this.board[row][col] = 0;
                    if (threats >= 2) {
                        return {row, col};
                    }
                }
            }
        }
        return null;
    }
    
    minimax(player, depth, alpha, beta) {
        if (depth === 0) {
            return {score: this.evaluateBoard(), move: null};
        }
        
        const moves = this.getAvailableMoves();
        if (moves.length === 0) {
            return {score: 0, move: null};
        }
        
        let bestMove = null;
        
        if (player === 2) { // Maximizing player (computer)
            let maxScore = -Infinity;
            for (const move of moves) {
                this.board[move.row][move.col] = player;
                const result = this.minimax(1, depth - 1, alpha, beta);
                this.board[move.row][move.col] = 0;
                
                if (result.score > maxScore) {
                    maxScore = result.score;
                    bestMove = move;
                }
                
                alpha = Math.max(alpha, result.score);
                if (beta <= alpha) break;
            }
            return {score: maxScore, move: bestMove};
        } else { // Minimizing player (human)
            let minScore = Infinity;
            for (const move of moves) {
                this.board[move.row][move.col] = player;
                const result = this.minimax(2, depth - 1, alpha, beta);
                this.board[move.row][move.col] = 0;
                
                if (result.score < minScore) {
                    minScore = result.score;
                    bestMove = move;
                }
                
                beta = Math.min(beta, result.score);
                if (beta <= alpha) break;
            }
            return {score: minScore, move: bestMove};
        }
    }
    
    getAvailableMoves() {
        const moves = [];
        const center = Math.floor(this.boardSize / 2);
        const maxDistance = 3;
        
        // Only consider moves near existing pieces
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 0) {
                    let nearPiece = false;
                    for (let dr = -maxDistance; dr <= maxDistance; dr++) {
                        for (let dc = -maxDistance; dc <= maxDistance; dc++) {
                            const newRow = row + dr;
                            const newCol = col + dc;
                            if (newRow >= 0 && newRow < this.boardSize && 
                                newCol >= 0 && newCol < this.boardSize && 
                                this.board[newRow][newCol] !== 0) {
                                nearPiece = true;
                                break;
                            }
                        }
                        if (nearPiece) break;
                    }
                    if (nearPiece || (row === center && col === center)) {
                        moves.push({row, col});
                    }
                }
            }
        }
        
        return moves.length > 0 ? moves : [{row: center, col: center}];
    }
    
    evaluateBoard() {
        let score = 0;
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] !== 0) {
                    score += this.evaluatePosition(row, col, this.board[row][col]);
                }
            }
        }
        return score;
    }
    
    evaluatePosition(row, col, player) {
        const directions = [
            [0, 1], [1, 0], [1, 1], [1, -1]
        ];
        
        let totalScore = 0;
        
        for (const [dx, dy] of directions) {
            let count = 1;
            let blocked = 0;
            
            // Check positive direction
            for (let i = 1; i < 5; i++) {
                const newRow = row + dx * i;
                const newCol = col + dy * i;
                
                if (newRow < 0 || newRow >= this.boardSize || 
                    newCol < 0 || newCol >= this.boardSize) {
                    blocked++;
                    break;
                }
                
                if (this.board[newRow][newCol] === player) {
                    count++;
                } else if (this.board[newRow][newCol] !== 0) {
                    blocked++;
                    break;
                } else {
                    break;
                }
            }
            
            // Check negative direction
            for (let i = 1; i < 5; i++) {
                const newRow = row - dx * i;
                const newCol = col - dy * i;
                
                if (newRow < 0 || newRow >= this.boardSize || 
                    newCol < 0 || newCol >= this.boardSize) {
                    blocked++;
                    break;
                }
                
                if (this.board[newRow][newCol] === player) {
                    count++;
                } else if (this.board[newRow][newCol] !== 0) {
                    blocked++;
                    break;
                } else {
                    break;
                }
            }
            
            // Calculate score based on count and blocking
            if (count >= 5) {
                totalScore += (player === 2 ? 100000 : -100000);
            } else if (count === 4) {
                totalScore += (player === 2 ? 10000 : -10000) * (2 - blocked);
            } else if (count === 3) {
                totalScore += (player === 2 ? 1000 : -1000) * (2 - blocked);
            } else if (count === 2) {
                totalScore += (player === 2 ? 100 : -100) * (2 - blocked);
            }
        }
        
        return totalScore;
    }
    
    checkWin(row, col, player) {
        const directions = [
            [0, 1], [1, 0], [1, 1], [1, -1]
        ];
        
        for (const [dx, dy] of directions) {
            let count = 1;
            
            // Check positive direction
            for (let i = 1; i < 5; i++) {
                const newRow = row + dx * i;
                const newCol = col + dy * i;
                
                if (newRow >= 0 && newRow < this.boardSize && 
                    newCol >= 0 && newCol < this.boardSize && 
                    this.board[newRow][newCol] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            // Check negative direction
            for (let i = 1; i < 5; i++) {
                const newRow = row - dx * i;
                const newCol = col - dy * i;
                
                if (newRow >= 0 && newRow < this.boardSize && 
                    newCol >= 0 && newCol < this.boardSize && 
                    this.board[newRow][newCol] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            if (count >= 5) {
                return true;
            }
        }
        
        return false;
    }
    
    isBoardFull() {
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 0) {
                    return false;
                }
            }
        }
        return true;
    }
    
    endGame(winner) {
        this.gameOver = true;
        this.winner = winner;
        
        if (winner === 1) {
            this.playerScore++;
        } else if (winner === 2) {
            this.computerScore++;
        }
        
        this.updateUI();
        this.canvas.classList.add('winner-animation');
        
        setTimeout(() => {
            this.canvas.classList.remove('winner-animation');
        }, 1000);
    }
    
    updateUI() {
        const currentPlayerElement = document.getElementById('current-player');
        const gameStatusElement = document.getElementById('game-status');
        const playerScoreElement = document.getElementById('player-score');
        const computerScoreElement = document.getElementById('computer-score');
        
        if (this.gameOver) {
            if (this.winner === 1) {
                currentPlayerElement.textContent = '恭喜你获胜！';
                gameStatusElement.textContent = '游戏结束 - 玩家获胜';
                gameStatusElement.className = 'game-won';
            } else if (this.winner === 2) {
                currentPlayerElement.textContent = '电脑获胜！';
                gameStatusElement.textContent = '游戏结束 - 电脑获胜';
                gameStatusElement.className = 'game-over';
            } else {
                currentPlayerElement.textContent = '平局！';
                gameStatusElement.textContent = '游戏结束 - 平局';
                gameStatusElement.className = '';
            }
        } else {
            if (this.currentPlayer === 1) {
                currentPlayerElement.textContent = '轮到你了';
                gameStatusElement.textContent = '游戏进行中';
            } else {
                currentPlayerElement.textContent = '电脑思考中...';
                gameStatusElement.textContent = '游戏进行中';
            }
            gameStatusElement.className = '';
        }
        
        playerScoreElement.textContent = this.playerScore;
        computerScoreElement.textContent = this.computerScore;
    }
    
    drawBoard() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw grid lines
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;
        
        for (let i = 0; i <= this.boardSize; i++) {
            // Vertical lines
            this.ctx.beginPath();
            this.ctx.moveTo(i * this.cellSize, 0);
            this.ctx.lineTo(i * this.cellSize, this.boardSize * this.cellSize);
            this.ctx.stroke();
            
            // Horizontal lines
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * this.cellSize);
            this.ctx.lineTo(this.boardSize * this.cellSize, i * this.cellSize);
            this.ctx.stroke();
        }
        
        // Draw star points (traditional go board markings)
        const starPoints = [
            [3, 3], [3, 11], [7, 7], [11, 3], [11, 11]
        ];
        
        this.ctx.fillStyle = '#333';
        for (const [row, col] of starPoints) {
            this.ctx.beginPath();
            this.ctx.arc(col * this.cellSize, row * this.cellSize, 3, 0, 2 * Math.PI);
            this.ctx.fill();
        }
        
        // Draw pieces
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] !== 0) {
                    const x = col * this.cellSize;
                    const y = row * this.cellSize;
                    const radius = this.cellSize * 0.4;
                    
                    this.ctx.beginPath();
                    this.ctx.arc(x, y, radius, 0, 2 * Math.PI);
                    
                    if (this.board[row][col] === 1) {
                        // Player pieces (black)
                        this.ctx.fillStyle = '#000';
                        this.ctx.fill();
                        this.ctx.strokeStyle = '#333';
                        this.ctx.lineWidth = 2;
                        this.ctx.stroke();
                    } else {
                        // Computer pieces (white)
                        this.ctx.fillStyle = '#fff';
                        this.ctx.fill();
                        this.ctx.strokeStyle = '#333';
                        this.ctx.lineWidth = 2;
                        this.ctx.stroke();
                    }
                }
            }
        }
    }
    
    newGame() {
        this.initializeBoard();
        this.drawBoard();
        this.updateUI();
    }
    
    resetGame() {
        this.playerScore = 0;
        this.computerScore = 0;
        this.newGame();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const game = new GomokuGame();
});