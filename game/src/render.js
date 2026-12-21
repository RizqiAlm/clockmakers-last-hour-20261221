// render.js — all of the drawing: a sunset clock-tower room in deep teal,
// brass and orange. One frame holds the shelf, workbench, stopped clock,
// giant gear window, keypad safe, locked cabinet and round vault door,
// with the inventory bar and message log along the bottom. The cover,
// keypad and dial close-ups, and the win/lose screens live here too.

import { ITEM_CATALOGUE, formatBellTime, locksOpened, romanHour } from "./state.js";
import { NOTE_LINES } from "./puzzles.js";

export const PALETTE = {
  deepTeal: "#07333a",
  teal: "#0d4a52",
  tealLight: "#17707c",
  brass: "#c9973f",
  brassBright: "#f2c14e",
  brassDark: "#8a6420",
  sunset: "#ff8a3c",
  sunsetDeep: "#e85d2a",
  cream: "#fff3d6",
  ink: "#12262b",
  red: "#c73e2e",
  green: "#3fae6a",
};

// Clickable room hotspots, shared with main.js for hit testing.
export const HOTSPOTS = [
  { id: "shelf", label: "Bookshelf — search", x: 36, y: 110, w: 170, h: 430 },
  { id: "clock", label: "Wall clock — stopped at 7:42", x: 228, y: 118, w: 205, h: 250 },
  { id: "bench", label: "Workbench — search the drawer", x: 225, y: 445, w: 305, h: 160 },
  { id: "window", label: "Sunset window", x: 520, y: 150, w: 295, h: 360 },
  { id: "safe", label: "Keypad safe — Lock 1", x: 862, y: 112, w: 190, h: 205 },
  { id: "cabinet", label: "Locked cabinet — Lock 2", x: 862, y: 345, w: 190, h: 225 },
  { id: "door", label: "Round door & gear dial — Lock 3", x: 1062, y: 238, w: 200, h: 250 },
];

export const START_BUTTON = { x: 72, y: 520, w: 430, h: 78 };
export const AGAIN_BUTTON = { x: 460, y: 610, w: 360, h: 72 };
export const HINT_BUTTON = { x: 946, y: 10, w: 104, h: 44 };
export const SOUND_BUTTON = { x: 1062, y: 10, w: 104, h: 44 };
export const RESTART_BUTTON = { x: 1178, y: 10, w: 92, h: 44 };
export const PANEL_CLOSE = { x: 1006, y: 96, w: 56, h: 56 };
export const PANEL_RECT = { x: 215, y: 82, w: 850, h: 590 };

// Inventory slots along the bottom bar.
export function inventorySlotRect(index) {
  return { x: 196 + index * 126, y: 706, w: 116, h: 86 };
}

// Keypad close-up buttons: digits 1-9, then clear / 0 / enter.
export function keypadButtons() {
  const buttons = [];
  const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "CLEAR", "0", "ENTER"];
  labels.forEach((label, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    buttons.push({ id: "key-" + label, label, x: 690 + col * 112, y: 300 + row * 88, w: 100, h: 76 });
  });
  return buttons;
}

// Dial close-up buttons: fit the gear, oil it, turn either way.
// The OPEN DOOR button is separate, beside the oil readout.
export function dialButtons() {
  return [
    { id: "dial-install", label: "FIT GEAR", x: 300, y: 560, w: 190, h: 64 },
    { id: "dial-oil", label: "OIL IT", x: 510, y: 560, w: 160, h: 64 },
    { id: "dial-left", label: "◀ TURN", x: 690, y: 560, w: 150, h: 64 },
    { id: "dial-right", label: "TURN ▶", x: 855, y: 560, w: 150, h: 64 },
  ];
}

export const DIAL_OPEN_RECT = { id: "dial-open", label: "OPEN DOOR", x: 855, y: 452, w: 170, h: 64 };

