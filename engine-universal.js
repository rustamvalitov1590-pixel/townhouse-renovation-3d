// ==================== UNIVERSAL MASS-MARKET ENGINE (DOMPLAN 3D PRO) ====================
// Works on ANY real apartment or house:
// 1. Real CV Palette Extractor (k-means clustering on uploaded reference photos -> 60/30/10 + style match)
// 2. Mass-Market Floor Plan Templates + Auto-Wall/Window/Door Builder for ANY room coordinates
// 3. Ergonomic Auto-Designer (Furniture, TV, Kitchen, Bath) for ANY room geometry
// 4. Furniture-Aware Auto-MEP Generator (Sockets, Handle-Side Switches, Lights, Tracks, Curtain LEDs, AC)
// 5. Real-Time Geometric Clash Detector (Door swings vs Furniture/TV -> live RED highlight in 3D!)
// 6. Interactive 2D Blueprint Tracer over ANY uploaded Tech Passport photo

const PLAN_TEMPLATES = {
  house_2f: {
    id: "house_2f",
    name: "2-эт. дом (161 м²)",
    badge: "2 этажа",
    title: "Мой дизайн-проект",
    h1: 3.00, h2: 3.05,
    isDemoLayout: true
  },
  euro2_58: {
    id: "euro2_58",
    name: "Евро-двушка (58 м²)",
    badge: "1 этаж · хит",
    title: "Евро-двушка 58 м²",
    h1: 2.85, h2: 2.85,
    isDemoLayout: false,
    rooms: [
      { id: "e2_liv", floor: 1, btiNum: 1, name: "Кухня-гостиная", type: "living", x: 0, z: 0, sx: 4.80, sz: 5.00, w: 4.80, d: 5.00, area: 24.0, windows: ["top"], doorSide: "bottom" },
      { id: "e2_bed", floor: 1, btiNum: 2, name: "Спальня", type: "living", x: 4.80, z: 0, sx: 3.40, sz: 4.50, w: 3.40, d: 4.50, area: 15.3, windows: ["top", "right"], doorSide: "bottom" },
      { id: "e2_hall", floor: 1, btiNum: 3, name: "Прихожая", type: "hall", x: 0, z: 5.00, sx: 3.50, sz: 2.40, w: 3.50, d: 2.40, area: 8.4, windows: [], doorSide: "bottom", isEntrance: true },
      { id: "e2_ward", floor: 1, btiNum: 4, name: "Гардеробная", type: "wardrobe", x: 3.50, z: 5.00, sx: 2.10, sz: 2.40, w: 2.10, d: 2.40, area: 5.0, windows: [], doorSide: "left" },
      { id: "e2_bath", floor: 1, btiNum: 5, name: "Ванная комната", type: "bath", x: 5.60, z: 4.50, sx: 2.60, sz: 2.90, w: 2.60, d: 2.90, area: 7.5, windows: [], doorSide: "left" }
    ]
  },
  apt3_84: {
    id: "apt3_84",
    name: "3-комн. квартира (84 м²)",
    badge: "Семейная",
    title: "3-комнатная квартира 84 м²",
    h1: 2.90, h2: 2.90,
    isDemoLayout: false,
    rooms: [
      { id: "a3_liv", floor: 1, btiNum: 1, name: "Гостиная", type: "living", x: 0, z: 0, sx: 4.60, sz: 4.80, w: 4.60, d: 4.80, area: 22.1, windows: ["top"], doorSide: "bottom" },
      { id: "a3_kit", floor: 1, btiNum: 2, name: "Кухня", type: "kitchen", x: 4.60, z: 0, sx: 3.40, sz: 4.00, w: 3.40, d: 4.00, area: 13.6, windows: ["top"], doorSide: "bottom" },
      { id: "a3_kids", floor: 1, btiNum: 3, name: "Спальня 1 (Детская)", type: "living", x: 8.00, z: 0, sx: 3.50, sz: 4.00, w: 3.50, d: 4.00, area: 14.0, windows: ["top", "right"], doorSide: "bottom" },
      { id: "a3_master", floor: 1, btiNum: 4, name: "Мастер-спальня", type: "living", x: 0, z: 4.80, sx: 4.20, sz: 3.90, w: 4.20, d: 3.90, area: 16.4, windows: ["left", "bottom"], doorSide: "right" },
      { id: "a3_hall", floor: 1, btiNum: 5, name: "Холл / Коридор", type: "hall", x: 4.20, z: 4.00, sx: 4.40, sz: 2.40, w: 4.40, d: 2.40, area: 10.6, windows: [], doorSide: "bottom", isEntrance: true },
      { id: "a3_bath", floor: 1, btiNum: 6, name: "Ванная", type: "bath", x: 4.20, z: 6.40, sx: 2.30, sz: 2.30, w: 2.30, d: 2.30, area: 5.3, windows: [], doorSide: "top" },
      { id: "a3_wc", floor: 1, btiNum: 7, name: "Гостевой с/у", type: "bath", x: 6.50, z: 6.40, sx: 2.10, sz: 2.30, w: 2.10, d: 2.30, area: 4.8, windows: [], doorSide: "top" },
      { id: "a3_ward", floor: 1, btiNum: 8, name: "Гардеробная", type: "wardrobe", x: 8.60, z: 4.00, sx: 2.90, sz: 2.40, w: 2.90, d: 2.40, area: 7.0, windows: [], doorSide: "left" }
    ]
  },
  studio_34: {
    id: "studio_34",
    name: "Студия (34 м²)",
    badge: "Компакт",
    title: "Студия 34 м²",
    h1: 2.80, h2: 2.80,
    isDemoLayout: false,
    rooms: [
      { id: "st_main", floor: 1, btiNum: 1, name: "Студия (Гостиная + Кухня)", type: "living", x: 0, z: 0, sx: 4.60, sz: 5.20, w: 4.60, d: 5.20, area: 23.9, windows: ["top"], doorSide: "bottom" },
      { id: "st_hall", floor: 1, btiNum: 2, name: "Прихожая", type: "hall", x: 0, z: 5.20, sx: 2.40, sz: 2.20, w: 2.40, d: 2.20, area: 5.3, windows: [], doorSide: "bottom", isEntrance: true },
      { id: "st_bath", floor: 1, btiNum: 3, name: "Санузел", type: "bath", x: 2.40, z: 5.20, sx: 2.20, sz: 2.20, w: 2.20, d: 2.20, area: 4.8, windows: [], doorSide: "left" }
    ]
  }
};

// ==================== 1. REAL CV COLOR PALETTE EXTRACTOR (K-MEANS FROM PHOTOS) ====================
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h: h * 360, s, l };
}

function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  return "#" + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, "0")).join("");
}

function hexToRgbArr(hex) {
  const h = (hex || "#cccccc").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function colorDistSq(a, b) {
  return (a[0]-b[0])**2 * 0.30 + (a[1]-b[1])**2 * 0.59 + (a[2]-b[2])**2 * 0.11;
}

function runKMeansColors(pixels, k = 6, iters = 10) {
  if (!pixels.length) return [[245, 240, 232], [198, 164, 128], [60, 53, 47]];
  const step = Math.max(1, Math.floor(pixels.length / k));
  let centroids = Array.from({ length: k }, (_, i) => [...pixels[(i * step) % pixels.length]]);
  let counts = new Array(k).fill(0);

  for (let it = 0; it < iters; it++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0]);
    counts.fill(0);
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i];
      let best = 0, bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = colorDistSq(p, centroids[c]);
        if (d < bestD) { bestD = d; best = c; }
      }
      sums[best][0] += p[0]; sums[best][1] += p[1]; sums[best][2] += p[2];
      counts[best]++;
    }
    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c] = [sums[c][0] / counts[c], sums[c][1] / counts[c], sums[c][2] / counts[c]];
      }
    }
  }
  return centroids
    .map((rgb, i) => ({ rgb, count: counts[i], hsl: rgbToHsl(rgb[0], rgb[1], rgb[2]), hex: rgbToHex(rgb[0], rgb[1], rgb[2]) }))
    .filter(c => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

function matchBestStyleFromPalette(baseHex, secHex, accHex) {
  if (typeof STYLES === "undefined" || !STYLES.length) return { styleId: "japandi", styleName: "Тёплый минимализм" };
  const bRgb = hexToRgbArr(baseHex), sRgb = hexToRgbArr(secHex), aRgb = hexToRgbArr(accHex);
  let best = STYLES[0], bestScore = Infinity;
  STYLES.forEach(st => {
    const sb = hexToRgbArr(st.swatches[0]), ss = hexToRgbArr(st.swatches[1]), sa = hexToRgbArr(st.swatches[2]);
    const score = colorDistSq(bRgb, sb) * 0.45 + colorDistSq(sRgb, ss) * 0.35 + colorDistSq(aRgb, sa) * 0.20;
    if (score < bestScore) { bestScore = score; best = st; }
  });
  return { styleId: best.id, styleName: best.name };
}

function extractPaletteFromImages(dataUrls) {
  return new Promise(resolve => {
    if (!dataUrls || !dataUrls.length || typeof document === "undefined") {
      resolve(null);
      return;
    }
    const pixels = [];
    let pending = dataUrls.length;

    const finalize = () => {
      const clusters = runKMeansColors(pixels, 7, 12);
      if (clusters.length < 3) { resolve(null); return; }

      // 1. Base 60%: lightest comfortable wall color (l >= 0.65, low-to-mid saturation)
      const byLight = [...clusters].sort((a, b) => (b.hsl.l - b.hsl.s * 0.25) - (a.hsl.l - a.hsl.s * 0.25));
      let base = byLight.find(c => c.hsl.l >= 0.62 && c.hsl.l <= 0.96) || byLight[0];
      // If photo is moody/dark, gently lift wall base for liveable interior unless loft
      let baseHex = base.hex;
      if (base.hsl.l < 0.55) {
        baseHex = rgbToHex(base.rgb[0] * 0.5 + 115, base.rgb[1] * 0.5 + 112, base.rgb[2] * 0.5 + 106);
      }

      // 2. Secondary 30%: mid-tone wood/textile/furniture color distinct from base
      const rem1 = clusters.filter(c => c !== base);
      const sec = rem1.find(c => c.hsl.l >= 0.32 && c.hsl.l <= 0.72 && colorDistSq(c.rgb, base.rgb) > 1200)
        || rem1.sort((a, b) => Math.abs(a.hsl.l - 0.54) - Math.abs(b.hsl.l - 0.54))[0]
        || clusters[1];

      // 3. Accent 10%: deepest or most expressive color distinct from both
      const rem2 = rem1.filter(c => c !== sec);
      const acc = rem2.sort((a, b) => {
        const scoreA = (1 - a.hsl.l) * 0.65 + a.hsl.s * 0.55;
        const scoreB = (1 - b.hsl.l) * 0.65 + b.hsl.s * 0.55;
        return scoreB - scoreA;
      })[0] || clusters[clusters.length - 1];

      const matched = matchBestStyleFromPalette(baseHex, sec.hex, acc.hex);

      // Build 3 harmonious proposals from the client's photo clusters
      const altSec = rem2[0] && colorDistSq(rem2[0].rgb, sec.rgb) > 800 ? rem2[0].hex : sec.hex;
      const warmBase = rgbToHex(
        Math.min(248, (base.rgb[0] * 0.35 + 245 * 0.65)),
        Math.min(244, (base.rgb[1] * 0.35 + 239 * 0.65)),
        Math.min(238, (base.rgb[2] * 0.35 + 230 * 0.65))
      );

      resolve({
        rawSwatches: clusters.slice(0, 6).map(c => c.hex),
        primary: { base60: baseHex, sec30: sec.hex, acc10: acc.hex },
        proposals: [
          { name: "Точно по вашим фото", base60: baseHex, sec30: sec.hex, acc10: acc.hex },
          { name: "Светлый воздушный вариант", base60: warmBase, sec30: sec.hex, acc10: acc.hex },
          { name: "Контрастный дизайнерский", base60: warmBase, sec30: altSec, acc10: acc.hex }
        ],
        matchedStyleId: matched.styleId,
        matchedStyleName: matched.styleName
      });
    };

    dataUrls.slice(0, 5).forEach(url => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = () => {
        try {
          const c = document.createElement("canvas");
          c.width = 72; c.height = 72;
          const g = c.getContext("2d");
          g.drawImage(im, 0, 0, 72, 72);
          const data = g.getImageData(0, 0, 72, 72).data;
          for (let i = 0; i < data.length; i += 8) {
            const r = data[i], gr = data[i+1], b = data[i+2], a = data[i+3];
            if (a < 180) continue;
            const lum = 0.299 * r + 0.587 * gr + 0.114 * b;
            if (lum < 14 || lum > 250) continue; // skip pure shadows & blown highlights
            pixels.push([r, gr, b]);
          }
        } catch (e) {}
        if (--pending === 0) finalize();
      };
      im.onerror = () => { if (--pending === 0) finalize(); };
      im.src = url;
    });
  });
}

