const $ = (id) => document.getElementById(id);

let muted = false;
let audio = null;

export function showWelcome() {
  $("welcome").hidden = false;
  $("game").hidden = true;
  $("winner").hidden = true;
}

export function showGame(name) {
  $("greeting").textContent = `Good luck, ${name}!`;
  $("welcome").hidden = true;
  $("winner").hidden = true;
  $("game").hidden = false;
}

export function setSpinning(spinning) {
  for (const id of ["spin-button", "change-name-button", "again-button", "reset-button"]) {
    $(id).disabled = spinning;
  }
}

export function showWinner(record) {
  $("winner-message").textContent =
    `Congratulations, ${record.name}! You won your Christmas aguinaldo!`;
  $("winner-amount").textContent = `₱${record.prize}`;
  $("winner-blessing").textContent =
    `${record.name}, may God bless you always with happiness, good health, and success. Merry Christmas!`;
  $("winner-date").textContent = new Date(record.time).toLocaleString();
  $("winner").hidden = false;
  $("winner").scrollIntoView({ behavior: "smooth", block: "center" });
}

export function hideWinner() {
  $("winner").hidden = true;
  $("game").scrollIntoView({ behavior: "smooth" });
}

export function renderHistory(records) {
  const items = [...records].reverse().map((record) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    const prize = document.createElement("strong");
    name.textContent = record.name;
    prize.textContent = `₱${record.prize}`;
    item.append(name, prize);
    return item;
  });
  $("history-list").replaceChildren(...items);
  $("history-empty").hidden = records.length > 0;
  const total = records.reduce((sum, record) => sum + record.prize, 0);
  $("total").textContent = `₱${total.toLocaleString("en-PH")}`;
}

export function showStorageNote(message) {
  $("storage-note").textContent = message;
}

export function celebrate() {
  const colors = ["#b3202a", "#1f5c3f", "#e3b448", "#ffffff"];
  const pieces = Array.from({ length: 80 }, (_, i) => {
    const piece = document.createElement("span");
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.8}s`;
    return piece;
  });
  $("confetti").replaceChildren(...pieces);
  setTimeout(() => pieces.forEach((piece) => piece.remove()), 4000);
}

// Sounds are made by the browser, so no audio files are needed.
function beep(frequency, delay, length) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const volume = audio.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = frequency;
  volume.gain.setValueAtTime(0.5, start);
  volume.gain.exponentialRampToValueAtTime(0.001, start + length);
  oscillator.connect(volume).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}

export function playSpinSound() {
  // Ticks that slow down together with the wheel.
  for (let i = 0; i < 24; i++) beep(880, 4.2 * (i / 24) ** 2, 0.09);
}

export function playWinSound() {
  [523, 659, 784, 1047].forEach((note, i) => beep(note, i * 0.18, 0.5));
}

export function toggleMute() {
  muted = !muted;
  if (muted && audio) {
    audio.close();
    audio = null;
  }
  $("mute-button").textContent = muted ? "Sound: Off" : "Sound: On";
  if (muted) pauseMusic();
  else if (musicWanted) startMusic();
  else playWinSound();
}

// "Jingle Bells" chorus (public domain): [note frequency, beats].
const C = 523, D = 587, E = 659, F = 698, G = 784;
const SONG = [
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],
  [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
  [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],
  [G, 1], [G, 1], [F, 1], [D, 1], [C, 4],
];
const BEAT = 0.25; // Seconds per beat.

let musicWanted = false;
let musicVolume = null; // Set while the song is playing.
let musicTimer = null;

export function startMusic() {
  musicWanted = true;
  if (muted || musicVolume || !window.AudioContext) return;
  audio ??= new AudioContext();
  audio.resume();
  musicVolume = audio.createGain();
  musicVolume.gain.value = 0.15; // Soft, in the background.
  musicVolume.connect(audio.destination);
  playSong();
}

function playSong() {
  let time = audio.currentTime + 0.05;
  for (const [frequency, beats] of SONG) {
    const end = time + beats * BEAT;
    const note = audio.createOscillator();
    const fade = audio.createGain();
    note.type = "triangle";
    note.frequency.value = frequency;
    fade.gain.setValueAtTime(1, time);
    fade.gain.exponentialRampToValueAtTime(0.01, end);
    note.connect(fade).connect(musicVolume);
    note.start(time);
    note.stop(end);
    time = end;
  }
  // Play again after a short rest.
  musicTimer = setTimeout(playSong, (time - audio.currentTime + 1) * 1000);
}

function pauseMusic() {
  clearTimeout(musicTimer);
  musicVolume?.disconnect();
  musicVolume = null;
}

export function stopMusic() {
  musicWanted = false;
  pauseMusic();
}