// --- small drawing helpers ----------------------------------------------

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fillRounded(ctx, x, y, w, h, r, color) {
  roundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeRounded(ctx, x, y, w, h, r, color, width) {
  roundedRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function drawText(ctx, text, x, y, font, color, align = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
}

function brassPlaque(ctx, text, x, y, w) {
  fillRounded(ctx, x - w / 2, y - 19, w, 38, 9, PALETTE.brassDark);
  strokeRounded(ctx, x - w / 2, y - 19, w, 38, 9, PALETTE.brassBright, 2);
  drawText(ctx, text, x, y + 1, "800 21px Georgia, serif", PALETTE.cream, "center");
}

// A toothed brass gear; the tower's signature shape.
export function drawGear(ctx, cx, cy, radius, teeth, angle, color, hubColor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  for (let i = 0; i < teeth; i += 1) {
    ctx.save();
    ctx.rotate((i / teeth) * Math.PI * 2);
    ctx.fillRect(-radius * 0.11, -radius * 1.14, radius * 0.22, radius * 0.3);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i += 1) {
    ctx.save();
    ctx.rotate((i / 5) * Math.PI * 2 + 0.4);
    ctx.fillRect(-radius * 0.07, -radius * 0.72, radius * 0.14, radius * 0.72);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = hubColor || PALETTE.brassDark;
  ctx.fill();
  ctx.restore();
}

// A chunky padlock; green and open-shackled once its lock is beaten.
export function drawPadlock(ctx, cx, cy, size, isOpen) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = isOpen ? PALETTE.green : PALETTE.cream;
  ctx.lineWidth = size * 0.16;
  ctx.beginPath();
  if (isOpen) {
    ctx.arc(size * 0.28, -size * 0.28, size * 0.34, Math.PI * 0.9, Math.PI * 2.05);
  } else {
    ctx.arc(0, -size * 0.18, size * 0.34, Math.PI, Math.PI * 2);
  }
  ctx.stroke();
  fillRounded(ctx, -size * 0.52, -size * 0.2, size * 1.04, size * 0.92, size * 0.16,
    isOpen ? PALETTE.green : PALETTE.red);
  ctx.beginPath();
  ctx.arc(0, size * 0.16, size * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.fillRect(-size * 0.06, size * 0.16, size * 0.12, size * 0.3);
  ctx.restore();
}

// Sunset disc with rooftops and a spire, seen through round glass.
function drawSunsetDisc(ctx, cx, cy, radius, time) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  const sky = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
  sky.addColorStop(0, "#ffd166");
  sky.addColorStop(0.55, PALETTE.sunset);
  sky.addColorStop(1, PALETTE.sunsetDeep);
  ctx.fillStyle = sky;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.beginPath();
  ctx.arc(cx, cy + radius * 0.28, radius * 0.42, 0, Math.PI * 2);
  ctx.fillStyle = "#fff0b3";
  ctx.fill();
  // Rooftop silhouettes along the bottom of the disc.
  ctx.fillStyle = "#5b2a3a";
  const base = cy + radius;
  const roofs = [[-1, 0.34], [-0.62, 0.5], [-0.28, 0.38], [0.05, 0.56], [0.42, 0.4], [0.72, 0.52]];
  roofs.forEach(([offset, height]) => {
    const x = cx + offset * radius;
    const w = radius * 0.42;
    const top = base - height * radius;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, top + radius * 0.12);
    ctx.lineTo(x + w / 2, top);
    ctx.lineTo(x + w, top + radius * 0.12);
    ctx.lineTo(x + w, base);
    ctx.closePath();
    ctx.fill();
  });
  // The bell spire the sun is sinking toward.
  ctx.beginPath();
  ctx.moveTo(cx + radius * 0.18, base);
  ctx.lineTo(cx + radius * 0.3, cy - radius * 0.08);
  ctx.lineTo(cx + radius * 0.42, base);
  ctx.closePath();
  ctx.fill();
  // Two slow birds.
  ctx.strokeStyle = "rgba(70,30,40,0.85)";
  ctx.lineWidth = Math.max(2, radius * 0.018);
  [[-0.45, -0.42], [-0.15, -0.58]].forEach(([ox, oy], i) => {
    const bx = cx + ox * radius + Math.sin(time / 900 + i * 2) * radius * 0.05;
    const by = cy + oy * radius;
    const wing = radius * 0.09;
    ctx.beginPath();
    ctx.moveTo(bx - wing, by);
    ctx.quadraticCurveTo(bx - wing / 2, by - wing * 0.6, bx, by);
    ctx.quadraticCurveTo(bx + wing / 2, by - wing * 0.6, bx + wing, by);
    ctx.stroke();
  });
  ctx.restore();
}

// --- item icons for the inventory bar ------------------------------------

export function drawItemIcon(ctx, itemId, cx, cy, scale, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (itemId === "screwdriver") {
    ctx.rotate(-0.7);
    fillRounded(ctx, -9, -34, 18, 38, 8, PALETTE.red);
    ctx.fillStyle = "#d7dee2";
    ctx.fillRect(-4, 2, 8, 34);
    ctx.beginPath();
    ctx.moveTo(-4, 36); ctx.lineTo(4, 36); ctx.lineTo(0, 46); ctx.closePath();
    ctx.fill();
  } else if (itemId === "note") {
    ctx.rotate(-0.08);
    fillRounded(ctx, -24, -32, 48, 64, 4, PALETTE.cream);
    ctx.strokeStyle = "#9a7b4f";
    ctx.lineWidth = 3;
    [-16, -4, 8, 20].forEach((y) => {
      ctx.beginPath(); ctx.moveTo(-16, y); ctx.lineTo(16, y); ctx.stroke();
    });
    drawText(ctx, "7:42", 0, -24, "800 15px Georgia, serif", PALETTE.red, "center");
  } else if (itemId === "candle") {
    fillRounded(ctx, -13, -6, 26, 42, 5, PALETTE.cream);
    const flicker = Math.sin(time / 120) * 3;
    ctx.beginPath();
    ctx.ellipse(flicker * 0.4, -22, 8, 15 + flicker, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.sunset;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -18, 4, 8, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe9a3";
    ctx.fill();
  } else if (itemId === "brassKey") {
    ctx.rotate(0.5);
    ctx.strokeStyle = PALETTE.brassBright;
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, -22, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 36); ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(16, 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(19, 36); ctx.stroke();
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-12, -34); ctx.quadraticCurveTo(0, -46, 14, -32); ctx.stroke();
  } else if (itemId === "smallGear") {
    drawGear(ctx, 0, 0, 30, 8, time / 4000, PALETTE.brassBright, PALETTE.brassDark);
  } else if (itemId === "oilCan") {
    fillRounded(ctx, -20, -8, 40, 44, 8, PALETTE.tealLight);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.moveTo(-6, -8); ctx.lineTo(20, -40); ctx.lineTo(27, -34); ctx.lineTo(8, -8);
    ctx.closePath(); ctx.fill();
    drawText(ctx, "OIL", 0, 14, "800 15px Georgia, serif", PALETTE.cream, "center");
  }
  ctx.restore();
}

// --- the room, piece by piece --------------------------------------------

function drawRoomShell(ctx, time) {
  const wall = ctx.createLinearGradient(0, 60, 0, 650);
  wall.addColorStop(0, PALETTE.teal);
  wall.addColorStop(1, PALETTE.deepTeal);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 60, 1280, 590);
  // Stone courses and a great arch, so the tower feels round.
  ctx.strokeStyle = "rgba(255,243,214,0.07)";
  ctx.lineWidth = 3;
  for (let y = 150; y < 650; y += 82) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(242,193,78,0.28)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(640, 660, 620, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  // Wooden floor.
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(0, 600, 1280, 52);
  ctx.fillStyle = "#7d512c";
  for (let x = 0; x < 1280; x += 128) ctx.fillRect(x, 600, 62, 52);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(0, 600, 1280, 6);
  // Warm pool of sunset light on the floor.
  const glow = ctx.createRadialGradient(665, 615, 40, 665, 615, 380);
  glow.addColorStop(0, "rgba(255,150,60,0.4)");
  glow.addColorStop(1, "rgba(255,150,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(240, 560, 860, 95);
  void time;
}

function drawBookshelf(ctx, state) {
  fillRounded(ctx, 36, 110, 170, 430, 10, "#4a2f1a");
  strokeRounded(ctx, 36, 110, 170, 430, 10, PALETTE.brass, 4);
  const bookColors = ["#c73e2e", "#17707c", "#f2c14e", "#5b4a8a", "#3fae6a", "#e85d2a"];
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const shelfY = 150 + shelf * 132;
    for (let i = 0; i < 6; i += 1) {
      const bookH = 78 + ((i * 13 + shelf * 7) % 22);
      ctx.fillStyle = bookColors[(i + shelf * 2) % bookColors.length];
      ctx.fillRect(54 + i * 24, shelfY + 96 - bookH, 19, bookH);
      ctx.fillStyle = "rgba(255,243,214,0.75)";
      ctx.fillRect(54 + i * 24, shelfY + 96 - bookH + 10, 19, 4);
    }
    ctx.fillStyle = "#6e4525";
    ctx.fillRect(46, shelfY + 96, 150, 12);
  }
  if (!state.inventory.includes("note")) {
    // The torn note peeks out, cream against the books.
    ctx.save();
    ctx.translate(150, 205);
    ctx.rotate(0.18);
    fillRounded(ctx, -17, -26, 34, 52, 3, PALETTE.cream);
    drawText(ctx, "?", 0, 0, "800 26px Georgia, serif", PALETTE.red, "center");
    ctx.restore();
  }
  if (!state.inventory.includes("candle")) {
    drawItemIcon(ctx, "candle", 160, 500, 0.85, performance.now());
  }
  brassPlaque(ctx, "BOOKSHELF", 121, 568, 150);
}

function drawWallClock(ctx, state, time) {
  const cx = 330;
  const cy = 228;
  drawGear(ctx, cx, cy, 112, 12, time / 30000, PALETTE.brassDark, PALETTE.brass);
  ctx.beginPath();
  ctx.arc(cx, cy, 96, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = PALETTE.brass;
  ctx.stroke();
  for (let hour = 1; hour <= 12; hour += 1) {
    const angle = (hour / 12) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * 76;
    const y = cy + Math.sin(angle) * 76;
    drawText(ctx, romanHour(hour), x, y, "800 19px Georgia, serif", PALETTE.ink, "center");
  }
  // Hands frozen at 7:42 — the clue in plain sight.
  const minuteAngle = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineCap = "round";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * 52, cy + Math.sin(hourAngle) * 52);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minuteAngle) * 78, cy + Math.sin(minuteAngle) * 78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.red;
  ctx.fill();
  brassPlaque(ctx, state.readClock ? "STOPPED AT 7:42" : "THE TOWER CLOCK", cx, 356, 230);
}

