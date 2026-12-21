// main.js — input, the bell timer, and the frame loop. Clicks are routed
// to the room hotspots, the close-up panels, the HUD and the inventory;
// puzzles.js decides what each click does to the chain of locks.

import {
  ITEM_CATALOGUE,
  ROOM_HEIGHT,
  ROOM_WIDTH,
  createGameState,
  say,
  stageShotState,
} from "./state.js";
import {
  askForHint,
  clearKeypadEntry,
  examineSunsetWindow,
  examineWallClock,
  installSmallGear,
  oilTheGearDial,
  openDialPanel,
  openKeypadPanel,
  pressKeypadDigit,
  searchBookshelf,
  searchWorkbench,
  submitKeypadCode,
  tryLockedCabinet,
  tryOpenVaultDoor,
  turnGearDial,
  useInventoryItem,
} from "./puzzles.js";
import {
  AGAIN_BUTTON,
  DIAL_OPEN_RECT,
  HINT_BUTTON,
  HOTSPOTS,
  PANEL_CLOSE,
  RESTART_BUTTON,
  SOUND_BUTTON,
  START_BUTTON,
  dialButtons,
  drawGame,
  inventorySlotRect,
  keypadButtons,
} from "./render.js";
import {
  isMuted,
  playClick,
  playClockTick,
  playGearRatchet,
  playKeypadBeep,
  playKeypadReject,
  playLockOpen,
  playLockedRattle,
  playLoseToll,
  playOilSqueak,
  playPickup,
  playSearch,
  playWinFanfare,
  setMuted,
  wakeAudio,
} from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusLine = document.getElementById("status");

let state = createGameState();
let hoverHotspot = null;
let pointer = { x: -100, y: -100 };
let lastFrameAt = performance.now();
let lastWholeSecond = Math.ceil(state.secondsLeft);

// ?shot=cover|room|keypad|win stages a deterministic screenshot scene.
const shotParam = new URLSearchParams(window.location.search).get("shot");
if (shotParam) stageShotState(state, shotParam);
state.muted = isMuted();

function announceStatus() {
  if (statusLine) statusLine.textContent = state.message;
}

// Fit the 1280x800 room into whatever window it is given, letterboxed.
function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.floor(window.innerWidth * ratio);
  canvas.height = Math.floor(window.innerHeight * ratio);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function viewTransform() {
  const scale = Math.min(canvas.width / ROOM_WIDTH, canvas.height / ROOM_HEIGHT);
  return {
    scale,
    offsetX: (canvas.width - ROOM_WIDTH * scale) / 2,
    offsetY: (canvas.height - ROOM_HEIGHT * scale) / 2,
  };
}

function toRoomPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const view = viewTransform();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return {
    x: (px - view.offsetX) / view.scale,
    y: (py - view.offsetY) / view.scale,
  };
}

function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w &&
    point.y >= rect.y && point.y <= rect.y + rect.h;
}

// Turn a puzzle result word into its sound.
function playResultSound(result, digit) {
  if (result === "pickup") playPickup();
  else if (result === "lockOpen") playLockOpen();
  else if (result === "rattle") playLockedRattle();
  else if (result === "reject") playKeypadReject();
  else if (result === "beep") playKeypadBeep(digit);
  else if (result === "ratchet") playGearRatchet();
  else if (result === "oil") playOilSqueak();
  else if (result === "search") playSearch();
  else if (result === "win") playWinFanfare();
  else playClick();
}

function startRun() {
  const wasMuted = state.muted;
  state = createGameState();
  state.muted = wasMuted;
  state.screen = "room";
  say(state, "Locked in at sunset. The bell rings in ten minutes. Search the room.");
  announceStatus();
}

function restartToCover() {
  const wasMuted = state.muted;
  state = createGameState();
  state.muted = wasMuted;
  announceStatus();
}