// ==================== 2. UNIVERSAL WALL, WINDOW & DOOR BUILDER FOR ANY ROOMS ====================
function normalizeRoomCoords(rooms) {
  let cursorX = 0, cursorZ = 0, rowD = 0;
  return rooms.map((r, idx) => {
    const sx = +(Math.max(1.2, parseFloat(r.sx || r.w) || 3.2)).toFixed(2);
    const sz = +(Math.max(1.2, parseFloat(r.sz || r.d) || 3.4)).toFixed(2);
    let x = typeof r.x === "number" && Number.isFinite(r.x) ? +r.x.toFixed(2) : null;
    let z = typeof r.z === "number" && Number.isFinite(r.z) ? +r.z.toFixed(2) : null;
    if (x === null || z === null) {
      if (cursorX > 0 && cursorX + sx > 9.5) { cursorX = 0; cursorZ += rowD; rowD = 0; }
      x = +cursorX.toFixed(2); z = +cursorZ.toFixed(2);
      cursorX += sx; rowD = Math.max(rowD, sz);
    }
    return {
      ...r,
      btiNum: r.btiNum || (idx + 1),
      x, z, sx, sz,
      w: +(parseFloat(r.w) || sx).toFixed(2),
      d: +(parseFloat(r.d) || sz).toFixed(2),
      area: +(parseFloat(r.area) || +(sx * sz).toFixed(1)).toFixed(1),
      mat: (r.type === "kitchen" || r.type === "bath" || r.type === "tech") ? "tile" : "wood"
    };
  });
}

function buildUniversalWallsFromRooms(roomsIn, h1 = 2.85, h2 = 2.85) {
  const zones = normalizeRoomCoords(roomsIn);
  const walls = [];
  const EPS = 0.08;

  [1, 2].forEach(fl => {
    const flRooms = zones.filter(r => r.floor === fl);
    if (!flRooms.length) return;
    const h = fl === 1 ? h1 : h2;
    const seenShared = new Set();

    flRooms.forEach(r => {
      const sides = [
        { side: "top",    x1: r.x,        z1: r.z,        x2: r.x + r.sx, z2: r.z,        nx: 0,  nz: -1, len: r.sx },
        { side: "right",  x1: r.x + r.sx, z1: r.z,        x2: r.x + r.sx, z2: r.z + r.sz, nx: 1,  nz: 0,  len: r.sz },
        { side: "bottom", x1: r.x,        z1: r.z + r.sz, x2: r.x + r.sx, z2: r.z + r.sz, nx: 0,  nz: 1,  len: r.sx },
        { side: "left",   x1: r.x,        z1: r.z,        x2: r.x,        z2: r.z + r.sz, nx: -1, nz: 0,  len: r.sz }
      ];

      sides.forEach(s => {
        // Check if this side borders another room on the same floor
        const neighbors = flRooms.filter(o => {
          if (o.id === r.id) return false;
          if (s.side === "top")    return Math.abs((o.z + o.sz) - r.z) < EPS && Math.min(o.x + o.sx, r.x + r.sx) - Math.max(o.x, r.x) > 0.4;
          if (s.side === "bottom") return Math.abs(o.z - (r.z + r.sz)) < EPS && Math.min(o.x + o.sx, r.x + r.sx) - Math.max(o.x, r.x) > 0.4;
          if (s.side === "left")   return Math.abs((o.x + o.sx) - r.x) < EPS && Math.min(o.z + o.sz, r.z + r.sz) - Math.max(o.z, r.z) > 0.4;
          if (s.side === "right")  return Math.abs(o.x - (r.x + r.sx)) < EPS && Math.min(o.z + o.sz, r.z + r.sz) - Math.max(o.z, r.z) > 0.4;
          return false;
        });

        const isOuter = neighbors.length === 0;
        const openings = [];

        if (isOuter) {
          // Determine window(s)
          const hasExplicitWin = Array.isArray(r.windows) ? r.windows.includes(s.side) : (s.side === "top" && (r.type === "living" || r.type === "kitchen"));
          if (hasExplicitWin && s.len >= 1.4) {
            const winW = Math.min(2.1, Math.max(1.1, s.len * 0.46));
            const t0 = +(0.5 - (winW / s.len) / 2).toFixed(2);
            const t1 = +(0.5 + (winW / s.len) / 2).toFixed(2);
            openings.push({ t0, t1, y0: 0.85, y1: Math.min(2.30, h - 0.40), kind: "window" });
          }
          // Main entrance door on outer hall wall
          if (r.isEntrance && (r.doorSide === s.side || (!r.doorSide && s.side === "bottom")) && s.len >= 1.3) {
            const dw = 0.95 / s.len;
            const t0 = +(0.5 - dw / 2).toFixed(2);
            openings.push({
              t0, t1: +(t0 + dw).toFixed(2), y0: 0, y1: 2.12, kind: "door",
              swing: (s.side === "bottom" || s.side === "left") ? 1 : -1,
              hinge: "start", doorName: "Входная дверь", ergRule: "Открывается наружу (пожарный СНиП)"
            });
          }
          walls.push({ floor: fl, roomId: r.id, side: s.side, x1: s.x1, z1: s.z1, x2: s.x2, z2: s.z2, outer: true, nx: s.nx, nz: s.nz, h, openings });
        } else {
          // Shared interior wall segments (deduplicated per pair!)
          neighbors.forEach(nb => {
            const pairKey = [r.id, nb.id].sort().join("__") + "_" + (s.side === "left" || s.side === "right" ? "V" : "H");
            if (seenShared.has(pairKey)) return;
            seenShared.add(pairKey);

            let wx1, wz1, wx2, wz2;
            if (s.side === "top" || s.side === "bottom") {
              wx1 = Math.max(r.x, nb.x); wx2 = Math.min(r.x + r.sx, nb.x + nb.sx);
              wz1 = wz2 = s.z1;
            } else {
              wz1 = Math.max(r.z, nb.z); wz2 = Math.min(r.z + r.sz, nb.z + nb.sz);
              wx1 = wx2 = s.x1;
            }
            const segLen = Math.hypot(wx2 - wx1, wz2 - wz1);
            if (segLen < 0.25) return;

            const segOpenings = [];
            const oppSide = { top: "bottom", bottom: "top", left: "right", right: "left" }[s.side];
            const wantsDoor = r.doorSide === s.side || nb.doorSide === oppSide;

            if (wantsDoor && segLen >= 0.95) {
              const targetRoom = r.doorSide === s.side ? r : nb;
              const isWet = targetRoom.type === "bath" || targetRoom.type === "tech";
              const isWard = targetRoom.type === "wardrobe";
              const dw = Math.min(0.84, segLen * 0.55) / segLen;
              const t0 = +(0.5 - dw / 2).toFixed(2);
              const t1 = +(t0 + dw).toFixed(2);

              if (isWard) {
                segOpenings.push({
                  t0, t1, y0: 0, y1: 2.10, kind: "sliding",
                  doorName: `${targetRoom.name} (пенал)`, ergRule: "Раздвижная дверь-пенал: 0 мёртвой зоны"
                });
              } else {
                // Wet rooms open OUTWARD toward hall; bedrooms open INWARD with hinge toward nearest corner wall
                const openIntoNb = (r.doorSide === s.side) ? isWet : !isWet;
                const swing = openIntoNb ? 1 : -1;
                segOpenings.push({
                  t0, t1, y0: 0, y1: 2.10, kind: "door", swing, hinge: "start",
                  doorName: targetRoom.name,
                  ergRule: isWet ? "Открывается наружу в холл (СНиП влажных зон)" : "Открывается внутрь к глухой стене без помех"
                });
              }
            }
            walls.push({ floor: fl, roomId: r.id, nbId: nb.id, side: s.side, x1: wx1, z1: wz1, x2: wx2, z2: wz2, outer: false, nx: s.nx, nz: s.nz, h, openings: segOpenings });
          });
        }
      });
    });
  });

  return { zones, walls };
}

// ==================== 3. UNIVERSAL ERGONOMIC AUTO-DESIGNER FOR ANY FLOOR PLAN ====================
function getDoorSweepBoxes(walls, floor) {
  const boxes = [];
  walls.filter(w => w.floor === floor).forEach(w => {
    (w.openings || []).forEach(op => {
      if (op.kind !== "door") return;
      const ox1 = w.x1 + (w.x2 - w.x1) * op.t0, oz1 = w.z1 + (w.z2 - w.z1) * op.t0;
      const ox2 = w.x1 + (w.x2 - w.x1) * op.t1, oz2 = w.z1 + (w.z2 - w.z1) * op.t1;
      const dx = ox2 - ox1, dz = oz2 - oz1, len = Math.hypot(dx, dz) || 0.85;
      const dir = op.swing === -1 ? -1 : 1;
      const nx = (-dz / len) * dir, nz = (dx / len) * dir;
      const hx = op.hinge === "end" ? ox2 : ox1, hz = op.hinge === "end" ? oz2 : oz1;
      const lx = op.hinge === "end" ? ox1 : ox2, lz = op.hinge === "end" ? oz1 : oz2;
      const leafX = hx + nx * len, leafZ = hz + nz * len;
      const xs = [hx, lx, leafX, lx + nx * len], zs = [hz, lz, leafZ, lz + nz * len];
      boxes.push({
        doorName: op.doorName || "Дверь",
        hx, hz, lx, lz, leafX, leafZ, len, nx, nz,
        x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs)
      });
    });
  });
  return boxes;
}

function rectsOverlap(a, b, pad = 0) {
  return a.x < b.x1 + pad && a.x + a.w > b.x0 - pad && a.z < b.z1 + pad && a.z + a.d > b.z0 - pad;
}

