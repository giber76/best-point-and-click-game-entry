// World: one job, the game's state — scenes, hotspots, inventory,
// the puzzle chain, and every line of dialogue. Rendering lives in
// render.js, art lives in art.js, input lives in input.js.
import { OBJECTIVE } from './config.js';

export const ITEMS = {
  locket: { id: 'locket', name: 'Brass Locket', short: 'Locket', desc: 'Mother’s locket. Warm, always warm.', color: '#c9a227', glyph: '◉' },
  candle: { id: 'candle', name: 'Stub of Candle', short: 'Candle', desc: 'A finger of wax. Barely a flame.', color: '#f2e6c9', glyph: '🕯' },
  lampKey: { id: 'lampKey', name: 'Lamp Key', short: 'Lamp Key', desc: 'Heavy iron key, stamped with a wave.', color: '#8a8f98', glyph: '⚿' },
  oil: { id: 'oil', name: 'Oil Flask', short: 'Oil Flask', desc: 'Lamp oil, thick and gold as honey.', color: '#d9a03a', glyph: '◍' },
  flint: { id: 'flint', name: 'Flint', short: 'Flint', desc: 'Cold grey flint. It remembers fire.', color: '#6f6a63', glyph: '✦' },
};

export function freshState() {
  return {
    scene: 'cottage', // 'cottage' | 'lampRoom'
    wren: { x: 640, y: 560, targetX: null, walking: false, facing: 1 },
    inventory: ['locket', 'candle'],
    selected: null, // selected inventory item id
    flags: {
      pettedCat: false,
      keyFound: false,
      chestOpen: false,
      doorUnlocked: false,
      lampOiled: false,
      lampLit: false,
      won: false,
      readJournal: false,
      metCat: false,
    },
    catAwake: false,
    hovered: null,
    startTime: Date.now(),
    clicks: 0,
    moves: 0,
    hintUsed: 0,
  };
}

// Hotspot: {id, scene, x, y, r, label, verb, glint}
// x,y is the walk-to point; r the click radius; label the hover text.
export function hotspotsFor(state) {
  if (state.scene === 'cottage') {
    return [
      { id: 'journal', x: 1145, y: 545, r: 62, label: 'Tomas’s Journal', verb: 'Read', glint: true },
      { id: 'cat', x: 265, y: 545, r: 70, label: 'Barnacle the Cat', verb: 'Pet', glint: true },
      { id: 'chest', x: 1010, y: 545, r: 78, label: state.flags.chestOpen ? 'Open Sea Chest' : 'Locked Sea Chest', verb: state.flags.chestOpen ? 'Look in' : 'Unlock', glint: true },
      { id: 'lantern', x: 810, y: 545, r: 60, label: 'Brass Lantern', verb: 'Look at', glint: false },
      { id: 'window', x: 560, y: 545, r: 90, label: 'Storm Window', verb: 'Look out', glint: false },
      { id: 'fireplace', x: 141, y: 545, r: 80, label: 'Fireplace', verb: 'Warm hands', glint: false },
      { id: 'door', x: 355, y: 545, r: 70, label: state.flags.doorUnlocked ? 'Lamp Room Door' : 'Locked Lamp Room Door', verb: state.flags.doorUnlocked ? 'Climb up' : 'Unlock', glint: true },
      { id: 'wren', x: state.wren.x, y: 545, r: 46, label: 'Wren', verb: 'Think', glint: false },
    ];
  }
  return [
    { id: 'lamp', x: 640, y: 545, r: 120, label: state.flags.lampLit ? 'The Great Lamp — lit!' : 'The Great Lamp', verb: state.flags.lampLit ? 'Admire' : 'Light', glint: true },
    { id: 'lampWindow', x: 180, y: 545, r: 80, label: 'Storm Window', verb: 'Look out', glint: false },
    { id: 'lampWindow2', x: 1100, y: 545, r: 80, label: 'Storm Window', verb: 'Look out', glint: false },
    { id: 'oilcan', x: 955, y: 545, r: 60, label: 'Spare Oil Can', verb: 'Look at', glint: false },
    { id: 'stairs', x: 65, y: 545, r: 60, label: 'Stairs Down', verb: 'Go down', glint: false },
    { id: 'wren', x: state.wren.x, y: 545, r: 46, label: 'Wren', verb: 'Think', glint: false },
  ];
}