function toggleSound() {
  state.muted = setMuted(!state.muted);
  say(state, state.muted ? "Sound off." : "Sound on.");
  if (!state.muted) playClick();
}

// --- click routing ---------------------------------------------------------

function handleCoverClick(point) {
  if (pointInRect(point, START_BUTTON)) {
    playClick();
    startRun();
  }
}

function handleEndClick(point) {
  const againRect = state.screen === "lose"
    ? { ...AGAIN_BUTTON, y: AGAIN_BUTTON.y + 40 }
    : AGAIN_BUTTON;
  if (pointInRect(point, againRect)) {
    playClick();
    startRun();
  }
}

function handleHudClick(point) {
  if (pointInRect(point, HINT_BUTTON)) {
    playResultSound(askForHint(state));
    return true;
  }
  if (pointInRect(point, SOUND_BUTTON)) {
    toggleSound();
    return true;
  }
  if (pointInRect(point, RESTART_BUTTON)) {
    playClick();
    restartToCover();
    return true;
  }
  return false;
}

function handleInventoryClick(point) {
  for (let i = 0; i < ITEM_CATALOGUE.length; i += 1) {
    if (!pointInRect(point, inventorySlotRect(i))) continue;
    const item = ITEM_CATALOGUE[i];
    if (!state.inventory.includes(item.id)) {
      say(state, "Not found yet. It is somewhere in this one room.");
      playClick();
      return true;
    }
    playResultSound(useInventoryItem(state, item.id));
    return true;
  }
  return false;
}

function handleHotspotClick(hotspotId) {
  let result = "click";
  if (hotspotId === "shelf") result = searchBookshelf(state);
  else if (hotspotId === "bench") result = searchWorkbench(state);
  else if (hotspotId === "clock") result = examineWallClock(state);
  else if (hotspotId === "window") result = examineSunsetWindow(state);
  else if (hotspotId === "safe") result = openKeypadPanel(state);
  else if (hotspotId === "cabinet") result = tryLockedCabinet(state);
  else if (hotspotId === "door") {
    result = state.vaultOpen ? tryOpenVaultDoor(state) : openDialPanel(state);
  }
  playResultSound(result);
}

function handleKeypadPanelClick(point) {
  for (const button of keypadButtons()) {
    if (!pointInRect(point, button)) continue;
    if (button.label === "CLEAR") {
      playResultSound(clearKeypadEntry(state));
    } else if (button.label === "ENTER") {
      if (state.keypadEntry.length === 4) playResultSound(submitKeypadCode(state));
      else {
        say(state, "Four digits first. The stopped clock knows them.");
        playKeypadReject();
      }
    } else {
      playResultSound(pressKeypadDigit(state, button.label), button.label);
    }
    return;
  }
}

function handleDialPanelClick(point) {
  if (pointInRect(point, DIAL_OPEN_RECT)) {
    playResultSound(tryOpenVaultDoor(state));
    return;
  }
  for (const button of dialButtons()) {
    if (!pointInRect(point, button)) continue;
    if (button.id === "dial-install") playResultSound(installSmallGear(state));
    else if (button.id === "dial-oil") playResultSound(oilTheGearDial(state));
    else if (button.id === "dial-left") playResultSound(turnGearDial(state, -1));
    else if (button.id === "dial-right") playResultSound(turnGearDial(state, 1));
    return;
  }
}

function handleRoomClick(point) {
  if (state.panel) {
    if (pointInRect(point, PANEL_CLOSE)) {
      state.panel = null;
      playClick();
      return;
    }
    if (state.panel === "keypad") handleKeypadPanelClick(point);
    else if (state.panel === "dial") handleDialPanelClick(point);
    return;
  }
  if (handleHudClick(point)) return;
  if (handleInventoryClick(point)) return;
  // Later hotspots sit on top of earlier ones (the door over the window).
  for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
    if (pointInRect(point, HOTSPOTS[i])) {
      handleHotspotClick(HOTSPOTS[i].id);
      return;
    }
  }
}