function autoDesignFurnitureForPlan(geo, variant = "family") {
  const items = [];
  let seq = 0;
  const push = (obj) => {
    items.push({ id: `af_${seq++}`, ...obj });
  };

  geo.zones.forEach(r => {
    const fl = r.floor;
    const swBoxes = getDoorSweepBoxes(geo.walls, fl);
    const rx0 = r.x + 0.08, rz0 = r.z + 0.08, rx1 = r.x + r.sx - 0.08, rz1 = r.z + r.sz - 0.08;
    const rw = rx1 - rx0, rd = rz1 - rz0;
    const nm = (r.name || "").toLowerCase();
    const isClear = (x, z, w, d, pad = 0.08) => {
      if (x < r.x + 0.03 || z < r.z + 0.03 || x + w > r.x + r.sx - 0.03 || z + d > r.z + r.sz - 0.03) return false;
      const box = { x, z, w, d };
      for (const db of swBoxes) {
        if (rectsOverlap(box, db, pad)) return false;
      }
      return true;
    };

    const isStudio = nm.includes("студи") || nm.includes("кухня-гостин");
    const isLiving = !isStudio && (nm.includes("гостин") || nm.includes("зал") || (r.type === "living" && r.area >= 20));
    const isKids = nm.includes("детск");
    const isBed = !isLiving && !isStudio && r.type === "living";

    // ---- STUDIO / KITCHEN-LIVING ----
    if (isStudio) {
      // Compact kitchen run along left wall (or top-left)
      const kLen = Math.min(2.6, Math.max(1.8, rd * 0.48));
      const gidK = `ag_kit_${r.id}`;
      push({ floor: fl, role: "kitchen_low", label: "Кухонный гарнитур", groupId: gidK, x: rx0, y: 0, z: rz0 + 0.12, w: 0.60, h: 0.84, d: kLen });
      push({ floor: fl, role: "kitchen_counter", label: "Кухонный гарнитур", groupId: gidK, x: rx0, y: 0.84, z: rz0 + 0.12, w: 0.62, h: 0.05, d: kLen });
      push({ floor: fl, role: "kitchen_tall", label: "Холодильник / пенал", x: rx0, y: 0, z: rz0 + 0.14 + kLen, w: 0.62, h: 2.20, d: 0.65 });

      // TV on right wall (perpendicular to top window -> 0 glare!)
      const tvZ = +(rz0 + Math.min(1.1, rd * 0.22)).toFixed(2);
      const gidTv = `ag_tv_${r.id}`;
      push({ floor: fl, role: "tv_panel", label: "ТВ-зона 55″", groupId: gidTv, x: rx1 - 0.05, y: 0.45, z: tvZ, w: 0.05, h: 1.95, d: 1.80 });
      push({ floor: fl, role: "wood_mid", label: "ТВ-зона 55″", groupId: gidTv, x: rx1 - 0.42, y: 0.22, z: tvZ + 0.08, w: 0.38, h: 0.34, d: 1.64 });
      push({ floor: fl, role: "tv_screen", label: "ТВ-зона 55″", groupId: gidTv, x: rx1 - 0.10, y: 1.08, z: tvZ + 0.25, w: 0.06, h: 0.78, d: 1.30 });

      // Sofa facing right TV
      const sfX = +(Math.max(rx0 + 1.05, rx1 - 2.65)).toFixed(2);
      const sfD = Math.min(2.10, Math.max(1.65, rd * 0.42));
      const gidS = `ag_sofa_${r.id}`;
      push({ floor: fl, role: "rug", label: "Ковёр гостиной", x: sfX - 0.10, y: 0.01, z: tvZ - 0.10, w: Math.min(2.2, rx1 - sfX - 0.35), h: 0.02, d: sfD + 0.25 });
      push({ floor: fl, role: "sofa_base", label: "Диван-кровать", groupId: gidS, x: sfX, y: 0, z: tvZ, w: 0.92, h: 0.42, d: sfD });
      push({ floor: fl, role: "sofa_back", label: "Диван-кровать", groupId: gidS, x: sfX, y: 0.42, z: tvZ, w: 0.22, h: 0.38, d: sfD });
      push({ floor: fl, role: "pillow", label: "Диван-кровать", groupId: gidS, x: sfX + 0.22, y: 0.44, z: tvZ + 0.18, w: 0.16, h: 0.25, d: 0.42 });
      push({ floor: fl, role: "table_top", label: "Журнальный столик", x: sfX + 1.15, y: 0, z: tvZ + sfD * 0.25, w: 0.62, h: 0.38, d: 0.85 });

      // Compact dining table clear of bottom door
      const dtX = +(rx0 + 0.95).toFixed(2), dtZ = +(rz0 + 0.35).toFixed(2);
      if (isClear(dtX, dtZ, 1.15, 0.75, 0.12) && sfX - dtX >= 1.25) {
        const gidD = `ag_din_${r.id}`;
        push({ floor: fl, role: "table_top", label: "Обеденный стол", groupId: gidD, x: dtX, y: 0.70, z: dtZ, w: 1.10, h: 0.06, d: 0.72 });
        push({ floor: fl, role: "wood_dark", label: "Обеденный стол", groupId: gidD, x: dtX + 0.20, y: 0, z: dtZ + 0.15, w: 0.70, h: 0.70, d: 0.42 });
        push({ floor: fl, role: "chair", label: "Стул 1", x: dtX + 0.15, y: 0, z: dtZ + 0.78, w: 0.40, h: 0.78, d: 0.40 });
        push({ floor: fl, role: "chair", label: "Стул 2", x: dtX + 0.65, y: 0, z: dtZ + 0.78, w: 0.40, h: 0.78, d: 0.40 });
      }
      return;
    }

    // ---- LIVING ROOM ----
    if (isLiving) {
      const tvZ = +(rz0 + Math.max(0.55, (rd - 2.0) * 0.35)).toFixed(2);
      const gidTv = `ag_tv_${r.id}`;
      push({ floor: fl, role: "tv_panel", label: "ТВ-зона гостиной 65″", groupId: gidTv, x: rx0, y: 0.42, z: tvZ, w: 0.05, h: 2.05, d: Math.min(2.1, rd * 0.48) });
      push({ floor: fl, role: "wood_mid", label: "ТВ-зона гостиной 65″", groupId: gidTv, x: rx0 + 0.02, y: 0.24, z: tvZ + 0.10, w: 0.40, h: 0.34, d: Math.min(1.9, rd * 0.44) });
      push({ floor: fl, role: "tv_screen", label: "ТВ-зона гостиной 65″", groupId: gidTv, x: rx0 + 0.05, y: 1.12, z: tvZ + 0.30, w: 0.06, h: 0.84, d: 1.40 });

      const sfX = +(Math.min(rx1 - 1.05, rx0 + 2.35)).toFixed(2);
      const sfD = Math.min(2.25, Math.max(1.75, rd * 0.46));
      const gidS = `ag_sofa_${r.id}`;
      push({ floor: fl, role: "rug", label: "Ковёр гостиной", x: rx0 + 0.58, y: 0.01, z: tvZ - 0.05, w: Math.min(2.6, sfX - rx0 + 0.35), h: 0.02, d: sfD + 0.25 });
      push({ floor: fl, role: "sofa_base", label: "Диван гостиной", groupId: gidS, x: sfX, y: 0, z: tvZ, w: 0.94, h: 0.42, d: sfD });
      push({ floor: fl, role: "sofa_back", label: "Диван гостиной", groupId: gidS, x: sfX + 0.70, y: 0.42, z: tvZ, w: 0.24, h: 0.38, d: sfD });
      push({ floor: fl, role: "pillow", label: "Диван гостиной", groupId: gidS, x: sfX + 0.52, y: 0.44, z: tvZ + 0.20, w: 0.16, h: 0.26, d: 0.42 });
      push({ floor: fl, role: "table_top", label: "Журнальный столик", x: +(rx0 + 1.15).toFixed(2), y: 0, z: +(tvZ + sfD * 0.28).toFixed(2), w: 0.76, h: 0.38, d: 0.96 });

      if (variant === "office" && isClear(rx1 - 1.45, rz0 + 0.12, 1.38, 0.62, 0.10)) {
        push({ floor: fl, role: "desk", label: "Рабочий стол у окна", x: +(rx1 - 1.45).toFixed(2), y: 0, z: +(rz0 + 0.12).toFixed(2), w: 1.38, h: 0.75, d: 0.62 });
        push({ floor: fl, role: "chair", label: "Кресло кабинета", x: +(rx1 - 0.98).toFixed(2), y: 0, z: +(rz0 + 0.80).toFixed(2), w: 0.46, h: 0.82, d: 0.46 });
      } else if (rw >= 4.2 && isClear(rx1 - 1.15, rz0 + 0.65, 0.95, 1.65, 0.12)) {
        const gidD = `ag_din_${r.id}`;
        push({ floor: fl, role: "table_top", label: "Обеденный стол", groupId: gidD, x: +(rx1 - 1.12).toFixed(2), y: 0.70, z: +(rz0 + 0.75).toFixed(2), w: 0.92, h: 0.07, d: 1.60 });
        push({ floor: fl, role: "wood_dark", label: "Обеденный стол", groupId: gidD, x: +(rx1 - 0.94).toFixed(2), y: 0, z: +(rz0 + 0.98).toFixed(2), w: 0.56, h: 0.70, d: 1.14 });
      }
      return;
    }

    // ---- BEDROOM / KIDS ROOM (STRICT WINDOW CLEARANCE >= 72cm!) ----
    if (isBed) {
      const wins = Array.isArray(r.windows) ? r.windows : [];
      const topWinPad = wins.includes("top") ? 0.78 : 0.14;
      const botWinPad = wins.includes("bottom") ? 0.78 : 0.14;
      const bedW = isKids ? 2.00 : Math.min(2.08, Math.max(1.92, rw - 0.85));
      const bedD = isKids ? 1.24 : Math.min(1.66, Math.max(1.45, rd - topWinPad - botWinPad - 0.55));
      // Place headboard on solid non-windowed left or right wall
      const headOnRight = wins.includes("left") && !wins.includes("right");
      const bedX = headOnRight ? +(rx1 - bedW - 0.04).toFixed(2) : +(rx0 + 0.04).toFixed(2);
      const minBedZ = rz0 + topWinPad + 0.46; // guarantee nightstand 1 stays clear of top window!
      const maxBedZ = rz1 - botWinPad - bedD - 0.12;
      const idealZ = rz0 + (rd - bedD) * 0.48;
      const bedZ = +(Math.max(rz0 + topWinPad, Math.min(Math.max(rz0 + topWinPad, maxBedZ), Math.max(minBedZ, idealZ)))).toFixed(2);
      const gidB = `ag_bed_${r.id}`;

      push({ floor: fl, role: isKids ? "kids_rug" : "rug", label: isKids ? "Ковёр детской" : "Ковёр спальни", x: +(headOnRight ? bedX - 0.25 : bedX + 0.30).toFixed(2), y: 0.01, z: +(bedZ - 0.20).toFixed(2), w: Math.min(2.1, rw - 0.45), h: 0.02, d: Math.min(2.2, bedD + 0.45) });
      push({ floor: fl, role: "bed_frame", label: isKids ? "Кровать 120×200" : "Двуспальная кровать 160×200", groupId: gidB, x: bedX, y: 0, z: bedZ, w: bedW, h: 0.38, d: bedD });
      push({ floor: fl, role: "mattress", label: isKids ? "Кровать 120×200" : "Двуспальная кровать 160×200", groupId: gidB, x: +(bedX + 0.06).toFixed(2), y: 0.38, z: +(bedZ + 0.06).toFixed(2), w: +(bedW - 0.12).toFixed(2), h: 0.18, d: +(bedD - 0.12).toFixed(2) });
      const pilX = headOnRight ? +(bedX + bedW - 0.52).toFixed(2) : +(bedX + 0.14).toFixed(2);
      push({ floor: fl, role: isKids ? "kids_pillow" : "bed_pillow", label: isKids ? "Кровать 120×200" : "Двуспальная кровать 160×200", groupId: gidB, x: pilX, y: 0.56, z: +(bedZ + 0.16).toFixed(2), w: 0.38, h: 0.14, d: +(Math.min(0.60, bedD * 0.38)).toFixed(2) });
      if (!isKids && bedD >= 1.45) {
        push({ floor: fl, role: "bed_pillow", label: "Двуспальная кровать 160×200", groupId: gidB, x: pilX, y: 0.56, z: +(bedZ + bedD - 0.76).toFixed(2), w: 0.38, h: 0.14, d: 0.60 });
      }
      // Nightstands ONLY when clear of doors AND >= 0.65m clear of windowed wall!
      const nsX = headOnRight ? +(rx1 - 0.50).toFixed(2) : bedX;
      const ns1Z = +(bedZ - 0.54).toFixed(2);
      if (ns1Z >= rz0 + (wins.includes("top") ? 0.62 : 0.06) && isClear(nsX, ns1Z, 0.46, 0.46, 0.04)) {
        push({ floor: fl, role: "wood_mid", label: "Прикроватная тумба 1", x: nsX, y: 0, z: ns1Z, w: 0.46, h: 0.52, d: 0.46 });
      }
      const ns2Z = +(bedZ + bedD + 0.08).toFixed(2);
      if (ns2Z + 0.46 <= rz1 - (wins.includes("bottom") ? 0.62 : 0.06) && isClear(nsX, ns2Z, 0.46, 0.46, 0.04)) {
        push({ floor: fl, role: "wood_mid", label: "Прикроватная тумба 2", x: nsX, y: 0, z: ns2Z, w: 0.46, h: 0.52, d: 0.46 });
      }
      // TV on opposite solid wall if clear of door!
      const tvX = headOnRight ? +(rx0 + 0.02).toFixed(2) : +(rx1 - 0.08).toFixed(2);
      const tvZ = +(bedZ + (bedD - 1.12) / 2).toFixed(2);
      if (isClear(tvX, tvZ, 0.08, 1.12, 0.28)) {
        push({ floor: fl, role: "tv_screen", label: `ТВ ${r.name.split(" ")[0]} 50″`, x: tvX, y: 1.08, z: tvZ, w: 0.08, h: 0.70, d: 1.12 });
      }
      // Desk under top window ONLY if kids or work/office variant
      if ((isKids || variant === "office" || variant === "work") && isClear(rx0 + 0.75, rz0 + 0.08, 1.35, 0.58, 0.08)) {
        push({ floor: fl, role: isKids ? "kids_desk" : "desk", label: isKids ? "Учебный стол у окна" : "Письменный стол", x: +(rx0 + 0.75).toFixed(2), y: 0, z: +(rz0 + 0.08).toFixed(2), w: 1.35, h: 0.74, d: 0.58 });
        push({ floor: fl, role: "chair", label: "Стул", x: +(rx0 + 1.20).toFixed(2), y: 0, z: +(rz0 + 0.72).toFixed(2), w: 0.44, h: 0.80, d: 0.44 });
      }
      // Wardrobe along bottom or clear wall
      const wLen = Math.min(1.80, rw * 0.52);
      if (isClear(rx0 + 0.04, rz1 - 0.58, wLen, 0.58, 0.12)) {
        push({ floor: fl, role: "wardrobe", label: `Шкаф-купе (${r.name.split(" ")[0]})`, x: +(rx0 + 0.04).toFixed(2), y: 0, z: +(rz1 - 0.58).toFixed(2), w: +wLen.toFixed(2), h: 2.45, d: 0.58 });
      }
      return;
    }

    // ---- KITCHEN ----
    if (r.type === "kitchen") {
      const gidK1 = `ag_kl_${r.id}`, gidK2 = `ag_kt_${r.id}`;
      const kD = Math.min(2.60, rd - 0.65);
      push({ floor: fl, role: "kitchen_low", label: "Кухня (основная линия)", groupId: gidK1, x: rx0, y: 0, z: rz0, w: 0.60, h: 0.84, d: +kD.toFixed(2) });
      push({ floor: fl, role: "kitchen_counter", label: "Кухня (основная линия)", groupId: gidK1, x: rx0, y: 0.84, z: rz0, w: 0.62, h: 0.05, d: +kD.toFixed(2) });
      if (rw >= 2.6) {
        const topW = Math.min(2.10, rw - 1.28);
        push({ floor: fl, role: "kitchen_low", label: "Кухня (мойка у окна)", groupId: gidK2, x: +(rx0 + 0.62).toFixed(2), y: 0, z: rz0, w: +topW.toFixed(2), h: 0.84, d: 0.60 });
        push({ floor: fl, role: "kitchen_counter", label: "Кухня (мойка у окна)", groupId: gidK2, x: +(rx0 + 0.62).toFixed(2), y: 0.84, z: rz0, w: +topW.toFixed(2), h: 0.05, d: 0.62 });
        push({ floor: fl, role: "kitchen_tall", label: "Пенал + Холодильник", x: +(rx0 + 0.64 + topW).toFixed(2), y: 0, z: rz0, w: 0.62, h: 2.30, d: 0.62 });
      }
      // Breakfast table clear of kitchen & door
      const tbX = +(rx1 - 1.38).toFixed(2), tbZ = +(rz0 + 1.40).toFixed(2);
      if (isClear(tbX, tbZ, 1.25, 0.78, 0.14)) {
        const gidT = `ag_ktb_${r.id}`;
        push({ floor: fl, role: "table_top", label: "Обеденный стол кухни", groupId: gidT, x: tbX, y: 0.70, z: tbZ, w: 1.25, h: 0.06, d: 0.78 });
        push({ floor: fl, role: "wood_dark", label: "Обеденный стол кухни", groupId: gidT, x: +(tbX + 0.20).toFixed(2), y: 0, z: +(tbZ + 0.15).toFixed(2), w: 0.85, h: 0.70, d: 0.48 });
        push({ floor: fl, role: "chair", label: "Стул кухни 1", x: +(tbX + 0.18).toFixed(2), y: 0, z: +(tbZ - 0.42).toFixed(2), w: 0.38, h: 0.76, d: 0.38 });
        push({ floor: fl, role: "chair", label: "Стул кухни 2", x: +(tbX + 0.72).toFixed(2), y: 0, z: +(tbZ - 0.42).toFixed(2), w: 0.38, h: 0.76, d: 0.38 });
      }
      return;
    }

    // ---- BATHROOM ----
    if (r.type === "bath") {
      // Bathtub or Walk-in shower at far right/top
      if (rw >= 1.75 && rd >= 2.0) {
        push({ floor: fl, role: "bath_tub", label: "Ванна 165×75", x: +(rx1 - 0.75).toFixed(2), y: 0, z: rz0, w: 0.75, h: 0.58, d: +Math.min(1.68, rd - 0.1).toFixed(2) });
      } else {
        const gidSh = `ag_sh_${r.id}`;
        push({ floor: fl, role: "bath_tub", label: "Душевая 90×90", groupId: gidSh, x: +(rx1 - 0.90).toFixed(2), y: 0, z: rz0, w: 0.90, h: 0.14, d: 0.90 });
        push({ floor: fl, role: "shower_glass", label: "Душевая 90×90", groupId: gidSh, x: +(rx1 - 0.90).toFixed(2), y: 0.14, z: +(rz0 + 0.90).toFixed(2), w: 0.90, h: 1.98, d: 0.04 });
      }
      // Vanity + mirror on clear wall
      const vanW = Math.min(0.85, Math.max(0.55, rw * 0.38));
      if (isClear(rx0, rz1 - 0.54, vanW, 0.52, 0.08)) {
        push({ floor: fl, role: "vanity", label: "Раковина с тумбой", x: rx0, y: 0, z: +(rz1 - 0.54).toFixed(2), w: +vanW.toFixed(2), h: 0.85, d: 0.52 });
      }
      if (isClear(rx0, rz0 + 0.15, 0.42, 0.56, 0.08)) {
        push({ floor: fl, role: "bath_tub", label: "Унитаз (инсталляция)", x: rx0, y: 0, z: +(rz0 + 0.15).toFixed(2), w: 0.42, h: 0.44, d: 0.56 });
      }
      return;
    }

    // ---- HALL / WARDROBE / TECH ----
    if (r.type === "hall") {
      const wW = Math.min(2.0, rw * 0.52);
      if (isClear(rx0, rz0, wW, 0.58, 0.10)) {
        push({ floor: fl, role: "wardrobe", label: "Шкаф прихожей", x: rx0, y: 0, z: rz0, w: +wW.toFixed(2), h: 2.50, d: 0.58 });
      }
      if (isClear(rx1 - 0.95, rz0 + 0.10, 0.85, 0.42, 0.10)) {
        push({ floor: fl, role: "sofa_base", label: "Банкетка прихожей", x: +(rx1 - 0.95).toFixed(2), y: 0, z: +(rz0 + 0.10).toFixed(2), w: 0.85, h: 0.45, d: 0.42 });
      }
    } else if (r.type === "wardrobe") {
      push({ floor: fl, role: "wardrobe", label: "Стеллаж гардероба", x: +(rx1 - 0.55).toFixed(2), y: 0, z: rz0, w: 0.55, h: 2.45, d: +Math.max(1.0, rd - 0.1).toFixed(2) });
      if (rw >= 1.6) {
        push({ floor: fl, role: "wood_mid", label: "Комод гардероба", x: rx0, y: 0, z: rz0, w: 0.45, h: 0.85, d: +Math.min(1.2, rd * 0.55).toFixed(2) });
      }
    } else if (r.type === "tech") {
      push({ floor: fl, role: "kitchen_tall", label: "Котёл / Инженерный узел", x: +(rx1 - 0.45).toFixed(2), y: 1.10, z: rz0 + 0.10, w: 0.42, h: 0.82, d: 0.50 });
    }
  });

  return items;
}

