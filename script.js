document.addEventListener('DOMContentLoaded', () => {
    // Screen elements
    const startScreen = document.getElementById('start-screen');
    const gameScreen = document.getElementById('game-screen');

    // Button elements
    const startBtn = document.getElementById('start-btn');
    const newGameBtn = document.getElementById('new-game-btn');
    const hintBtn = document.getElementById('hint-btn');
    const undoBtn = document.getElementById('undo-btn');
    const redoBtn = document.getElementById('redo-btn');
    const playAgainBtn = document.getElementById('play-again-btn');
    
    // Game elements
    const difficultySelector = document.getElementById('difficulty');
    const boardElement = document.getElementById('sudoku-board');
    const numberPad = document.getElementById('number-pad');
    const timerElement = document.getElementById('timer');
    const winOverlay = document.getElementById('win-overlay');
    const hintCountElement = document.getElementById('hint-count');

    // Game state variables
    let board = [], solution = [], puzzle = [];
    let moveHistory = [], redoStack = [];
    let hintsLeft = 3;
    let selectedCell = null, timerInterval = null, seconds = 0;
    const N = 9;

    // --- Event Listeners ---
    startBtn.addEventListener('click', startGame);
    newGameBtn.addEventListener('click', () => location.reload());
    playAgainBtn.addEventListener('click', () => location.reload());
    hintBtn.addEventListener('click', giveHint);
    undoBtn.addEventListener('click', undoMove);
    redoBtn.addEventListener('click', redoMove);

    /**
     * Sets up and starts a new game.
     */
    function startGame() {
        generatePuzzle(difficultySelector.value);
        moveHistory = [];
        redoStack = [];
        hintsLeft = 3;
        hintBtn.disabled = false;
        hintCountElement.textContent = hintsLeft;
        updateUndoRedoButtons();
        renderBoard();
        renderNumberPad();
        startTimer();
        startScreen.classList.remove('active');
        gameScreen.classList.add('active');
        winOverlay.classList.add('hidden');
    }

    /**
     * Renders the 9x9 Sudoku grid.
     */
    function renderBoard() {
        boardElement.innerHTML = '';
        for (let i = 0; i < N * N; i++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.index = i;
            if (board[i] !== 0) {
                cell.textContent = board[i];
                if (puzzle[i] !== 0) {
                    cell.classList.add('pre-filled');
                } else {
                    cell.classList.add('user-input');
                }
            }
            cell.addEventListener('click', () => onCellClick(cell, i));
            boardElement.appendChild(cell);
        }
    }
    
    /**
     * Renders the on-screen number pad.
     */
    function renderNumberPad() {
        numberPad.innerHTML = '';
        for (let i = 1; i <= N; i++) {
            const btn = document.createElement('button');
            btn.textContent = i;
            btn.classList.add('number-pad-btn');
            btn.addEventListener('click', () => onNumberClick(i));
            numberPad.appendChild(btn);
        }
    }

    /**
     * Handles clicks on a Sudoku cell.
     */
    function onCellClick(cellElement, index) {
        if (puzzle[index] !== 0) return;
        if (selectedCell) selectedCell.element.classList.remove('selected');
        cellElement.classList.add('selected');
        selectedCell = { element: cellElement, index: index };
    }
    
    /**
     * Handles clicks on the number pad.
     */
    function onNumberClick(num) {
        if (selectedCell) {
            const { index } = selectedCell;
            if (puzzle[index] === 0) {
                const oldValue = board[index];
                if (oldValue !== num) {
                    recordMove(index, oldValue, num);
                    board[index] = num;
                    renderBoard(); // Re-render to show the new number
                    // Keep cell selected after input
                    selectedCell.element = boardElement.children[index];
                    selectedCell.element.classList.add('selected');
                    checkWinCondition();
                }
            }
        }
    }

    /**
     * Checks if the puzzle is solved and shows the win overlay.
     */
    function checkWinCondition() {
        const isFilled = board.every(cell => cell !== 0);
        if (!isFilled) return;

        const isCorrect = board.every((cell, i) => cell === solution[i]);
        if (isCorrect) {
            stopTimer();
            winOverlay.classList.remove('hidden');
        }
    }

    /**
     * Fills a random empty cell with the correct number, if hints are available.
     */
    function giveHint() {
        if (hintsLeft <= 0) return;

        const emptyCells = [];
        for (let i = 0; i < board.length; i++) {
            if (board[i] === 0) {
                emptyCells.push(i);
            }
        }

        if (emptyCells.length > 0) {
            const randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
            const correctValue = solution[randomIndex];
            
            recordMove(randomIndex, 0, correctValue);
            board[randomIndex] = correctValue;
            puzzle[randomIndex] = correctValue; // Mark as pre-filled
            
            hintsLeft--;
            hintCountElement.textContent = hintsLeft;
            if (hintsLeft === 0) {
                hintBtn.disabled = true;
            }
            
            renderBoard();
            updateUndoRedoButtons();
            checkWinCondition();
        }
    }

    // --- Undo/Redo Logic ---
    function recordMove(index, oldValue, newValue) {
        moveHistory.push({ index, oldValue, newValue });
        redoStack = []; // Clear redo stack on a new move
        updateUndoRedoButtons();
    }

    function undoMove() {
        if (moveHistory.length > 0) {
            const lastMove = moveHistory.pop();
            redoStack.push(lastMove);
            board[lastMove.index] = lastMove.oldValue;
            
            // If the undone move was a hint, restore the hint
            if (puzzle[lastMove.index] === lastMove.newValue) {
                puzzle[lastMove.index] = 0;
                hintsLeft++;
                hintCountElement.textContent = hintsLeft;
                hintBtn.disabled = false;
            }

            renderBoard();
            updateUndoRedoButtons();
        }
    }

    function redoMove() {
        if (redoStack.length > 0) {
            const nextMove = redoStack.pop();
            moveHistory.push(nextMove);
            board[nextMove.index] = nextMove.newValue;

            // If the redone move was a hint, consume the hint again
            if (nextMove.oldValue === 0 && solution[nextMove.index] === nextMove.newValue) {
                puzzle[nextMove.index] = nextMove.newValue;
                hintsLeft--;
                hintCountElement.textContent = hintsLeft;
                if (hintsLeft === 0) {
                    hintBtn.disabled = true;
                }
            }

            renderBoard();
            updateUndoRedoButtons();
        }
    }

    function updateUndoRedoButtons() {
        undoBtn.disabled = moveHistory.length === 0;
        redoBtn.disabled = redoStack.length === 0;
    }

    // --- Timer Logic ---
    function startTimer() {
        stopTimer();
        seconds = 0;
        timerInterval = setInterval(() => {
            seconds++;
            timerElement.textContent = new Date(seconds * 1000).toISOString().substr(14, 5);
        }, 1000);
    }
    function stopTimer() { clearInterval(timerInterval); }

    // --- Puzzle Generation and Solving Logic ---
    function generatePuzzle(difficulty) {
        board = Array(N * N).fill(0);
        solveSudoku(board);
        solution = [...board];
        let cellsToRemove;
        switch (difficulty) {
            case 'easy': cellsToRemove = 40; break;
            case 'medium': cellsToRemove = 50; break;
            case 'hard': cellsToRemove = 60; break;
            default: cellsToRemove = 45;
        }
        let removedCount = 0;
        while (removedCount < cellsToRemove) {
            const index = Math.floor(Math.random() * (N * N));
            if (board[index] !== 0) {
                board[index] = 0;
                removedCount++;
            }
        }
        puzzle = [...board];
    }
    function isValid(grid, row, col, num) {
        for (let x = 0; x < N; x++) {
            if (grid[row * N + x] === num || grid[x * N + col] === num) return false;
        }
        const startRow = row - row % 3, startCol = col - col % 3;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
            if (grid[(startRow + i) * N + (startCol + j)] === num) return false;
        }
        return true;
    }
    function solveSudoku(grid) {
        for (let i = 0; i < N * N; i++) {
            let row = Math.floor(i / N), col = i % N;
            if (grid[i] === 0) {
                let numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
                for (let num of numbers) {
                    if (isValid(grid, row, col, num)) {
                        grid[i] = num;
                        if (solveSudoku(grid)) return true;
                        grid[i] = 0;
                    }
                }
                return false;
            }
        }
        return true;
    }
});