canvas.addEventListener("pointermove", (event) => {
  pointer = toRoomPoint(event);
  hoverHotspot = null;
  if (state.screen === "room" && !state.panel) {
    for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
      if (pointInRect(pointer, HOTSPOTS[i])) {
        hoverHotspot = HOTSPOTS[i];
        break;
      }
    }
  }
  canvas.style.cursor = hoverHotspot ? "pointer" : "default";
});

canvas.addEventListener("pointerdown", (event) => {
  wakeAudio();
  const point = toRoomPoint(event);
  if (state.screen === "cover") handleCoverClick(point);
  else if (state.screen === "win" || state.screen === "lose") handleEndClick(point);
  else handleRoomClick(point);
  announceStatus();
});

// --- keyboard ---------------------------------------------------------------

window.addEventListener("keydown", (event) => {
  wakeAudio();
  const key = event.key.toLowerCase();
  if (key === "m") {
    toggleSound();
    announceStatus();
    return;
  }
  if (state.screen === "cover") {
    if (key === " " || key === "enter") {
      event.preventDefault();
      startRun();
    }
    return;
  }
  if (state.screen === "win" || state.screen === "lose") {
    if (key === "r" || key === " " || key === "enter") startRun();
    return;
  }
  if (key === "r") {
    restartToCover();
    return;
  }
  if (key === "h") {
    playResultSound(askForHint(state));
    announceStatus();
    return;
  }
  if (key === "escape" && state.panel) {
    state.panel = null;
    playClick();
    return;
  }
  if (state.panel === "keypad") {
    if (/^[0-9]$/.test(key)) {
      playResultSound(pressKeypadDigit(state, key), key);
    } else if (key === "backspace") {
      state.keypadEntry = state.keypadEntry.slice(0, -1);
      playClick();
    } else if (key === "enter" && state.keypadEntry.length === 4) {
      playResultSound(submitKeypadCode(state));
    }
  } else if (state.panel === "dial") {
    if (key === "arrowleft") playResultSound(turnGearDial(state, -1));
    else if (key === "arrowright") playResultSound(turnGearDial(state, 1));
    else if (key === "enter") playResultSound(tryOpenVaultDoor(state));
  }
  announceStatus();
});

// --- the bell timer and frame loop -------------------------------------------

function tickBellTimer(deltaSeconds) {
  if (state.screen !== "room" || state.shotMode) return;
  state.secondsLeft -= deltaSeconds;
  state.elapsedSeconds += deltaSeconds;
  const whole = Math.ceil(state.secondsLeft);
  if (whole !== lastWholeSecond) {
    lastWholeSecond = whole;
    // A soft tick in the final minute, louder as the bell nears.
    if (whole <= 60 && whole > 0) playClockTick();
  }
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    state.screen = "lose";
    state.panel = null;
    say(state, "The bell has rung. The tower keeps you one more night.");
    playLoseToll();
    announceStatus();
  }
}

function frame(now) {
  const deltaSeconds = Math.min(0.1, (now - lastFrameAt) / 1000);
  lastFrameAt = now;
  tickBellTimer(deltaSeconds);
  const view = viewTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#05262c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.offsetX, view.offsetY);
  drawGame(ctx, state, hoverHotspot, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announceStatus();

// A quiet handle for the maker's own smoke test; nothing in the UI
// mentions it and it cannot change the state, only read a copy.
window.__clockmaker = {
  snapshot() {
    return JSON.parse(JSON.stringify({
      screen: state.screen,
      panel: state.panel,
      inventory: state.inventory,
      safeOpen: state.safeOpen,
      cabinetOpen: state.cabinetOpen,
      gearInstalled: state.gearInstalled,
      dialOiled: state.dialOiled,
      dialHour: state.dialHour,
      vaultOpen: state.vaultOpen,
      secondsLeft: Math.round(state.secondsLeft),
      message: state.message,
    }));
  },
};
