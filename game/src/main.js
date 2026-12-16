// main.js — bootstrap for Night Catch.
// One job: size the canvas, read the ?shot= query for screenshots, run the loop.

import { Game, VIEW_W, VIEW_H } from './game.js';

const canvas = document.getElementById('game');

/** Fit the 1280x720 view into the window while keeping its aspect ratio. */
function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

/** Parse the screenshot query: ?shot=start|play|win|end&round=N&found=N */
function readShot() {
  const q = new URLSearchParams(window.location.search);
  const kind = q.get('shot');
  if (!kind) return null;
  if (!['start', 'play', 'win', 'end'].includes(kind)) return null;
  return { kind, query: q };
}

const game = new Game(canvas, { shot: readShot() });

// Signal readiness for automated screenshots (used by the maker's shot script).
window.__game = game;
window.__shotReady = true;

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  game.update(dt, now);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