function drawWorkbench(ctx, state) {
  fillRounded(ctx, 225, 470, 305, 28, 6, "#8a5a30");
  fillRounded(ctx, 240, 498, 275, 104, 8, "#5d3a1e");
  strokeRounded(ctx, 240, 498, 275, 104, 8, PALETTE.brassDark, 3);
  // Drawer, ajar until the screwdriver is taken.
  const drawerOut = state.inventory.includes("screwdriver") ? 0 : 26;
  fillRounded(ctx, 262, 518, 150, 62, 6, "#7d512c");
  strokeRounded(ctx, 262, 518, 150, 62, 6, PALETTE.brass, 3);
  ctx.beginPath();
  ctx.arc(337, 549, 11, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fill();
  if (drawerOut > 0) {
    drawItemIcon(ctx, "screwdriver", 452, 532, 0.8, performance.now());
  }
  // Gear blanks and a lamp on the bench top.
  drawGear(ctx, 292, 440, 30, 9, 0.4, PALETTE.brass, PALETTE.brassDark);
  drawGear(ctx, 352, 448, 21, 8, 1.1, PALETTE.brassBright, PALETTE.brassDark);
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(486, 470); ctx.lineTo(470, 402); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(438, 402); ctx.lineTo(502, 402); ctx.lineTo(486, 368); ctx.lineTo(454, 368);
  ctx.closePath();
  ctx.fillStyle = PALETTE.tealLight;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(470, 404, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9a3";
  ctx.fill();
  brassPlaque(ctx, "WORKBENCH", 377, 628, 170);
}

function drawGearWindow(ctx, time) {
  const cx = 667;
  const cy = 330;
  drawGear(ctx, cx, cy, 196, 16, time / 60000, PALETTE.brass, PALETTE.brassDark);
  drawSunsetDisc(ctx, cx, cy, 152, time);
  ctx.beginPath();
  ctx.arc(cx, cy, 152, 0, Math.PI * 2);
  ctx.lineWidth = 12;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.stroke();
  // Giant clock hands silhouetted across the sunset, also at 7:42.
  const minuteAngle = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "rgba(18,38,43,0.92)";
  ctx.lineCap = "round";
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * 96, cy + Math.sin(hourAngle) * 96);
  ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minuteAngle) * 138, cy + Math.sin(minuteAngle) * 138);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fill();
}

