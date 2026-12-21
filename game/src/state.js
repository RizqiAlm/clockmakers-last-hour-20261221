// state.js — the whole room in one plain object: progress flags, the
// inventory of found things, the three locks, and the bell timer.
// Nothing here draws or listens; puzzles.js changes this state and
// render.js reads it, so the chain of clues can be followed in one place.

export const ROOM_WIDTH = 1280;
export const ROOM_HEIGHT = 800;

// The tower clock stopped at 7:42. That stopped time is hidden in plain
// sight on the wall clock and is also the four-digit keypad code.
export const STOPPED_HOUR = 7;
export const STOPPED_MINUTE = 42;
export const KEYPAD_CODE = "0742";

// The great gear dial must be turned back to the stopped hour.
export const DIAL_TARGET_HOUR = 7;

// Ten real minutes stand in for the clockmaker's last hour.
export const BELL_SECONDS = 600;

// Every findable object, in the order the inventory bar shows them.
// `where` is the clue the hint system and the log use for each one.
export const ITEM_CATALOGUE = [
  { id: "screwdriver", name: "Screwdriver", short: "DRIVER", where: "the workbench drawer" },
  { id: "note", name: "Torn note", short: "NOTE", where: "the bookshelf" },
  { id: "candle", name: "Candle", short: "CANDLE", where: "the bookshelf" },
  { id: "brassKey", name: "Brass key", short: "KEY", where: "the keypad safe" },
  { id: "smallGear", name: "Small gear", short: "GEAR", where: "the locked cabinet" },
  { id: "oilCan", name: "Oil can", short: "OIL", where: "the locked cabinet" },
];

export function itemById(itemId) {
  return ITEM_CATALOGUE.find((item) => item.id === itemId) || null;
}

// A fresh run: locked in, empty pockets, all three locks shut.
export function createGameState() {
  return {
    screen: "cover", // cover | room | win | lose
    panel: null, // null | keypad | dial | note | clock
    secondsLeft: BELL_SECONDS,
    elapsedSeconds: 0,
    inventory: [],
    selectedItem: null,
    message: "The bell rings in ten minutes. Find a way out of the tower.",
    log: ["Locked in the clock tower at sunset."],
    hintsUsed: 0,
    // Lock 1: the keypad safe.
    keypadEntry: "",
    keypadShakeUntil: 0,
    safeOpen: false,
    // Lock 2: the cabinet that wants the brass key.
    cabinetOpen: false,
    // Lock 3: the gear dial on the round vault door.
    gearInstalled: false,
    dialOiled: false,
    dialHour: 12,
    vaultOpen: false,
    // Small one-off discoveries so repeat clicks say something new.
    searchedShelf: false,
    searchedBench: false,
    readClock: false,
    doorRattleCount: 0,
    muted: false,
    shotMode: null,
    startedAt: 0,
  };
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

// Adds an item once, selects it, and writes the discovery to the log.
export function collectItem(state, itemId, message) {
  if (!hasItem(state, itemId)) {
    state.inventory.push(itemId);
    state.selectedItem = itemId;
  }
  say(state, message);
  return state;
}

// The message strip under the room plus a short rolling clue log.
export function say(state, message) {
  state.message = message;
  if (state.log[state.log.length - 1] !== message) {
    state.log.push(message);
    if (state.log.length > 4) state.log.shift();
  }
  return state;
}

// How many of the three locks are open, for the HUD lock pips.
export function locksOpened(state) {
  let count = 0;
  if (state.safeOpen) count += 1;
  if (state.cabinetOpen) count += 1;
  if (state.vaultOpen) count += 1;
  return count;
}

// mm:ss for the bell timer, never negative.
export function formatBellTime(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

// Roman numerals for the dial and the tower clock face.
export function romanHour(hour) {
  const numerals = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  return numerals[((hour % 12) + 12) % 12];
}

// Deterministic staged states for the four screenshots (?shot=...).
// The timer is frozen in shot mode so the renders never drift.
export function stageShotState(state, shotMode) {
  state.shotMode = shotMode;
  if (shotMode === "cover") {
    state.screen = "cover";
  } else if (shotMode === "room") {
    state.screen = "room";
    state.secondsLeft = 577;
    state.inventory = ["screwdriver", "note", "candle"];
    state.selectedItem = "note";
    state.searchedShelf = true;
    state.searchedBench = true;
    state.readClock = true;
    say(state, "The tower clock stopped at 7:42. Three locks guard the round door.");
  } else if (shotMode === "keypad") {
    state.screen = "room";
    state.panel = "keypad";
    state.secondsLeft = 542;
    state.inventory = ["screwdriver", "note", "candle"];
    state.selectedItem = "note";
    state.keypadEntry = "07";
    state.readClock = true;
    say(state, "Four digits. The stopped clock is the clue in plain sight.");
  } else if (shotMode === "win") {
    state.screen = "win";
    state.secondsLeft = 214;
    state.elapsedSeconds = BELL_SECONDS - 214;
    state.inventory = ["screwdriver", "note", "candle", "brassKey", "smallGear", "oilCan"];
    state.safeOpen = true;
    state.cabinetOpen = true;
    state.gearInstalled = true;
    state.dialOiled = true;
    state.dialHour = DIAL_TARGET_HOUR;
    state.vaultOpen = true;
    say(state, "The round door swings open onto the sunset roof.");
  }
  return state;
}
