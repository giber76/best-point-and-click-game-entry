// Painted art, all procedural canvas drawing: no image files, no network.
// One job: draw the two scenes, the characters and the props, with a
// hand-painted look (layered gradients, brush dabs, vignette, warm glow).
import { PALETTE as P, SEED } from './config.js';
import { mulberry32, range } from './random.js';

// Scatter soft translucent dabs so flat fills read as brushwork.
function dab(ctx, rng, x, y, w, h, color, n, rMin, rMax, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const dx = x + rng() * w;
    const dy = y + rng() * h;
    const r = range(rng, rMin, rMax);
    ctx.beginPath();
    ctx.ellipse(dx, dy, r * 1.6, r, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function vignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,8,18,0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function woodPlanks(ctx, rng, x, y, w, h, base, dark, light) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const rows = Math.max(2, Math.round(h / 46));
  for (let i = 0; i < rows; i++) {
    const py = y + (h / rows) * i;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, py, w, 2);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      const gy = py + 6 + rng() * (h / rows - 12);
      ctx.moveTo(x + 4, gy);
      ctx.bezierCurveTo(x + w * 0.3, gy + range(rng, -3, 3), x + w * 0.7, gy + range(rng, -3, 3), x + w - 4, gy);
      ctx.stroke();
    }
  }
  dab(ctx, rng, x, y, w, h, light, 26, 3, 9, 0.08);
}