function drawKeypadSafe(ctx, state) {
  fillRounded(ctx, 862, 112, 190, 205, 16, "#274b54");
  strokeRounded(ctx, 862, 112, 190, 205, 16, PALETTE.brass, 5);
  fillRounded(ctx, 880, 132, 154, 122, 12, "#17363f");
  if (state.safeOpen) {
    ctx.save();
    ctx.translate(880, 132);
    ctx.transform(0.32, 0.06, 0, 1, 0, 0);
    fillRounded(ctx, 0, 0, 154, 122, 12, "#3d6b76");
    strokeRounded(ctx, 0, 0, 154, 122, 12, PALETTE.brassBright, 4);
    ctx.restore();
    drawText(ctx, "OPEN", 985, 180, "800 30px Georgia, serif", PALETTE.green, "center");
    drawItemIcon(ctx, "brassKey", 985, 228, 0.7, performance.now());
  } else {
    // Mini keypad: three by four brass buttons and a dark display.
    fillRounded(ctx, 902, 144, 110, 30, 6, "#0a2229");
    drawText(ctx, "• • • •", 957, 160, "800 22px Georgia, serif", PALETTE.brassBright, "center");
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const bx = 906 + col * 40;
        const by = 186 + row * 24;
        fillRounded(ctx, bx, by, 32, 18, 5, PALETTE.brass);
        drawText(ctx, String(row * 3 + col + 1), bx + 16, by + 10,
          "800 14px Georgia, serif", PALETTE.ink, "center");
      }
    }
  }
  drawPadlock(ctx, 886, 140, 34, state.safeOpen);
  brassPlaque(ctx, "SAFE · LOCK 1", 945, 292, 205);
}

function drawLockedCabinet(ctx, state) {
  fillRounded(ctx, 862, 345, 190, 225, 14, "#4a2f1a");
  strokeRounded(ctx, 862, 345, 190, 225, 14, PALETTE.brass, 5);
  if (state.cabinetOpen) {
    fillRounded(ctx, 880, 363, 154, 170, 10, "#2a1a0e");
    drawItemIcon(ctx, "smallGear", 925, 440, 0.95, performance.now());
    drawItemIcon(ctx, "oilCan", 990, 442, 0.95, performance.now());
    drawText(ctx, "OPEN", 957, 386, "800 26px Georgia, serif", PALETTE.green, "center");
    ctx.save();
    ctx.translate(880, 363);
    ctx.transform(0.3, 0.05, 0, 1, 0, 0);
    fillRounded(ctx, 0, 0, 154, 170, 10, "#6e4525");
    strokeRounded(ctx, 0, 0, 154, 170, 10, PALETTE.brassBright, 4);
    ctx.restore();
  } else {
    ctx.strokeStyle = "rgba(242,193,78,0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(957, 360); ctx.lineTo(957, 540); ctx.stroke();
    strokeRounded(ctx, 880, 365, 64, 150, 8, "rgba(242,193,78,0.45)", 3);
    strokeRounded(ctx, 970, 365, 64, 150, 8, "rgba(242,193,78,0.45)", 3);
    // Brass keyhole plate in the middle.
    ctx.beginPath();
    ctx.arc(957, 448, 27, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brass;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(957, 440, 9, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.fill();
    ctx.fillRect(952, 440, 10, 22);
  }
  drawPadlock(ctx, 886, 373, 34, state.cabinetOpen);
  brassPlaque(ctx, "CABINET · LOCK 2", 957, 596, 230);
}

function drawVaultDoor(ctx, state, time) {
  const cx = 1162;
  const cy = 363;
  drawGear(ctx, cx, cy, 126, 14, -time / 80000, PALETTE.brassDark, PALETTE.brass);
  ctx.beginPath();
  ctx.arc(cx, cy, 104, 0, Math.PI * 2);
  const doorGrad = ctx.createRadialGradient(cx - 30, cy - 40, 20, cx, cy, 110);
  doorGrad.addColorStop(0, "#1d6a76");
  doorGrad.addColorStop(1, "#0a3d47");
  ctx.fillStyle = doorGrad;
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(242,193,78,0.65)";
  ctx.stroke();
  // Rivets around the rim.
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * 93, cy + Math.sin(angle) * 93, 6, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.fill();
  }
  if (state.vaultOpen) {
    drawSunsetDisc(ctx, cx, cy, 80, time);
    drawText(ctx, "OPEN", cx, cy, "800 34px Georgia, serif", PALETTE.cream, "center");
  } else {
    // The great dial in the middle of the door.
    drawGear(ctx, cx, cy, 52, 10, (state.dialHour / 12) * Math.PI * 2,
      state.gearInstalled ? PALETTE.brassBright : "#7a6a4a", PALETTE.brassDark);
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.cream;
    ctx.fill();
    drawText(ctx, romanHour(state.dialHour), cx, cy + 1,
      "800 30px Georgia, serif", PALETTE.ink, "center");
    // Pointer at the top of the dial.
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 74);
    ctx.lineTo(cx + 13, cy - 74);
    ctx.lineTo(cx, cy - 54);
    ctx.closePath();
    ctx.fillStyle = PALETTE.red;
    ctx.fill();
    if (!state.gearInstalled) {
      drawText(ctx, "GEAR MISSING", cx, cy + 76, "800 19px Georgia, serif", "#ffb199", "center");
    }
  }
  drawPadlock(ctx, 1246, 262, 34, state.vaultOpen);
  brassPlaque(ctx, "DOOR · LOCK 3", 1162, 522, 215);
}

