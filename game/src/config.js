// Game constants: dimensions, palette, timing. One job: the numbers.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 560; // cottage floor line; characters stand here
export const WALK_SPEED = 260; // px per second
export const DIALOGUE_CHARS_PER_SEC = 55;
export const SEED = 20261206;

export const PALETTE = {
  duskSky: '#2b3a5e',
  duskSkyLow: '#7a5a6e',
  seaDark: '#1d2f45',
  seaLight: '#3f6d8a',
  woodDark: '#4a3220',
  woodMid: '#6b4a2f',
  woodLight: '#8a6242',
  stone: '#6f6a63',
  stoneDark: '#4c4844',
  plaster: '#c9b18c',
  plasterDark: '#a8895f',
  brass: '#c9a227',
  brassLight: '#f0d060',
  lampGlow: '#ffb347',
  teal: '#2e6f6a',
  tealDark: '#1d4a47',
  cream: '#f2e6c9',
  ink: '#241a12',
};

export const OBJECTIVE = 'Light the great lamp before the ship reaches the rocks.';

// HUD geometry (shared by input and render so clicks and drawing agree).
export const HUD = {
  objectiveBar: { x: 16, y: 10, w: 760, h: 34 },
  dialogueBox: { x: 40, y: 544, w: 1200, h: 102 },
  inventoryBar: { x: 0, y: 652, w: 1280, h: 68 },
  invSlot: { x0: 16, y: 658, w: 58, h: 56, gap: 8 },
  hintButton: { x: 1130, y: 10, w: 66, h: 34 },
  soundButton: { x: 1200, y: 10, w: 64, h: 34 },
};
