// Shots: one job, deterministic states for the maker's screenshots.
// ?shot=cover|play|lamp|win sets the game to a real, playable state of its
// own code (the same states a player reaches), with the dialogue line
// shown in full and the camera frozen, so the screenshots are honest
// renders of the game — never edited or composited.
import { freshState } from './world.js';

export function applyShot(game, name) {
  const state = freshState();
  const d = game.dialogue;
  game.showTitle = false;
  game.shotMode = true;

  if (name === 'cover') {
    // The title screen: the lighthouse in the storm, the name, the call
    // to begin. A real state of the game's own code — the screen every
    // player sees first — so the cover names the game at a glance.
    game.showTitle = true;
    game.shotMode = true;
    game.state = state;
    return true;
  } else if (name === 'play') {
    state.flags.readJournal = true;
    state.flags.pettedCat = true;
    state.flags.keyFound = true;
    state.flags.chestOpen = true;
    state.inventory = ['locket', 'candle', 'lampKey', 'oil', 'flint'];
    state.wren.x = 920;
    state.wren.facing = -1;
    state.hovered = { id: 'door', x: 355, y: 515, r: 58, label: 'Locked Lamp Room Door', verb: 'Unlock', glint: true };
    d.say('Wren', 'The oil flask! And flint — the lamp can drink again. Now the door, the stairs, and the light.');
    d.shown = d.current.text.length;
  } else if (name === 'lamp') {
    state.scene = 'lampRoom';
    state.flags.readJournal = true;
    state.flags.pettedCat = true;
    state.flags.keyFound = true;
    state.flags.chestOpen = true;
    state.flags.doorUnlocked = true;
    state.inventory = ['locket', 'candle', 'lampKey', 'oil', 'flint'];
    state.wren.x = 460;
    state.wren.facing = 1;
    // circle around the lamp's lens, clear of the dialogue box
    state.hovered = { id: 'lamp', x: 640, y: 433, r: 88, label: 'The Great Lamp', verb: 'Light', glint: true };
    d.say('Wren', 'Oil it, spark it, and Gull Rock lives again. The ship is still out there — do not fumble this.');
    d.shown = d.current.text.length;
  } else if (name === 'win') {
    state.scene = 'lampRoom';
    state.flags.readJournal = true;
    state.flags.pettedCat = true;
    state.flags.keyFound = true;
    state.flags.chestOpen = true;
    state.flags.doorUnlocked = true;
    state.flags.lampOiled = true;
    state.flags.lampLit = true;
    state.flags.won = true;
    state.inventory = ['locket', 'candle', 'lampKey', 'oil', 'flint'];
    state.wren.x = 760;
    state.wren.facing = -1;
    game.showWin = true;
    d.say('Wren', 'The flint kisses steel — and Gull Rock wakes! Light floods the sea. The ship turns. She is safe.');
    d.shown = d.current.text.length;
  } else {
    return false;
  }
  game.state = state;
  return true;
}
