const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const minDotsInput = document.getElementById("minDots");
const maxDotsInput = document.getElementById("maxDots");
const flashMsInput = document.getElementById("flashMs");
const roundsInput = document.getElementById("rounds");
const startBtn = document.getElementById("startBtn");
const guessInput = document.getElementById("guessInput");
const submitGuessBtn = document.getElementById("submitGuessBtn");
const settingsError = document.getElementById("settingsError");
const statusText = document.getElementById("statusText");
const scoreText = document.getElementById("scoreText");

const gameState = {
    active: false,
    minDots: 3,
    maxDots: 10,
    flashMs: 200,
    totalRounds: 10,
    currentRound: 0,
    currentCount: 0,
    score: 0,
    waitingForGuess: false,
    roundStartTime: 0,
};

function clearCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawCenterText(text) {
    clearCanvas();
    ctx.fillStyle = "#1f2937";
    ctx.font = "bold 28px Segoe UI, Tahoma, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateDotPositions(dotCount) {
    const positions = [];
    const radius = 16;
    const minDistance = radius * 2.5;
    const maxAttempts = dotCount * 300;

    let attempts = 0;
    while (positions.length < dotCount && attempts < maxAttempts) {
        attempts += 1;
        const x = randomInt(radius + 10, canvas.width - radius - 10);
        const y = randomInt(radius + 10, canvas.height - radius - 10);

        const overlaps = positions.some((p) => {
            const dx = p.x - x;
            const dy = p.y - y;
            return Math.hypot(dx, dy) < minDistance;
        });

        if (!overlaps) {
            positions.push({ x, y, r: radius });
        }
    }

    return positions;
}

function drawDots(dotCount) {
    clearCanvas();
    const dots = generateDotPositions(dotCount);

    ctx.fillStyle = "#0f172a";
    dots.forEach((dot) => {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
        ctx.fill();
    });
}

function setSettingsDisabled(disabled) {
    minDotsInput.disabled = disabled;
    maxDotsInput.disabled = disabled;
    flashMsInput.disabled = disabled;
    roundsInput.disabled = disabled;
}

function validateSettings() {
    const minDots = Number(minDotsInput.value);
    const maxDots = Number(maxDotsInput.value);
    const flashMs = Number(flashMsInput.value);
    const rounds = Number(roundsInput.value);

    if (!Number.isInteger(minDots) || !Number.isInteger(maxDots)) {
        return { valid: false, message: "Min and max dots must be whole numbers." };
    }
    if (minDots < 1 || maxDots < 1) {
        return { valid: false, message: "Dot values must be at least 1." };
    }
    if (minDots > maxDots) {
        return { valid: false, message: "Min dots cannot be greater than max dots." };
    }
    if (!Number.isInteger(flashMs) || flashMs < 50 || flashMs > 5000) {
        return { valid: false, message: "Flash duration must be between 50 and 5000 ms." };
    }
    if (!Number.isInteger(rounds) || rounds < 1 || rounds > 100) {
        return { valid: false, message: "Rounds must be between 1 and 100." };
    }

    return {
        valid: true,
        minDots,
        maxDots,
        flashMs,
        rounds,
    };
}

function updateScoreText() {
    scoreText.textContent = `Score: ${gameState.score} / ${gameState.currentRound}`;
}

function prepareGuessInput(enabled) {
    guessInput.disabled = !enabled;
    submitGuessBtn.disabled = !enabled;
    if (enabled) {
        guessInput.value = "";
        guessInput.focus();
    }
}

function finishGame() {
    gameState.active = false;
    gameState.waitingForGuess = false;
    setSettingsDisabled(false);
    prepareGuessInput(false);

    const percent = Math.round((gameState.score / gameState.totalRounds) * 100);
    statusText.textContent = `Finished! Final score: ${gameState.score}/${gameState.totalRounds} (${percent}%).`;
    drawCenterText("Test Complete");
}

function nextRound() {
    if (!gameState.active) {
        return;
    }

    if (gameState.currentRound >= gameState.totalRounds) {
        finishGame();
        return;
    }

    gameState.currentRound += 1;
    gameState.currentCount = randomInt(gameState.minDots, gameState.maxDots);
    gameState.waitingForGuess = false;

    statusText.textContent = `Round ${gameState.currentRound}/${gameState.totalRounds}: Focus...`;
    drawCenterText("+");

    setTimeout(() => {
        drawDots(gameState.currentCount);

        setTimeout(() => {
            clearCanvas();
            gameState.waitingForGuess = true;
            gameState.roundStartTime = performance.now();
            statusText.textContent = "How many dots did you see?";
            prepareGuessInput(true);
        }, gameState.flashMs);
    }, 500);

    updateScoreText();
}

function submitGuess() {
    if (!gameState.active || !gameState.waitingForGuess) {
        return;
    }

    const guess = Number(guessInput.value);
    if (!Number.isInteger(guess) || guess < 0) {
        statusText.textContent = "Enter a whole number guess (0 or higher).";
        return;
    }

    gameState.waitingForGuess = false;
    prepareGuessInput(false);

    const isCorrect = guess === gameState.currentCount;
    if (isCorrect) {
        gameState.score += 1;
    }

    const elapsedMs = Math.round(performance.now() - gameState.roundStartTime);
    statusText.textContent = isCorrect
        ? `Correct! It was ${gameState.currentCount}. Reaction time: ${elapsedMs} ms.`
        : `Incorrect. You guessed ${guess}; the right answer was ${gameState.currentCount}.`;

    updateScoreText();

    setTimeout(nextRound, 900);
}

startBtn.addEventListener("click", () => {
    const settings = validateSettings();
    if (!settings.valid) {
        settingsError.textContent = settings.message;
        return;
    }

    settingsError.textContent = "";
    gameState.active = true;
    gameState.minDots = settings.minDots;
    gameState.maxDots = settings.maxDots;
    gameState.flashMs = settings.flashMs;
    gameState.totalRounds = settings.rounds;
    gameState.currentRound = 0;
    gameState.currentCount = 0;
    gameState.score = 0;
    gameState.waitingForGuess = false;

    setSettingsDisabled(true);
    prepareGuessInput(false);
    updateScoreText();
    statusText.textContent = "Starting...";
    nextRound();
});

submitGuessBtn.addEventListener("click", submitGuess);

guessInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        submitGuess();
    }
});

clearCanvas();
drawCenterText("Press Start Test");
