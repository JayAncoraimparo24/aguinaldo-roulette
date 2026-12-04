// Prizes that can be won.
export const PRIZES = [20, 50, 100, 200, 300, 500];

// What is shown around Santa, clockwise from the top.
// 1000 is only a joke: it is not in PRIZES, so the spin never stops on it.
const SLOTS = [20, 50, 1000, 100, 200, 300, 500, 20, 50, 1000, 100, 200, 300, 500];

let position = 0; // The slot Santa is pointing at.

// Fair random number from 0 to count - 1.
// Values above the limit are rejected so no number is favored.
function randomIndex(count) {
  const limit = Math.floor(2 ** 32 / count) * count;
  const box = new Uint32Array(1);
  do {
    crypto.getRandomValues(box);
  } while (box[0] >= limit);
  return box[0] % count;
}

export function pickPrizeIndex() {
  return randomIndex(PRIZES.length);
}

// Places the prize labels in a circle.
export function drawWheel(ring) {
  SLOTS.forEach((value, i) => {
    const radians = (i / SLOTS.length) * 2 * Math.PI;
    const label = document.createElement("span");
    label.className = `slot p${value}`;
    label.textContent = `₱${value.toLocaleString("en-PH")}`;
    label.style.left = `${50 + 42 * Math.sin(radians)}%`;
    label.style.top = `${50 - 44 * Math.cos(radians)}%`;
    ring.append(label);
  });
  show(ring, 0);
}

function show(ring, value) {
  const current = Math.round(value) % SLOTS.length;
  ring.querySelectorAll(".slot").forEach((label, i) => {
    label.classList.toggle("lit", i === current);
  });
  ring.querySelector(".arm").style.transform = `rotate(${(value / SLOTS.length) * 360}deg)`;
}

// Turns Santa's arm until it points at the chosen prize.
export function spinTo(ring, prizeIndex) {
  const matches = SLOTS.flatMap((value, i) => (value === PRIZES[prizeIndex] ? [i] : []));
  const target = matches[randomIndex(matches.length)];
  const start = position;
  const distance = SLOTS.length * 4 + ((target - start + SLOTS.length) % SLOTS.length);
  const duration = 4500;

  return new Promise((resolve) => {
    let startTime = null;
    function frame(now) {
      startTime ??= now;
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - (1 - progress) ** 3; // Slows down near the end.
      show(ring, start + distance * eased);
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        position = target;
        const before = SLOTS[(target + SLOTS.length - 1) % SLOTS.length];
        const after = SLOTS[(target + 1) % SLOTS.length];
        resolve(before === 1000 || after === 1000); // Muntik na sa 1,000.
      }
    }
    requestAnimationFrame(frame);
  });
}
