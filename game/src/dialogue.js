// Dialogue: one job, the spoken lines. A queue with a typewriter,
// a speaker name, and click-to-advance. Lines are plain data here so the
// writer (world.js) can feed them in.
import { DIALOGUE_CHARS_PER_SEC } from './config.js';

export class Dialogue {
  constructor() {
    this.queue = []; // [{speaker, text}]
    this.current = null;
    this.shown = 0;
    this.acc = 0;
    this.onAdvance = null;
  }

  get active() { return this.current !== null; }

  say(speaker, text) {
    this.queue.push({ speaker, text });
    if (!this.current) this.next();
  }

  sayMany(lines) {
    for (const [speaker, text] of lines) this.queue.push({ speaker, text });
    if (!this.current) this.next();
  }

  next() {
    this.current = this.queue.shift() || null;
    this.shown = 0;
    this.acc = 0;
    if (this.current && this.onAdvance) this.onAdvance(this.current);
  }

  // Returns true when the line finished and was dismissed.
  advance() {
    if (!this.current) return true;
    if (this.shown < this.current.text.length) {
      this.shown = this.current.text.length;
      return false;
    }
    this.next();
    return this.current === null;
  }

  update(dt) {
    if (!this.current) return;
    if (this.shown < this.current.text.length) {
      this.acc += dt * DIALOGUE_CHARS_PER_SEC;
      const n = Math.floor(this.acc);
      if (n > 0) {
        this.shown = Math.min(this.current.text.length, this.shown + n);
        this.acc -= n;
      }
    }
  }

  get text() {
    return this.current ? this.current.text.slice(0, this.shown) : '';
  }

  get speaker() {
    return this.current ? this.current.speaker : '';
  }

  get done() {
    return this.current && this.shown >= this.current.text.length;
  }
}