// --- HUD, message strip, inventory ---------------------------------------

function drawHud(ctx, state) {
  ctx.fillStyle = "#05262c";
  ctx.fillRect(0, 0, 1280, 62);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 62, 1280, 4);
  drawText(ctx, "THE CLOCKMAKER'S LAST HOUR", 24, 32,
    "800 25px Georgia, serif", PALETTE.cream);
  const urgent = state.secondsLeft <= 60 && state.screen === "room";
  fillRounded(ctx, 500, 7, 238, 48, 12, urgent ? PALETTE.red : "#0d4a52");
  strokeRounded(ctx, 500, 7, 238, 48, 12, PALETTE.brassBright, 3);
  drawText(ctx, "🔔 BELL " + formatBellTime(state.secondsLeft), 619, 32,
    "800 30px Georgia, serif", PALETTE.cream, "center");
  drawText(ctx, "LOCKS " + locksOpened(state) + "/3", 830, 32,
    "800 24px Georgia, serif", PALETTE.brassBright, "center");
  const buttons = [
    [HINT_BUTTON, "HINT"],
    [SOUND_BUTTON, state.muted ? "SOUND OFF" : "SOUND ON"],
    [RESTART_BUTTON, "RESTART"],
  ];
  buttons.forEach(([rect, label]) => {
    fillRounded(ctx, rect.x, rect.y, rect.w, rect.h, 10, PALETTE.teal);
    strokeRounded(ctx, rect.x, rect.y, rect.w, rect.h, 10, PALETTE.brass, 2);
    drawText(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1,
      "800 18px Georgia, serif", PALETTE.cream, "center");
  });
}

function drawMessageStrip(ctx, state) {
  ctx.fillStyle = "#05262c";
  ctx.fillRect(0, 652, 1280, 50);
  drawText(ctx, state.message, 640, 678, "700 25px Georgia, serif", PALETTE.cream, "center");
}

function drawInventoryBar(ctx, state, time) {
  ctx.fillStyle = "#07333a";
  ctx.fillRect(0, 702, 1280, 98);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 702, 1280, 4);
  drawText(ctx, "FOUND", 96, 738, "800 26px Georgia, serif", PALETTE.brassBright, "center");
  drawText(ctx, state.inventory.length + " / " + ITEM_CATALOGUE.length, 96, 770,
    "700 22px Georgia, serif", PALETTE.cream, "center");
  ITEM_CATALOGUE.forEach((item, index) => {
    const rect = inventorySlotRect(index);
    const owned = state.inventory.includes(item.id);
    const selected = state.selectedItem === item.id && owned;
    fillRounded(ctx, rect.x, rect.y, rect.w, rect.h, 12,
      selected ? "#7a5410" : owned ? "#0d4a52" : "rgba(255,243,214,0.06)");
    strokeRounded(ctx, rect.x, rect.y, rect.w, rect.h, 12,
      selected ? PALETTE.brassBright : owned ? PALETTE.brass : "rgba(255,243,214,0.25)",
      selected ? 4 : 2);
    if (owned) {
      drawItemIcon(ctx, item.id, rect.x + rect.w / 2, rect.y + 31, 0.7, time);
      drawText(ctx, item.short, rect.x + rect.w / 2, rect.y + 68,
        "800 18px Georgia, serif", PALETTE.cream, "center");
    } else {
      drawText(ctx, "?", rect.x + rect.w / 2, rect.y + 34,
        "800 34px Georgia, serif", "rgba(255,243,214,0.3)", "center");
      drawText(ctx, "NOT FOUND", rect.x + rect.w / 2, rect.y + 72,
        "700 14px Georgia, serif", "rgba(255,243,214,0.35)", "center");
    }
  });
}

function drawHoverTag(ctx, hover) {
  if (!hover) return;
  strokeRounded(ctx, hover.x - 4, hover.y - 4, hover.w + 8, hover.h + 8, 14,
    PALETTE.brassBright, 4);
  ctx.font = "800 23px Georgia, serif";
  const labelW = ctx.measureText(hover.label).width + 36;
  const labelX = Math.max(8, Math.min(1280 - labelW - 8, hover.x + hover.w / 2 - labelW / 2));
  const labelY = Math.max(70, hover.y - 46);
  fillRounded(ctx, labelX, labelY, labelW, 40, 10, PALETTE.cream);
  drawText(ctx, hover.label, labelX + labelW / 2, labelY + 21,
    "800 23px Georgia, serif", PALETTE.ink, "center");
}

export function drawRoom(ctx, state, hover, time) {
  drawRoomShell(ctx, time);
  drawGearWindow(ctx, time);
  drawBookshelf(ctx, state);
  drawWallClock(ctx, state, time);
  drawWorkbench(ctx, state);
  drawKeypadSafe(ctx, state);
  drawLockedCabinet(ctx, state);
  drawVaultDoor(ctx, state, time);
  drawHoverTag(ctx, hover);
  drawHud(ctx, state);
  drawMessageStrip(ctx, state);
  drawInventoryBar(ctx, state, time);
}

// --- close-up panels ------------------------------------------------------