// ==================== 4. UNIVERSAL FURNITURE-AWARE AUTO-MEP GENERATOR ====================
function autoGenerateMepForPlan(geo, furniture, h1 = 2.85, h2 = 2.85) {
  const pts = [];
  let pSeq = 1, lSeq = 1;
  const roomNameAt = (fl, x, z) => {
    const zHit = geo.zones.find(r => r.floor === fl && x >= r.x - 0.15 && x <= r.x + r.sx + 0.15 && z >= r.z - 0.15 && z <= r.z + r.sz + 0.15);
    return zHit ? zHit.name : (geo.zones[0]?.name || "Комната");
  };

  // 1. Handle-side switches for EVERY door + Master switch at entrance
  geo.walls.forEach(w => {
    (w.openings || []).forEach(op => {
      if (op.kind !== "door" && op.kind !== "sliding") return;
      const ox1 = w.x1 + (w.x2 - w.x1) * op.t0, oz1 = w.z1 + (w.z2 - w.z1) * op.t0;
      const ox2 = w.x1 + (w.x2 - w.x1) * op.t1, oz2 = w.z1 + (w.z2 - w.z1) * op.t1;
      const dx = ox2 - ox1, dz = oz2 - oz1, len = Math.hypot(dx, dz) || 0.85;
      const ux = dx / len, uz = dz / len;
      // Handle side is opposite hinge!
      const hx = op.hinge === "end" ? ox1 - ux * 0.18 : ox2 + ux * 0.18;
      const hz = op.hinge === "end" ? oz1 - uz * 0.18 : oz2 + uz * 0.18;
      const isMain = (op.doorName || "").toLowerCase().includes("вход");
      pts.push({
        id: `ap_${pSeq++}`, floor: w.floor, room: roomNameAt(w.floor, hx, hz),
        kind: "switch", isMaster: isMain,
        label: isMain ? "МАСТЕР-ВЫКЛЮЧАТЕЛЬ (у входа)" : `Выкл. (${op.doorName || "у ручки"})`,
        spec: isMain ? "Гасит весь свет при выходе, оставляет холодильник и роутер (H=1200)" : "Строго со стороны ручки двери (не за полотном!)",
        hMm: isMain ? 1200 : 900, x: +Math.max(0.08, hx).toFixed(2), y: isMain ? 1.20 : 0.90, z: +Math.max(0.08, hz).toFixed(2)
      });
    });

    // 2. Window Curtain LED Coves along EVERY window!
    (w.openings || []).forEach(op => {
      if (op.kind !== "window") return;
      const ox1 = w.x1 + (w.x2 - w.x1) * op.t0, oz1 = w.z1 + (w.z2 - w.z1) * op.t0;
      const ox2 = w.x1 + (w.x2 - w.x1) * op.t1, oz2 = w.z1 + (w.z2 - w.z1) * op.t1;
      const ch = w.floor === 2 ? h2 : h1;
      const ly = +(ch - 0.04).toFixed(2);
      const inX = -w.nx * 0.14, inZ = -w.nz * 0.14;
      const mx = (ox1 + ox2) / 2 + inX, mz = (oz1 + oz2) / 2 + inZ;
      pts.push({
        id: `al_${lSeq++}`, floor: w.floor, room: roomNameAt(w.floor, mx, mz),
        kind: "light", lightType: "led", group: w.floor === 2 ? "g_curtain2" : "g_curtain1", kelvin: 2700,
        label: `Шторная LED-ниша (${roomNameAt(w.floor, mx, mz).split(" ")[0]})`,
        spec: "Скрытый шторный карниз 2700K (авто-привязка к окну)",
        hMm: Math.round(ly * 1000), x: +mx.toFixed(2), y: ly, z: +mz.toFixed(2),
        ledSegs: [[+(ox1 + inX).toFixed(2), ly, +(oz1 + inZ).toFixed(2), +(ox2 + inX).toFixed(2), ly, +(oz2 + inZ).toFixed(2)]]
      });
    });
  });

  // 3. Room-level ceiling fixtures, AC & general sockets
  geo.zones.forEach(r => {
    const fl = r.floor, ch = fl === 2 ? h2 : h1;
    const cx = +(r.x + r.sx / 2).toFixed(2), cz = +(r.z + r.sz / 2).toFixed(2);
    const isLiv = r.type === "living" && r.area >= 18;
    const isBed = r.type === "living" && r.area < 18;

    if (isLiv) {
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: r.name, kind: "light", lightType: "chandelier_ring",
        group: "g1", kelvin: 2700, label: `Люстра LED (${r.name})`, spec: "Кольцевая люстра 2700K по оси комнаты",
        hMm: Math.round((ch - 0.35) * 1000), x: cx, y: +(ch - 0.35).toFixed(2), z: cz
      });
      const trY = +(ch - 0.04).toFixed(2);
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: r.name, kind: "light", lightType: "track",
        group: "g1_track", kelvin: 3000, label: `Магнитный трек 48V (${r.name})`, spec: "П-образный магнитный трек 3000K",
        hMm: Math.round(trY * 1000), x: cx, y: trY, z: +(r.z + 0.75).toFixed(2),
        trackSegs: [[+(r.x + 0.65).toFixed(2), trY, +(r.z + 0.75).toFixed(2), +(r.x + r.sx - 0.65).toFixed(2), trY, +(r.z + 0.75).toFixed(2)]]
      });
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: r.name, kind: "power", isAc: true,
        label: `Кондиционер (${r.name})`, spec: "Смещён в проходную зону (не дует на диван)",
        hMm: Math.round((ch - 0.28) * 1000), x: cx, y: +(ch - 0.28).toFixed(2), z: +(r.z + 0.14).toFixed(2)
      });
    } else if (isBed) {
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: r.name, kind: "light", lightType: "chandelier_ring",
        group: fl === 2 ? "g8" : "g7", kelvin: 2700, label: `Люстра (${r.name})`, spec: "Центральный тёплый свет 2700K (3 поста управления)",
        hMm: Math.round((ch - 0.32) * 1000), x: cx, y: +(ch - 0.32).toFixed(2), z: cz
      });
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: r.name, kind: "power", isAc: true,
        label: `Кондиционер (${r.name})`, spec: "Без сквозняка на изголовье кровати",
        hMm: Math.round((ch - 0.28) * 1000), x: cx, y: +(ch - 0.28).toFixed(2), z: +(r.z + 0.14).toFixed(2)
      });
    } else if (r.type === "kitchen") {
      const trY = +(ch - 0.04).toFixed(2);
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: r.name, kind: "light", lightType: "track",
        group: "g_k_main", kelvin: 3000, label: "Трек кухни 48V", spec: "Линейный трек вдоль рабочей зоны 3000K",
        hMm: Math.round(trY * 1000), x: cx, y: trY, z: cz,
        trackSegs: [[+(r.x + 0.65).toFixed(2), trY, cz, +(r.x + r.sx - 0.65).toFixed(2), trY, cz]]
      });
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: r.name, kind: "sensor", sensorType: "water",
        label: "Датчик протечки (Кухня)", spec: "Под мойкой/ПММ (перекрытие ХВС/ГВС)", hMm: 0, x: +(r.x + 0.90).toFixed(2), y: 0.03, z: +(r.z + 0.55).toFixed(2)
      });
    } else if (r.type === "bath") {
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: r.name, kind: "light", lightType: "spot",
        group: fl === 2 ? "g9" : "g_b1", kelvin: 3500, label: `Споты IP44 (${r.name})`, spec: "Влагозащищённые IP44 (3500K)",
        hMm: Math.round((ch - 0.02) * 1000), x: cx, y: +(ch - 0.02).toFixed(2), z: cz
      });
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: r.name, kind: "sensor", sensorType: "water",
        label: `Датчик протечки (${r.name})`, spec: "На полу у стояка/раковины", hMm: 0, x: cx, y: 0.03, z: cz
      });
    } else {
      const trY = +(ch - 0.04).toFixed(2);
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: r.name, kind: "light", lightType: "spot",
        group: "g_hall", kelvin: 3000, label: `Свет (${r.name})`, spec: "Потолочный свет 3000K",
        hMm: Math.round(trY * 1000), x: cx, y: trY, z: cz
      });
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: r.name, kind: "socket",
        label: `Сервисная розетка (${r.name})`, spec: "Пылесос / сушка обуви (H=300)", hMm: 300, x: +(r.x + 0.35).toFixed(2), y: 0.30, z: cz
      });
    }
  });

  // 4. Furniture-linked sockets & task lighting (re-syncs dynamically whenever furniture moves!)
  const seenGroups = new Set();
  (furniture || []).forEach(f => {
    if (f.locked) return;
    const fl = f.floor;
    const cx = +(f.x + f.w / 2).toFixed(2), cz = +(f.z + f.d / 2).toFixed(2);
    const rName = roomNameAt(fl, cx, cz);

    if (f.role === "tv_screen") {
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "tv",
        label: `ТВ + LAN + HDMI (${f.label})`, spec: "3×220V + UTP RJ45 + кабель-канал (авто-привязка к ТВ)",
        hMm: 1450, x: cx, y: 1.45, z: cz
      });
    } else if (f.role === "bed_frame") {
      if (f.groupId && seenGroups.has(f.groupId)) return;
      if (f.groupId) seenGroups.add(f.groupId);
      pts.push(
        { id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "socket", label: `Тумба левая (${rName.split(" ")[0]})`, spec: "2×220V + USB-C + проходной выкл. (H=650)", hMm: 650, x: +(f.x + 0.20).toFixed(2), y: 0.65, z: +Math.max(0.12, f.z - 0.25).toFixed(2) },
        { id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "socket", label: `Тумба правая (${rName.split(" ")[0]})`, spec: "2×220V + USB-C + проходной выкл. (H=650)", hMm: 650, x: +(f.x + 0.20).toFixed(2), y: 0.65, z: +(f.z + f.d + 0.25).toFixed(2) },
        { id: `al_${lSeq++}`, floor: fl, room: rName, kind: "light", lightType: "sconce", group: fl === 2 ? "g10_bra" : "g7_bra", kelvin: 2700, label: `Бра прикроватные (${rName.split(" ")[0]})`, spec: "2 настенных бра над тумбами 2700K (H=1550)", hMm: 1550, x: +(f.x + 0.14).toFixed(2), y: 1.55, z: +Math.max(0.12, f.z - 0.20).toFixed(2), extraCoords: [[+(f.x + 0.14).toFixed(2), +(f.z + f.d + 0.20).toFixed(2)]] }
      );
    } else if (f.role === "desk" || f.role === "kids_desk") {
      pts.push({
        id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "socket",
        label: `Рабочий стол (${rName.split(" ")[0]})`, spec: "3×220V + USB + LAN RJ45 (H=750)",
        hMm: 750, x: cx, y: 0.75, z: +(f.z + 0.10).toFixed(2)
      });
    } else if (f.role === "kitchen_low" && !seenGroups.has("k_apron_" + fl)) {
      seenGroups.add("k_apron_" + fl);
      pts.push(
        { id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "socket", label: "Фартук кухни (3×220V)", spec: "+150 мм над столешницей (H=1050)", hMm: 1050, x: +(f.x + 0.08).toFixed(2), y: 1.05, z: cz },
        { id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "ip44", label: "ПММ + Измельчитель (под мойкой)", spec: "IP44 в соседней секции под мойкой (H=400)", hMm: 400, x: +(f.x + 0.45).toFixed(2), y: 0.40, z: +(f.z + 0.35).toFixed(2) },
        { id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "power", label: "Холодильник + Духовка (цоколь)", spec: "Неотключаемая линия холодильника в цоколе H=100", hMm: 100, x: +(f.x + 0.25).toFixed(2), y: 0.10, z: +(f.z + f.d - 0.20).toFixed(2) },
        { id: `al_${lSeq++}`, floor: fl, room: rName, kind: "light", lightType: "led", group: "g_k_led", kelvin: 4000, label: "LED фартука кухни (4000K)", spec: "Рабочий дневной свет под верхними шкафами", hMm: 1480, x: +(f.x + 0.25).toFixed(2), y: 1.48, z: cz, ledSegs: [[+(f.x + 0.25).toFixed(2), 1.48, +(f.z + 0.1).toFixed(2), +(f.x + 0.25).toFixed(2), 1.48, +(f.z + f.d - 0.1).toFixed(2)]] }
      );
    } else if (f.role === "vanity") {
      pts.push(
        { id: `ap_${pSeq++}`, floor: fl, room: rName, kind: "ip44", label: `У раковины IP44 (${rName.split(" ")[0]})`, spec: "Влагозащищённая IP44, УЗО 30 мА (≥60 см от воды)", hMm: 1050, x: cx, y: 1.05, z: cz },
        { id: `al_${lSeq++}`, floor: fl, room: rName, kind: "light", lightType: "mirror", group: fl === 2 ? "g9" : "g_b1", kelvin: 4000, label: `Зеркало LED (${rName.split(" ")[0]})`, spec: "Нейтральный 4000K CRI≥90 (H=1850)", hMm: 1850, x: cx, y: 1.85, z: cz }
      );
    } else if (f.role === "table_top" && f.y >= 0.65) {
      pts.push({
        id: `al_${lSeq++}`, floor: fl, room: rName, kind: "light", lightType: "chandelier_linear",
        group: "g2", kelvin: 2700, label: `Подвес над столом (${rName.split(" ")[0]})`, spec: "Строго по оси обеденного стола (H=2150)",
        hMm: 2150, x: cx, y: 2.15, z: cz
      });
    }
  });

  return pts;
}

