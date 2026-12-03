import { PRIZES, drawWheel, pickPrizeIndex, spinTo } from "./roulette.js";
import * as ui from "./ui.js";

const STORAGE_KEY = "vheejay-aguinaldo-history";
// Letters (including ñ), spaces, apostrophes, periods and hyphens.
const NAME_PATTERN = /^\p{L}[\p{L}\p{M} '.-]{0,19}$/u;

const $ = (id) => document.getElementById(id);
const wheel = $("wheel");

let playerName = "";
let spinning = false;
let history = loadHistory();

function isValidRecord(record) {
  return (
    record !== null &&
    typeof record === "object" &&
    typeof record.name === "string" &&
    NAME_PATTERN.test(record.name) &&
    PRIZES.includes(record.prize) &&
    Number.isFinite(record.time)
  );
}

function loadHistory() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(data)) throw new Error("History is not a list");
    return data.filter(isValidRecord);
  } catch {
    ui.showStorageNote("Saved history could not be read. Starting a new list.");
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    ui.showStorageNote("");
  } catch {
    ui.showStorageNote("This browser cannot save history. It will be lost on refresh.");
  }
}

// One aguinaldo per name on this device.
function hasSpun(name) {
  return history.some((record) => record.name.toLowerCase() === name.toLowerCase());
}

const alreadyMessage = (name) => `${name} already got an aguinaldo. Merry Christmas!`;

function backToStart() {
  playerName = "";
  $("name-input").value = "";
  $("name-error").textContent = "";
  ui.showWelcome();
}

async function spin() {
  if (spinning || !playerName || hasSpun(playerName)) return;
  spinning = true;
  ui.setSpinning(true);
  $("winner").hidden = true;

  try {
    const index = pickPrizeIndex();
    ui.stopMusic();
    ui.playSpinSound();
    await spinTo(wheel, index);

    const record = { name: playerName, prize: PRIZES[index], time: Date.now() };
    history.push(record);
    saveHistory();
    ui.renderHistory(history);
    ui.showWinner(record);
    ui.celebrate();
    ui.playWinSound();
  } finally {
    spinning = false;
    ui.setSpinning(false);
    $("spin-button").disabled = hasSpun(playerName);
  }
}

$("name-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("name-input").value.trim().replace(/\s+/g, " ");
  if (!NAME_PATTERN.test(name)) {
    $("name-error").textContent = "Please type your first name or nickname (letters only).";
    return;
  }
  $("name-error").textContent = "";
  if (hasSpun(name)) {
    $("name-error").textContent = alreadyMessage(name);
    return;
  }
  $("spin-button").disabled = false;
  playerName = name;
  ui.showGame(name);
  ui.startMusic();
});

$("spin-button").addEventListener("click", spin);
$("again-button").addEventListener("click", () => {
  backToStart();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
$("mute-button").addEventListener("click", ui.toggleMute);

$("change-name-button").addEventListener("click", backToStart);

// Reset needs two presses, so it is not done by accident.
let resetTimer = null;

function cancelReset() {
  clearTimeout(resetTimer);
  resetTimer = null;
  $("reset-button").textContent = "Reset history";
}

$("reset-button").addEventListener("click", () => {
  if (!resetTimer) {
    $("reset-button").textContent = "Press again to delete all";
    resetTimer = setTimeout(cancelReset, 4000);
    return;
  }
  cancelReset();
  history = [];
  saveHistory();
  ui.renderHistory(history);
});

// Show the drawing if the portrait file is not there.
function useDrawing() {
  $("santa-photo").src = "./santa.svg";
  $("santa-photo").parentElement.classList.add("drawing");
}

const photo = $("santa-photo");
if (photo.complete && photo.naturalWidth === 0) useDrawing();
else photo.addEventListener("error", useDrawing, { once: true });

// Put the portrait on the game's Santa when the file exists.
const probe = new Image();
probe.addEventListener("load", () => $("face").classList.add("has-photo"));
probe.src = "./ninong-santa.png"; // Same file as the welcome photo.

drawWheel(wheel);
ui.renderHistory(history);