function drawPanelShell(ctx, title) {
  ctx.fillStyle = "rgba(3,20,24,0.72)";
  ctx.fillRect(0, 0, 1280, 800);
  fillRounded(ctx, PANEL_RECT.x, PANEL_RECT.y, PANEL_RECT.w, PANEL_RECT.h, 24, "#0b414b");
  strokeRounded(ctx, PANEL_RECT.x, PANEL_RECT.y, PANEL_RECT.w, PANEL_RECT.h, 24,
    PALETTE.brassBright, 5);
  drawText(ctx, title, 640, 132, "800 42px Georgia, serif", PALETTE.cream, "center");
  fillRounded(ctx, PANEL_CLOSE.x, PANEL_CLOSE.y, PANEL_CLOSE.w, PANEL_CLOSE.h, 14, PALETTE.red);
  drawText(ctx, "✕", PANEL_CLOSE.x + 28, PANEL_CLOSE.y + 30,
    "800 32px Georgia, serif", PALETTE.cream, "center");
}

export function drawKeypadPanel(ctx, state, time) {
  drawPanelShell(ctx, "KEYPAD SAFE — LOCK 1");
  // The clue card on the left of the panel.
  fillRounded(ctx, 270, 200, 360, 400, 16, PALETTE.cream);
  ctx.save();
  ctx.translate(450, 400);
  ctx.rotate(-0.015);
  drawText(ctx, "CLUE IN PLAIN SIGHT", 0, -150, "800 27px Georgia, serif", PALETTE.red, "center");
  drawText(ctx, "The tower clock", 0, -96, "700 31px Georgia, serif", PALETTE.ink, "center");
  drawText(ctx, "stopped at", 0, -56, "700 31px Georgia, serif", PALETTE.ink, "center");
  drawText(ctx, "7:42", 0, 26, "800 92px Georgia, serif", PALETTE.ink, "center");
  drawText(ctx, "Hour first, then minutes.", 0, 104, "700 27px Georgia, serif", PALETTE.ink, "center");
  drawText(ctx, "Four brass digits.", 0, 142, "700 27px Georgia, serif", PALETTE.ink, "center");
  ctx.restore();
  // Display with the digits typed so far.
  let shakeX = 0;
  if (performance.now() < state.keypadShakeUntil) {
    shakeX = Math.sin(performance.now() / 28) * 9;
  }
  fillRounded(ctx, 690 + shakeX, 196, 332, 78, 14, "#05262c");
  strokeRounded(ctx, 690 + shakeX, 196, 332, 78, 14, PALETTE.brassBright, 4);
  const shown = (state.keypadEntry + "····").slice(0, 4).split("").join("  ");
  drawText(ctx, shown, 856 + shakeX, 237, "800 52px Georgia, serif",
    PALETTE.brassBright, "center");
  keypadButtons().forEach((button) => {
    const isEnter = button.label === "ENTER";
    const isClear = button.label === "CLEAR";
    fillRounded(ctx, button.x, button.y, button.w, button.h, 14,
      isEnter ? PALETTE.green : isClear ? PALETTE.red : PALETTE.brass);
    strokeRounded(ctx, button.x, button.y, button.w, button.h, 14, PALETTE.cream, 2);
    drawText(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 2,
      "800 " + (button.label.length > 1 ? 24 : 40) + "px Georgia, serif",
      isEnter || isClear ? PALETTE.cream : PALETTE.ink, "center");
  });
  void time;
}

