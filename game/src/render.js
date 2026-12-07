// Render: one job, draw one frame — scene, Wren, hotspot glints,
// objective bar, inventory strip, dialogue box, win overlay, cursor label.
import { VIEW_W, VIEW_H, HUD, PALETTE as P } from './config.js';
import { paintCottage, paintLampRoom, drawWren, paintTitleScene } from './art.js';
import { hotspotsFor, ITEMS } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawGlint(ctx, x, y, t, phase) {
  const s = 5 + Math.sin(t * 3 + phase) * 2;
  const a = 0.55 + Math.sin(t * 3 + phase) * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.max(0.15, a);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(0, -s * 2);
  ctx.quadraticCurveTo(2, -2, s * 2, 0);
  ctx.quadraticCurveTo(2, 2, 0, s * 2);
  ctx.quadraticCurveTo(-2, 2, -s * 2, 0);
  ctx.quadraticCurveTo(-2, -2, 0, -s * 2);
  ctx.fill();
  ctx.restore();
}

function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function render(ctx, game, t) {
  const state = game.state;
  const W = VIEW_W, H = VIEW_H;
  ctx.clearRect(0, 0, W, H);

  // ---- scene ----
  const flags = {
    chestOpen: state.flags.chestOpen,
    doorUnlocked: state.flags.doorUnlocked,
    lampLit: state.flags.lampLit,
    catAwake: state.flags.pettedCat && !state.flags.keyFound,
  };
  if (state.scene === 'cottage') paintCottage(ctx, W, H, t, flags);
  else paintLampRoom(ctx, W, H, t, flags);

  // ---- hotspot glints + hover outline ----
  const list = hotspotsFor(state);
  list.forEach((hs, i) => {
    if (hs.glint) drawGlint(ctx, hs.x, hs.y - hs.r * 0.55, t, i * 1.7);
  });
  const hov = state.hovered;
  if (hov) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,233,168,0.95)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(hov.x, hov.y, hov.r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // verb + label chip above the hotspot
    const label = (state.selected ? 'Use ' + ITEMS[state.selected].name + ' on ' : hov.verb + ' ') + hov.label;
    ctx.font = 'bold 15px Georgia, serif';
    const tw = ctx.measureText(label).width;
    const cx = Math.max(8 + tw / 2 + 10, Math.min(W - 8 - tw / 2 - 10, hov.x));
    const cy = Math.max(60, hov.y - hov.r - 34);
    ctx.fillStyle = 'rgba(20,16,10,0.88)';
    roundRect(ctx, cx - tw / 2 - 10, cy - 15, tw + 20, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    roundRect(ctx, cx - tw / 2 - 10, cy - 15, tw + 20, 30, 8);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy + 1);
    ctx.textBaseline = 'alphabetic';
  }

  // ---- Wren ----
  drawWren(ctx, t, state.wren.x, state.wren.y, 1.3, state.wren.walking, state.wren.facing);

  // ---- objective bar (gameplay only; the title screen is clean) ----
  if (!game.showTitle) {
  ctx.fillStyle = 'rgba(16,12,8,0.82)';
  roundRect(ctx, HUD.objectiveBar.x, HUD.objectiveBar.y, HUD.objectiveBar.w, HUD.objectiveBar.h, 9);
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 1.5;
  roundRect(ctx, HUD.objectiveBar.x, HUD.objectiveBar.y, HUD.objectiveBar.w, HUD.objectiveBar.h, 9);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Objective: ' + game.objectiveLine(), HUD.objectiveBar.x + 14, HUD.objectiveBar.y + 22);

  // ---- hint + sound buttons ----
  for (const [rect, label] of [[HUD.hintButton, 'Hint (H)'], [HUD.soundButton, game.sound.muted ? 'Muted' : 'Sound (M)']]) {
    ctx.fillStyle = 'rgba(16,12,8,0.82)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 1.5;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.stroke();
    ctx.fillStyle = '#f2e6c9';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 22);
  }
  ctx.textAlign = 'left';
  } // end title guard: no HUD over the title screen

  // ---- dialogue box ----
  if (game.dialogue.active && !game.showTitle) {
    const b = HUD.dialogueBox;
    ctx.fillStyle = 'rgba(24,18,10,0.92)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(game.dialogue.speaker, b.x + 22, b.y + 24);
    ctx.fillStyle = '#f2e6c9';
    ctx.font = '18px Georgia, serif';
    const lines = wrapText(ctx, game.dialogue.text, b.w - 44);
    lines.forEach((ln, i) => ctx.fillText(ln, b.x + 22, b.y + 48 + i * 22));
    if (game.dialogue.done) {
      ctx.fillStyle = '#c9a227';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('click to continue ▸', b.x + b.w - 18, b.y + b.h - 8);
      ctx.textAlign = 'left';
    }
  }

  // ---- inventory strip (hidden on the title screen) ----
  if (!game.showTitle) {
  const ib = HUD.inventoryBar;
  ctx.fillStyle = 'rgba(16,12,8,0.88)';
  ctx.fillRect(ib.x, ib.y, ib.w, ib.h);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(ib.x, ib.y, ib.w, 2);
  ctx.fillStyle = '#f2e6c9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('Inventory', HUD.invSlot.x0, ib.y + 20);
  state.inventory.forEach((id, i) => {
    const s = HUD.invSlot;
    const sx = s.x0 + 108 + i * (s.w + s.gap);
    const sy = s.y;
    const item = ITEMS[id];
    const selected = state.selected === id;
    ctx.fillStyle = selected ? '#4a3a12' : '#2a2118';
    roundRect(ctx, sx, sy, s.w, s.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd98a' : '#8a7a4a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, sx, sy, s.w, s.h, 8);
    ctx.stroke();
    // glyph: a painted token per item
    ctx.save();
    ctx.translate(sx + s.w / 2, sy + 22);
    drawItemGlyph(ctx, id);
    ctx.restore();
    ctx.fillStyle = selected ? '#ffd98a' : '#e8dcc0';
    ctx.font = '10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.short, sx + s.w / 2, sy + s.h - 6);
    ctx.textAlign = 'left';
  });
  if (state.selected) {
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'italic 14px Georgia, serif';
    const msg = 'Using ' + ITEMS[state.selected].name + ' — click something to use it on (right-click to put away)';
    ctx.fillText(msg, HUD.invSlot.x0 + 108 + state.inventory.length * 66 + 12, ib.y + 46);
  } else {
    ctx.fillStyle = '#a89878';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('Click an item to pick it up, then click where to use it. Tab cycles hotspots · Enter uses · H hints', HUD.invSlot.x0 + 108 + state.inventory.length * 66 + 12, ib.y + 46);
  }
  } // end title guard for the inventory strip

  // ---- title screen: the lighthouse in the storm, then the name ----
  if (game.showTitle) {
    paintTitleScene(ctx, W, H, t);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#f2e6c9';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText('The Last Light', W / 2, 250);
    ctx.fillText('of Gull Rock', W / 2, 315);
    // gold rule under the name
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(W / 2 - 90, 336, 180, 3);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.shadowBlur = 10;
    ctx.fillText('A point and click tale of one lamp, one cat, and one storm.', W / 2, 372);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#e8dcc0';
    ctx.fillText('Click anywhere to begin — click things to look, take, and use them.', W / 2, 430);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  // ---- win overlay ----
  if (state.flags.won && game.showWin) {
    ctx.fillStyle = 'rgba(10,10,20,0.45)';
    ctx.fillRect(0, 0, W, H);
    const bw = 760, bh = 250, bx = (W - bw) / 2, by = 150;
    ctx.fillStyle = 'rgba(20,16,8,0.95)';
    roundRect(ctx, bx, by, bw, bh, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3;
    roundRect(ctx, bx, by, bw, bh, 16);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The Ship Is Safe', W / 2, by + 66);
    ctx.fillStyle = '#f2e6c9';
    ctx.font = '20px Georgia, serif';
    ctx.fillText('Gull Rock shines again. The light you lit', W / 2, by + 112);
    ctx.fillText('turned her from the rocks — and home.', W / 2, by + 140);
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillStyle = '#c9b48a';
    ctx.fillText('A keeper’s work, done before the dawn.', W / 2, by + 180);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('Press R to keep the light again', W / 2, by + 218);
    ctx.textAlign = 'left';
  }

  // ---- cursor label (verb) follows the mouse ----
  if (game.input.mouse.inside && hov && !game.dialogue.active) {
    const mx = game.input.mouse.x;
    const my = game.input.mouse.y;
    ctx.font = 'bold 14px Georgia, serif';
    const label = state.selected ? 'Use ' + ITEMS[state.selected].name : hov.verb;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(20,16,10,0.9)';
    roundRect(ctx, mx + 14, my + 14, tw + 16, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(label, mx + 22, my + 32);
  }
}

function drawItemGlyph(ctx, id) {
  ctx.lineWidth = 2;
  switch (id) {
    case 'locket':
      ctx.strokeStyle = '#c9a227';
      ctx.fillStyle = '#f0d060';
      ctx.beginPath(); ctx.arc(0, 2, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8a2f2f';
      ctx.beginPath(); ctx.arc(0, 2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.beginPath(); ctx.arc(0, -12, 4, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'candle':
      ctx.fillStyle = '#f2e6c9';
      ctx.fillRect(-4, -12, 8, 22);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.ellipse(0, -16, 3, 6, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'lampKey':
      ctx.strokeStyle = '#c0c5ce';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(-6, -4, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(14, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, 3); ctx.lineTo(12, 8); ctx.moveTo(12, 6); ctx.lineTo(15, 11); ctx.stroke();
      break;
    case 'oil':
      ctx.fillStyle = '#d9a03a';
      ctx.beginPath(); ctx.roundRect(-8, -8, 16, 20, 4); ctx.fill();
      ctx.fillStyle = '#8a6a1a';
      ctx.fillRect(-3, -14, 6, 7);
      ctx.strokeStyle = '#f0d060';
      ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(14, -12); ctx.stroke();
      break;
    case 'flint':
      ctx.fillStyle = '#6f6a63';
      ctx.beginPath();
      ctx.moveTo(-12, 6); ctx.lineTo(-4, -12); ctx.lineTo(10, -8); ctx.lineTo(12, 8); ctx.lineTo(0, 12);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a8a29a';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    default:
      ctx.fillStyle = '#888';
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
  }
}
