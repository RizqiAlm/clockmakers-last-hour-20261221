// puzzles.js — the chain of locks, in the order the room teaches it:
//   1. the stopped tower clock (7:42) is the keypad code,
//   2. the keypad safe holds the brass key for the cabinet,
//   3. the cabinet holds a small gear and an oil can,
//   4. fit the gear with the screwdriver, oil it, and turn the great
//      dial back to the stopped hour to open the round vault door.
// Each function returns a short result word the caller turns into sound.

import {
  KEYPAD_CODE,
  DIAL_TARGET_HOUR,
  collectItem,
  hasItem,
  romanHour,
  say,
} from "./state.js";

// --- Searching the room -------------------------------------------------

export function searchBookshelf(state) {
  if (!hasItem(state, "note")) {
    state.searchedShelf = true;
    collectItem(state, "note", "A torn note is tucked between clock manuals. Click NOTE to read it.");
    return "pickup";
  }
  if (!hasItem(state, "candle")) {
    collectItem(state, "candle", "A stubby candle. The sunset is bright, but it feels lucky.");
    return "pickup";
  }
  say(state, "Manuals, spare springs, and a portrait of the clockmaker glaring at you.");
  return "search";
}

export function searchWorkbench(state) {
  if (!hasItem(state, "screwdriver")) {
    state.searchedBench = true;
    collectItem(state, "screwdriver", "A screwdriver from the workbench drawer. Something will need fitting.");
    return "pickup";
  }
  say(state, "Gear blanks and brass filings. One gear-shaped gap in the tray is empty.");
  return "search";
}

export function examineWallClock(state) {
  state.readClock = true;
  state.panel = "clock";
  say(state, "The tower clock stopped at 7:42 — and nobody wound it again.");
  return "search";
}

export function examineSunsetWindow(state) {
  say(state, "Sunset over the rooftops. The bell will ring when the sun touches the spire.");
  return "search";
}

// --- Lock 1: the keypad safe -------------------------------------------

export function openKeypadPanel(state) {
  if (state.safeOpen) {
    say(state, "The safe hangs open. The brass key was its only secret.");
    return "search";
  }
  state.panel = "keypad";
  say(state, "Four brass digits. The clue is somewhere in plain sight.");
  return "click";
}

export function pressKeypadDigit(state, digit) {
  if (state.safeOpen) return "search";
  if (state.keypadEntry.length >= 4) return "reject";
  state.keypadEntry += String(digit);
  if (state.keypadEntry.length === 4) return submitKeypadCode(state);
  return "beep";
}

export function clearKeypadEntry(state) {
  state.keypadEntry = "";
  return "click";
}

export function submitKeypadCode(state) {
  if (state.keypadEntry === KEYPAD_CODE) {
    state.safeOpen = true;
    state.panel = null;
    state.keypadEntry = "";
    collectItem(state, "brassKey", "CLUNK. The safe opens: a brass key on a red ribbon. Lock 1 of 3.");
    return "lockOpen";
  }
  state.keypadEntry = "";
  state.keypadShakeUntil = performance.now() + 420;
  say(state, "Wrong code. The safe buzzes. What time did the tower stop?");
  return "reject";
}

// --- Lock 2: the cabinet that wants the brass key -----------------------

export function tryLockedCabinet(state) {
  if (state.cabinetOpen) {
    say(state, "The cabinet is empty now, except for a smell of machine oil.");
    return "search";
  }
  if (!hasItem(state, "brassKey")) {
    say(state, "A sturdy cabinet with a brass keyhole. You need its key first.");
    return "rattle";
  }
  state.cabinetOpen = true;
  collectItem(state, "smallGear", "The brass key turns. Inside: a small gear and an oil can. Lock 2 of 3.");
  if (!hasItem(state, "oilCan")) state.inventory.push("oilCan");
  return "lockOpen";
}

// --- Lock 3: the gear dial on the round vault door ----------------------

export function openDialPanel(state) {
  if (state.vaultOpen) {
    say(state, "The dial rests at VII. The way out is open.");
    return "search";
  }
  state.panel = "dial";
  if (!state.gearInstalled) {
    say(state, "The great dial is missing a gear. It cannot turn like this.");
  } else if (!state.dialOiled) {
    say(state, "The fitted gear grinds, dry as old bones. It wants oil.");
  } else {
    say(state, "Turn the dial back to the hour the tower stopped.");
  }
  return "click";
}

export function installSmallGear(state) {
  if (state.gearInstalled) {
    say(state, "The small gear is already fitted and pinned.");
    return "search";
  }
  if (!hasItem(state, "smallGear")) {
    say(state, "There is an empty axle here, exactly one small gear wide.");
    return "rattle";
  }
  if (!hasItem(state, "screwdriver")) {
    say(state, "The gear needs a screwdriver to pin it onto the axle.");
    return "rattle";
  }
  state.gearInstalled = true;
  say(state, "Gear fitted and pinned with the screwdriver. It grinds — it wants oil.");
  return "lockOpen";
}