export function drawDialPanel(ctx, state, time) {
  drawPanelShell(ctx, "GREAT GEAR DIAL — LOCK 3");
  const cx = 640;
  const cy = 392;
  drawGear(ctx, cx, cy, 168, 14, (state.dialHour / 12) * Math.PI * 2 + time / 90000,
    state.gearInstalled ? PALETTE.brass : "#7a6a4a", PALETTE.brassDark);
  ctx.beginPath();
  ctx.arc(cx, cy, 128, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.stroke();
  for (let hour = 1; hour <= 12; hour += 1) {
    const angle = (hour / 12) * Math.PI * 2 - Math.PI / 2;
    const isTarget = hour === 7;
    drawText(ctx, romanHour(hour),
      cx + Math.cos(angle) * 96, cy + Math.sin(angle) * 96,
      "800 30px Georgia, serif", isTarget ? PALETTE.red : PALETTE.ink, "center");
  }
  // Pointer showing where the dial currently points.
  const pointerAngle = (state.dialHour / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = PALETTE.red;
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(pointerAngle) * 82, cy + Math.sin(pointerAngle) * 82);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  drawText(ctx, romanHour(state.dialHour), cx, cy + 1,
    "800 28px Georgia, serif", PALETTE.ink, "center");
  // Status line: what the mechanism still needs.
  let status = "Turn the dial to VII — the stopped hour.";
  if (!state.gearInstalled) status = "A gear is missing from the dial.";
  else if (!state.dialOiled) status = "Gear fitted, but dry. Oil it, then turn.";
  else if (state.dialHour === 7) status = "VII. The bolts are ready to slide.";
  drawText(ctx, status, 640, 205, "800 30px Georgia, serif", PALETTE.brassBright, "center");
  // Side readouts of what you carry for this lock.
  drawItemIcon(ctx, "smallGear", 340, 330, 1.1, time);
  drawText(ctx, state.gearInstalled ? "GEAR FITTED ✓" : "GEAR: " + (state.inventory.includes("smallGear") ? "IN HAND" : "MISSING"),
    340, 405, "800 23px Georgia, serif",
    state.gearInstalled ? PALETTE.green : PALETTE.cream, "center");
  drawItemIcon(ctx, "oilCan", 940, 330, 1.1, time);
  drawText(ctx, state.dialOiled ? "OILED ✓" : "OIL: " + (state.inventory.includes("oilCan") ? "IN HAND" : "MISSING"),
    940, 405, "800 23px Georgia, serif",
    state.dialOiled ? PALETTE.green : PALETTE.cream, "center");
  dialButtons().forEach((button) => {
    fillRounded(ctx, button.x, button.y, button.w, button.h, 14, PALETTE.brass);
    strokeRounded(ctx, button.x, button.y, button.w, button.h, 14, PALETTE.cream, 2);
    drawText(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 2,
      "800 26px Georgia, serif", PALETTE.ink, "center");
  });
}

export function drawDialOpenButton(ctx, state) {
  const rect = DIAL_OPEN_RECT;
  const ready = state.gearInstalled && state.dialOiled && state.dialHour === 7;
  fillRounded(ctx, rect.x, rect.y, rect.w, rect.h, 14, ready ? PALETTE.green : "#31565e");
  strokeRounded(ctx, rect.x, rect.y, rect.w, rect.h, 14, PALETTE.cream, 2);
  drawText(ctx, "OPEN DOOR", rect.x + rect.w / 2, rect.y + rect.h / 2 + 2,
    "800 25px Georgia, serif", PALETTE.cream, "center");
}

export function drawNotePanel(ctx) {
  drawPanelShell(ctx, "THE TORN NOTE");
  ctx.save();
  ctx.translate(640, 405);
  ctx.rotate(-0.02);
  fillRounded(ctx, -300, -215, 600, 440, 10, PALETTE.cream);
  NOTE_LINES.forEach((line, i) => {
    drawText(ctx, line, 0, -168 + i * 37, "700 30px Georgia, serif",
      line.includes("7:42") ? PALETTE.red : PALETTE.ink, "center");
  });
  ctx.restore();
}

export function drawClockPanel(ctx, time) {
  drawPanelShell(ctx, "THE STOPPED TOWER CLOCK");
  const cx = 640;
  const cy = 400;
  drawGear(ctx, cx, cy, 205, 14, time / 40000, PALETTE.brassDark, PALETTE.brass);
  ctx.beginPath();
  ctx.arc(cx, cy, 178, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.cream;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = PALETTE.brass;
  ctx.stroke();
  for (let hour = 1; hour <= 12; hour += 1) {
    const angle = (hour / 12) * Math.PI * 2 - Math.PI / 2;
    drawText(ctx, romanHour(hour),
      cx + Math.cos(angle) * 142, cy + Math.sin(angle) * 142,
      "800 34px Georgia, serif", hour === 7 ? PALETTE.red : PALETTE.ink, "center");
  }
  const minuteAngle = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineCap = "round";
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourAngle) * 96, cy + Math.sin(hourAngle) * 96); ctx.stroke();
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minuteAngle) * 144, cy + Math.sin(minuteAngle) * 144); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.red; ctx.fill();
  brassPlaque(ctx, "STOPPED AT 7:42", 640, 632, 300);
}

// --- cover, win and lose screens ------------------------------------------