// The puzzle: what happens when Wren reaches a hotspot, with or without
// a selected inventory item. Returns {sound, lines} for the caller to play.
export function actOn(state, hotspotId, usedItemId) {
  const f = state.flags;
  const inv = state.inventory;
  const has = (id) => inv.includes(id);
  const give = (id) => { if (!has(id)) inv.push(id); };
  const lines = [];
  let sound = 'click';

  const say = (who, text) => lines.push([who, text]);

  if (usedItemId) {
    // ---- using an item on a hotspot ----
    if (hotspotId === 'chest' && usedItemId === 'lampKey') {
      if (f.chestOpen) { say('Wren', 'Already open. The chest gave up its secrets.'); sound = 'denied'; }
      else {
        f.chestOpen = true;
        give('oil'); give('flint');
        say('Wren', 'The key turns — the chest sighs open. Oil flask… and flint! The lamp can drink again.');
        sound = 'unlock';
      }
      return { sound, lines };
    }
    if (hotspotId === 'door' && usedItemId === 'lampKey') {
      if (f.doorUnlocked) { say('Wren', 'Already unlocked. Up the stairs, then.'); sound = 'denied'; }
      else {
        f.doorUnlocked = true;
        say('Wren', 'Click. The lamp room door swings open — cold air and rain smell rush down the stairs.');
        sound = 'unlock';
      }
      return { sound, lines };
    }
    if (hotspotId === 'lamp' && usedItemId === 'oil') {
      if (f.lampLit) { say('Wren', 'It burns bright already. No more oil needed.'); sound = 'denied'; }
      else if (f.lampOiled) { say('Wren', 'The wick is already drinking oil. Now it needs a spark.'); sound = 'denied'; }
      else {
        f.lampOiled = true;
        say('Wren', 'Oil glugs into the reservoir. The wick darkens, thirsty. One spark and we have light.');
        sound = 'pour';
      }
      return { sound, lines };
    }
    if (hotspotId === 'lamp' && usedItemId === 'flint') {
      if (f.lampLit) { say('Wren', 'It burns. Let it burn.'); sound = 'denied'; }
      else if (!f.lampOiled) {
        say('Wren', 'A spark on a dry wick is just a spark. The lamp needs oil first — the chest held a flask.');
        sound = 'denied';
      } else {
        f.lampLit = true;
        f.won = true;
        say('Wren', 'The flint kisses steel — and Gull Rock wakes! Light floods the sea. The ship turns. She is safe.');
        sound = 'ignite';
      }
      return { sound, lines };
    }
    if (hotspotId === 'lamp' && usedItemId === 'candle') {
      say('Wren', 'A candle is a firefly next to this giant. The great lamp wants oil and flint, not wax.');
      sound = 'denied';
      return { sound, lines };
    }
    if (hotspotId === 'cat') {
      say('Barnacle', 'Mrrp? (She sniffs the ' + ITEMS[usedItemId].name.toLowerCase() + ', unimpressed, and goes back to guarding her warm spot.)');
      sound = 'denied';
      return { sound, lines };
    }
    say('Wren', 'That does nothing here. Some things only fit where they belong.');
    sound = 'denied';
    return { sound, lines };
  }

  // ---- plain clicks, no item ----
  switch (hotspotId) {
    case 'journal': {
      f.readJournal = true;
      say('Tomas’s Journal', '“Third night of the gale. The lamp key sleeps where the cat naps. The chest holds what the lamp thirsts for. — T.”');
      say('Wren', 'The cat naps by the fire. Of course she does. That is where the key sleeps.');
      sound = 'page';
      break;
    }
    case 'cat': {
      if (!f.pettedCat) {
        f.pettedCat = true;
        f.metCat = true;
        say('Wren', 'Easy, Barnacle. There. Good girl — you have guarded this hearth longer than I have kept the light.');
        say('Barnacle', 'Purrr. (She stretches, kneading the rug — and something iron glints beneath her paw.)');
        sound = 'purr';
      } else if (!f.keyFound) {
        f.keyFound = true;
        give('lampKey');
        say('Wren', 'There it is — the lamp key, warm from her fur. Clever cat. Clever, patient cat.');
        say('Barnacle', 'Mrrp. (Translation: you may take it. Do not make me regret it.)');
        sound = 'pickup';
      } else {
        say('Barnacle', 'Mrrp. (She has given you the key, her warmth, and her opinion of the storm. That is all she has.)');
        sound = 'purr';
      }
      break;
    }
    case 'chest': {
      if (f.chestOpen) {
        say('Wren', 'Empty now, save for salt and old rope. The oil and flint are in my pack where they belong.');
        sound = 'click';
      } else if (!has('lampKey')) {
        say('Wren', 'Locked tight. The key must be somewhere in this cottage — Tomas always hid it in plain sight.');
        sound = 'denied';
      } else {
        say('Wren', 'The key is in my hand. Use it on the chest — do not just stare at the lock.');
        sound = 'denied';
      }
      break;
    }
    case 'lantern': {
      say('Wren', 'My little lantern. It has walked a thousand nights with me — but tonight the whole rock needs the great lamp.');
      sound = 'click';
      break;
    }
    case 'window':
    case 'lampWindow':
    case 'lampWindow2': {
      say('Wren', 'Rain like nails. And there — the supply ship, fighting the swell. If the lamp stays dark, the rocks will have her.');
      sound = 'click';
      break;
    }
    case 'fireplace': {
      say('Wren', 'The fire pops and sighs. Warm hands, cold duty. The lamp will not light itself.');
      sound = 'click';
      break;
    }
    case 'door': {
      if (!f.doorUnlocked) {
        say('Wren', 'Locked. The lamp room waits behind it — and so does the ship, out in the dark.');
        sound = 'denied';
      } else {
        state.scene = 'lampRoom';
        state.wren.x = 200;
        state.wren.targetX = 640;
        state.wren.facing = 1;
        say('Wren', 'Up the winding stair, two steps at a time. The lamp room smells of iron, salt and old storms.');
        sound = 'creak';
      }
      break;
    }
    case 'lamp': {
      if (f.lampLit) {
        say('Wren', 'It burns, it turns, it sings. Gull Rock shines again — let every ship for fifty miles see it.');
        sound = 'click';
      } else if (!f.lampOiled) {
        say('Wren', 'The great lamp, cold and dry. It needs oil first — then a spark. The chest below held both.');
        sound = 'click';
      } else {
        say('Wren', 'Oiled and waiting. Strike the flint on the lamp — one spark is all it asks.');
        sound = 'click';
      }
      break;
    }
    case 'oilcan': {
      say('Wren', 'A spare oil can, long empty. Tomas always said: the spare is for the spare. Tonight the flask will do.');
      sound = 'click';
      break;
    }
    case 'stairs': {
      state.scene = 'cottage';
      state.wren.x = 355;
      state.wren.targetX = 640;
      state.wren.facing = 1;
      say('Wren', 'Back down to the warm cottage. The lamp room will wait — but not for long.');
      sound = 'creak';
      break;
    }
    case 'wren': {
      if (f.won) say('Wren', 'Keeper of Gull Rock. Tonight, that means something.');
      else if (f.lampOiled) say('Wren', 'Oil in the lamp, flint in my hand. One spark. Do not fumble it now.');
      else if (f.chestOpen) say('Wren', 'Oil and flint. Up the stairs, to the lamp room. The ship is still out there.');
      else if (f.keyFound) say('Wren', 'Key in hand. The chest, then the door, then the lamp. One thing at a time.');
      else if (f.readJournal) say('Wren', '“The key sleeps where the cat naps.” Barnacle. It is always Barnacle.');
      else say('Wren', 'I am Wren, keeper of Gull Rock, and the lamp is dark with a ship in the storm. Start with Tomas’s journal — he wrote everything down.');
      sound = 'click';
      break;
    }
    default: {
      say('Wren', 'Nothing there but dust and draughts.');
      sound = 'click';
    }
  }
  return { sound, lines };
}

// Contextual hint, based on progress. Costs nothing, tracks use.
export function hintFor(state) {
  const f = state.flags;
  state.hintUsed++;
  if (f.lampLit) return 'The lamp burns. Enjoy the light — and start again with R if you like.';
  if (state.scene === 'lampRoom') {
    if (!f.lampOiled) return 'The lamp is dry. Use the Oil Flask on it — click the flask, then the lamp.';
    return 'The wick is oiled. Use the Flint on the lamp to strike a spark.';
  }
  if (!f.doorUnlocked && f.chestOpen) return 'The chest is open. Use the Lamp Key on the lamp room door, then climb up.';
  if (!f.chestOpen && f.keyFound) return 'You hold the Lamp Key. Use it on the Locked Sea Chest.';
  if (!f.keyFound && f.pettedCat) return 'Barnacle stretched — something glints under her paw. Click her again.';
  if (!f.pettedCat) return 'The cat guards something. Pet Barnacle first — she remembers kindness.';
  if (!f.readJournal) return 'Read Tomas’s Journal on the bookshelf. He wrote down where things are.';
  return 'Follow the journal: key, chest, door, lamp.';
}

export function objectiveLine(state) {
  return OBJECTIVE;
}