// ==================== 5. REAL-TIME GEOMETRIC COLLISION & ERGONOMICS DETECTOR ====================
function runLiveGeometryAudit(geo) {
  const clashes = [];
  const clashFurnIds = new Set();
  const clashGroupIds = new Set();

  const roomOfPt = (fl, x, z) => {
    const r = geo.zones.find(rm => rm.floor === fl && x >= rm.x - 0.05 && x <= rm.x + rm.sx + 0.05 && z >= rm.z - 0.05 && z <= rm.z + rm.sz + 0.05);
    return r ? r.id : null;
  };

  let doorCount = 0;
  [1, 2].forEach(fl => {
    const swBoxes = getDoorSweepBoxes(geo.walls, fl);
    doorCount += swBoxes.length;
    const flFurn = (geo.furniture || []).filter(f => f.floor === fl && !f.locked && f.role !== "rug" && f.role !== "kids_rug");

    swBoxes.forEach(db => {
      // Sample midpoint inside door's swept room to stay strictly same-room (never flag across solid wall)
      const sweepRoom = roomOfPt(fl, (db.hx + db.lx + db.leafX) / 3, (db.hz + db.lz + db.leafZ) / 3);
      if (!sweepRoom) return;

      flFurn.forEach(f => {
        const fRoom = roomOfPt(fl, f.x + f.w / 2, f.z + f.d / 2);
        if (fRoom !== sweepRoom) return;
        const pad = f.role === "tv_screen" ? 0.18 : 0.02;
        if (!rectsOverlap(f, db, pad)) return;

        // Precise quarter-circle distance check from hinge (hx, hz) to furniture box!
        const cx = Math.max(f.x, Math.min(db.hx, f.x + f.w));
        const cz = Math.max(f.z, Math.min(db.hz, f.z + f.d));
        const dist = Math.hypot(cx - db.hx, cz - db.hz);
        if (dist < db.len + pad - 0.03) {
          clashFurnIds.add(f.id);
          if (f.groupId) clashGroupIds.add(f.groupId);
          const key = `${db.doorName}__${f.groupId || f.id}`;
          if (!clashes.some(c => c._k === key)) {
            clashes.push({
              _k: key,
              furnId: f.id,
              groupId: f.groupId || null,
              floor: fl,
              label: `Коллизия двери: «${db.doorName}» ↔ «${f.label}»`,
              detail: f.role === "tv_screen"
                ? `Дверь открывается в опасной близости от экрана ТВ! Передвиньте ТВ в 3D.`
                : `Мебель попадает в сектор открывания двери (${fl} эт.). Передвиньте её мышкой в 3D.`
            });
          }
        }
      });
    });
  });

  return {
    doorCount,
    clashCount: clashes.length,
    clashes,
    clashFurnIds,
    clashGroupIds
  };
}