export function drawCoverScreen(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, "#0d4a52");
  sky.addColorStop(0.62, "#7a3b4a");
  sky.addColorStop(1, PALETTE.sunsetDeep);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // The giant gear window is the cover's one big moment.
  drawGear(ctx, 952, 392, 282, 16, time / 70000, PALETTE.brass, PALETTE.brassDark);
  drawSunsetDisc(ctx, 952, 392, 218, time);
  ctx.beginPath();
  ctx.arc(952, 392, 218, 0, Math.PI * 2);
  ctx.lineWidth = 16;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.stroke();
  const minuteAngle = (42 / 60) * Math.PI * 2 - Math.PI / 2;
  const hourAngle = ((7 + 42 / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = "rgba(18,38,43,0.95)";
  ctx.lineCap = "round";
  ctx.lineWidth = 30;
  ctx.beginPath(); ctx.moveTo(952, 392);
  ctx.lineTo(952 + Math.cos(hourAngle) * 140, 392 + Math.sin(hourAngle) * 140); ctx.stroke();
  ctx.lineWidth = 19;
  ctx.beginPath(); ctx.moveTo(952, 392);
  ctx.lineTo(952 + Math.cos(minuteAngle) * 196, 392 + Math.sin(minuteAngle) * 196); ctx.stroke();
  ctx.beginPath(); ctx.arc(952, 392, 25, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.ink; ctx.fill();
  // Rooftop silhouette along the bottom.
  ctx.fillStyle = "#12333b";
  ctx.beginPath();
  ctx.moveTo(0, 800);
  ctx.lineTo(0, 716); ctx.lineTo(150, 716); ctx.lineTo(225, 668); ctx.lineTo(320, 716);
  ctx.lineTo(520, 716); ctx.lineTo(600, 676); ctx.lineTo(700, 716);
  ctx.lineTo(1280, 716); ctx.lineTo(1280, 800);
  ctx.closePath();
  ctx.fill();
  // Title block, left, huge enough to read at thumbnail size.
  drawText(ctx, "ESCAPE THE TOWER BEFORE THE BELL", 74, 108,
    "800 27px Georgia, serif", PALETTE.brassBright);
  drawText(ctx, "THE CLOCKMAKER'S", 70, 196, "800 62px Georgia, serif", PALETTE.cream);
  drawText(ctx, "LAST HOUR", 70, 282, "800 92px Georgia, serif", PALETTE.cream);
  ctx.fillStyle = PALETTE.brassBright;
  ctx.fillRect(74, 336, 430, 7);
  drawText(ctx, "One room. Three locks. A clock", 74, 392,
    "700 32px Georgia, serif", PALETTE.cream);
  drawText(ctx, "stopped at 7:42 — and a sunset", 74, 434,
    "700 32px Georgia, serif", PALETTE.cream);
  drawText(ctx, "that will not wait for you.", 74, 476,
    "700 32px Georgia, serif", PALETTE.cream);
  // Start button.
  const pulse = 1 + Math.sin(time / 420) * 0.012;
  ctx.save();
  ctx.translate(START_BUTTON.x + START_BUTTON.w / 2, START_BUTTON.y + START_BUTTON.h / 2);
  ctx.scale(pulse, pulse);
  fillRounded(ctx, -START_BUTTON.w / 2, -START_BUTTON.h / 2, START_BUTTON.w, START_BUTTON.h,
    18, PALETTE.sunsetDeep);
  strokeRounded(ctx, -START_BUTTON.w / 2, -START_BUTTON.h / 2, START_BUTTON.w, START_BUTTON.h,
    18, PALETTE.cream, 4);
  drawText(ctx, "▶  ENTER THE TOWER", 0, 2, "800 33px Georgia, serif", PALETTE.cream, "center");
  ctx.restore();
  drawText(ctx, "Click to search · H hint · M sound · R restart", 74, 648,
    "700 24px Georgia, serif", "rgba(255,243,214,0.9)");
  void state;
}

export function drawWinScreen(ctx, state, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, "#17707c");
  sky.addColorStop(0.6, PALETTE.sunset);
  sky.addColorStop(1, PALETTE.sunsetDeep);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 800);
  // The round door, swung wide onto the sunset roof.
  drawGear(ctx, 640, 360, 252, 16, time / 80000, PALETTE.brass, PALETTE.brassDark);
  drawSunsetDisc(ctx, 640, 360, 196, time);
  ctx.beginPath();
  ctx.arc(640, 360, 196, 0, Math.PI * 2);
  ctx.lineWidth = 14;
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.stroke();
  ctx.save();
  ctx.translate(452, 360);
  ctx.transform(0.34, 0.1, 0, 1, 0, 0);
  ctx.beginPath();
  ctx.arc(0, 0, 196, 0, Math.PI * 2);
  ctx.fillStyle = "#0d4a52";
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = PALETTE.brassBright;
  ctx.stroke();
  drawGear(ctx, 0, 0, 92, 12, 0.6, PALETTE.brass, PALETTE.brassDark);
  ctx.restore();
  drawText(ctx, "YOU ESCAPED THE TOWER!", 640, 96,
    "800 64px Georgia, serif", PALETTE.cream, "center");
  drawText(ctx,
    "Out with " + formatBellTime(state.secondsLeft) + " to spare · " +
      state.hintsUsed + (state.hintsUsed === 1 ? " hint" : " hints") + " used",
    640, 580, "800 32px Georgia, serif", PALETTE.cream, "center");
  fillRounded(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 18,
    PALETTE.deepTeal);
  strokeRounded(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 18,
    PALETTE.cream, 4);
  drawText(ctx, "↻  PLAY AGAIN", 640, AGAIN_BUTTON.y + AGAIN_BUTTON.h / 2 + 2,
    "800 32px Georgia, serif", PALETTE.cream, "center");
}

export function drawLoseScreen(ctx, state, time) {
  ctx.fillStyle = "#05262c";
  ctx.fillRect(0, 0, 1280, 800);
  drawGear(ctx, 640, 340, 230, 16, time / 120000, "#31565e", PALETTE.brassDark);
  drawSunsetDisc(ctx, 640, 340, 168, time);
  ctx.fillStyle = "rgba(5,38,44,0.55)";
  ctx.beginPath();
  ctx.arc(640, 340, 168, 0, Math.PI * 2);
  ctx.fill();
  drawText(ctx, "🔔  THE BELL HAS RUNG", 640, 96,
    "800 62px Georgia, serif", PALETTE.cream, "center");
  drawText(ctx, "The sun touched the spire. The tower keeps its clockmaker",
    640, 566, "700 30px Georgia, serif", PALETTE.cream, "center");
  drawText(ctx, "for one more night — but the clue is still in plain sight.",
    640, 606, "700 30px Georgia, serif", PALETTE.cream, "center");
  void state;
  fillRounded(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y + 40, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 18,
    PALETTE.sunsetDeep);
  strokeRounded(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y + 40, AGAIN_BUTTON.w, AGAIN_BUTTON.h, 18,
    PALETTE.cream, 4);
  drawText(ctx, "↻  TRY AGAIN", 640, AGAIN_BUTTON.y + 40 + AGAIN_BUTTON.h / 2 + 2,
    "800 32px Georgia, serif", PALETTE.cream, "center");
}

// One entry point main.js calls every frame.
export function drawGame(ctx, state, hover, time) {
  if (state.screen === "cover") {
    drawCoverScreen(ctx, state, time);
    return;
  }
  if (state.screen === "win") {
    drawWinScreen(ctx, state, time);
    return;
  }
  if (state.screen === "lose") {
    drawLoseScreen(ctx, state, time);
    return;
  }
  drawRoom(ctx, state, hover, time);
  if (state.panel === "keypad") drawKeypadPanel(ctx, state, time);
  else if (state.panel === "dial") {
    drawDialPanel(ctx, state, time);
    drawDialOpenButton(ctx, state);
  } else if (state.panel === "note") drawNotePanel(ctx);
  else if (state.panel === "clock") drawClockPanel(ctx, time);
}