function stoneWall(ctx, rng, x, y, w, h) {
  ctx.fillStyle = P.stoneDark;
  ctx.fillRect(x, y, w, h);
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const rh = h / rows;
    for (let c = 0; c < 4; c++) {
      const cw = w / 4;
      const sx = x + c * cw + (r % 2 ? cw / 2 : 0) - (r % 2 ? cw / 2 : 0);
      const shade = ['#7d766c', '#6f6a63', '#837b70', '#655f58'][Math.floor(rng() * 4)];
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.roundRect(sx + 3, y + r * rh + 3, cw - 6, rh - 6, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.ellipse(sx + cw / 2, y + r * rh + 8, cw / 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Storm sea + ship seen through a round window. t animates rain + waves.
function stormWindow(ctx, t, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const sky = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  sky.addColorStop(0, '#232c4a');
  sky.addColorStop(0.55, '#5a4a63');
  sky.addColorStop(1, '#8a5f5a');
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // low sun smear behind cloud
  ctx.fillStyle = 'rgba(255,190,110,0.5)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.35, cy - r * 0.25, r * 0.45, r * 0.16, -0.2, 0, Math.PI * 2);
  ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(30,32,55,0.75)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(cx - r + i * r * 0.55, cy - r * 0.45 + (i % 2) * 14, r * 0.5, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // sea
  const sea = ctx.createLinearGradient(cx, cy + r * 0.1, cx, cy + r);
  sea.addColorStop(0, P.seaLight);
  sea.addColorStop(1, P.seaDark);
  ctx.fillStyle = sea;
  ctx.fillRect(cx - r, cy + r * 0.08, r * 2, r);
  ctx.strokeStyle = 'rgba(200,220,235,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = cy + r * (0.25 + i * 0.2);
    ctx.beginPath();
    for (let x = cx - r; x <= cx + r; x += 14) {
      const yy = wy + Math.sin(x * 0.05 + t * 2 + i * 2) * 3;
      if (x === cx - r) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // the supply ship, small and far, riding the swell
  const sx = cx + Math.sin(t * 0.7) * 4;
  const sy = cy + r * 0.28 + Math.sin(t * 1.4) * 3;
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(sx - 26, sy);
  ctx.lineTo(sx + 26, sy);
  ctx.lineTo(sx + 18, sy + 9);
  ctx.lineTo(sx - 18, sy + 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(sx - 2, sy - 26, 3, 26);
  ctx.fillStyle = '#e8d9a0';
  ctx.fillRect(sx + 4, sy - 24, 12, 12);
  // rain streaks
  ctx.strokeStyle = 'rgba(210,225,245,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const rx = cx - r + ((i * 37 + t * 160) % (r * 2));
    const ry = cy - r + ((i * 53 + t * 260) % (r * 2));
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 12);
    ctx.stroke();
  }
  ctx.restore();
  // brass frame + crossbars
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.stroke();
}

function drawCat(ctx, t, x, y, s, awake) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // curled body, a lighter grey so she reads against the dark hearth
  ctx.fillStyle = '#4e4e58';
  ctx.beginPath();
  ctx.ellipse(0, 0, 46, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a3a44';
  dab(ctx, mulberry32(7), -46, -24, 92, 48, '#6a6a76', 14, 2, 5, 0.3);
  // tail wrapped around
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(8, 2, 34, 0.3, 2.4);
  ctx.stroke();
  // head
  ctx.fillStyle = '#4e4e58';
  ctx.beginPath();
  ctx.arc(38, -16, 20, 0, Math.PI * 2);
  ctx.fill();
  // ears
  ctx.beginPath();
  ctx.moveTo(24, -30); ctx.lineTo(30, -46); ctx.lineTo(38, -32); ctx.closePath();
  ctx.moveTo(42, -32); ctx.lineTo(50, -46); ctx.lineTo(54, -30); ctx.closePath();
  ctx.fill();
  // eye: shut when asleep, one amber eye when guarding
  if (awake) {
    ctx.fillStyle = '#f0b429';
    ctx.beginPath();
    ctx.ellipse(44, -16, 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(43, -21, 2, 10);
  } else {
    ctx.strokeStyle = '#14141a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(44, -16, 5, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // whiskers
  ctx.strokeStyle = 'rgba(230,230,230,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(52, -10); ctx.lineTo(66, -14);
  ctx.moveTo(52, -6); ctx.lineTo(66, -4);
  ctx.stroke();
  ctx.restore();
}

// Wren, the young keeper: hooded teal cloak, readable silhouette.
export function drawWren(ctx, t, x, y, s, walking, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * s, s);
  const bob = walking ? Math.sin(t * 11) * 3 : Math.sin(t * 2) * 1.2;
  ctx.translate(0, bob);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2 - bob, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak
  const cloak = ctx.createLinearGradient(0, -95, 0, 0);
  cloak.addColorStop(0, P.teal);
  cloak.addColorStop(1, P.tealDark);
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -96);
  ctx.bezierCurveTo(16, -92, 22, -70, 24, -44);
  ctx.bezierCurveTo(26, -22, 30, -8, 32, 0);
  ctx.lineTo(-32, 0);
  ctx.bezierCurveTo(-30, -8, -26, -22, -24, -44);
  ctx.bezierCurveTo(-22, -70, -16, -92, 0, -96);
  ctx.closePath();
  ctx.fill();
  // cloak hem trim
  ctx.strokeStyle = P.brassLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-31, -4); ctx.quadraticCurveTo(0, 4, 31, -4);
  ctx.stroke();
  // belt + satchel
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-24, -46, 48, 7);
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.roundRect(10, -42, 18, 20, 4);
  ctx.fill();
  // hood + face
  ctx.fillStyle = P.tealDark;
  ctx.beginPath();
  ctx.arc(0, -104, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98d';
  ctx.beginPath();
  ctx.arc(4, -102, 13, 0, Math.PI * 2);
  ctx.fill();
  // hair tuft + eyes
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.arc(2, -114, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(8, -103, 1.8, 0, Math.PI * 2);
  ctx.arc(15, -103, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // boots
  ctx.fillStyle = '#2e2016';
  const step = walking ? Math.sin(t * 11) * 7 : 0;
  ctx.beginPath();
  ctx.roundRect(-16 + step, -6, 12, 8, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(4 - step, -6, 12, 8, 3);
  ctx.fill();
  ctx.restore();
}

function drawLanternProp(ctx, t, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (lit) {
    const g = ctx.createRadialGradient(0, -30, 4, 0, -30, 70);
    g.addColorStop(0, 'rgba(255,190,90,0.55)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -30, 70, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(-4, -62, 8, 8);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -58, 10, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = lit ? '#ffd98a' : '#c9b98a';
  ctx.beginPath();
  ctx.roundRect(-16, -54, 32, 44, 6);
  ctx.fill();
  ctx.strokeStyle = '#6b5a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-16, -54, 32, 44, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -40); ctx.lineTo(16, -40);
  ctx.moveTo(-16, -24); ctx.lineTo(16, -24);
  ctx.stroke();
  ctx.fillStyle = '#3a2c18';
  ctx.beginPath();
  ctx.roundRect(-20, -12, 40, 8, 3);
  ctx.fill();
  ctx.restore();
}

// The great lamp: brass Fresnel lens, unlit glass vs blazing beam.
function drawGreatLamp(ctx, t, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // chain from the ceiling holds the lamp
  ctx.strokeStyle = '#2e2620';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -152);
  ctx.lineTo(0, -340);
  ctx.stroke();
  ctx.strokeStyle = '#4a3f30';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(0, -180 - i * 32, 4, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!lit) {
    // unlit, but not dead: moonlight catches the glass, brass rims glow faintly
    const halo = ctx.createRadialGradient(0, -70, 6, 0, -70, 110);
    halo.addColorStop(0, 'rgba(170,200,235,0.16)');
    halo.addColorStop(1, 'rgba(170,200,235,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -70, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,235,250,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -70, 52, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();
  }
  // pedestal
  ctx.fillStyle = '#4a3820';
  ctx.beginPath();
  ctx.roundRect(-58, 0, 116, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#2e2214';
  ctx.fillRect(-14, -14, 28, 16);
  // brass cage
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -70, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -70, 62, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-62, -70); ctx.lineTo(62, -70);
  ctx.moveTo(0, -132); ctx.lineTo(0, -8);
  ctx.stroke();
  // lens glass
  ctx.fillStyle = lit ? '#ffe9a8' : 'rgba(160,190,210,0.55)';
  ctx.beginPath();
  ctx.arc(0, -70, 52, 0, Math.PI * 2);
  ctx.fill();
  // fresnel rings
  ctx.strokeStyle = lit ? 'rgba(160,110,20,0.7)' : 'rgba(90,120,140,0.6)';
  ctx.lineWidth = 2;
  for (const r of [18, 32, 44]) {
    ctx.beginPath();
    ctx.arc(0, -70, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  // flame core
  if (lit) {
    const fl = 10 + Math.sin(t * 9) * 3;
    ctx.fillStyle = '#fff3c0';
    ctx.beginPath();
    ctx.ellipse(0, -70, 9, fl + 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath();
    ctx.ellipse(0, -64, 5, fl, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // cap
  ctx.fillStyle = '#3a2c18';
  ctx.beginPath();
  ctx.moveTo(-26, -132); ctx.lineTo(26, -132); ctx.lineTo(14, -152); ctx.lineTo(-14, -152);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- Title screen: Gull Rock itself, painted --------------------------------
// The lighthouse in the storm, lamp burning, beam sweeping the sea, Wren
// small at its foot. The title text sits over the dark tower, so the
// words stay readable while the scene does the talking.
export function paintTitleScene(ctx, w, h, t) {
  const rng = mulberry32(SEED + 11);
  // dusk storm sky
  const sky = ctx.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#171f38');
  sky.addColorStop(0.5, '#3a3350');
  sky.addColorStop(1, '#6a4a55');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, 470);
  // low sun smear behind the cloud bank
  ctx.fillStyle = 'rgba(255,190,110,0.45)';
  ctx.beginPath();
  ctx.ellipse(930, 180, 170, 34, -0.15, 0, Math.PI * 2);
  ctx.fill();
  // cloud bank
  ctx.fillStyle = 'rgba(24,26,46,0.8)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(80 + i * 210, 120 + (i % 2) * 26, 190, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // the sea, restless
  const sea = ctx.createLinearGradient(0, 430, 0, h);
  sea.addColorStop(0, '#3f6d8a');
  sea.addColorStop(1, '#12233a');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 430, w, h - 430);
  ctx.strokeStyle = 'rgba(200,220,235,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const wy = 470 + i * 46;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const yy = wy + Math.sin(x * 0.02 + t * 1.8 + i * 2.1) * 5;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // the supply ship, far out, riding the swell
  const sx = 930 + Math.sin(t * 0.7) * 6;
  const sy = 478 + Math.sin(t * 1.4) * 4;
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(sx - 30, sy);
  ctx.lineTo(sx + 30, sy);
  ctx.lineTo(sx + 21, sy + 10);
  ctx.lineTo(sx - 21, sy + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(sx - 2, sy - 30, 3, 30);
  ctx.fillStyle = '#e8d9a0';
  ctx.fillRect(sx + 5, sy - 28, 13, 13);
  // the rock the lighthouse stands on
  ctx.fillStyle = '#1c1712';
  ctx.beginPath();
  ctx.moveTo(480, h);
  ctx.lineTo(520, 640);
  ctx.lineTo(600, 596);
  ctx.lineTo(680, 596);
  ctx.lineTo(760, 640);
  ctx.lineTo(800, h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c251c';
  ctx.beginPath();
  ctx.moveTo(520, 640);
  ctx.lineTo(600, 596);
  ctx.lineTo(680, 596);
  ctx.lineTo(700, 630);
  ctx.lineTo(580, 630);
  ctx.closePath();
  ctx.fill();
  // foam where the waves break on the rock
  ctx.strokeStyle = 'rgba(220,235,245,0.6)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const fy = 648 + i * 18;
    ctx.beginPath();
    for (let x = 500; x <= 780; x += 14) {
      const yy = fy + Math.sin(x * 0.06 + t * 3 + i * 2) * 4;
      if (x === 500) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // the lighthouse tower, dark stone against the sky
  const tower = ctx.createLinearGradient(580, 0, 700, 0);
  tower.addColorStop(0, '#3a3340');
  tower.addColorStop(0.5, '#544a52');
  tower.addColorStop(1, '#2c2630');
  ctx.fillStyle = tower;
  ctx.beginPath();
  ctx.moveTo(576, 640);
  ctx.lineTo(596, 240);
  ctx.lineTo(684, 240);
  ctx.lineTo(704, 640);
  ctx.closePath();
  ctx.fill();
  // stone bands
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (const by of [330, 420, 510]) {
    ctx.fillRect(584 + (640 - by) * 0.03, by, 112 - (640 - by) * 0.06, 10);
  }
  // gallery + lamp room
  ctx.fillStyle = '#241c14';
  ctx.beginPath();
  ctx.roundRect(584, 216, 112, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#3a2c18';
  ctx.fillRect(592, 150, 96, 66);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(592, 150, 96, 66, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(640, 150); ctx.lineTo(640, 216);
  ctx.moveTo(592, 183); ctx.lineTo(688, 183);
  ctx.stroke();
  // the burning lamp: warm glass, glow, and a beam sweeping the sea
  const glow = ctx.createRadialGradient(640, 183, 6, 640, 183, 260);
  glow.addColorStop(0, 'rgba(255,205,110,0.85)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(640, 183, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(640, 183, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d0';
  ctx.beginPath();
  ctx.arc(640, 183, 14, 0, Math.PI * 2);
  ctx.fill();
  const sweep = Math.sin(t * 0.45) * 0.5;
  ctx.save();
  ctx.translate(640, 183);
  ctx.rotate(sweep);
  const beam = ctx.createLinearGradient(0, 0, 640, 0);
  beam.addColorStop(0, 'rgba(255,220,140,0.5)');
  beam.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(20, -16);
  ctx.lineTo(640, -90);
  ctx.lineTo(640, 60);
  ctx.lineTo(20, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // cap
  ctx.fillStyle = '#1c1410';
  ctx.beginPath();
  ctx.moveTo(584, 150); ctx.lineTo(696, 150); ctx.lineTo(668, 118); ctx.lineTo(612, 118);
  ctx.closePath();
  ctx.fill();
  // rain
  ctx.strokeStyle = 'rgba(210,225,245,0.32)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    const rx = (i * 97 + t * 180) % (w + 40) - 20;
    const ry = (i * 131 + t * 320) % (h + 40) - 20;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 14);
    ctx.stroke();
  }
  // Wren, small, at the foot of her lighthouse
  drawWren(ctx, t, 640, 690, 0.9, false, 1);
  vignette(ctx, w, h);
}

// ---- Scene 1: the keeper's cottage -------------------------------------
export function paintCottage(ctx, w, h, t, flags) {
  const rng = mulberry32(SEED);
  // plaster walls
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, '#b99a6e');
  wall.addColorStop(1, '#8a6a48');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, 560);
  dab(ctx, rng, 0, 0, w, 560, '#d9c49a', 60, 4, 12, 0.07);
  dab(ctx, rng, 0, 0, w, 560, '#5a4028', 40, 4, 10, 0.08);
  // wainscot
  woodPlanks(ctx, rng, 0, 430, w, 130, P.woodMid, '#3a2415', P.woodLight);
  // floor
  woodPlanks(ctx, rng, 0, 560, w, 160, '#5a3d24', '#33220f', '#7a5232');
  // ceiling beam
  ctx.fillStyle = '#3a2817';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = 'rgba(255,220,150,0.08)';
  ctx.fillRect(0, 26, w, 4);
  // fireplace (left)
  stoneWall(ctx, rng, 36, 180, 210, 380);
  ctx.fillStyle = '#17120e';
  ctx.beginPath();
  ctx.roundRect(76, 380, 130, 180, 12);
  ctx.fill();
  const fire = ctx.createRadialGradient(141, 480, 6, 141, 480, 90);
  fire.addColorStop(0, 'rgba(255,170,60,0.85)');
  fire.addColorStop(0.5, 'rgba(220,90,30,0.4)');
  fire.addColorStop(1, 'rgba(220,90,30,0)');
  ctx.fillStyle = fire;
  ctx.beginPath();
  ctx.arc(141, 480, 90, 0, Math.PI * 2);
  ctx.fill();
  // crossed logs under the fire
  ctx.strokeStyle = '#2a1a0c';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(112, 528); ctx.lineTo(170, 508);
  ctx.moveTo(170, 528); ctx.lineTo(112, 508);
  ctx.stroke();
  // flame tongues, layered so the fire reads as fire, not an egg
  const flick = (amp, spd, ph) => Math.sin(t * spd + ph) * amp;
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath();
  ctx.moveTo(141, 462 + flick(3, 7, 0));
  ctx.quadraticCurveTo(168, 492, 158, 522);
  ctx.quadraticCurveTo(141, 532, 124, 522);
  ctx.quadraticCurveTo(114, 492, 141, 462 + flick(3, 7, 0));
  ctx.fill();
  ctx.fillStyle = '#f08a1e';
  ctx.beginPath();
  ctx.moveTo(141, 478 + flick(3, 9, 1));
  ctx.quadraticCurveTo(158, 498, 152, 522);
  ctx.quadraticCurveTo(141, 528, 130, 522);
  ctx.quadraticCurveTo(124, 498, 141, 478 + flick(3, 9, 1));
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.ellipse(141, 512 + flick(2, 11, 2), 7, 12 + flick(2, 11, 2), 0, 0, Math.PI * 2);
  ctx.fill();
  // mantel + portrait of Old Tomas
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(28, 356, 226, 18);
  ctx.fillStyle = '#2a1c10';
  ctx.fillRect(96, 232, 90, 108);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 5;
  ctx.strokeRect(96, 232, 90, 108);
  const por = ctx.createLinearGradient(101, 237, 101, 335);
  por.addColorStop(0, '#7a6a52');
  por.addColorStop(1, '#4a3a28');
  ctx.fillStyle = por;
  ctx.fillRect(101, 237, 80, 98);
  ctx.fillStyle = '#e8d9b0';
  ctx.beginPath();
  ctx.arc(141, 282, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9d9d9';
  ctx.beginPath();
  ctx.arc(141, 268, 21, Math.PI, 0);
  ctx.fill();
  // eyes + white beard: Old Tomas, keeper before Wren
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.arc(134, 280, 2, 0, Math.PI * 2);
  ctx.arc(148, 280, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.ellipse(141, 300, 13, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2c1a';
  ctx.beginPath();
  ctx.ellipse(141, 322, 34, 14, 0, Math.PI, 0);
  ctx.fill();
  // round storm window (back wall, center-left)
  stormWindow(ctx, t, 560, 210, 110);
  // framed nautical chart: fills the bare wall, tells the story at a glance
  ctx.fillStyle = '#2a1c10';
  ctx.fillRect(726, 128, 268, 190);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 5;
  ctx.strokeRect(726, 128, 268, 190);
  const chart = ctx.createLinearGradient(732, 134, 732, 312);
  chart.addColorStop(0, '#e8d9ae');
  chart.addColorStop(1, '#c9b183');
  ctx.fillStyle = chart;
  ctx.fillRect(732, 134, 256, 178);
  // coastline + the rock, inked
  ctx.strokeStyle = '#5a4630';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(732, 250);
  ctx.bezierCurveTo(800, 220, 850, 260, 900, 240);
  ctx.bezierCurveTo(940, 225, 970, 250, 988, 235);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(732, 290);
  ctx.bezierCurveTo(810, 270, 880, 300, 988, 280);
  ctx.stroke();
  // Gull Rock, marked with a star, and the ship's course to it
  ctx.fillStyle = '#8a2f2f';
  ctx.beginPath();
  ctx.moveTo(860, 216); ctx.lineTo(864, 226); ctx.lineTo(875, 226); ctx.lineTo(867, 233);
  ctx.lineTo(870, 244); ctx.lineTo(860, 238); ctx.lineTo(850, 244); ctx.lineTo(853, 233);
  ctx.lineTo(845, 226); ctx.lineTo(856, 226);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a2f2f';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(745, 300); ctx.quadraticCurveTo(800, 260, 858, 232);
  ctx.stroke();
  ctx.setLineDash([]);
  // compass rose
  ctx.save();
  ctx.translate(940, 168);
  ctx.strokeStyle = '#5a4630';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5a4630';
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(4, 0); ctx.lineTo(0, 20); ctx.lineTo(-4, 0);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20, 0); ctx.lineTo(0, 4); ctx.lineTo(20, 0); ctx.lineTo(0, -4);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#5a4630';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('GULL ROCK', 860, 272);
  ctx.fillText('the passage home', 860, 292);
  ctx.textAlign = 'left';
  // bookshelf + journal (right wall)
  ctx.fillStyle = P.woodDark;
  ctx.fillRect(1050, 120, 190, 440);
  ctx.fillStyle = '#2e1e10';
  ctx.fillRect(1062, 132, 166, 416);
  const bookColors = ['#8a2f2f', '#2f5a8a', '#3f7a3a', '#8a6a2f', '#5a3a7a', '#7a4a2f'];
  for (let shelf = 0; shelf < 3; shelf++) {
    const sy = 150 + shelf * 132;
    for (let b = 0; b < 9; b++) {
      ctx.fillStyle = bookColors[(b + shelf * 3) % bookColors.length];
      const bh = 62 + ((b * 13 + shelf * 7) % 26);
      ctx.fillRect(1068 + b * 18, sy + 78 - bh, 14, bh);
    }
    ctx.fillStyle = P.woodMid;
    ctx.fillRect(1062, sy + 78, 166, 8);
  }
  // the journal, open on the middle shelf, glowing faintly
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(1110, 300); ctx.lineTo(1150, 292); ctx.lineTo(1150, 330); ctx.lineTo(1110, 338);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9cba6';
  ctx.beginPath();
  ctx.moveTo(1150, 292); ctx.lineTo(1190, 300); ctx.lineTo(1190, 338); ctx.lineTo(1150, 330);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#6a5a3a';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(1116, 306 + i * 8); ctx.lineTo(1144, 302 + i * 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1156, 302 + i * 8); ctx.lineTo(1184, 306 + i * 8); ctx.stroke();
  }
  // table with the brass lantern (center-right)
  ctx.fillStyle = P.woodDark;
  ctx.beginPath();
  ctx.roundRect(700, 430, 220, 18, 6);
  ctx.fill();
  ctx.fillRect(716, 448, 14, 112);
  ctx.fillRect(890, 448, 14, 112);
  drawLanternProp(ctx, t, 810, 432, 1.15, true);
  // sea chest (floor right)
  const chestOpen = flags.chestOpen;
  ctx.save();
  ctx.translate(1010, 540);
  ctx.fillStyle = '#5a3a1e';
  ctx.beginPath();
  ctx.roundRect(-70, -46, 140, 66, 10);
  ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(-70, -46, 140, 22);
  ctx.strokeStyle = '#2e1e0e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-70, -46, 140, 66, 10);
  ctx.stroke();
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-70, -24); ctx.lineTo(70, -24);
  ctx.moveTo(-14, -46); ctx.lineTo(-14, 20);
  ctx.moveTo(14, -46); ctx.lineTo(14, 20);
  ctx.stroke();
  if (chestOpen) {
    // lid standing open behind the chest, dark mouth + warm glow inside
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.roundRect(-70, -74, 140, 30, 6);
    ctx.fill();
    ctx.strokeStyle = '#2e1e0e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-70, -74, 140, 30, 6);
    ctx.stroke();
    ctx.fillStyle = '#1a120a';
    ctx.fillRect(-64, -48, 128, 10);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.ellipse(0, -34, 40, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#3a2c14';
    ctx.beginPath();
    ctx.arc(0, -24, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14100a';
    ctx.beginPath();
    ctx.arc(0, -24, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // lamp-room door (left wall, beside fireplace)
  ctx.fillStyle = '#3a2412';
  ctx.beginPath();
  ctx.roundRect(300, 220, 110, 340, 8);
  ctx.fill();
  woodPlanks(ctx, rng, 306, 226, 98, 328, '#4a3018', '#2a1a0c', '#6b4a2a');
  ctx.strokeStyle = '#241608';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(300, 220, 110, 340, 8);
  ctx.stroke();
  ctx.fillStyle = P.brass;
  ctx.beginPath();
  ctx.arc(392, 400, 8, 0, Math.PI * 2);
  ctx.fill();
  if (!flags.doorUnlocked) {
    ctx.fillStyle = '#8a6a1a';
    ctx.beginPath();
    ctx.roundRect(384, 372, 16, 22, 3);
    ctx.fill();
  }
  // door sign
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.roundRect(322, 250, 66, 34, 4);
  ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LAMP', 355, 264);
  ctx.fillText('ROOM', 355, 279);
  // cat by the fireplace, clear of the dialogue box
  drawCat(ctx, t, 265, 533, 1, flags.catAwake);
  // warm hearth glow over everything
  const hearth = ctx.createRadialGradient(141, 470, 20, 141, 470, 420);
  hearth.addColorStop(0, 'rgba(255,170,70,0.14)');
  hearth.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = hearth;
  ctx.fillRect(0, 0, w, h);
  vignette(ctx, w, h);
}

// ---- Scene 2: the lamp room --------------------------------------------
export function paintLampRoom(ctx, w, h, t, flags) {
  const rng = mulberry32(SEED + 5);
  // circular iron room
  const wall = ctx.createLinearGradient(0, 0, 0, 560);
  wall.addColorStop(0, '#3a3f52');
  wall.addColorStop(1, '#232635');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, 560);
  dab(ctx, rng, 0, 0, w, 560, '#565d78', 50, 4, 12, 0.1);
  // riveted panels: seams with a rivet only at the corners, not a dot grid
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let x = 120; x < w; x += 200) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 560); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.moveTo(0, 330); ctx.lineTo(w, 330); ctx.stroke();
  ctx.fillStyle = '#c9a227';
  for (let x = 120; x < w; x += 200) {
    for (const y of [40, 330, 520]) {
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // pilasters frame the room and give the eye somewhere to rest
  for (const px of [380, 900]) {
    ctx.fillStyle = '#2e3247';
    ctx.fillRect(px - 16, 0, 32, 560);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - 16, 0); ctx.lineTo(px - 16, 560); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 16, 0); ctx.lineTo(px + 16, 560); ctx.stroke();
  }
  // floor
  ctx.fillStyle = '#2a241c';
  ctx.fillRect(0, 560, w, 160);
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  for (let x = 0; x < w; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x - 40, 720); ctx.stroke();
  }
  // storm windows left and right of the lamp, bigger, with light shafts
  stormWindow(ctx, t, 180, 200, 110);
  stormWindow(ctx, t, 1100, 200, 110);
  for (const [wx, dir] of [[180, 1], [1100, -1]]) {
    const shaft = ctx.createLinearGradient(wx, 260, wx + dir * 260, 560);
    shaft.addColorStop(0, 'rgba(170,200,235,0.13)');
    shaft.addColorStop(1, 'rgba(170,200,235,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(wx - 40, 280);
    ctx.lineTo(wx + 40, 280);
    ctx.lineTo(wx + dir * 260 + 90, 560);
    ctx.lineTo(wx + dir * 260 - 90, 560);
    ctx.closePath();
    ctx.fill();
  }
  // stairs back down: a real arched stairwell, not a dark box
  ctx.fillStyle = '#17120c';
  ctx.beginPath();
  ctx.moveTo(20, 556);
  ctx.lineTo(20, 420);
  ctx.quadraticCurveTo(20, 380, 65, 380);
  ctx.quadraticCurveTo(110, 380, 110, 420);
  ctx.lineTo(110, 556);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a227';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(20, 556);
  ctx.lineTo(20, 420);
  ctx.quadraticCurveTo(20, 380, 65, 380);
  ctx.quadraticCurveTo(110, 380, 110, 420);
  ctx.lineTo(110, 556);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const sy = 540 - i * 26;
    ctx.fillStyle = i % 2 ? '#3a2c1a' : '#4a3822';
    ctx.fillRect(28, sy, 74, 12);
    ctx.fillStyle = 'rgba(255,220,150,0.12)';
    ctx.fillRect(28, sy, 74, 3);
  }
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.roundRect(34, 396, 62, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#241a10';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DOWN ↓', 65, 411);
  ctx.textAlign = 'left';
  // the great lamp, center
  drawGreatLamp(ctx, t, 640, 545, 1.6, flags.lampLit);
  // oil can + rags on a side shelf
  ctx.fillStyle = '#4a3820';
  ctx.fillRect(880, 470, 150, 14);
  ctx.fillStyle = '#8a7a3a';
  ctx.beginPath();
  ctx.roundRect(900, 430, 40, 40, 6);
  ctx.fill();
  ctx.fillStyle = '#6a5a2a';
  ctx.beginPath();
  ctx.moveTo(940, 440); ctx.lineTo(962, 424); ctx.lineTo(966, 432); ctx.lineTo(944, 448);
  ctx.closePath();
  ctx.fill();
  if (flags.lampLit) {
    const glow = ctx.createRadialGradient(640, 420, 20, 640, 420, 560);
    glow.addColorStop(0, 'rgba(255,200,100,0.22)');
    glow.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
  vignette(ctx, w, h);
}