// ==================== 6. INTERACTIVE 2D BLUEPRINT TRACER OVER UPLOADED TECH PASSPORT ====================
function renderInteractive2DPlanEditor(containerId) {
  const host = document.getElementById(containerId);
  if (!host || typeof state === "undefined") return;
  const fl = state.tpFloor || 1;
  const geo = getSceneGeometry();
  const flZones = geo.zones.filter(z => z.floor === fl);
  const flWalls = geo.walls.filter(w => w.floor === fl);
  const imgSrc = state.tpImgs && state.tpImgs[fl];
  const opacity = typeof state.tpUnderlayOpacity === "number" ? state.tpUnderlayOpacity : 0.35;

  let maxX = 6.5, maxZ = 8.0;
  flZones.forEach(z => { maxX = Math.max(maxX, z.x + z.sx); maxZ = Math.max(maxZ, z.z + z.sz); });
  const pad = 1.0;
  const vbW = maxX + pad * 2, vbH = maxZ + pad * 2;
  const sc = 46; // px per meter
  const svgW = Math.round(vbW * sc), svgH = Math.round(vbH * sc);
  const tx = x => +((x + pad) * sc).toFixed(1);
  const ty = z => +((z + pad) * sc).toFixed(1);

  const imgHtml = imgSrc && opacity > 0.02
    ? `<image href="${imgSrc}" x="${tx(0)}" y="${ty(0)}" width="${+(maxX * sc).toFixed(1)}" height="${+(maxZ * sc).toFixed(1)}" preserveAspectRatio="none" opacity="${opacity}" ${state.tpMirrored ? `transform="translate(${tx(maxX) + tx(0)},0) scale(-1,1)"` : ''} />`
    : "";

  const roomsSvg = flZones.map(z => {
    const isSel = state.selected2dRoomId === z.id;
    const fill = z.mat === "tile" ? "rgba(219,234,254,0.68)" : "rgba(254,243,199,0.58)";
    return `
      <g class="cursor-pointer" onclick="select2dRoom('${z.id}')">
        <rect x="${tx(z.x)}" y="${ty(z.z)}" width="${+(z.sx * sc).toFixed(1)}" height="${+(z.sz * sc).toFixed(1)}"
          fill="${fill}" stroke="${isSel ? '#0284c7' : '#334155'}" stroke-width="${isSel ? 3 : 1.5}" />
        <text x="${tx(z.x + z.sx/2)}" y="${ty(z.z + z.sz/2) - 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#0f172a">${z.name.split(" (")[0]}</text>
        <text x="${tx(z.x + z.sx/2)}" y="${ty(z.z + z.sz/2) + 10}" text-anchor="middle" font-size="10" font-family="monospace" fill="#334155">${z.sx}×${z.sz}м (${z.area} м²)</text>
      </g>`;
  }).join("");

  const wallsSvg = flWalls.map(w => {
    let out = `<line x1="${tx(w.x1)}" y1="${ty(w.z1)}" x2="${tx(w.x2)}" y2="${ty(w.z2)}" stroke="#0f172a" stroke-width="${w.outer ? 4.5 : 2.5}" stroke-linecap="square" />`;
    (w.openings || []).forEach(op => {
      const ox1 = w.x1 + (w.x2 - w.x1) * op.t0, oz1 = w.z1 + (w.z2 - w.z1) * op.t0;
      const ox2 = w.x1 + (w.x2 - w.x1) * op.t1, oz2 = w.z1 + (w.z2 - w.z1) * op.t1;
      if (op.kind === "window") {
        out += `<line x1="${tx(ox1)}" y1="${ty(oz1)}" x2="${tx(ox2)}" y2="${ty(oz2)}" stroke="#0284c7" stroke-width="5.5" />`;
        out += `<line x1="${tx(ox1)}" y1="${ty(oz1)}" x2="${tx(ox2)}" y2="${ty(oz2)}" stroke="#e0f2fe" stroke-width="2" />`;
      } else if (op.kind === "sliding") {
        out += `<line x1="${tx(ox1)}" y1="${ty(oz1)}" x2="${tx(ox2)}" y2="${ty(oz2)}" stroke="#ffffff" stroke-width="5" />`;
        out += `<line x1="${tx(ox1)}" y1="${ty(oz1)}" x2="${tx(ox2)}" y2="${ty(oz2)}" stroke="#0284c7" stroke-width="2.2" stroke-dasharray="4 2" />`;
      } else if (op.kind === "door") {
        out += `<line x1="${tx(ox1)}" y1="${ty(oz1)}" x2="${tx(ox2)}" y2="${ty(oz2)}" stroke="#ffffff" stroke-width="5" />`;
        const dx = ox2 - ox1, dz = oz2 - oz1, len = Math.hypot(dx, dz) || 0.8;
        const dir = op.swing === -1 ? -1 : 1;
        const nx = (-dz / len) * dir, nz = (dx / len) * dir;
        const hx = op.hinge === "end" ? ox2 : ox1, hz = op.hinge === "end" ? oz2 : oz1;
        const lx = op.hinge === "end" ? ox1 : ox2, lz = op.hinge === "end" ? oz1 : oz2;
        const leafX = hx + nx * len, leafZ = hz + nz * len;
        out += `<line x1="${tx(hx)}" y1="${ty(hz)}" x2="${tx(leafX)}" y2="${ty(leafZ)}" stroke="#0f172a" stroke-width="2" />`;
        out += `<path d="M ${tx(lx)} ${ty(lz)} Q ${tx(lx + nx*len*0.85)} ${ty(lz + nz*len*0.85)} ${tx(leafX)} ${ty(leafZ)}" fill="none" stroke="#0284c7" stroke-width="1.2" stroke-dasharray="3 2" />`;
      }
    });
    return out;
  }).join("");

  const selRoom = flZones.find(z => z.id === state.selected2dRoomId) || flZones[0];

  host.innerHTML = `
    <div class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label class="inline-flex items-center gap-2">
          <span class="text-[var(--muted)]">Подложка фото:</span>
          <input type="range" min="0" max="85" value="${Math.round(opacity * 100)}" oninput="setUnderlayOpacity(this.value)" class="w-24 accent-[var(--primary)]" />
          <span class="font-mono font-semibold">${Math.round(opacity * 100)}%</span>
        </label>
        <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span class="inline-flex items-center gap-1"><span class="w-3 h-1 bg-[#0284c7] inline-block"></span>Окно</span>
          <span class="inline-flex items-center gap-1"><span class="w-3 h-0.5 bg-[#0f172a] inline-block"></span>Дверь</span>
        </div>
      </div>

      <div class="rounded-xl border border-[var(--border)] bg-white p-2 overflow-x-auto">
        <svg viewBox="0 0 ${svgW} ${svgH}" class="w-full h-auto max-h-[380px] block mx-auto" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="bpGrid" width="${sc}" height="${sc}" patternUnits="userSpaceOnUse">
              <path d="M ${sc} 0 L 0 0 0 ${sc}" fill="none" stroke="#e2e8f0" stroke-width="0.8"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#bpGrid)" />
          ${imgHtml}
          ${roomsSvg}
          ${wallsSvg}
        </svg>
      </div>

      ${selRoom && !state.isDemoLayout ? `
        <div class="p-2.5 rounded-xl bg-[var(--surface)] border border-[#0284c7]/50 space-y-2 text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="font-bold text-[#0284c7]">Редактирование комнаты: ${selRoom.name}</div>
            <div class="flex items-center gap-1">
              <button onclick="nudge2dRoom('${selRoom.id}', -0.2, 0)" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-bold">←</button>
              <button onclick="nudge2dRoom('${selRoom.id}', 0, -0.2)" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-bold">↑</button>
              <button onclick="nudge2dRoom('${selRoom.id}', 0, 0.2)" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-bold">↓</button>
              <button onclick="nudge2dRoom('${selRoom.id}', 0.2, 0)" class="px-2 py-0.5 rounded bg-[var(--card)] border border-[var(--border)] font-bold">→</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span class="text-[var(--muted)] font-semibold">Окна:</span>
            ${[["top","Верх"],["right","Право"],["bottom","Низ"],["left","Лево"]].map(([side, lbl]) => {
              const on = Array.isArray(selRoom.windows) && selRoom.windows.includes(side);
              return `<button onclick="toggle2dRoomWindow('${selRoom.id}','${side}')" class="px-2 py-0.5 rounded border ${on ? 'bg-[#0284c7] text-white border-[#0284c7] font-semibold' : 'bg-[var(--card)] border-[var(--border)]'}">${on ? '✓ ' : '+ '}${lbl}</button>`;
            }).join("")}
            <span class="text-[var(--muted)] font-semibold ml-1">Дверь:</span>
            ${[["top","Верх"],["right","Право"],["bottom","Низ"],["left","Лево"]].map(([side, lbl]) => {
              const on = selRoom.doorSide === side;
              return `<button onclick="set2dRoomDoorSide('${selRoom.id}','${side}')" class="px-2 py-0.5 rounded border ${on ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)] font-semibold' : 'bg-[var(--card)] border-[var(--border)]'}">${lbl}</button>`;
            }).join("")}
          </div>
        </div>` : `
        <div class="text-[11px] text-[var(--muted)]">
          ${state.isDemoLayout ? 'Активен эталонный 2-этажный план. Выберите шаблон квартиры выше или нажмите «+ Добавить комнату» / «С нуля», чтобы двигать стены, окна и двери под свой техпаспорт.' : 'Кликните по любой комнате на плане, чтобы подвинуть её, добавить окна или переставить дверь.'}
        </div>`}
    </div>
  `;
}

// ==================== 7. PER-ROOM CLIENT FURNITURE CUSTOMIZER ====================
const ROOM_FURNITURE_PRESETS = [
  { id: "bed_180",     icon: "🛏", name: "Мастер-спальня (180×200)", desc: "Кровать 180×200, 2 тумбы вдали от окна, шкаф и ТВ" },
  { id: "bed_160",     icon: "🛏", name: "Спальня (160×200)",        desc: "Кровать 160×200, 2 тумбы, шкаф и ТВ напротив" },
  { id: "kids_study",  icon: "🧸", name: "Детская / Учебная",        desc: "Кровать 120×200, стол у окна, шкаф и стеллаж" },
  { id: "home_office", icon: "💻", name: "Кабинет / Гостевая",       desc: "Рабочий стол 1.4 м у окна, кресло, диван и шкаф" },
  { id: "living_tv",   icon: "🛋", name: "Гостиная + ТВ",            desc: "Диван, журнальный столик, ТВ-зона и ковёр" },
  { id: "kitchen_l",   icon: "🍳", name: "Кухня + Столовая",         desc: "Гарнитур, холодильник и обеденный стол" },
  { id: "bath_tub",    icon: "🛁", name: "Ванная (с ванной)",        desc: "Ванна 170×75, раковина с тумбой, унитаз" },
  { id: "bath_shower", icon: "🚿", name: "Санузел (с душем)",        desc: "Душ 90×90, раковина, унитаз и стиральная колонна" },
  { id: "wardrobe_rm", icon: "🚪", name: "Гардеробная / Хранение",   desc: "Встроенные стеллажи и комод по периметру" },
  { id: "empty",       icon: "✨", name: "Пустая (соберу сам)",      desc: "Убрать всё в комнате и расставить вручную в 3D" }
];

function clearRoomFurniture(roomName, floor) {
  if (typeof state === "undefined" || !Array.isArray(state.furniture)) return;
  const geo = getSceneGeometry();
  const z = geo.zones.find(r => r.name === roomName && r.floor === Number(floor))
         || geo.zones.find(r => r.name === roomName);
  if (!z) return;
  state.furniture = state.furniture.filter(f => {
    if (f.locked) return true;
    if (f.floor !== z.floor) return true;
    const cx = f.x + f.w / 2, cz = f.z + f.d / 2;
    const inside = cx >= z.x - 0.08 && cx <= z.x + z.sx + 0.08 && cz >= z.z - 0.08 && cz <= z.z + z.sz + 0.08;
    return !inside;
  });
  state.selectedFurnId = null;
}

function populateRoomWithPreset(roomName, floor, presetId) {
  const geo = getSceneGeometry();
  const r = geo.zones.find(z => z.name === roomName && z.floor === Number(floor))
         || geo.zones.find(z => z.name === roomName);
  if (!r) return;

  clearRoomFurniture(r.name, r.floor);
  if (presetId === "empty") return;

  const fl = r.floor;
  const swBoxes = getDoorSweepBoxes(geo.walls, fl);
  const rx0 = r.x + 0.08, rz0 = r.z + 0.08, rx1 = r.x + r.sx - 0.08, rz1 = r.z + r.sz - 0.08;
  const rw = rx1 - rx0, rd = rz1 - rz0;
  const stamp = Date.now();
  let seq = 0;
  const push = (obj) => {
    state.furniture.push({ id: `rm_${stamp}_${seq++}`, userAdded: true, floor: fl, ...obj });
  };
  const isClear = (x, z, w, d, pad = 0.06) => {
    if (x < r.x + 0.02 || z < r.z + 0.02 || x + w > r.x + r.sx - 0.02 || z + d > r.z + r.sz - 0.02) return false;
    const box = { x, z, w, d };
    for (const db of swBoxes) { if (rectsOverlap(box, db, pad)) return false; }
    return true;
  };

  // Detect windows on this room's perimeter walls (works for BOTH demo & custom rooms!)
  const hasWinSide = (side) => {
    if (Array.isArray(r.windows) && r.windows.includes(side)) return true;
    return geo.walls.some(w => {
      if (w.floor !== fl) return false;
      const hasW = (w.openings || []).some(o => o.kind === "window");
      if (!hasW) return false;
      if (side === "top")    return Math.abs(w.z1 - r.z) < 0.15 && Math.abs(w.z2 - r.z) < 0.15 && Math.max(w.x1, w.x2) > r.x + 0.3 && Math.min(w.x1, w.x2) < r.x + r.sx - 0.3;
      if (side === "bottom") return Math.abs(w.z1 - (r.z + r.sz)) < 0.15 && Math.abs(w.z2 - (r.z + r.sz)) < 0.15 && Math.max(w.x1, w.x2) > r.x + 0.3 && Math.min(w.x1, w.x2) < r.x + r.sx - 0.3;
      if (side === "left")   return Math.abs(w.x1 - r.x) < 0.15 && Math.abs(w.x2 - r.x) < 0.15 && Math.max(w.z1, w.z2) > r.z + 0.3 && Math.min(w.z1, w.z2) < r.z + r.sz - 0.3;
      if (side === "right")  return Math.abs(w.x1 - (r.x + r.sx)) < 0.15 && Math.abs(w.x2 - (r.x + r.sx)) < 0.15 && Math.max(w.z1, w.z2) > r.z + 0.3 && Math.min(w.z1, w.z2) < r.z + r.sz - 0.3;
      return false;
    });
  };
  const topWin = hasWinSide("top"), botWin = hasWinSide("bottom"), leftWin = hasWinSide("left"), rightWin = hasWinSide("right");

  if (presetId === "bed_180" || presetId === "bed_160" || presetId === "kids_study") {
    const isKids = presetId === "kids_study";
    const bedW = Math.min(presetId === "bed_180" ? 2.12 : 2.04, Math.max(1.88, rw - 0.80));
    const bedD = isKids ? 1.24 : (presetId === "bed_180" ? Math.min(1.88, rd - 1.15) : Math.min(1.64, rd - 1.15));
    const headRight = leftWin && !rightWin;
    const bedX = headRight ? +(rx1 - bedW).toFixed(2) : rx0;
    const tPad = topWin ? 0.78 : 0.18;
    const bPad = botWin ? 0.78 : 0.18;
    const bedZ = +(Math.max(rz0 + tPad, Math.min(rz1 - bPad - bedD, rz0 + (rd - bedD) * 0.48))).toFixed(2);
    const gidB = `rm_bed_${stamp}`;
    const lbl = isKids ? "Кровать 120×200" : (presetId === "bed_180" ? "Кровать 180×200" : "Кровать 160×200");

    push({ role: isKids ? "kids_rug" : "rug", label: "Ковёр", x: +(headRight ? bedX - 0.20 : bedX + 0.25).toFixed(2), y: 0.01, z: +(bedZ - 0.20).toFixed(2), w: +Math.min(2.15, rw - 0.40).toFixed(2), h: 0.02, d: +Math.min(2.25, bedD + 0.45).toFixed(2) });
    push({ role: "bed_frame", label: lbl, groupId: gidB, x: bedX, y: 0, z: bedZ, w: +bedW.toFixed(2), h: 0.38, d: +bedD.toFixed(2) });
    push({ role: "mattress", label: lbl, groupId: gidB, x: +(bedX + 0.06).toFixed(2), y: 0.38, z: +(bedZ + 0.06).toFixed(2), w: +(bedW - 0.12).toFixed(2), h: 0.18, d: +(bedD - 0.12).toFixed(2) });
    const pilX = headRight ? +(bedX + bedW - 0.50).toFixed(2) : +(bedX + 0.14).toFixed(2);
    if (isKids) {
      push({ role: "kids_pillow", label: lbl, groupId: gidB, x: pilX, y: 0.56, z: +(bedZ + 0.16).toFixed(2), w: 0.38, h: 0.14, d: 0.88 });
    } else {
      push({ role: "bed_pillow", label: lbl, groupId: gidB, x: pilX, y: 0.56, z: +(bedZ + 0.16).toFixed(2), w: 0.38, h: 0.14, d: 0.58 });
      push({ role: "bed_pillow", label: lbl, groupId: gidB, x: pilX, y: 0.56, z: +(bedZ + bedD - 0.74).toFixed(2), w: 0.38, h: 0.14, d: 0.58 });
    }
    const nsX = headRight ? +(rx1 - 0.48).toFixed(2) : rx0;
    if (bedZ - 0.54 >= rz0 + (topWin ? 0.62 : 0.05) && isClear(nsX, bedZ - 0.54, 0.46, 0.46, 0.04)) {
      push({ role: "wood_mid", label: "Прикроватная тумба 1", x: nsX, y: 0, z: +(bedZ - 0.54).toFixed(2), w: 0.46, h: 0.52, d: 0.46 });
    }
    if (bedZ + bedD + 0.54 <= rz1 - (botWin ? 0.62 : 0.05) && isClear(nsX, bedZ + bedD + 0.08, 0.46, 0.46, 0.04)) {
      push({ role: "wood_mid", label: "Прикроватная тумба 2", x: nsX, y: 0, z: +(bedZ + bedD + 0.08).toFixed(2), w: 0.46, h: 0.52, d: 0.46 });
    }
    const tvX = headRight ? rx0 : +(rx1 - 0.08).toFixed(2);
    const tvZ = +(bedZ + (bedD - 1.12) / 2).toFixed(2);
    if (isClear(tvX, tvZ, 0.08, 1.12, 0.25)) {
      push({ role: "tv_screen", label: "ТВ 50″", x: tvX, y: 1.08, z: tvZ, w: 0.08, h: 0.70, d: 1.12 });
    }
    if (isKids && isClear(rx0 + 0.72, rz0 + 0.08, 1.38, 0.58, 0.06)) {
      push({ role: "kids_desk", label: "Учебный стол у окна", x: +(rx0 + 0.72).toFixed(2), y: 0, z: +(rz0 + 0.08).toFixed(2), w: 1.38, h: 0.74, d: 0.58 });
      push({ role: "chair", label: "Стул учебный", x: +(rx0 + 1.18).toFixed(2), y: 0, z: +(rz0 + 0.72).toFixed(2), w: 0.44, h: 0.80, d: 0.44 });
    }
    const wLen = Math.min(1.85, rw * 0.55);
    if (isClear(rx0 + 0.02, rz1 - 0.58, wLen, 0.58, 0.10)) {
      push({ role: "wardrobe", label: "Шкаф-купе", x: +(rx0 + 0.02).toFixed(2), y: 0, z: +(rz1 - 0.58).toFixed(2), w: +wLen.toFixed(2), h: 2.45, d: 0.58 });
    }
  } else if (presetId === "home_office") {
    const deskZ = topWin ? +(rz0 + 0.10).toFixed(2) : +(rz0 + 0.35).toFixed(2);
    const deskW = Math.min(1.50, rw * 0.55);
    push({ role: "desk", label: "Рабочий стол", x: +(rx0 + (rw - deskW) / 2).toFixed(2), y: 0, z: deskZ, w: +deskW.toFixed(2), h: 0.75, d: 0.65 });
    push({ role: "chair", label: "Кресло кабинета", x: +(rx0 + rw / 2 - 0.24).toFixed(2), y: 0, z: +(deskZ + 0.72).toFixed(2), w: 0.48, h: 0.88, d: 0.48 });
    const sfD = Math.min(1.90, rd * 0.45);
    if (isClear(rx0, rz1 - sfD - 0.15, 0.90, sfD, 0.08)) {
      const gidS = `rm_sf_${stamp}`;
      push({ role: "sofa_base", label: "Диван-кровать", groupId: gidS, x: rx0, y: 0, z: +(rz1 - sfD - 0.15).toFixed(2), w: 0.90, h: 0.42, d: +sfD.toFixed(2) });
      push({ role: "sofa_back", label: "Диван-кровать", groupId: gidS, x: rx0, y: 0.42, z: +(rz1 - sfD - 0.15).toFixed(2), w: 0.22, h: 0.38, d: +sfD.toFixed(2) });
    }
    if (isClear(rx1 - 0.60, rz0 + 1.15, 0.58, Math.min(1.80, rd * 0.45), 0.08)) {
      push({ role: "wardrobe", label: "Стеллаж / Шкаф", x: +(rx1 - 0.60).toFixed(2), y: 0, z: +(rz0 + 1.15).toFixed(2), w: 0.58, h: 2.35, d: +Math.min(1.80, rd * 0.45).toFixed(2) });
    }
  } else if (presetId === "living_tv") {
    const sfD = Math.min(2.40, rd * 0.52);
    const tvZ = +(rz0 + (rd - sfD) * 0.48).toFixed(2);
    const gidTv = `rm_tv_${stamp}`, gidS = `rm_sf_${stamp}`;
    push({ role: "tv_panel", label: "ТВ-зона 65″", groupId: gidTv, x: rx0, y: 0.45, z: tvZ, w: 0.06, h: 2.00, d: +Math.min(2.10, sfD).toFixed(2) });
    push({ role: "wood_mid", label: "ТВ-зона 65″", groupId: gidTv, x: +(rx0 + 0.06).toFixed(2), y: 0.22, z: +(tvZ + 0.08).toFixed(2), w: 0.38, h: 0.34, d: +Math.min(1.94, sfD - 0.16).toFixed(2) });
    push({ role: "tv_screen", label: "ТВ-зона 65″", groupId: gidTv, x: +(rx0 + 0.07).toFixed(2), y: 1.08, z: +(tvZ + 0.25).toFixed(2), w: 0.06, h: 0.84, d: 1.45 });
    const sfX = +(Math.min(rx1 - 1.00, rx0 + Math.max(1.95, rw * 0.55))).toFixed(2);
    push({ role: "rug", label: "Ковёр гостиной", x: +(rx0 + 0.65).toFixed(2), y: 0.01, z: +(tvZ - 0.10).toFixed(2), w: +Math.max(1.4, sfX - rx0 - 0.45).toFixed(2), h: 0.02, d: +(sfD + 0.20).toFixed(2) });
    push({ role: "sofa_base", label: "Диван гостиной", groupId: gidS, x: sfX, y: 0, z: tvZ, w: 0.94, h: 0.42, d: +sfD.toFixed(2) });
    push({ role: "sofa_back", label: "Диван гостиной", groupId: gidS, x: +(sfX + 0.70).toFixed(2), y: 0.42, z: tvZ, w: 0.24, h: 0.38, d: +sfD.toFixed(2) });
    push({ role: "table_top", label: "Журнальный столик", x: +(rx0 + 1.05).toFixed(2), y: 0, z: +(tvZ + sfD * 0.28).toFixed(2), w: 0.75, h: 0.38, d: 0.96 });
  } else if (presetId === "kitchen_l") {
    const kD = Math.min(2.60, rd - 0.40);
    const gidK = `rm_k_${stamp}`;
    push({ role: "kitchen_low", label: "Кухня (гарнитур)", groupId: gidK, x: rx0, y: 0, z: rz0, w: 0.60, h: 0.84, d: +kD.toFixed(2) });
    push({ role: "kitchen_counter", label: "Кухня (гарнитур)", groupId: gidK, x: rx0, y: 0.84, z: rz0, w: 0.62, h: 0.05, d: +kD.toFixed(2) });
    push({ role: "kitchen_tall", label: "Холодильник / пенал", x: rx0, y: 0, z: +(rz0 + kD + 0.04).toFixed(2), w: 0.62, h: 2.25, d: 0.64 });
    if (isClear(rx1 - 1.32, rz0 + 1.05, 1.25, 0.78, 0.10)) {
      const gidT = `rm_kt_${stamp}`;
      push({ role: "table_top", label: "Обеденный стол", groupId: gidT, x: +(rx1 - 1.32).toFixed(2), y: 0.70, z: +(rz0 + 1.05).toFixed(2), w: 1.25, h: 0.06, d: 0.78 });
      push({ role: "wood_dark", label: "Обеденный стол", groupId: gidT, x: +(rx1 - 1.12).toFixed(2), y: 0, z: +(rz0 + 1.20).toFixed(2), w: 0.85, h: 0.70, d: 0.48 });
    }
  } else if (presetId === "bath_tub" || presetId === "bath_shower") {
    if (presetId === "bath_tub") {
      push({ role: "bath_tub", label: "Ванна 170×75", x: +(rx1 - 0.75).toFixed(2), y: 0, z: rz0, w: 0.75, h: 0.58, d: +Math.min(1.70, rd - 0.08).toFixed(2) });
    } else {
      const gidSh = `rm_sh_${stamp}`;
      push({ role: "bath_tub", label: "Душевая 90×90", groupId: gidSh, x: +(rx1 - 0.90).toFixed(2), y: 0, z: rz0, w: 0.90, h: 0.14, d: 0.90 });
      push({ role: "shower_glass", label: "Душевая 90×90", groupId: gidSh, x: +(rx1 - 0.90).toFixed(2), y: 0.14, z: +(rz0 + 0.90).toFixed(2), w: 0.90, h: 1.98, d: 0.04 });
      if (isClear(rx1 - 0.64, rz1 - 0.64, 0.62, 0.62, 0.04)) {
        push({ role: "bath_tub", label: "Колонна стиралка+сушка", x: +(rx1 - 0.64).toFixed(2), y: 0, z: +(rz1 - 0.64).toFixed(2), w: 0.62, h: 1.76, d: 0.62 });
      }
    }
    const vanW = Math.min(0.85, Math.max(0.55, rw * 0.36));
    if (isClear(rx0, rz1 - 0.54, vanW, 0.52, 0.05)) {
      push({ role: "vanity", label: "Раковина с тумбой", x: rx0, y: 0, z: +(rz1 - 0.54).toFixed(2), w: +vanW.toFixed(2), h: 0.85, d: 0.52 });
    }
    if (isClear(rx0, rz0 + 0.12, 0.42, 0.56, 0.05)) {
      push({ role: "bath_tub", label: "Унитаз (инсталляция)", x: rx0, y: 0, z: +(rz0 + 0.12).toFixed(2), w: 0.42, h: 0.44, d: 0.56 });
    }
  } else if (presetId === "wardrobe_rm") {
    push({ role: "wardrobe", label: "Стеллажи гардеробной", x: +(rx1 - 0.58).toFixed(2), y: 0, z: rz0, w: 0.58, h: 2.50, d: +Math.max(1.2, rd - 0.10).toFixed(2) });
    if (rw >= 1.65) {
      push({ role: "wood_mid", label: "Комод гардеробной", x: rx0, y: 0, z: +(rz0 + 0.25).toFixed(2), w: 0.46, h: 0.85, d: +Math.min(1.40, rd * 0.55).toFixed(2) });
    }
  }
}

// ==================== 8. UNIVERSAL MULTI-FLOOR STAIRWELL GEOMETRY ====================
function getStairwellInfo(geo) {
  if (!geo || !geo.zones) return null;
  const f1 = geo.zones.filter(z => z.floor === 1);
  const f2 = geo.zones.filter(z => z.floor === 2);
  if (!f1.length || !f2.length) return null;

  // Prefer explicit stair room on F1/F2
  const st1 = f1.find(z => (z.id || "").includes("stair") || (z.name || "").toLowerCase().includes("лестн"));
  const st2 = f2.find(z => (z.id || "").includes("stair") || (z.name || "").toLowerCase().includes("лестн"));
  const host = st1 || f1.find(z => z.type === "hall") || f1[0];
  if (!host) return null;

  // Compute crisp U-shaped stairwell shaft inside host room (leaving corridor landing clear on right side!)
  const pad = 0.10;
  const maxW = Math.min(2.85, Math.max(1.90, host.sx * 0.60));
  const maxD = Math.min(2.08, Math.max(1.65, host.sz - 2 * pad));
  const x = +(host.x + pad).toFixed(2);
  const z = +(host.z + (host.sz - maxD) / 2).toFixed(2);
  const w = +maxW.toFixed(2);
  const d = +maxD.toFixed(2);
  return {
    x, z, w, d,
    x1: +(x + w).toFixed(2),
    z1: +(z + d).toFixed(2),
    hostF1Id: host.id,
    hostF2Id: st2 ? st2.id : (f2.find(r => r.type === "hall")?.id || f2[0].id)
  };
}

// ==================== 9. REAL-TIME SOLID COLLISION & MAGNETIC WALL-SNAP PHYSICS ====================
function getSolidWallSegments(geo, floor) {
  const segs = [];
  (geo.walls || []).forEach(w => {
    if (w.floor !== floor) return;
    const ht = w.outer ? 0.07 : 0.045;
    const isVert = Math.abs(w.x1 - w.x2) < 0.05;
    const isHoriz = Math.abs(w.z1 - w.z2) < 0.05;
    if (!isVert && !isHoriz) return;
    const len = Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
    if (len < 0.08) return;

    // Split around wide open portals so furniture can pass through open archways/portals
    const portals = (w.openings || []).filter(o => o.kind === "portal").sort((a, b) => a.t0 - b.t0);
    const spans = [];
    let cur = 0;
    portals.forEach(p => {
      if (p.t0 > cur + 0.02) spans.push([cur, p.t0]);
      cur = Math.max(cur, p.t1);
    });
    if (cur < 0.98) spans.push([cur, 1]);

    spans.forEach(([t0, t1]) => {
      if (isVert) {
        const zA = w.z1 + (w.z2 - w.z1) * t0;
        const zB = w.z1 + (w.z2 - w.z1) * t1;
        segs.push({ orient: "v", coord: w.x1, min: Math.min(zA, zB), max: Math.max(zA, zB), ht, outer: !!w.outer });
      } else {
        const xA = w.x1 + (w.x2 - w.x1) * t0;
        const xB = w.x1 + (w.x2 - w.x1) * t1;
        segs.push({ orient: "h", coord: w.z1, min: Math.min(xA, xB), max: Math.max(xA, xB), ht, outer: !!w.outer });
      }
    });
  });
  return segs;
}

function resolveFurniturePhysics(geo, members, bnd, dx, dz, pb, opts = {}) {
  const floor = members[0].floor;
  const isRug = members.every(m => m.role === "rug" || m.role === "kids_rug");
  const snapDist = opts.snap === false ? 0 : (opts.snapDist ?? 0.13);
  const segs = getSolidWallSegments(geo, floor);
  const memberIds = new Set(members.map(m => m.id));

  // Build other solid furniture obstacles on the same floor with overlapping Y height
  const obstacles = [];
  if (!isRug) {
    const by0 = bnd.y, by1 = bnd.y + bnd.h;
    const isChair = members.every(m => m.role === "chair");
    (geo.furniture || []).forEach(f => {
      if (f.floor !== floor || memberIds.has(f.id)) return;
      if (f.role === "rug" || f.role === "kids_rug" || f.role === "stairs") return;
      if (isChair && f.role === "table_top") return; // allow tucking chair under table
      const fy0 = f.y, fy1 = f.y + f.h;
      if (fy1 <= by0 + 0.08 || fy0 >= by1 - 0.08) return; // vertically clear (e.g. TV over console)
      obstacles.push({ x0: f.x, x1: f.x + f.w, z0: f.z, z1: f.z + f.d, label: f.label });
    });
  }

  let x0 = bnd.x, x1 = bnd.x + bnd.w;
  let z0 = bnd.z, z1 = bnd.z + bnd.d;
  let snappedX = false, snappedZ = false, blocked = false;

  // --- AXIS 1: RESOLVE X ---
  let tx0 = Math.max(pb.minX, Math.min(pb.maxX - bnd.w, x0 + dx));
  let tx1 = tx0 + bnd.w;

  // Solid vertical wall barrier (cannot pass through walls!)
  segs.forEach(s => {
    if (s.orient !== "v") return;
    if (z1 <= s.min + 0.05 || z0 >= s.max - 0.05) return;
    const leftFace = s.coord - s.ht;
    const rightFace = s.coord + s.ht;
    if (x1 <= leftFace + 0.04 && tx1 > leftFace) {
      tx1 = leftFace; tx0 = tx1 - bnd.w; blocked = true; snappedX = true;
    } else if (x0 >= rightFace - 0.04 && tx0 < rightFace) {
      tx0 = rightFace; tx1 = tx0 + bnd.w; blocked = true; snappedX = true;
    }
  });

  // Solid furniture-to-furniture barrier along X
  obstacles.forEach(o => {
    if (z1 <= o.z0 + 0.04 || z0 >= o.z1 - 0.04) return;
    if (x1 <= o.x0 + 0.04 && tx1 > o.x0) {
      tx1 = o.x0; tx0 = tx1 - bnd.w; blocked = true;
    } else if (x0 >= o.x1 - 0.04 && tx0 < o.x1) {
      tx0 = o.x1; tx1 = tx0 + bnd.w; blocked = true;
    }
  });

  // Magnetic wall-snap along X when user drags close to a wall face!
  if (snapDist > 0 && Math.abs(dx) > 0.001 && !snappedX) {
    let bestDelta = Infinity, bestX0 = tx0;
    segs.forEach(s => {
      if (s.orient !== "v") return;
      if (z1 <= s.min + 0.05 || z0 >= s.max - 0.05) return;
      const leftFace = s.coord - s.ht;
      const rightFace = s.coord + s.ht;
      // Only snap in direction of travel or very close
      const dRight = Math.abs(leftFace - tx1);
      if (dx > 0 && dRight <= snapDist && tx1 <= leftFace + 0.02 && dRight < bestDelta) {
        bestDelta = dRight; bestX0 = leftFace - bnd.w;
      }
      const dLeft = Math.abs(tx0 - rightFace);
      if (dx < 0 && dLeft <= snapDist && tx0 >= rightFace - 0.02 && dLeft < bestDelta) {
        bestDelta = dLeft; bestX0 = rightFace;
      }
    });
    if (bestDelta < Infinity) { tx0 = bestX0; tx1 = tx0 + bnd.w; snappedX = true; }
  }

  x0 = tx0; x1 = tx1;

  // --- AXIS 2: RESOLVE Z ---
  let tz0 = Math.max(pb.minZ, Math.min(pb.maxZ - bnd.d, z0 + dz));
  let tz1 = tz0 + bnd.d;

  // Solid horizontal wall barrier
  segs.forEach(s => {
    if (s.orient !== "h") return;
    if (x1 <= s.min + 0.05 || x0 >= s.max - 0.05) return;
    const topFace = s.coord - s.ht;
    const botFace = s.coord + s.ht;
    if (z1 <= topFace + 0.04 && tz1 > topFace) {
      tz1 = topFace; tz0 = tz1 - bnd.d; blocked = true; snappedZ = true;
    } else if (z0 >= botFace - 0.04 && tz0 < botFace) {
      tz0 = botFace; tz1 = tz0 + bnd.d; blocked = true; snappedZ = true;
    }
  });

  // Solid furniture-to-furniture barrier along Z
  obstacles.forEach(o => {
    if (x1 <= o.x0 + 0.04 || x0 >= o.x1 - 0.04) return;
    if (z1 <= o.z0 + 0.04 && tz1 > o.z0) {
      tz1 = o.z0; tz0 = tz1 - bnd.d; blocked = true;
    } else if (z0 >= o.z1 - 0.04 && tz0 < o.z1) {
      tz0 = o.z1; tz1 = tz0 + bnd.d; blocked = true;
    }
  });

  // Magnetic wall-snap along Z
  if (snapDist > 0 && Math.abs(dz) > 0.001 && !snappedZ) {
    let bestDelta = Infinity, bestZ0 = tz0;
    segs.forEach(s => {
      if (s.orient !== "h") return;
      if (x1 <= s.min + 0.05 || x0 >= s.max - 0.05) return;
      const topFace = s.coord - s.ht;
      const botFace = s.coord + s.ht;
      const dBot = Math.abs(topFace - tz1);
      if (dz > 0 && dBot <= snapDist && tz1 <= topFace + 0.02 && dBot < bestDelta) {
        bestDelta = dBot; bestZ0 = topFace - bnd.d;
      }
      const dTop = Math.abs(tz0 - botFace);
      if (dz < 0 && dTop <= snapDist && tz0 >= botFace - 0.02 && dTop < bestDelta) {
        bestDelta = dTop; bestZ0 = botFace;
      }
    });
    if (bestDelta < Infinity) { tz0 = bestZ0; tz1 = tz0 + bnd.d; snappedZ = true; }
  }

  return {
    dx: +(x0 - bnd.x).toFixed(3),
    dz: +(tz0 - bnd.z).toFixed(3),
    snapped: snappedX || snappedZ,
    blocked
  };
}

function resolvePointWallSnap(geo, pt, nx, nz) {
  // Snap wall-mounted points (sockets, switches, TV, sconces, mirrors, AC) neatly onto nearest wall face within 14cm
  const isWallMounted = pt.kind !== "light" || pt.lightType === "sconce" || pt.lightType === "mirror";
  if (!isWallMounted) return { x: nx, z: nz, snapped: false };
  const segs = getSolidWallSegments(geo, pt.floor);
  let bestD = 0.14, bx = nx, bz = nz, snapped = false;
  segs.forEach(s => {
    if (s.orient === "v" && nz >= s.min - 0.05 && nz <= s.max + 0.05) {
      const fL = s.coord - s.ht - 0.01, fR = s.coord + s.ht + 0.01;
      if (Math.abs(nx - fL) < bestD) { bestD = Math.abs(nx - fL); bx = fL; bz = nz; snapped = true; }
      if (Math.abs(nx - fR) < bestD) { bestD = Math.abs(nx - fR); bx = fR; bz = nz; snapped = true; }
    } else if (s.orient === "h" && nx >= s.min - 0.05 && nx <= s.max + 0.05) {
      const fT = s.coord - s.ht - 0.01, fB = s.coord + s.ht + 0.01;
      if (Math.abs(nz - fT) < bestD) { bestD = Math.abs(nz - fT); bx = nx; bz = fT; snapped = true; }
      if (Math.abs(nz - fB) < bestD) { bestD = Math.abs(nz - fB); bx = nx; bz = fB; snapped = true; }
    }
  });
  return { x: +bx.toFixed(2), z: +bz.toFixed(2), snapped };
}


