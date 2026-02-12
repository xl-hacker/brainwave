const COLORS = [
  { id: "ember", name: "Ember", hex: "#e07a5f" },
  { id: "sage", name: "Sage", hex: "#81b29a" },
  { id: "ocean", name: "Ocean", hex: "#3d8a89" },
  { id: "gold", name: "Gold", hex: "#f2cc8f" },
  { id: "berry", name: "Berry", hex: "#9a3f63" },
  { id: "slate", name: "Slate", hex: "#4a4e69" },
];

const MAX_ATTEMPTS = 10;

const historyEl = document.getElementById("history");
const currentRowEl = document.getElementById("current-row");
const submitBtn = document.getElementById("submit-guess");
const clearBtn = document.getElementById("clear-guess");
const paletteEl = document.getElementById("colors");
const statusEl = document.getElementById("status");
const attemptsEl = document.getElementById("attempts");
const newGameBtn = document.getElementById("new-game");

let code = [];
let currentGuess = Array(4).fill(null);
let attempts = 0;
let selectedColorId = null;
let gameOver = false;

function colorById(id) {
  return COLORS.find((color) => color.id === id);
}

function randomCode() {
  return Array.from({ length: 4 }, () => COLORS[Math.floor(Math.random() * COLORS.length)].id);
}

function updateAttempts() {
  attemptsEl.textContent = `Attempts: ${attempts} / ${MAX_ATTEMPTS}`;
}

function setStatus(message, extras = []) {
  statusEl.textContent = message;
  if (extras.length) {
    extras.forEach((colorId) => {
      const chip = document.createElement("span");
      chip.className = "code-chip";
      chip.style.background = colorById(colorId).hex;
      statusEl.appendChild(chip);
    });
  }
}

function renderPalette() {
  paletteEl.innerHTML = "";
  COLORS.forEach((color) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-btn";
    btn.style.setProperty("--color", color.hex);
    btn.setAttribute("aria-label", color.name);
    btn.addEventListener("click", () => {
      if (gameOver) return;
      selectedColorId = color.id;
      updatePaletteSelection();
    });
    paletteEl.appendChild(btn);
  });
  updatePaletteSelection();
}

function updatePaletteSelection() {
  const buttons = paletteEl.querySelectorAll(".color-btn");
  buttons.forEach((btn, index) => {
    const color = COLORS[index];
    if (color.id === selectedColorId) {
      btn.classList.add("selected");
    } else {
      btn.classList.remove("selected");
    }
  });
}

function renderCurrentRow() {
  currentRowEl.querySelectorAll(".slot").forEach((slotEl) => {
    const slotIndex = Number(slotEl.dataset.slot);
    const colorId = currentGuess[slotIndex];

    slotEl.classList.toggle("filled", Boolean(colorId));
    slotEl.innerHTML = "";

    if (colorId) {
      const chip = document.createElement("div");
      chip.className = "chip";
      chip.style.background = colorById(colorId).hex;
      slotEl.appendChild(chip);
    }
  });

  submitBtn.disabled = gameOver || currentGuess.some((slot) => slot === null);
}

function cycleColor(currentId) {
  if (!currentId) return COLORS[0].id;
  const index = COLORS.findIndex((color) => color.id === currentId);
  const nextIndex = (index + 1) % COLORS.length;
  return COLORS[nextIndex].id;
}

function handleSlotClick(event) {
  if (gameOver) return;
  const slotEl = event.currentTarget;
  const index = Number(slotEl.dataset.slot);
  if (selectedColorId) {
    currentGuess[index] = selectedColorId;
  } else {
    currentGuess[index] = cycleColor(currentGuess[index]);
  }
  renderCurrentRow();
}

function clearGuess() {
  if (gameOver) return;
  currentGuess = Array(4).fill(null);
  renderCurrentRow();
}

function scoreGuess(guess, secret) {
  let black = 0;
  const secretCounts = new Map();
  const guessCounts = new Map();

  for (let i = 0; i < guess.length; i += 1) {
    if (guess[i] === secret[i]) {
      black += 1;
    } else {
      secretCounts.set(secret[i], (secretCounts.get(secret[i]) || 0) + 1);
      guessCounts.set(guess[i], (guessCounts.get(guess[i]) || 0) + 1);
    }
  }

  let white = 0;
  guessCounts.forEach((count, colorId) => {
    const secretCount = secretCounts.get(colorId) || 0;
    white += Math.min(count, secretCount);
  });

  return { black, white };
}

function createHistoryRow(guess, black, white) {
  const row = document.createElement("div");
  row.className = "row history-row";

  guess.forEach((colorId) => {
    const slot = document.createElement("div");
    slot.className = "slot filled static";
    const chip = document.createElement("div");
    chip.className = "chip";
    chip.style.background = colorById(colorId).hex;
    slot.appendChild(chip);
    row.appendChild(slot);
  });

  const hintGrid = document.createElement("div");
  hintGrid.className = "hint-grid";
  const pegs = [
    ...Array(black).fill("black"),
    ...Array(white).fill("white"),
    ...Array(4 - black - white).fill("empty"),
  ];
  pegs.forEach((peg) => {
    const pegEl = document.createElement("span");
    pegEl.className = `peg ${peg}`;
    hintGrid.appendChild(pegEl);
  });
  row.appendChild(hintGrid);

  return row;
}

function submitGuess() {
  if (gameOver) return;
  if (currentGuess.some((slot) => slot === null)) return;

  const { black, white } = scoreGuess(currentGuess, code);
  historyEl.appendChild(createHistoryRow(currentGuess, black, white));
  attempts += 1;
  updateAttempts();

  if (black === 4) {
    gameOver = true;
    setStatus(`You cracked it in ${attempts} attempts!`);
  } else if (attempts >= MAX_ATTEMPTS) {
    gameOver = true;
    setStatus("Out of attempts. Code was:", code);
  } else {
    setStatus("Keep going. Black = exact, white = color only.");
  }

  currentGuess = Array(4).fill(null);
  renderCurrentRow();
}

function newGame() {
  code = randomCode();
  attempts = 0;
  currentGuess = Array(4).fill(null);
  gameOver = false;
  historyEl.innerHTML = "";
  selectedColorId = COLORS[0].id;
  updateAttempts();
  renderPalette();
  renderCurrentRow();
  setStatus("New code set. Good luck.");
}

currentRowEl.querySelectorAll(".slot").forEach((slot) => {
  slot.addEventListener("click", handleSlotClick);
});

clearBtn.addEventListener("click", clearGuess);
submitBtn.addEventListener("click", submitGuess);
newGameBtn.addEventListener("click", newGame);

newGame();
