// game.js — the Night Catch game itself.
// One job: state, rules, input and drawing the frame (HUD, panels, markers).
// The scenes live in scenes.js; the sounds live in audio.js.

import { SCENES } from './scenes.js';
import { SoundFX } from './audio.js';
import { clamp, dist, fmtTime, circle, roundRectPath } from './util.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_W = 600;
export const PANEL_H = 420;
export const PANEL_Y = 76;
export const LEFT_X = 20;
export const RIGHT_X = 660;
export const ROUND_TIME = 180;
export const CLICK_RADIUS = 30;

const DIFFS_PER_ROUND = 8;

export class Game {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sfx = new SoundFX();
    this.screen = 'title'; // title | play | roundDone | gameDone | timeUp
    this.round = 0;
    this.found = new Set();
    this.timeLeft = ROUND_TIME;
    this.score = 0;
    this.roundScore = 0;
    this.hintsLeft = 3;
    this.hint = null; // {x, y, until}
    this.message = '';
    this.messageUntil = 0;
    this.wrongMarks = []; // {x, y, at}
    this.foundAnim = []; // {x, y, at}
    this.cursor = { x: VIEW_W / 2, y: PANEL_Y + PANEL_H / 2, panel: 0 };
    this.cursorVisible = false;
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('nightcatch.best') || 0) || 0;
    } catch {
      this.best = 0;
    }
    this.lastTick = -1;
    this.now = 0;
    this.shot = opts.shot || null;
    this.onFirstInput = null;
    this.buttons = []; // {x, y, w, h, label, action} rebuilt each frame
    this._bindInput();
    if (this.shot) this.applyShot(this.shot);
  }

  // -- scene helpers -------------------------------------------------------

  get scene() {
    return SCENES[this.round];
  }

  get foundCount() {
    return this.found.size;
  }

  get remaining() {
    return DIFFS_PER_ROUND - this.found.size;
  }

  allChangedSet() {
    return new Set(this.scene.diffs.map((_, i) => i));
  }

  // -- flow ----------------------------------------------------------------

  startGame() {
    this.sfx.ensure();
    this.score = 0;
    this.round = 0;
    this.startRound();
  }

  startRound() {
    this.found = new Set();
    this.timeLeft = ROUND_TIME;
    this.roundScore = 0;
    this.hintsLeft = 3;
    this.hint = null;
    this.wrongMarks = [];
    this.foundAnim = [];
    this.message = `Round ${this.round + 1}: ${this.scene.name} — find ${DIFFS_PER_ROUND} differences!`;
    this.messageUntil = this.now + 2600;
    this.screen = 'play';
    this.cursor = { x: LEFT_X + PANEL_W / 2, y: PANEL_Y + PANEL_H / 2, panel: 0 };
  }

  finishRound() {
    const bonus = Math.ceil(this.timeLeft) * 5;
    this.roundScore += bonus;
    this.score += bonus;
    this.sfx.win();
    this.screen = 'roundDone';
    this.message = '';
  }

  nextRound() {
    if (this.round + 1 < SCENES.length) {
      this.round += 1;
      this.startRound();
    } else {
      this.screen = 'gameDone';
      if (this.score > this.best) {
        this.best = this.score;
        try {
          window.localStorage.setItem('nightcatch.best', String(this.best));
        } catch {
          /* storage unavailable: best score just is not saved */
        }
      }
    }
  }

  timeUp() {
    this.screen = 'timeUp';
    this.sfx.wrong();
  }

  useHint() {
    if (this.screen !== 'play' || this.hintsLeft <= 0 || this.remaining === 0) return;
    this.hintsLeft -= 1;
    const left = this.scene.diffs.map((_, i) => i).filter((i) => !this.found.has(i));
    const pick = left[Math.floor(Math.random() * left.length)];
    const d = this.scene.diffs[pick];
    this.hint = { x: d.x, y: d.y, until: this.now + 2600 };
    this.sfx.hint();
    this.message = `Hint: look near “${d.label}”.`;
    this.messageUntil = this.now + 2600;
  }

  // -- input ---------------------------------------------------------------

  _bindInput() {
    this.canvas.addEventListener('pointerdown', (e) => this._onPointer(e));
    window.addEventListener('keydown', (e) => this._onKey(e));
  }

  _canvasPos(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW_W,
      y: ((e.clientY - r.top) / r.height) * VIEW_H,
    };
  }

  _onPointer(e) {
    this.sfx.ensure();
    const p = this._canvasPos(e);
    this.cursorVisible = false;
    // Buttons first.
    for (const b of this.buttons) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        this.sfx.click();
        b.action();
        return;
      }
    }
    if (this.screen === 'title') {
      this.startGame();
      return;
    }
    if (this.screen === 'roundDone' || this.screen === 'gameDone' || this.screen === 'timeUp') {
      this.nextRound();
      return;
    }
    if (this.screen !== 'play') return;
    this._tryMark(p.x, p.y);
  }

  _onKey(e) {
    if (e.key === 'm' || e.key === 'M') {
      this.sfx.ensure();
      const muted = this.sfx.toggleMute();
      this.message = muted ? 'Sound off.' : 'Sound on.';
      this.messageUntil = this.now + 1200;
      return;
    }
    if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startGame();
      return;
    }
    if ((this.screen === 'roundDone' || this.screen === 'gameDone' || this.screen === 'timeUp') && e.key === 'Enter') {
      this.nextRound();
      return;
    }
    if (this.screen !== 'play') return;
    const step = e.shiftKey ? 6 : 22;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      this.cursorVisible = true;
      this.sfx.ensure();
      if (e.key === 'ArrowLeft') this.cursor.x -= step;
      if (e.key === 'ArrowRight') this.cursor.x += step;
      if (e.key === 'ArrowUp') this.cursor.y -= step;
      if (e.key === 'ArrowDown') this.cursor.y += step;
      this.cursor.x = clamp(this.cursor.x, 0, VIEW_W);
      this.cursor.y = clamp(this.cursor.y, 0, VIEW_H);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.cursorVisible = true;
      this._tryMark(this.cursor.x, this.cursor.y);
    } else if (e.key === 'h' || e.key === 'H') {
      this.useHint();
    } else if (e.key === 'r' || e.key === 'R') {
      this.startRound();
    }
  }

  /** Try to mark a difference at view coordinates (x, y). */
  _tryMark(x, y) {
    const hit = this._panelHit(x, y);
    if (!hit) return;
    const { sx } = hit;
    for (let i = 0; i < this.scene.diffs.length; i++) {
      if (this.found.has(i)) continue;
      const d = this.scene.diffs[i];
      if (dist(sx, hit.sy, d.x, d.y) <= CLICK_RADIUS) {
        this.found.add(i);
        this.roundScore += 100;
        this.score += 100;
        this.foundAnim.push({ x: d.x, y: d.y, at: this.now });
        this.sfx.found();
        this.message = `Found it — ${d.label}! (${this.foundCount}/${DIFFS_PER_ROUND})`;
        this.messageUntil = this.now + 2200;
        if (this.remaining === 0) this.finishRound();
        return;
      }
    }
    // Miss: a small fading red X, no penalty.
    this.wrongMarks.push({ x: hit.px, y: hit.py, at: this.now });
    this.sfx.wrong();
  }

  /** Map view coords to a panel: {sx, sy} scene coords and {px, py} panel coords. */
  _panelHit(x, y) {
    if (y < PANEL_Y || y > PANEL_Y + PANEL_H) return null;
    if (x >= LEFT_X && x <= LEFT_X + PANEL_W) {
      return { sx: x - LEFT_X, sy: y - PANEL_Y, px: x, py: y };
    }
    if (x >= RIGHT_X && x <= RIGHT_X + PANEL_W) {
      return { sx: x - RIGHT_X, sy: y - PANEL_Y, px: x, py: y };
    }
    return null;
  }

  // -- screenshot mode -----------------------------------------------------
  // ?shot=start            title screen
  // ?shot=play&round=1&found=3   round 1 mid-play, 3 differences pre-found
  // ?shot=win&round=2      round 2 completed screen
  // ?shot=end              final screen (all rounds done, score shown)

  applyShot(shot) {
    const q = shot.query;
    const round = Math.min(Math.max(Number(q.get('round') || 1), 1), SCENES.length) - 1;
    this.round = round;
    if (shot.kind === 'start') {
      this.screen = 'title';
      return;
    }
    if (shot.kind === 'play') {
      this.screen = 'play';
      this.timeLeft = 137;
      this.score = Number(q.get('found') || 3) * 100;
      this.roundScore = this.score;
      this.cursor = { x: LEFT_X + PANEL_W / 2, y: PANEL_Y + PANEL_H / 2, panel: 0 };
      const n = Math.min(Number(q.get('found') || 3), DIFFS_PER_ROUND);
      this.found = new Set(Array.from({ length: n }, (_, i) => i));
      if (n > 0) {
        this.message = `Found it — ${this.scene.diffs[n - 1].label}! (${n}/${DIFFS_PER_ROUND})`;
        this.messageUntil = Infinity;
      } else {
        this.message = `Round ${this.round + 1}: ${this.scene.name} — find ${DIFFS_PER_ROUND} differences!`;
        this.messageUntil = this.now + 2600;
      }
      return;
    }
    if (shot.kind === 'win') {
      this.screen = 'play';
      this.found = new Set(this.scene.diffs.map((_, i) => i));
      this.timeLeft = 94;
      this.score = 800 + 94 * 5;
      this.roundScore = this.score;
      this.screen = 'roundDone';
      return;
    }
    if (shot.kind === 'end') {
      this.round = SCENES.length - 1;
      this.screen = 'gameDone';
      this.found = new Set(this.scene.diffs.map((_, i) => i));
      this.timeLeft = 0;
      this.score = 3420;
      this.best = 3420;
    }
  }

  // -- update ---------------------------------------------------------------

  update(dt, now) {
    this.now = now;
    if (this.screen === 'play') {
      this.timeLeft -= dt;
      const whole = Math.ceil(this.timeLeft);
      if (whole !== this.lastTick) {
        this.lastTick = whole;
        if (whole <= 10 && whole > 0) this.sfx.tick();
      }
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.timeUp();
      }
    }
    // Prune stale effects.
    this.wrongMarks = this.wrongMarks.filter((m) => now - m.at < 900);
    this.foundAnim = this.foundAnim.filter((m) => now - m.at < 1200);
    if (this.hint && now > this.hint.until) this.hint = null;
  }

  // -- drawing ---------------------------------------------------------------

  draw() {
    const ctx = this.ctx;
    this.buttons = [];
    // Deep sea backdrop.
    ctx.fillStyle = '#081426';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    this._drawHeader();
    if (this.screen === 'title') {
      this._drawTitle();
      return;
    }
    this._drawPanels();
    this._drawFooter();
    if (this.screen === 'roundDone') this._drawOverlay('roundDone');
    if (this.screen === 'gameDone') this._drawOverlay('gameDone');
    if (this.screen === 'timeUp') this._drawOverlay('timeUp');
  }

  _drawHeader() {
    const ctx = this.ctx;
    ctx.fillStyle = '#0d2038';
    ctx.fillRect(0, 0, VIEW_W, 56);
    ctx.fillStyle = '#123252';
    ctx.fillRect(0, 56, VIEW_W, 2);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('NIGHT CATCH', 20, 29);
    const titleW = ctx.measureText('NIGHT CATCH').width;
    ctx.fillStyle = '#9fc3e8';
    ctx.font = '16px Georgia, serif';
    ctx.fillText('· Spot the Difference', 20 + titleW + 10, 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8f2fb';
    ctx.font = '700 18px Georgia, serif';
    ctx.fillText(`Round ${this.round + 1}/${SCENES.length} — ${this.scene.name}`, VIEW_W / 2, 29);
    ctx.textAlign = 'right';
    const low = this.screen === 'play' && this.timeLeft <= 30;
    ctx.fillStyle = low ? '#ff6b5e' : '#e8f2fb';
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(`Time ${fmtTime(this.timeLeft)}`, VIEW_W - 250, 29);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`Score ${this.score}`, VIEW_W - 20, 29);
  }

  _drawPanels() {
    const ctx = this.ctx;
    // Left panel (state A) and right panel (state B: every difference altered).
    this._drawPanel(LEFT_X, new Set(), 'LEFT');
    this._drawPanel(RIGHT_X, this.allChangedSet(), 'RIGHT');
    // Markers for found differences, on both panels.
    for (const i of this.found) {
      const d = this.scene.diffs[i];
      this._drawMarker(LEFT_X + d.x, PANEL_Y + d.y);
      this._drawMarker(RIGHT_X + d.x, PANEL_Y + d.y);
    }
    // Hint pulse.
    if (this.hint && this.screen === 'play') {
      const pulse = 1 + 0.12 * Math.sin(this.now / 130);
      ctx.save();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(LEFT_X + this.hint.x, PANEL_Y + this.hint.y, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(RIGHT_X + this.hint.x, PANEL_Y + this.hint.y, 34 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // Wrong-click Xs.
    for (const m of this.wrongMarks) {
      const age = (this.now - m.at) / 900;
      ctx.save();
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = '#ff6b5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(m.x - 10, m.y - 10);
      ctx.lineTo(m.x + 10, m.y + 10);
      ctx.moveTo(m.x + 10, m.y - 10);
      ctx.lineTo(m.x - 10, m.y + 10);
      ctx.stroke();
      ctx.restore();
    }
    // Keyboard cursor.
    if (this.cursorVisible && this.screen === 'play') {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.cursor.x, this.cursor.y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(this.cursor.x - 18, this.cursor.y);
      ctx.lineTo(this.cursor.x + 18, this.cursor.y);
      ctx.moveTo(this.cursor.x, this.cursor.y - 18);
      ctx.lineTo(this.cursor.x, this.cursor.y + 18);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawPanel(x, changed, tag) {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, PANEL_Y, PANEL_W, PANEL_H);
    ctx.clip();
    ctx.translate(x, PANEL_Y);
    this.scene.draw(ctx, changed);
    ctx.restore();
    // Frame + tag.
    ctx.strokeStyle = '#2a4a6b';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, PANEL_Y, PANEL_W, PANEL_H);
    ctx.fillStyle = '#0d2038';
    roundRectPath(ctx, x + 10, PANEL_Y + 10, 64, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#9fc3e8';
    ctx.font = '700 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, x + 42, PANEL_Y + 24);
  }

  _drawMarker(x, y) {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = '#2fd06b';
    ctx.fillStyle = 'rgba(47,208,107,0.18)';
    ctx.lineWidth = 4;
    circle(ctx, x, y, 26);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x - 3, y + 9);
    ctx.lineTo(x + 12, y - 9);
    ctx.stroke();
    ctx.restore();
  }

  _drawFooter() {
    const ctx = this.ctx;
    const y = 516;
    ctx.fillStyle = '#0d2038';
    ctx.fillRect(0, y, VIEW_W, VIEW_H - y);
    ctx.fillStyle = '#123252';
    ctx.fillRect(0, y, VIEW_W, 2);
    // Remaining counter — big and central.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(`${this.remaining} difference${this.remaining === 1 ? '' : 's'} left`, 20, y + 34);
    ctx.fillStyle = '#9fc3e8';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Found ${this.foundCount} of ${DIFFS_PER_ROUND} · ${this.scene.sub}`, 20, y + 66);
    // Progress dots.
    for (let i = 0; i < DIFFS_PER_ROUND; i++) {
      ctx.fillStyle = this.found.has(i) ? '#2fd06b' : '#2a4a6b';
      circle(ctx, 420 + i * 30, y + 34, 9);
      if (this.found.has(i)) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(420 + i * 30 - 4, y + 34);
        ctx.lineTo(420 + i * 30 - 1, y + 37);
        ctx.lineTo(420 + i * 30 + 5, y + 29);
        ctx.stroke();
      }
    }
    // Hint button.
    const hb = { x: 700, y: y + 14, w: 150, h: 44, label: `Hint (${this.hintsLeft})`, action: () => this.useHint() };
    this._drawButton(hb, this.hintsLeft > 0 && this.screen === 'play');
    // Message line.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8f2fb';
    ctx.font = 'italic 17px Georgia, serif';
    const msg = this.now < this.messageUntil ? this.message : 'Click a difference — or move with arrow keys and press Enter.';
    ctx.fillText(msg, 20, y + 108);
    // Keys footer.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7fa3c4';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('H hint · R restart · M sound · Arrows + Enter to mark', VIEW_W - 20, y + 108);
    // Mute button.
    const mb = { x: 872, y: y + 14, w: 110, h: 44, label: this.sfx.muted ? 'Sound off' : 'Sound on', action: () => { this.sfx.ensure(); this.sfx.toggleMute(); } };
    this._drawButton(mb, true);
  }

  _drawButton(b, enabled) {
    const ctx = this.ctx;
    ctx.fillStyle = enabled ? '#1d4e79' : '#1a2c40';
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = enabled ? '#3f7fb5' : '#2a4a6b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = enabled ? '#e8f2fb' : '#7fa3c4';
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    this.buttons.push(b);
  }

  _drawTitle() {
    const ctx = this.ctx;
    // A living backdrop: the first scene, both panels, no markers.
    ctx.save();
    ctx.globalAlpha = 0.5;
    this._drawPanel(LEFT_X, new Set(), 'LEFT');
    this._drawPanel(RIGHT_X, this.allChangedSet(), 'RIGHT');
    ctx.restore();
    ctx.fillStyle = 'rgba(6,14,28,0.72)';
    ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 64px Georgia, serif';
    ctx.fillText('NIGHT CATCH', VIEW_W / 2, 210);
    ctx.fillStyle = '#e8f2fb';
    ctx.font = 'italic 26px Georgia, serif';
    ctx.fillText('Spot the Difference — a fishing boat, three nights, 24 secrets', VIEW_W / 2, 262);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#bcd6ee';
    ctx.fillText('Two pictures, side by side. Eight differences hide in each round.', VIEW_W / 2, 330);
    ctx.fillText('Click a difference — or steer with the arrow keys and press Enter.', VIEW_W / 2, 360);
    ctx.fillText('H hints · 3 minutes a round · find them all before the tide turns.', VIEW_W / 2, 390);
    if (this.best > 0) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 20px Georgia, serif';
      ctx.fillText(`Best score: ${this.best}`, VIEW_W / 2, 440);
    }
    const sb = { x: VIEW_W / 2 - 130, y: 480, w: 260, h: 58, label: 'Start fishing', action: () => this.startGame() };
    this._drawButton(sb, true);
    ctx.fillStyle = '#7fa3c4';
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Click Start, or press Enter', VIEW_W / 2, 570);
  }

  _drawOverlay(kind) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(6,14,28,0.82)';
    ctx.fillRect(0, 56, VIEW_W, VIEW_H - 56);
    ctx.textAlign = 'center';
    if (kind === 'roundDone') {
      ctx.fillStyle = '#2fd06b';
      ctx.font = '700 52px Georgia, serif';
      ctx.fillText('Round complete!', VIEW_W / 2, 250);
      ctx.fillStyle = '#e8f2fb';
      ctx.font = '22px Georgia, serif';
      ctx.fillText(`All ${DIFFS_PER_ROUND} differences found in ${this.scene.name}.`, VIEW_W / 2, 310);
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 26px Georgia, serif';
      ctx.fillText(`Time bonus +${Math.ceil(this.timeLeft) * 5} · Round score ${this.roundScore} · Total ${this.score}`, VIEW_W / 2, 360);
      const label = this.round + 1 < SCENES.length ? 'Next round' : 'See the final catch';
      const nb = { x: VIEW_W / 2 - 120, y: 420, w: 240, h: 56, label, action: () => this.nextRound() };
      this._drawButton(nb, true);
      ctx.fillStyle = '#7fa3c4';
      ctx.font = '15px Georgia, serif';
      ctx.fillText('Click, or press Enter', VIEW_W / 2, 510);
    } else if (kind === 'gameDone') {
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 52px Georgia, serif';
      ctx.fillText('The full catch!', VIEW_W / 2, 240);
      ctx.fillStyle = '#e8f2fb';
      ctx.font = '22px Georgia, serif';
      ctx.fillText('You found all 24 differences across three nights at sea.', VIEW_W / 2, 300);
      ctx.fillStyle = '#ffd76a';
      ctx.font = '700 30px Georgia, serif';
      ctx.fillText(`Final score: ${this.score}`, VIEW_W / 2, 360);
      ctx.fillStyle = '#bcd6ee';
      ctx.font = '18px Georgia, serif';
      ctx.fillText(`Best score: ${this.best}`, VIEW_W / 2, 400);
      const pb = { x: VIEW_W / 2 - 120, y: 440, w: 240, h: 56, label: 'Play again', action: () => this.startGame() };
      this._drawButton(pb, true);
    } else {
      ctx.fillStyle = '#ff6b5e';
      ctx.font = '700 52px Georgia, serif';
      ctx.fillText('Time’s up!', VIEW_W / 2, 250);
      ctx.fillStyle = '#e8f2fb';
      ctx.font = '22px Georgia, serif';
      ctx.fillText(`You found ${this.foundCount} of ${DIFFS_PER_ROUND} in ${this.scene.name}. The tide waits for no one.`, VIEW_W / 2, 310);
      const rb = { x: VIEW_W / 2 - 120, y: 380, w: 240, h: 56, label: 'Try this round again', action: () => this.startRound() };
      this._drawButton(rb, true);
    }
  }
}
