// Input: one job, mouse + keyboard. Converts screen coords to game coords,
// finds the hotspot under the cursor, walks Wren there, then acts.
// Inventory clicks select an item; clicking a hotspot with an item selected
// uses the item there. Tab cycles hotspots, Enter activates, H hints, M mutes.
import { VIEW_W, VIEW_H, HUD } from './config.js';
import { hotspotsFor, actOn, hintFor } from './world.js';

export class Input {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.game = game; // {state, dialogue, sound, onWin}
    this.mouse = { x: 0, y: 0, inside: false };
    this.tabIndex = -1;
    this.pending = null; // {hotspotId, itemId} waiting for Wren to arrive
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    canvas.addEventListener('mouseleave', () => { this.mouse.inside = false; this.game.state.hovered = null; });
    canvas.addEventListener('click', (e) => this.onClick(e));
    canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      this.game.state.selected = null;
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
    const ox = (rect.width - VIEW_W * scale) / 2;
    const oy = (rect.height - VIEW_H * scale) / 2;
    return {
      x: (e.clientX - rect.left - ox) / scale,
      y: (e.clientY - rect.top - oy) / scale,
    };
  }

  inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  }

  inventorySlotAt(p) {
    const s = HUD.invSlot;
    if (p.y < s.y || p.y > s.y + s.h) return -1;
    // Slots are drawn at x0 + 108 + i * (w + gap) (108 clears the
    // "Inventory" label); the hit test must use the same origin, or a
    // click lands two slots to the right of the item it shows.
    const i = Math.floor((p.x - (s.x0 + 108)) / (s.w + s.gap));
    if (i < 0 || i >= this.game.state.inventory.length) return -1;
    const sx = s.x0 + 108 + i * (s.w + s.gap);
    if (p.x < sx || p.x > sx + s.w) return -1;
    return i;
  }

  hotspotAt(p) {
    const list = hotspotsFor(this.game.state);
    let best = null;
    let bestD = Infinity;
    for (const hs of list) {
      const d = Math.hypot(p.x - hs.x, p.y - hs.y);
      if (d <= hs.r && d < bestD) { best = hs; bestD = d; }
    }
    return best;
  }

  onMove(e) {
    const p = this.toGame(e);
    this.mouse = { ...p, inside: true };
    const g = this.game;
    if (this.inRect(p, HUD.dialogueBox) && g.dialogue.active) { g.state.hovered = null; return; }
    if (this.inRect(p, HUD.inventoryBar)) { g.state.hovered = null; return; }
    if (this.inRect(p, HUD.hintButton) || this.inRect(p, HUD.soundButton)) { g.state.hovered = null; return; }
    const hs = this.hotspotAt(p);
    if (hs && hs !== g.state.hovered) g.sound.hover();
    g.state.hovered = hs;
  }

  onClick(e) {
    const g = this.game;
    const p = this.toGame(e);
    g.sound.ensure();
    g.sound.startRain();
    g.state.clicks++;

    if (this.inRect(p, HUD.hintButton)) {
      g.dialogue.say('Wren', hintFor(g.state));
      g.sound.click();
      return;
    }
    if (this.inRect(p, HUD.soundButton)) {
      const muted = g.sound.toggleMute();
      g.dialogue.say('Wren', muted ? 'Quiet, then. Only the rain.' : 'Sound on. The cottage hums again.');
      return;
    }
    const slot = this.inventorySlotAt(p);
    if (slot >= 0) {
      const id = g.state.inventory[slot];
      g.state.selected = g.state.selected === id ? null : id;
      g.sound.click();
      return;
    }
    if (g.dialogue.active) {
      g.dialogue.advance();
      g.sound.click();
      return;
    }
    const hs = this.hotspotAt(p);
    if (hs) this.activate(hs);
  }

  activate(hs) {
    const g = this.game;
    const itemId = g.state.selected;
    g.state.selected = null;
    // Walk Wren to the hotspot first; the action fires on arrival.
    const targetX = Math.max(60, Math.min(1220, hs.x));
    g.state.wren.targetX = targetX;
    g.state.wren.facing = targetX >= g.state.wren.x ? 1 : -1;
    this.pending = { hotspotId: hs.id, itemId };
    // If already standing there, act at once.
    if (Math.abs(g.state.wren.x - targetX) < 24) this.firePending();
  }

  firePending() {
    const g = this.game;
    if (!this.pending) return;
    const { hotspotId, itemId } = this.pending;
    this.pending = null;
    const result = actOn(g.state, hotspotId, itemId);
    if (result.lines.length) g.dialogue.sayMany(result.lines);
    g.sound[result.sound] ? g.sound[result.sound]() : g.sound.click();
    if (g.state.flags.won && !g._winPlayed) {
      g._winPlayed = true;
      setTimeout(() => g.sound.win(), 400);
    }
  }

  // Called every frame: if Wren finished walking, fire the pending action.
  update() {
    const g = this.game;
    const w = g.state.wren;
    if (w.targetX !== null) {
      const dx = w.targetX - w.x;
      if (Math.abs(dx) < 4) {
        w.x = w.targetX;
        w.targetX = null;
        w.walking = false;
        this.firePending();
      }
    }
  }

  onKey(e) {
    const g = this.game;
    if (e.key === 'Tab') {
      e.preventDefault();
      const list = hotspotsFor(g.state);
      if (!list.length) return;
      this.tabIndex = (this.tabIndex + 1) % list.length;
      g.state.hovered = list[this.tabIndex];
      g.sound.hover();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (g.dialogue.active) { g.dialogue.advance(); return; }
      if (g.state.hovered) { this.activate(g.state.hovered); return; }
      return;
    }
    if (e.key === 'Escape') {
      if (g.state.selected) { g.state.selected = null; return; }
      if (g.dialogue.active) { g.dialogue.advance(); return; }
      return;
    }
    if (e.key === 'h' || e.key === 'H') {
      g.dialogue.say('Wren', hintFor(g.state));
      return;
    }
    if (e.key === 'm' || e.key === 'M') {
      const muted = g.sound.toggleMute();
      g.dialogue.say('Wren', muted ? 'Quiet, then. Only the rain.' : 'Sound on. The cottage hums again.');
      return;
    }
    if ((e.key === 'r' || e.key === 'R') && g.state.flags.won) {
      g.restart();
      return;
    }
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= g.state.inventory.length) {
      const id = g.state.inventory[n - 1];
      g.state.selected = g.state.selected === id ? null : id;
      g.sound.click();
    }
  }
}
