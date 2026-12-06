// Main: one job, boot the game and run the loop. Wires state, dialogue,
// sound, input and render together; nothing else lives here.
import { VIEW_W, VIEW_H } from './config.js';
import { freshState, objectiveLine } from './world.js';
import { Dialogue } from './dialogue.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const game = {
  state: freshState(),
  dialogue: new Dialogue(),
  sound: new SoundBank(),
  input: null,
  showTitle: true,
  showWin: false,
  shotMode: false,
  _winPlayed: false,
  objectiveLine: () => objectiveLine(game.state),
  restart() {
    game.state = freshState();
    game.dialogue = new Dialogue();
    game.showTitle = false;
    game.showWin = false;
    game._winPlayed = false;
    game.input.pending = null;
    game.input.tabIndex = -1;
    game.dialogue.say('Wren', 'Again, then. The lamp is dark, the storm is up — and a ship is out there in it.');
  },
};

game.input = new Input(canvas, game);

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// Shot mode: a real game state, frozen time, dialogue shown in full.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  window.__shotReady = false;
  // Let one frame paint, then signal readiness for the screenshot tool.
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
} else {
  game.dialogue.say('Wren', 'I am Wren, keeper of Gull Rock, and the lamp is dark with a ship in the storm. Start with Tomas’s journal — he wrote everything down.');
}

canvas.addEventListener('click', () => {
  if (game.showTitle) {
    game.showTitle = false;
    game.sound.ensure();
    game.sound.startRain();
  }
}, { capture: true });

let last = performance.now();
let t = 0;
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.shotMode) t += dt;
  else t = 1.6; // frozen painted moment for screenshots

  const w = game.state.wren;
  if (w.targetX !== null) {
    const dx = w.targetX - w.x;
    const step = 260 * dt;
    w.walking = true;
    if (Math.abs(dx) <= step) {
      w.x = w.targetX;
    } else {
      w.x += Math.sign(dx) * step;
      if (Math.random() < dt * 6) game.sound.step();
    }
  } else {
    w.walking = false;
  }
  game.input.update();
  game.dialogue.update(dt);

  // Reveal the win banner shortly after the lamp lights.
  if (game.state.flags.won && !game.showWin) {
    game.showWin = true;
  }

  // Draw: letterboxed 1280x720 into the window.
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.width / dpr;
  const ch = canvas.height / dpr;
  const scale = Math.min(cw / VIEW_W, ch / VIEW_H);
  const ox = (cw - VIEW_W * scale) / 2;
  const oy = (ch - VIEW_H * scale) / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#0d1420';
  ctx.fillRect(0, 0, cw, ch);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);
  render(ctx, game, t);
  ctx.restore();

  // Screen-reader status, throttled.
  statusTimer += dt;
  if (statusTimer > 1) {
    statusTimer = 0;
    statusEl.textContent = game.dialogue.active
      ? game.dialogue.speaker + ': ' + game.dialogue.text
      : objectiveLine(game.state);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