export function oilTheGearDial(state) {
  if (!state.gearInstalled) {
    say(state, "Oil the gear after it is fitted, not before.");
    return "rattle";
  }
  if (state.dialOiled) {
    say(state, "The dial already turns smooth as butter.");
    return "search";
  }
  if (!hasItem(state, "oilCan")) {
    say(state, "Dry metal on dry metal. Find an oil can.");
    return "rattle";
  }
  state.dialOiled = true;
  say(state, "A drop of oil. Now the great dial can turn. Which hour?");
  return "oil";
}

export function turnGearDial(state, direction) {
  if (!state.gearInstalled) {
    say(state, "The dial will not move: a gear is missing.");
    return "rattle";
  }
  if (!state.dialOiled) {
    say(state, "The dial grinds and sticks. Oil it first.");
    return "rattle";
  }
  state.dialHour = ((state.dialHour + direction - 1 + 12) % 12) + 1;
  say(state, "The dial clicks to " + romanHour(state.dialHour) + ".");
  return "ratchet";
}

export function tryOpenVaultDoor(state) {
  if (state.vaultOpen) return "win";
  if (!state.gearInstalled || !state.dialOiled) {
    state.doorRattleCount += 1;
    say(state, "The round door is held by the gear dial. Finish the mechanism first.");
    return "rattle";
  }
  if (state.dialHour !== DIAL_TARGET_HOUR) {
    state.doorRattleCount += 1;
    say(
      state,
      "The dial sits at " + romanHour(state.dialHour) +
        ". The note said: turn it to the hour the tower stopped.",
    );
    return "rattle";
  }
  state.vaultOpen = true;
  state.panel = null;
  state.screen = "win";
  say(state, "VII. Bolts slide, gears sing, and the round door opens. Lock 3 of 3.");
  return "win";
}

// --- Inventory use -------------------------------------------------------

// Clicking an inventory item selects it; the note opens to be read.
export function useInventoryItem(state, itemId) {
  state.selectedItem = itemId;
  if (itemId === "note") {
    state.panel = "note";
    say(state, "The clockmaker's handwriting, hurried and slanted.");
    return "search";
  }
  if (itemId === "brassKey") {
    say(state, "A brass key on a red ribbon. It must fit the cabinet.");
    return "click";
  }
  if (itemId === "smallGear") {
    say(state, "A small gear, teeth bright. The great dial is missing one.");
    return "click";
  }
  if (itemId === "oilCan") {
    say(state, "Machine oil, still full. Dry gears fear it.");
    return "click";
  }
  if (itemId === "screwdriver") {
    say(state, "A screwdriver. Gears get pinned with tools like this.");
    return "click";
  }
  if (itemId === "candle") {
    say(state, "A candle. The sunset is doing the lighting for now.");
    return "click";
  }
  return "click";
}

// --- Hints: one honest nudge for wherever the chain currently stands ----

export function nextHint(state) {
  if (!hasItem(state, "note")) return "Hint: search the bookshelf on the left.";
  if (!hasItem(state, "screwdriver")) return "Hint: open the workbench drawer.";
  if (!state.readClock) return "Hint: look at the wall clock. When did the tower stop?";
  if (!state.safeOpen) return "Hint: the keypad wants the stopped time, hour first: 07 then the minutes.";
  if (!state.cabinetOpen) return "Hint: the brass key fits the cabinet under the safe.";
  if (!state.gearInstalled) return "Hint: fit the small gear into the great dial and pin it.";
  if (!state.dialOiled) return "Hint: oil the fitted gear before turning the dial.";
  if (state.dialHour !== DIAL_TARGET_HOUR) {
    return "Hint: turn the dial to VII, the hour the tower stopped.";
  }
  return "Hint: the dial is right. Open the round door.";
}

export function askForHint(state) {
  state.hintsUsed += 1;
  // A hint costs thirty seconds of bell time, so it stays a real choice.
  if (!state.shotMode) state.secondsLeft = Math.max(1, state.secondsLeft - 30);
  say(state, nextHint(state) + "  (-30s)");
  return "click";
}

// The torn note, shared by the note panel and the keypad clue line.
export const NOTE_LINES = [
  "If you are reading this, the",
  "tower has locked you in too.",
  "",
  "The clock stopped at 7:42.",
  "What stopped it can free you:",
  "the safe remembers the time,",
  "the key remembers the cabinet,",
  "and the great dial must turn",
  "back to the stopped hour.",
  "",
  "— E. Vane, clockmaker",
];
