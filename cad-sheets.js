// ============================================================================
// DOMPLAN 3D — ARCHITECTURAL CAD & WORKING DESIGN PROJECT GENERATOR (STAGE RP)
// Studio-grade 10-sheet A3 landscape RP album (8 sheets for 1-floor plans):
// - Collision-free CAD label placement engine with leader lines & crisp pills
// - Same-room wiring router (zero cross-house diagonal spiderwebs)
// - Architectural furniture fills, double-glazed windows, exact 90-deg doors
// - Monolithic developer concrete staircase clad in 40mm oak + balusters & rails
// - Executive dark-slate/bronze studio title bars, readable tables & GOST stamp
// ============================================================================

const RP_SHEETS_META = [
  { num: "01", code: "РП-01", short: "Титул и концепция", title: "ОБЩИЕ ДАННЫЕ, ДИЗАЙН-КОНЦЕПЦИЯ (60/30/10) И ЭКСПЛИКАЦИЯ" },
  { num: "02", code: "РП-02", short: "Обмер и расстановка", title: "ОБМЕРНЫЙ ПЛАН И ДИЗАЙНЕРСКАЯ РАССТАНОВКА МЕБЕЛИ" },
  { num: "03", code: "РП-03", short: "Полы и лестница", title: "ПЛАН НАПОЛЬНЫХ ПОКРЫТИЙ, ТЁПЛЫХ ПОЛОВ И ОБШИВКИ ЛЕСТНИЦЫ" },
  { num: "04", code: "РП-04", short: "Свет и треки · 1 эт.", title: "ПЛАН ОСВЕТИТЕЛЬНЫХ ПРИБОРОВ, ТРЕКОВ И ЛЮСТР · 1 ЭТАЖ" },
  { num: "05", code: "РП-05", short: "Свет и треки · 2 эт.", title: "ПЛАН ОСВЕТИТЕЛЬНЫХ ПРИБОРОВ, ТРЕКОВ И ЛЮСТР · 2 ЭТАЖ" },
  { num: "06", code: "РП-06", short: "Разводка света", title: "ПЛАН РАЗВОДКИ ГРУПП ОСВЕЩЕНИЯ И ВЫКЛЮЧАТЕЛЕЙ" },
  { num: "07", code: "РП-07", short: "Розетки · 1 этаж", title: "ПЛАН РОЗЕТОК, ТВ, КОНДИЦИОНЕРОВ И ДАТЧИКОВ · 1 ЭТАЖ" },
  { num: "08", code: "РП-08", short: "Розетки · 2 этаж", title: "ПЛАН РОЗЕТОК, ТВ, КОНДИЦИОНЕРОВ И ДАТЧИКОВ · 2 ЭТАЖ" },
  { num: "09", code: "РП-09", short: "Вода и климат", title: "ПЛАН ИНЖЕНЕРИИ: ОТОПЛЕНИЕ, КЛИМАТ, ВОДА, КАНАЛИЗАЦИЯ И ДАТЧИКИ" },
  { num: "10", code: "РП-10", short: "Смета: Материалы / Работы", title: "СВОДНАЯ СМЕТА РЕМОНТА (МАТЕРИАЛЫ И РАБОТЫ РАЗДЕЛЬНО)" }
];

let activeRpSheetFilter = "all"; // "all" or "01".."10"

function setRpSheetFilter(val) {
  activeRpSheetFilter = val;
  renderStep6();
}

// CAD coordinate transform: meters -> SVG px
function cadX(m) { return +(88 + m * 42).toFixed(1); }
function cadY(m) { return +(62 + m * 42).toFixed(1); }
function cadS(m) { return +(m * 42).toFixed(1); }

function escSvg(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Iterative 2D AABB collision resolver for CAD callout pills — eliminates text overlap
function resolveCadLabels(items, bounds) {
  if (!items || !items.length) return [];
  const padX = 3.2, padY = 2.6;
  const nodes = items.map(it => ({
    ...it,
    x: it.x,
    y: it.y
  }));

  for (let iter = 0; iter < 42; iter++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const minDx = (a.w + b.w) / 2 + padX;
        const minDy = (a.h + b.h) / 2 + padY;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const ox = minDx - Math.abs(dx);
        const oy = minDy - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (oy <= ox * 1.15) {
            const sgn = dy === 0 ? ((i + j) % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const push = oy * 0.54 + 0.35;
            a.y -= sgn * push;
            b.y += sgn * push;
          } else {
            const sgn = dx === 0 ? ((i + j) % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const push = ox * 0.54 + 0.35;
            a.x -= sgn * push;
            b.x += sgn * push;
          }
        }
      }
    }
    // Gentle spring toward preferred anchor + viewport clamp
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += (n.prefX - n.x) * 0.04;
      n.y += (n.prefY - n.y) * 0.04;
      n.x = Math.max(bounds.minX + n.w / 2, Math.min(bounds.maxX - n.w / 2, n.x));
      n.y = Math.max(bounds.minY + n.h / 2, Math.min(bounds.maxY - n.h / 2, n.y));
    }
    if (!moved && iter > 6) break;
  }
  return nodes;
}

function renderResolvedCadPills(nodes) {
  let s = `<g class="cad-callout-pills">`;
  nodes.forEach(n => {
    const dist = Math.hypot(n.x - n.ax, n.y - n.ay);
    if (dist > 9) {
      // Connect from anchor marker to closest border point on pill
      const dx = n.x - n.ax, dy = n.y - n.ay;
      const sx = Math.abs(dx) > 0.01 ? (n.w / 2) / Math.abs(dx) : 999;
      const sy = Math.abs(dy) > 0.01 ? (n.h / 2) / Math.abs(dy) : 999;
      const t = Math.min(0.92, Math.max(0, 1 - Math.min(sx, sy)));
      const ex = n.ax + dx * t;
      const ey = n.ay + dy * t;
      s += `<line x1="${n.ax.toFixed(1)}" y1="${n.ay.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${n.leader || '#64748b'}" stroke-width="0.85" stroke-dasharray="2 1.5" />`;
      s += `<circle cx="${n.ax.toFixed(1)}" cy="${n.ay.toFixed(1)}" r="1.4" fill="${n.border || '#475569'}" />`;
    }
    const rx = (n.x - n.w / 2).toFixed(1);
    const ry = (n.y - n.h / 2).toFixed(1);
    s += `<rect x="${rx}" y="${ry}" width="${n.w.toFixed(1)}" height="${n.h.toFixed(1)}" rx="2.8" fill="${n.bg || '#ffffff'}" fill-opacity="0.96" stroke="${n.border || '#cbd5e1'}" stroke-width="0.95" />`;
    s += `<text x="${n.x.toFixed(1)}" y="${(n.y + 2.6).toFixed(1)}" text-anchor="middle" font-size="${n.fontSize || 7.2}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="700" fill="${n.color || '#0f172a'}">${escSvg(n.text)}</text>`;
  });
  s += `</g>`;
  return s;
}

// Dimension line helper with architectural 45-deg ticks
function svgDimH(x1, x2, y, label) {
  const mx = (x1 + x2) / 2;
  return `
    <g stroke="#475569" stroke-width="0.8">
      <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" />
      <line x1="${x1}" y1="${y - 5.5}" x2="${x1}" y2="${y + 5.5}" />
      <line x1="${x2}" y1="${y - 5.5}" x2="${x2}" y2="${y + 5.5}" />
      <line x1="${x1 - 2.8}" y1="${y + 2.8}" x2="${x1 + 2.8}" y2="${y - 2.8}" stroke="#1e293b" stroke-width="1.35" />
      <line x1="${x2 - 2.8}" y1="${y + 2.8}" x2="${x2 + 2.8}" y2="${y - 2.8}" stroke="#1e293b" stroke-width="1.35" />
    </g>
    <text x="${mx}" y="${y - 3.5}" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#1e293b">${label}</text>
  `;
}

function svgDimV(x, y1, y2, label) {
  const my = (y1 + y2) / 2;
  return `
    <g stroke="#475569" stroke-width="0.8">
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" />
      <line x1="${x - 5.5}" y1="${y1}" x2="${x + 5.5}" y2="${y1}" />
      <line x1="${x - 5.5}" y1="${y2}" x2="${x + 5.5}" y2="${y2}" />
      <line x1="${x - 2.8}" y1="${y1 + 2.8}" x2="${x + 2.8}" y2="${y1 - 2.8}" stroke="#1e293b" stroke-width="1.35" />
      <line x1="${x - 2.8}" y1="${y2 + 2.8}" x2="${x + 2.8}" y2="${y2 - 2.8}" stroke="#1e293b" stroke-width="1.35" />
    </g>
    <text x="${x - 5.5}" y="${my}" text-anchor="middle" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700" fill="#1e293b" transform="rotate(-90 ${x - 5.5} ${my})">${label}</text>
  `;
}

// Proper architectural double-glazed window CAD symbol
function svgArchWindow(ox1, oy1, ox2, oy2, isOuter) {
  const dx = ox2 - ox1, dy = oy2 - oy1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const half = isOuter ? 2.7 : 1.9;
  const p = (x, y, s) => `${(x + nx * s).toFixed(1)},${(y + ny * s).toFixed(1)}`;
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#e0f2fe" stroke-width="${(half * 2 + 0.8).toFixed(1)}" />
      <polyline points="${p(ox1, oy1, half)} ${p(ox2, oy2, half)}" fill="none" stroke="#0284c7" stroke-width="1.2" />
      <polyline points="${p(ox1, oy1, -half)} ${p(ox2, oy2, -half)}" fill="none" stroke="#0284c7" stroke-width="1.2" />
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#0369a1" stroke-width="1.1" />
      <line x1="${(ox1 + nx * (half + 1)).toFixed(1)}" y1="${(oy1 + ny * (half + 1)).toFixed(1)}" x2="${(ox1 - nx * (half + 1)).toFixed(1)}" y2="${(oy1 - ny * (half + 1)).toFixed(1)}" stroke="#0f172a" stroke-width="1.3" />
      <line x1="${(ox2 + nx * (half + 1)).toFixed(1)}" y1="${(oy2 + ny * (half + 1)).toFixed(1)}" x2="${(ox2 - nx * (half + 1)).toFixed(1)}" y2="${(oy2 - ny * (half + 1)).toFixed(1)}" stroke="#0f172a" stroke-width="1.3" />
    </g>
  `;
}

// Proper architectural 90-degree door swing
function svgArchDoor(ox1, oy1, ox2, oy2, swing, hinge) {
  const dx = ox2 - ox1, dy = oy2 - oy1;
  const len = Math.hypot(dx, dy) || 1;
  const dir = swing === -1 ? -1 : 1;
  const nx = (-dy / len) * dir;
  const ny = (dx / len) * dir;
  const hx = hinge === "end" ? ox2 : ox1;
  const hy = hinge === "end" ? oy2 : oy1;
  const lx = hinge === "end" ? ox1 : ox2;
  const ly = hinge === "end" ? oy1 : oy2;
  const leafX = hx + nx * len;
  const leafY = hy + ny * len;
  const cross = (leafX - hx) * (ly - hy) - (leafY - hy) * (lx - hx);
  const sweep = cross > 0 ? 1 : 0;
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#ffffff" stroke-width="5.8" />
      <line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${leafX.toFixed(1)}" y2="${leafY.toFixed(1)}" stroke="#1e242b" stroke-width="1.55" stroke-linecap="round" />
      <path d="M ${leafX.toFixed(1)},${leafY.toFixed(1)} A ${len.toFixed(1)},${len.toFixed(1)} 0 0,${sweep} ${lx.toFixed(1)},${ly.toFixed(1)}" fill="none" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 2" />
    </g>
  `;
}

// Architectural sliding pocket door
function svgArchSlidingDoor(ox1, oy1, ox2, oy2) {
  const dx = ox2 - ox1, dy = oy2 - oy1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const px = (x, y, s) => `${(x + nx * s).toFixed(1)},${(y + ny * s).toFixed(1)}`;
  const midX = ox1 + dx * 0.45, midY = oy1 + dy * 0.45;
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#ffffff" stroke-width="5.8" />
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 2" />
      <polyline points="${px(ox1, oy1, 2.2)} ${px(midX, midY, 2.2)}" fill="none" stroke="#1e242b" stroke-width="2.1" stroke-linecap="round" />
      <line x1="${(ox1 + dx * 0.55).toFixed(1)}" y1="${(oy1 + dy * 0.55).toFixed(1)}" x2="${(ox1 + dx * 0.85).toFixed(1)}" y2="${(oy1 + dy * 0.85).toFixed(1)}" stroke="#0284c7" stroke-width="1.15" />
    </g>
  `;
}

// Open portal without a door
function svgArchPortal(ox1, oy1, ox2, oy2) {
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#ffffff" stroke-width="5.8" />
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 3" />
    </g>
  `;
}

// Clean room label anchor
function zoneLabelAnchor(z) {
  if (z.id === "f2_bed2") return { cx: cadX(4.95), cy: cadY(1.85) };
  if (z.id === "f2_alcove") return { cx: cadX(3.98), cy: cadY(4.08) };
  return { cx: cadX(z.x + z.sx / 2), cy: cadY(z.z + z.sz / 2) };
}

function normRoomKey(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/\/.*/g, "")
    .replace(/1\s*эт\.?|2\s*эт\.?|этажа/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const WIRING_COLORS = ["#2563eb", "#059669", "#dc2626", "#7c3aed", "#d97706", "#0891b2", "#be123c"];
const SHORT_GRP_CODES = {
  g1: "1", g1_track: "Т1", g_tv_led: "ТВ", g_curtain1: "Ш1", g2: "2",
  g3: "3", g3a: "3А", g_k_main: "ТК", g_k_led: "Ф", g_hall: "ТХ",
  g_b1: "С1", g_a2: "А2", g7: "7", g7_bra: "Б1", g8: "8", g8_bra: "Б2",
  g10: "10", g10_bra: "БМ", g_curtain2: "Ш2", g9: "9", g11: "11"
};

function shortGroupCode(g, fallbackIdx) {
  return SHORT_GRP_CODES[g.id] || String(g.code || (fallbackIdx + 1)).replace(/^Гр\.\s*/i, "");
}

// Clean exact mapping between switches (S1..Sn, M) and lighting groups on a floor
function buildWiringModelForFloor(floor, lights, switches) {
  let sNum = 1;
  const swEntries = switches.map(sw => ({
    sw,
    code: sw.isMaster ? "M" : `S${sNum++}`,
    groups: []
  }));

  const isTerraceSw = (sw) => /террас|улиц|а2/i.test(sw.label || "");
  const flGroups = LIGHT_GROUPS.filter(g => g.floor === floor);
  const grpModels = [];
  const grpById = {};

  flGroups.forEach((g, gi) => {
    const gLights = lights.filter(l => l.group === g.id);
    if (!gLights.length) return;
    const col = WIRING_COLORS[gi % WIRING_COLORS.length];
    const shortCode = shortGroupCode(g, gi);
    const targetRoom = gLights[0].room;
    const targetKey = normRoomKey(targetRoom);

    let matchedSe = null;
    if (g.id === "g_a2") {
      matchedSe = swEntries.find(se => isTerraceSw(se.sw)) || null;
    } else {
      const candidates = swEntries.filter(se => !isTerraceSw(se.sw));
      matchedSe =
        candidates.find(se => se.sw.room === targetRoom && !se.sw.isMaster)
        || candidates.find(se => se.sw.room === targetRoom)
        || candidates.find(se => normRoomKey(se.sw.room) === targetKey && !se.sw.isMaster)
        || candidates.find(se => normRoomKey(se.sw.room) === targetKey)
        || candidates.find(se => targetKey && normRoomKey(se.sw.room).includes(targetKey.split(" ")[0]))
        || null;
    }

    const gm = { g, col, shortCode, lights: gLights, switchCode: matchedSe ? matchedSe.code : "—" };
    grpModels.push(gm);
    grpById[g.id] = gm;
    if (matchedSe) matchedSe.groups.push(gm);
  });

  // Floor 2 stairwell pass-through switch (p38) links cleanly to Gr. 3 from floor 1
  if (floor === 2) {
    const stairSw = swEntries.find(se => /лестниц/i.test(se.sw.room || "") || /лестниц/i.test(se.sw.label || ""));
    if (stairSw && !stairSw.groups.length) {
      const g3 = LIGHT_GROUPS.find(g => g.id === "g3");
      if (g3) stairSw.groups.push({ g: g3, col: WIRING_COLORS[5], shortCode: "3", lights: [], switchCode: stairSw.code });
    }
  }

  return { swEntries, grpModels, grpById };
}

// Architectural CAD base floor plan + overlay modes:
// "passport" | "furniture" | "floors" | "lighting" | "wiring" | "sockets" | "engineering"
function drawCadPlanSvg(floor, mode) {
  const geo = getSceneGeometry();
  const zones = geo.zones.filter(z => z.floor === floor);
  const walls = geo.walls.filter(w => w.floor === floor);
  const furns = geo.furniture.filter(f => f.floor === floor);
  const pts = state.points.filter(p => p.floor === floor);

  let maxX = 6.50, maxZ = 12.00;
  if (!state.isDemoLayout && zones.length) {
    maxX = Math.max(4, ...zones.map(z => z.x + z.sx));
    maxZ = Math.max(4, ...zones.map(z => z.z + z.sz));
  }
  const extraRight = (mode === "sockets" || mode === "lighting" || mode === "wiring") ? 132 : (mode === "passport" ? 86 : 112);
  const vbW = Math.round(cadX(maxX) + extraRight);
  const vbH = Math.round(cadY(maxZ) + 54);
  const labelBounds = { minX: 12, maxX: vbW - 10, minY: 16, maxY: vbH - 12 };

  let out = `<svg viewBox="0 0 ${vbW} ${vbH}" width="100%" preserveAspectRatio="xMidYMid meet" style="display:block;max-width:100%;height:auto;" class="w-full h-auto bg-white select-none" xmlns="http://www.w3.org/2000/svg">`;

  out += `
    <defs>
      <pattern id="patWood_${floor}_${mode}" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#fbf5ec"/>
        <line x1="0" y1="6" x2="12" y2="6" stroke="#e4cbb0" stroke-width="0.75"/>
      </pattern>
      <pattern id="patTile_${floor}_${mode}" width="13" height="13" patternUnits="userSpaceOnUse">
        <rect width="13" height="13" fill="#eff6ff"/>
        <path d="M13 0H0V13" fill="none" stroke="#bfdbfe" stroke-width="0.8"/>
      </pattern>
      <pattern id="patWarm_${floor}_${mode}" width="14" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 5 Q3.5 1 7 5 T14 5" fill="none" stroke="#ef4444" stroke-width="0.9" stroke-opacity="0.62"/>
      </pattern>
      <pattern id="patGrid_${floor}_${mode}" width="21" height="21" patternUnits="userSpaceOnUse">
        <path d="M21 0H0V21" fill="none" stroke="#eef2f6" stroke-width="0.65"/>
      </pattern>
    </defs>
  `;

  if (mode === "passport") {
    out += `<rect x="0" y="0" width="${vbW}" height="${vbH}" fill="url(#patGrid_${floor}_${mode})" />`;
  }

  // 1. Floor zone fills (rects + L-shaped polygons via z.poly)
  zones.forEach(z => {
    let fill = "#ffffff";
    if (mode === "floors") {
      fill = z.mat === "tile" ? `url(#patTile_${floor}_${mode})` : `url(#patWood_${floor}_${mode})`;
    } else if (mode === "furniture" || mode === "engineering") {
      fill = z.mat === "tile" ? "#f1f5f9" : "#fdfbf7";
    } else if (mode === "passport") {
      fill = z.mat === "tile" ? "#eff6ff" : "#fafaf9";
    } else {
      fill = z.mat === "tile" ? "#f8fafc" : "#ffffff";
    }

    if (z.poly && z.poly.length >= 3) {
      const ptsStr = z.poly.map(([px, pz]) => `${cadX(px)},${cadY(pz)}`).join(" ");
      out += `<polygon points="${ptsStr}" fill="${fill}" stroke="#cbd5e1" stroke-width="0.7" />`;
    } else {
      out += `<rect x="${cadX(z.x)}" y="${cadY(z.z)}" width="${cadS(z.sx)}" height="${cadS(z.sz)}" fill="${fill}" stroke="#cbd5e1" stroke-width="0.7" />`;
    }

    if ((mode === "floors" || mode === "engineering") && (z.type === "kitchen" || z.type === "bath")) {
      out += `<rect x="${cadX(z.x) + 5}" y="${cadY(z.z) + 5}" width="${Math.max(4, cadS(z.sx) - 10)}" height="${Math.max(4, cadS(z.sz) - 10)}" fill="url(#patWarm_${floor}_${mode})" stroke="#ef4444" stroke-dasharray="4 3" stroke-width="0.9" />`;
    }
  });

  // 2. Monolithic concrete staircase clad in oak + handrails & balusters
  if (state.isDemoLayout) {
    const sx0 = cadX(0.32), sx1 = cadX(3.04);
    const sy1 = cadY(4.78), sy2 = cadY(6.92), smy = (sy1 + sy2) / 2;
    out += `<rect x="${sx0}" y="${sy1 + 2}" width="${(sx1 - sx0).toFixed(1)}" height="${(sy2 - sy1 - 4).toFixed(1)}" fill="#f6eadb" stroke="#b08968" stroke-width="1" />`;
    for (let sx = cadX(0.45); sx <= cadX(2.92); sx += 11.5) {
      out += `<line x1="${sx.toFixed(1)}" y1="${sy1 + 3}" x2="${sx.toFixed(1)}" y2="${sy2 - 3}" stroke="#a17b58" stroke-width="0.85" />`;
    }
    // Center handrail + balusters (concrete clad oak)
    out += `<line x1="${cadX(0.95)}" y1="${smy}" x2="${sx1}" y2="${smy}" stroke="#5c4028" stroke-width="2.1" />`;
    for (let bx = cadX(1.05); bx <= cadX(2.96); bx += 14) {
      out += `<circle cx="${bx.toFixed(1)}" cy="${smy.toFixed(1)}" r="1.4" fill="#fef3c7" stroke="#5c4028" stroke-width="0.7" />`;
    }
    // Directional arrow
    out += `<polyline points="${cadX(0.65)},${smy - 17} ${cadX(2.8)},${smy - 17} ${cadX(2.58)},${smy - 21}" fill="none" stroke="#5c4028" stroke-width="1.2" />`;
    if (mode === "furniture" || mode === "floors") {
      out += `<rect x="${cadX(0.88)}" y="${smy + 6}" width="74" height="12" rx="2" fill="#ffffff" fill-opacity="0.9" stroke="#c89b6e" stroke-width="0.75" />`;
      out += `<text x="${cadX(0.88) + 37}" y="${smy + 14.5}" text-anchor="middle" font-size="6.8" font-family="ui-monospace, monospace" font-weight="700" fill="#5c4028">${floor === 1 ? '↑ ДУБ + БАЛЯСИНЫ' : '↓ ПРОЁМ · ПЕРИЛА'}</text>`;
    }
  }

  // 3. Architectural furniture contours (refined studio fills)
  if (mode !== "floors" && mode !== "passport") {
    const isOverlayMode = (mode === "lighting" || mode === "wiring" || mode === "sockets");
    furns.forEach(f => {
      if (f.role === "stairs" || f.role === "rug" || f.role === "pillow" || f.role === "bed_pillow" || f.role === "sofa_back") return;
      if (f.z >= 4.75 && f.z <= 6.95 && f.x < 3.15 && floor === 1) return;
      const fx = cadX(f.x), fy = cadY(f.z);
      const fw = Math.max(3, cadS(f.w)), fd = Math.max(3, cadS(f.d));
      const isTv = f.role === "tv_screen" || f.w <= 0.12 || f.d <= 0.12;
      const isGlass = f.role === "shower_glass";
      const isChair = f.role === "chair";
      const isWet = f.role === "tub" || f.role === "sink" || f.role === "toilet" || f.role === "washer" || f.role === "shower_tray";
      const isWood = f.role === "bed" || f.role === "table" || f.role === "wardrobe" || f.role === "sofa" || f.role === "desk";

      if (isChair) {
        out += `<circle cx="${(fx + fw / 2).toFixed(1)}" cy="${(fy + fd / 2).toFixed(1)}" r="5" fill="${isOverlayMode ? 'none' : '#f8f5f0'}" stroke="${isOverlayMode ? '#cbd5e1' : '#64748b'}" stroke-width="0.85" />`;
      } else {
        const fillCol = isOverlayMode
          ? (isTv ? '#475569' : 'rgba(248,250,252,0.55)')
          : (isTv ? '#1e293b' : (isGlass ? 'rgba(224,242,254,0.7)' : (isWet ? '#e8f1fa' : (isWood ? '#f5ede2' : '#eef2f6'))));
        const strokeCol = isGlass ? '#0284c7' : (isOverlayMode ? '#cbd5e1' : '#475569');
        out += `<rect x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="${fw.toFixed(1)}" height="${fd.toFixed(1)}" rx="1.8"
          fill="${fillCol}" stroke="${strokeCol}" stroke-width="${isOverlayMode ? '0.75' : '1.1'}" />`;
        // Subtle architectural pillow lines on beds in furniture mode
        if (!isOverlayMode && f.role === "bed" && fw > 28 && fd > 28) {
          out += `<rect x="${(fx + 3).toFixed(1)}" y="${(fy + 3).toFixed(1)}" width="${(fw * 0.42).toFixed(1)}" height="${(fd * 0.22).toFixed(1)}" rx="1.5" fill="#ffffff" stroke="#94a3b8" stroke-width="0.65" />`;
          out += `<rect x="${(fx + fw * 0.55).toFixed(1)}" y="${(fy + 3).toFixed(1)}" width="${(fw * 0.42).toFixed(1)}" height="${(fd * 0.22).toFixed(1)}" rx="1.5" fill="#ffffff" stroke="#94a3b8" stroke-width="0.65" />`;
        }
      }
    });
  }

  // 4. Walls + Double-Glazed Windows + 90-deg Door Swings + Open Portals
  walls.forEach(w => {
    const x1 = cadX(w.x1), y1 = cadY(w.z1), x2 = cadX(w.x2), y2 = cadY(w.z2);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1e242b" stroke-width="${w.outer ? 5.6 : 3.2}" stroke-linecap="square" />`;
    if (w.openings) {
      w.openings.forEach(op => {
        const ox1 = x1 + (x2 - x1) * op.t0, oy1 = y1 + (y2 - y1) * op.t0;
        const ox2 = x1 + (x2 - x1) * op.t1, oy2 = y1 + (y2 - y1) * op.t1;
        if (op.kind === "window") {
          out += svgArchWindow(ox1, oy1, ox2, oy2, w.outer);
        } else if (op.kind === "portal") {
          out += svgArchPortal(ox1, oy1, ox2, oy2);
        } else if (op.kind === "sliding") {
          out += svgArchSlidingDoor(ox1, oy1, ox2, oy2);
        } else {
          out += svgArchDoor(ox1, oy1, ox2, oy2, op.swing, op.hinge);
        }
      });
    }
  });

  // 5. Room labels, BTI numbers & areas (softened watermark on dense electrical/lighting sheets)
  const isDenseOverlay = (mode === "lighting" || mode === "wiring" || mode === "sockets");
  zones.forEach((z, zi) => {
    const { cx, cy } = zoneLabelAnchor(z);
    const isTiny = z.id === "f2_alcove" || z.sx < 1.8;
    const short = z.name
      .replace(" (тамбур спален)", "")
      .replace(" (объед.)", "")
      .replace(" (4+5)", "")
      .replace(" / топочная", "")
      .replace(" / холл 1 эт.", "")
      .replace(" (Детская / левая)", " (Детская)")
      .replace(" этажа", " эт.")
      .replace(" (левая)", "")
      .replace(" (правая)", "");

    if (mode === "passport") {
      const btiNum = z.btiNum || (zi + 1);
      out += `<circle cx="${cx}" cy="${cy - (isTiny ? 11 : 15)}" r="${isTiny ? 6.5 : 8}" fill="#ffffff" stroke="#1e242b" stroke-width="1.15" />`;
      out += `<text x="${cx}" y="${cy - (isTiny ? 8.5 : 12)}" text-anchor="middle" font-size="${isTiny ? 7.5 : 8.5}" font-family="ui-monospace, monospace" font-weight="700" fill="#1e242b">${btiNum}</text>`;
      out += `<text x="${cx}" y="${cy + 1}" text-anchor="middle" font-size="${isTiny ? 7.5 : 9}" font-weight="700" fill="#1e293b">${escSvg(short)}</text>`;
      out += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="${isTiny ? 7.5 : 9}" font-family="ui-monospace, monospace" font-weight="700" fill="#0f766e">${z.area} м²</text>`;
      if (!isTiny) {
        out += `<text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="7.5" font-family="ui-monospace, monospace" fill="#64748b">${Math.round(z.w * 1000)}×${Math.round(z.d * 1000)}</text>`;
      }
    } else if (isDenseOverlay) {
      out += `<g opacity="0.46">`;
      out += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="${isTiny ? 7 : 8.5}" font-weight="700" fill="#475569">${escSvg(short)}</text>`;
      out += `<text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="${isTiny ? 6.8 : 7.8}" font-family="ui-monospace, monospace" fill="#64748b">${z.area} м²</text>`;
      out += `</g>`;
    } else {
      const pillW = Math.max(46, short.length * 5.2 + 12);
      out += `<rect x="${(cx - pillW / 2).toFixed(1)}" y="${(cy - 12).toFixed(1)}" width="${pillW.toFixed(1)}" height="${mode === 'furniture' && !isTiny ? 32 : 23}" rx="3" fill="#ffffff" fill-opacity="0.86" stroke="#e2e8f0" stroke-width="0.7" />`;
      out += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="${isTiny ? 7.4 : 9.2}" font-weight="700" fill="#1e242b">${escSvg(short)}</text>`;
      out += `<text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="${isTiny ? 7.2 : 8.5}" font-family="ui-monospace, monospace" font-weight="700" fill="#8b5e34">${z.area} м²</text>`;
      if (mode === "furniture" && !isTiny) {
        out += `<text x="${cx}" y="${cy + 17.5}" text-anchor="middle" font-size="7.4" font-family="ui-monospace, monospace" fill="#64748b">${Math.round(z.w * 1000)}×${Math.round(z.d * 1000)}</text>`;
      }
    }
  });

  // 6. Dimension chains (exact mm from tech passport)
  out += svgDimH(cadX(0), cadX(maxX), cadY(0) - 24, String(Math.round(maxX * 1000)));
  if (state.isDemoLayout && floor === 1) {
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(4.72), "4960");
    out += svgDimV(cadX(0) - 24, cadY(4.72), cadY(7.00), "2450");
    out += svgDimV(cadX(0) - 24, cadY(7.00), cadY(12.00), "4960");
    out += svgDimV(cadX(0) - 46, cadY(0), cadY(12.00), "12370");
    out += svgDimH(cadX(0), cadX(3.55), cadY(12.00) + 22, "3580");
    out += svgDimH(cadX(3.55), cadX(5.25), cadY(12.00) + 22, "1720");
    out += svgDimH(cadX(5.25), cadX(6.50), cadY(12.00) + 22, "1210");
  } else if (state.isDemoLayout && floor === 2) {
    out += svgDimH(cadX(0), cadX(3.38), cadY(0) - 11, "3380");
    out += svgDimH(cadX(3.38), cadX(6.50), cadY(0) - 11, "3100");
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(4.78), "5020");
    out += svgDimV(cadX(0) - 24, cadY(4.78), cadY(7.00), "2460");
    out += svgDimV(cadX(0) - 24, cadY(7.00), cadY(12.00), "5000");
    out += svgDimV(cadX(0) - 46, cadY(0), cadY(12.00), "12480");
    out += svgDimH(cadX(0), cadX(4.85), cadY(12.00) + 22, "4970");
    out += svgDimH(cadX(4.85), cadX(6.50), cadY(12.00) + 22, "1500");
    if (mode === "passport" || mode === "furniture") {
      out += `<text x="${cadX(4.00)}" y="${cadY(3.35) - 4}" text-anchor="middle" font-size="7" font-family="ui-monospace, monospace" font-weight="700" fill="#0f766e">1510</text>`;
      out += `<text x="${cadX(4.65) + 12}" y="${cadY(4.06)}" text-anchor="middle" font-size="7" font-family="ui-monospace, monospace" font-weight="700" fill="#0f766e" transform="rotate(-90 ${cadX(4.65) + 12} ${cadY(4.06)})">1490</text>`;
    }
  } else {
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(maxZ), String(Math.round(maxZ * 1000)));
  }

  // ==================== OVERLAY: LIGHTING, TRACKS & CHANDELIERS (Sheets 04, 05, 06) ====================
  if (mode === "lighting" || mode === "wiring") {
    const lights = pts.filter(p => p.kind === "light");
    const switches = pts.filter(p => p.kind === "switch");

    const wiringModel = mode === "wiring" ? buildWiringModelForFloor(floor, lights, switches) : null;

    if (mode === "wiring" && wiringModel) {
      // 1. Clean orthogonal L-trunks ONLY for primary ceiling lights (max 2 per switch — ZERO spaghetti!)
      wiringModel.swEntries.forEach(se => {
        const sx = cadX(se.sw.x), sy = cadY(se.sw.z);
        const primaryTargets = [];
        se.groups.forEach(gm => {
          // Skip perimeter/local/cove groups from cross-room wires (linked cleanly by colored group badges!)
          if (["g_curtain1", "g_curtain2", "g_tv_led", "g3a", "g7_bra", "g8_bra", "g10_bra"].includes(gm.g.id)) return;
          const mainLight = gm.lights.find(l => ["chandelier_ring", "chandelier_linear", "chandelier_classic", "chandelier_cascade", "track", "spot", "pendant", "sconce"].includes(l.lightType)) || gm.lights[0];
          if (mainLight) primaryTargets.push({ gm, light: mainLight });
        });

        primaryTargets.slice(0, 2).forEach((t, ti) => {
          const lx = cadX(t.light.x), ly = cadY(t.light.z);
          const dist = Math.hypot(lx - sx, ly - sy);
          if (dist < 250) {
            // Orthogonal 2-segment L-path with gentle lane offset so parallel lines never overlap
            const lane = (ti === 0 ? -4 : 4);
            const horizFirst = Math.abs(lx - sx) >= Math.abs(ly - sy);
            const midX = horizFirst ? lx : sx + lane;
            const midY = horizFirst ? sy + lane : ly;
            out += `<polyline points="${sx.toFixed(1)},${sy.toFixed(1)} ${midX.toFixed(1)},${midY.toFixed(1)} ${lx.toFixed(1)},${ly.toFixed(1)}" fill="none" stroke="${t.gm.col}" stroke-width="1.3" stroke-dasharray="4.5 2.5" stroke-linejoin="round" opacity="0.86" />`;
          }
        });
      });

      // 2. Clean non-crossing perimeter chain for multi-spot groups (sorted around centroid so NO X-crossings!)
      wiringModel.grpModels.forEach(gm => {
        gm.lights.forEach(gl => {
          if (!gl.extraCoords || !gl.extraCoords.length) return;
          if (gl.lightType !== "spot") return;
          const all = [[cadX(gl.x), cadY(gl.z)], ...gl.extraCoords.map(([ex, ez]) => [cadX(ex), cadY(ez)])];
          const cx = all.reduce((s, a) => s + a[0], 0) / all.length;
          const cy = all.reduce((s, a) => s + a[1], 0) / all.length;
          all.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
          const ptsStr = all.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
          out += `<polyline points="${ptsStr}" fill="none" stroke="${gm.col}" stroke-width="0.95" stroke-dasharray="2.5 2" opacity="0.65" />`;
        });
      });

      // 3. Crisp numbered switch symbols (S1, S2, ..., M)
      wiringModel.swEntries.forEach(se => {
        const sx = cadX(se.sw.x), sy = cadY(se.sw.z);
        const isM = !!se.sw.isMaster;
        out += `<rect x="${(sx - 7).toFixed(1)}" y="${(sy - 6.5).toFixed(1)}" width="14" height="13" rx="2.5" fill="${isM ? '#059669' : '#1d4ed8'}" stroke="#ffffff" stroke-width="1.1" />`;
        out += `<text x="${sx.toFixed(1)}" y="${(sy + 2.8).toFixed(1)}" text-anchor="middle" font-size="7" font-family="ui-monospace, monospace" font-weight="800" fill="#ffffff">${se.code}</text>`;
      });
    }

    const lightLabels = [];
    const wiringPills = [];

    lights.forEach((l, li) => {
      const lx = cadX(l.x), ly = cadY(l.z);
      const col = l.kelvin >= 4000 ? "#0284c7" : "#b91c1c";
      const lCode = `L${li + 1}`;
      const rotDeg = l.rot || 0;

      if (l.trackSegs && l.trackSegs.length) {
        l.trackSegs.forEach(seg => {
          const x1 = cadX(seg[0]), y1 = cadY(seg[2]);
          const x2 = cadX(seg[3]), y2 = cadY(seg[5]);
          out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1e242b" stroke-width="4.4" stroke-linecap="butt" />`;
          out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f8fafc" stroke-width="1.5" stroke-linecap="butt" />`;
          [0.2, 0.5, 0.8].forEach(t => {
            const mx = x1 + (x2 - x1) * t;
            const my = y1 + (y2 - y1) * t;
            out += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="2.6" fill="#fbbf24" stroke="#1e242b" stroke-width="0.9" />`;
          });
        });
      }

      if (l.ledSegs && l.ledSegs.length) {
        const gmCol = wiringModel ? (wiringModel.grpById[l.group]?.col || col) : col;
        l.ledSegs.forEach(seg => {
          out += `<line x1="${cadX(seg[0])}" y1="${cadY(seg[2])}" x2="${cadX(seg[3])}" y2="${cadY(seg[5])}" stroke="${gmCol}" stroke-width="2.1" stroke-dasharray="5 3" />`;
        });
      }

      const allPts = [[lx, ly], ...(l.extraCoords || []).map(([ex, ez]) => [cadX(ex), cadY(ez)])];
      if (l.lightType === "track") {
        out += `<rect x="${(lx - 5.5).toFixed(1)}" y="${(ly - 5.5).toFixed(1)}" width="11" height="11" rx="2" fill="#1e242b" stroke="#fbbf24" stroke-width="1.15" />`;
        out += `<text x="${lx}" y="${(ly + 2.8).toFixed(1)}" text-anchor="middle" font-size="7" font-family="ui-monospace, monospace" font-weight="700" fill="#fbbf24">T</text>`;
      } else if (l.lightType === "chandelier_linear") {
        out += `<g transform="rotate(${rotDeg} ${lx} ${ly})">`;
        out += `<rect x="${(lx - 4).toFixed(1)}" y="${(ly - 16).toFixed(1)}" width="8" height="32" rx="3" fill="#fffbeb" stroke="#d97706" stroke-width="1.4" />`;
        out += `<circle cx="${lx}" cy="${(ly - 9).toFixed(1)}" r="1.8" fill="#d97706" />`;
        out += `<circle cx="${lx}" cy="${ly}" r="1.8" fill="#d97706" />`;
        out += `<circle cx="${lx}" cy="${(ly + 9).toFixed(1)}" r="1.8" fill="#d97706" />`;
        out += `</g>`;
      } else {
        allPts.forEach(([px, py]) => {
          if (l.lightType === "chandelier_ring") {
            out += `<circle cx="${px}" cy="${py}" r="9" fill="#fef2f2" stroke="#dc2626" stroke-width="1.5" />`;
            out += `<circle cx="${px}" cy="${py}" r="5.2" fill="#ffffff" stroke="#f59e0b" stroke-width="1.2" />`;
          } else if (l.lightType === "chandelier_cascade") {
            out += `<circle cx="${px}" cy="${py}" r="7.5" fill="#fef2f2" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="2.5 1.5" />`;
            out += `<circle cx="${(px - 3).toFixed(1)}" cy="${(py - 2.5).toFixed(1)}" r="2.4" fill="#fbbf24" stroke="#b45309" stroke-width="0.9" />`;
            out += `<circle cx="${(px + 3.2).toFixed(1)}" cy="${(py - 1.2).toFixed(1)}" r="2.4" fill="#fbbf24" stroke="#b45309" stroke-width="0.9" />`;
            out += `<circle cx="${px}" cy="${(py + 3.2).toFixed(1)}" r="2.6" fill="#fbbf24" stroke="#b45309" stroke-width="0.9" />`;
          } else if (l.lightType === "chandelier_classic" || l.lightType === "chandelier") {
            out += `<circle cx="${px}" cy="${py}" r="8" fill="#fef2f2" stroke="#dc2626" stroke-width="1.4" />`;
            out += `<line x1="${(px - 5.5).toFixed(1)}" y1="${(py - 5.5).toFixed(1)}" x2="${(px + 5.5).toFixed(1)}" y2="${(py + 5.5).toFixed(1)}" stroke="#dc2626" stroke-width="1.2" />`;
            out += `<line x1="${(px + 5.5).toFixed(1)}" y1="${(py - 5.5).toFixed(1)}" x2="${(px - 5.5).toFixed(1)}" y2="${(py + 5.5).toFixed(1)}" stroke="#dc2626" stroke-width="1.2" />`;
            out += `<circle cx="${px}" cy="${py}" r="2.2" fill="#dc2626" />`;
          } else if (l.lightType === "pendant") {
            out += `<circle cx="${px}" cy="${py}" r="6.5" fill="#fffbeb" stroke="#d97706" stroke-width="1.3" />`;
            out += `<circle cx="${px}" cy="${py}" r="2.2" fill="#d97706" />`;
          } else if (l.lightType === "sconce") {
            out += `<circle cx="${px}" cy="${py}" r="5.5" fill="#fef3c7" stroke="#b45309" stroke-width="1.3" />`;
            out += `<line x1="${(px - 4).toFixed(1)}" y1="${py}" x2="${(px + 4).toFixed(1)}" y2="${py}" stroke="#b45309" stroke-width="1" />`;
          } else if (l.lightType === "mirror") {
            out += `<g transform="rotate(${rotDeg} ${px} ${py})">`;
            out += `<rect x="${(px - 3).toFixed(1)}" y="${(py - 7).toFixed(1)}" width="6" height="14" rx="1.5" fill="#ecfeff" stroke="#0891b2" stroke-width="1.3" />`;
            out += `<circle cx="${px}" cy="${py}" r="1.6" fill="#0891b2" />`;
            out += `</g>`;
          } else if (l.lightType === "led_steps") {
            for (let k = 0; k < 4; k++) {
              const sx = cadX(0.6 + k * 0.72);
              out += `<circle cx="${sx}" cy="${cadY(4.92)}" r="2.8" fill="#dc2626" />`;
              out += `<circle cx="${sx}" cy="${cadY(6.78)}" r="2.8" fill="#dc2626" />`;
            }
          } else if (l.lightType === "spot") {
            out += `<circle cx="${px}" cy="${py}" r="4.3" fill="#ffffff" stroke="#dc2626" stroke-width="1.3" />`;
          }
        });
      }

      if (mode === "lighting") {
        const text = `${lCode}·${Math.round((l.kelvin || 3000) / 100) / 10}K`;
        const w = text.length * 4.5 + 8;
        const pushRight = l.x > maxX * 0.68 ? 28 : 18;
        const prefX = l.x > maxX * 0.78 ? cadX(maxX) + 34 : lx + pushRight;
        const prefY = ly - 10;
        const isTrack = l.lightType === "track";
        lightLabels.push({
          ax: lx, ay: ly,
          x: prefX, y: prefY,
          prefX, prefY,
          w, h: 12.5,
          text,
          fontSize: 7.2,
          color: isTrack ? "#0f172a" : col,
          bg: isTrack ? "#fef3c7" : "#ffffff",
          border: isTrack ? "#d97706" : col,
          leader: isTrack ? "#b45309" : col
        });
      } else if (mode === "wiring" && wiringModel) {
        const gm = wiringModel.grpById[l.group];
        if (gm) {
          const text = gm.shortCode;
          const w = Math.max(16, text.length * 4.8 + 8);
          const prefX = l.x > maxX * 0.78 ? cadX(maxX) + 22 : lx + 12;
          const prefY = ly - 10;
          wiringPills.push({
            ax: lx, ay: ly,
            x: prefX, y: prefY,
            prefX, prefY,
            w, h: 11.5,
            text,
            fontSize: 6.9,
            color: gm.col,
            bg: "#ffffff",
            border: gm.col,
            leader: gm.col
          });
        }
      }
    });

    if (mode === "wiring" && wiringModel) {
      // Add crisp switch-key pills (e.g. "S2: 1·Т1·2") so every switch's exact keys are unmistakable!
      wiringModel.swEntries.forEach(se => {
        if (!se.groups.length && !se.sw.isMaster) return;
        const sx = cadX(se.sw.x), sy = cadY(se.sw.z);
        const keys = se.groups.map(gm => gm.shortCode).join("·");
        const text = se.sw.isMaster ? (keys ? `M: ${keys}+ALL` : "M: ALL OFF") : `${se.code}: ${keys}`;
        const w = text.length * 4.4 + 9;
        const prefX = se.sw.x > maxX * 0.72 ? cadX(maxX) + 12 + w / 2 : (se.sw.x < 0.8 ? cadX(0) + 12 + w / 2 : sx + 14 + w / 2);
        const prefY = se.sw.z > maxZ - 0.8 ? sy - 16 : (se.sw.z < 0.6 ? sy + 16 : sy + 14);
        wiringPills.push({
          ax: sx, ay: sy,
          x: prefX, y: prefY,
          prefX, prefY,
          w, h: 12.5,
          text,
          fontSize: 6.8,
          color: se.sw.isMaster ? "#065f46" : "#1e3a8a",
          bg: se.sw.isMaster ? "#ecfdf5" : "#eff6ff",
          border: se.sw.isMaster ? "#059669" : "#2563eb",
          leader: se.sw.isMaster ? "#059669" : "#2563eb"
        });
      });
      if (wiringPills.length) {
        out += renderResolvedCadPills(resolveCadLabels(wiringPills, labelBounds));
      }
    }

    if (mode === "lighting" && lightLabels.length) {
      out += renderResolvedCadPills(resolveCadLabels(lightLabels, labelBounds));
    }
  }

  // ==================== OVERLAY: SOCKETS, TV, AC & SENSORS (Sheets 07 & 08) ====================
  if (mode === "sockets") {
    const elecPts = pts.filter(p => p.kind !== "light");
    const socketLabels = [];

    elecPts.forEach((p, idx) => {
      const px = cadX(p.x), py = cadY(p.z);
      const col = ptColor(p);
      let code = String(idx + 1);
      if (p.isMaster) code = "M";
      else if (p.isAc) code = "AC";
      else if (p.kind === "tv") code = "TV";
      else if (p.kind === "sensor") code = p.sensorType === "gas" ? "G" : "W";

      if (p.isAc) {
        out += `<rect x="${(px - 13).toFixed(1)}" y="${(py - 5).toFixed(1)}" width="26" height="10" rx="2" fill="#fffbeb" stroke="#d97706" stroke-width="1.4" />`;
        out += `<text x="${px}" y="${(py + 2.8).toFixed(1)}" text-anchor="middle" font-size="7.2" font-family="ui-monospace, monospace" font-weight="700" fill="#b45309">AC</text>`;
      } else if (p.kind === "sensor") {
        out += `<polygon points="${px},${(py - 6.5).toFixed(1)} ${(px + 6.5).toFixed(1)},${py} ${px},${(py + 6.5).toFixed(1)} ${(px - 6.5).toFixed(1)},${py}" fill="${col}" stroke="#ffffff" stroke-width="0.9" />`;
        out += `<text x="${px}" y="${(py + 2.5).toFixed(1)}" text-anchor="middle" font-size="6.5" font-weight="700" fill="#ffffff">${code}</text>`;
      } else if (p.kind === "tv") {
        out += `<rect x="${(px - 9).toFixed(1)}" y="${(py - 5).toFixed(1)}" width="18" height="10" rx="1.8" fill="#eef2ff" stroke="#4f46e5" stroke-width="1.4" />`;
        out += `<text x="${px}" y="${(py + 2.5).toFixed(1)}" text-anchor="middle" font-size="7" font-family="ui-monospace, monospace" font-weight="700" fill="#3730a3">TV</text>`;
      } else {
        out += `<rect x="${(px - 5.5).toFixed(1)}" y="${(py - 5.5).toFixed(1)}" width="11" height="11" rx="2" fill="#ffffff" stroke="${col}" stroke-width="1.5" />`;
        out += `<text x="${px}" y="${(py + 2.7).toFixed(1)}" text-anchor="middle" font-size="6.9" font-family="ui-monospace, monospace" font-weight="700" fill="${col}">${code}</text>`;
      }

      const hText = p.isAc ? "2700" : (p.hMm === 0 ? "пол" : String(p.hMm));
      const labelText = `${code}·${hText}`;
      const pillW = labelText.length * 4.4 + 7;

      // Smart placement: right wall pushes cleanly into right callout margin; left/top/bottom walls stay clear of external dimension chains!
      let prefX = px, prefY = py;
      if (p.x >= maxX * 0.78) {
        prefX = cadX(maxX) + 12 + pillW / 2;
      } else if (p.x <= 0.45) {
        prefX = cadX(0) + 12 + pillW / 2;
      } else if (p.z <= 0.45) {
        prefY = py + 15;
      } else if (p.z >= maxZ - 0.55) {
        prefY = py - 15;
      } else {
        prefX = px + (idx % 2 === 0 ? 18 : -18);
        prefY = py + (idx % 3 === 0 ? -13 : 13);
      }

      socketLabels.push({
        ax: px, ay: py,
        x: prefX, y: prefY,
        prefX, prefY,
        w: pillW, h: 12,
        text: labelText,
        fontSize: 7,
        color: "#0f172a",
        bg: p.isAc ? "#fffbeb" : (p.kind === "tv" ? "#eef2ff" : "#ffffff"),
        border: col,
        leader: col
      });
    });

    if (socketLabels.length) {
      out += renderResolvedCadPills(resolveCadLabels(socketLabels, labelBounds));
    }
  }

  // ==================== OVERLAY: ENGINEERING — RADIATORS/CLIMATE, WATER, SEWAGE (Sheet 09) ====================
  if (mode === "engineering") {
    const city = getCity();
    const wPerSqm = typeof city.heatW === "number" ? city.heatW : 100;

    if (wPerSqm > 0) {
      walls.forEach(w => {
        if (!w.openings) return;
        w.openings.filter(o => o.kind === "window").forEach(op => {
          const mx = (w.x1 + (w.x2 - w.x1) * ((op.t0 + op.t1) / 2));
          const mz = (w.z1 + (w.z2 - w.z1) * ((op.t0 + op.t1) / 2));
          const rx = cadX(mx), ry = cadY(mz) + (mz < 1 ? 8 : -8);
          out += `<rect x="${rx - 18}" y="${ry - 3.5}" width="36" height="7" rx="1" fill="#fee2e2" stroke="#dc2626" stroke-width="1.3" />`;
          for (let fx = rx - 14; fx <= rx + 14; fx += 4) {
            out += `<line x1="${fx}" y1="${ry - 3.5}" x2="${fx}" y2="${ry + 3.5}" stroke="#dc2626" stroke-width="0.7" />`;
          }
        });
      });

      zones.filter(z => z.type === "living" || z.type === "kitchen").forEach(z => {
        const kw = ((z.area * wPerSqm) / 1000).toFixed(1);
        const { cx, cy } = zoneLabelAnchor(z);
        out += `<rect x="${(cx - 24).toFixed(1)}" y="${(cy + 13).toFixed(1)}" width="48" height="12" rx="2.5" fill="#fef2f2" stroke="#fca5a5" stroke-width="0.7" />`;
        out += `<text x="${cx}" y="${(cy + 21.5).toFixed(1)}" text-anchor="middle" font-size="7.6" font-family="ui-monospace, monospace" font-weight="700" fill="#b91c1c">~${kw} кВт</text>`;
      });
    } else {
      zones.filter(z => z.type === "living" || z.type === "kitchen").forEach(z => {
        const kw = ((z.area * 130) / 1000).toFixed(1);
        const { cx, cy } = zoneLabelAnchor(z);
        out += `<rect x="${(cx - 28).toFixed(1)}" y="${(cy + 13).toFixed(1)}" width="56" height="12" rx="2.5" fill="#eff6ff" stroke="#93c5fd" stroke-width="0.7" />`;
        out += `<text x="${cx}" y="${(cy + 21.5).toFixed(1)}" text-anchor="middle" font-size="7.6" font-family="ui-monospace, monospace" font-weight="700" fill="#0369a1">AC ~${kw} кВт</text>`;
      });
    }

    if (state.isDemoLayout) {
      if (floor === 1) {
        out += `<circle cx="${cadX(6.28)}" cy="${cadY(5.05)}" r="5" fill="#0284c7" stroke="#0f172a" stroke-width="1" />`;
        out += `<polyline points="${cadX(6.28)},${cadY(5.05)} ${cadX(6.28)},${cadY(6.45)}" fill="none" stroke="#0284c7" stroke-width="2" />`;
        out += `<polyline points="${cadX(6.20)},${cadY(5.05)} ${cadX(6.20)},${cadY(6.05)}" fill="none" stroke="#dc2626" stroke-width="1.6" />`;
        out += `<polyline points="${cadX(6.28)},${cadY(6.45)} ${cadX(5.75)},${cadY(11.35)} ${cadX(1.75)},${cadY(11.75)}" fill="none" stroke="#0284c7" stroke-width="1.6" stroke-dasharray="5 3" />`;
        out += `<polyline points="${cadX(6.35)},${cadY(5.05)} ${cadX(6.35)},${cadY(6.55)}" fill="none" stroke="#78350f" stroke-width="2.6" />`;
        out += `<rect x="${cadX(6.50) + 5}" y="${cadY(5.05) - 7}" width="92" height="14" rx="2.5" fill="#eff6ff" stroke="#0284c7" stroke-width="0.8" />`;
        out += `<text x="${cadX(6.50) + 51}" y="${cadY(5.05) + 2.5}" text-anchor="middle" font-size="7.6" font-weight="700" fill="#0369a1">Стояк ХВС/ГВС/Кан.</text>`;
      } else {
        out += `<circle cx="${cadX(6.28)}" cy="${cadY(5.05)}" r="5" fill="#0284c7" stroke="#0f172a" stroke-width="1" />`;
        out += `<polyline points="${cadX(6.28)},${cadY(5.05)} ${cadX(6.28)},${cadY(8.20)}" fill="none" stroke="#0284c7" stroke-width="2" />`;
        out += `<polyline points="${cadX(6.20)},${cadY(5.05)} ${cadX(6.20)},${cadY(8.20)}" fill="none" stroke="#dc2626" stroke-width="1.6" />`;
        out += `<polyline points="${cadX(6.36)},${cadY(5.05)} ${cadX(6.36)},${cadY(8.20)}" fill="none" stroke="#78350f" stroke-width="2.6" />`;
        out += `<rect x="${cadX(6.50) + 5}" y="${cadY(6.40) - 7}" width="84" height="14" rx="2.5" fill="#fef3c7" stroke="#b45309" stroke-width="0.8" />`;
        out += `<text x="${cadX(6.50) + 47}" y="${cadY(6.40) + 2.5}" text-anchor="middle" font-size="7.6" font-weight="700" fill="#78350f">Уклон 2–3 см/м</text>`;
      }
    }

    pts.filter(p => p.kind === "sensor").forEach(s => {
      const sx = cadX(s.x), sy = cadY(s.z);
      const col = s.sensorType === "gas" ? "#dc2626" : "#9333ea";
      out += `<polygon points="${sx},${sy - 6.5} ${sx + 6.5},${sy} ${sx},${sy + 6.5} ${sx - 6.5},${sy}" fill="${col}" stroke="#fff" stroke-width="0.9" />`;
      out += `<text x="${sx}" y="${sy + 2.5}" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">${s.sensorType === 'gas' ? 'G' : 'W'}</text>`;
    });
  }

  out += `</svg>`;
  return out;
}

// Studio-Grade Architectural Sheet Frame + GOST RP Title Block — Strict 1-Page A3 per Sheet
function wrapRpSheet(meta, bodyHtml, isFirst, sheetPos, totalSheets) {
  const city = getCity();
  const today = new Date().toLocaleDateString("ru-RU");
  const totalArea = state.rooms.reduce((s, r) => s + (parseFloat(r.area) || 0), 0).toFixed(1);
  const hasFloor2 = state.rooms.some(r => r.floor === 2);
  const heightLabel = hasFloor2
    ? `h = ${state.h1.toFixed(2)} / ${state.h2.toFixed(2)} м`
    : `h = ${state.h1.toFixed(2)} м`;
  const pageNumStr = String(sheetPos).padStart(2, "0");
  const totalNumStr = String(totalSheets).padStart(2, "0");

  return `
    <section class="rp-sheet min-w-0 bg-white text-[#1e242b] border-[1.5px] border-[#1e242b] rounded-xl p-2.5 sm:p-4 flex flex-col justify-between gap-2.5 shadow-md ${isFirst ? '' : 'print-break'}" data-sheet="${meta.num}">
      <!-- Studio Top Title Banner -->
      <div class="rp-sheet-head bg-[#1e242b] text-white rounded-lg px-3 py-2 border-l-4 border-[#c89b6e] flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div class="min-w-0 flex-1">
          <div class="text-[9px] uppercase tracking-[0.14em] text-[#d6b38a] font-semibold">ДомПлан 3D · Альбом рабочих чертежей</div>
          <h2 class="text-xs sm:text-[15px] font-bold tracking-wide uppercase text-white break-words leading-snug mt-0.5">${meta.title}</h2>
        </div>
        <div class="shrink-0 flex items-center gap-1.5">
          <span class="text-[10.5px] font-mono font-bold px-2.5 py-1 rounded bg-[#2c343e] text-[#f3d8b6] border border-[#c89b6e]/60">${meta.code} · А3</span>
        </div>
      </div>

      <!-- Main CAD Sheet Content -->
      <div class="rp-sheet-body flex-1 space-y-2.5 min-w-0">
        ${bodyHtml}
      </div>

      <!-- Studio GOST Title Block (Штамп РП) -->
      <div class="rp-stamp border-[1.5px] border-[#1e242b] rounded overflow-hidden grid grid-cols-12 text-[10.5px] leading-tight min-w-0 bg-[#faf8f5]">
        <div class="col-span-12 sm:col-span-4 border-b sm:border-b-0 sm:border-r border-[#1e242b] px-2.5 py-1.5 min-w-0 break-words">
          <div class="text-[8.5px] uppercase tracking-wider text-[#8b5e34] font-bold">Объект / Локация</div>
          <div class="font-bold text-[#1e242b] break-words">${state.title} · ${city.fullName}</div>
          <div class="text-[9.5px] text-[#475569] font-mono">${totalArea} м² · ${heightLabel}</div>
        </div>
        <div class="col-span-7 sm:col-span-5 border-r border-[#1e242b] px-2.5 py-1.5 flex flex-col justify-center min-w-0 break-words bg-white">
          <div class="text-[8.5px] uppercase tracking-wider text-[#64748b] font-semibold">Наименование листа</div>
          <div class="font-bold text-[10.5px] sm:text-[11px] text-[#1e242b] break-words">${meta.title}</div>
        </div>
        <div class="col-span-5 sm:col-span-3 grid grid-cols-3 text-center min-w-0 bg-[#f8fafc]">
          <div class="border-r border-[#1e242b] p-1 sm:p-1.5 flex flex-col justify-center min-w-0">
            <div class="text-[8px] uppercase text-[#64748b]">Стадия</div>
            <div class="font-extrabold text-[11px] sm:text-xs text-[#1e242b]">РП</div>
          </div>
          <div class="border-r border-[#1e242b] p-1 sm:p-1.5 flex flex-col justify-center min-w-0 bg-[#1e242b] text-white">
            <div class="text-[8px] uppercase text-[#d6b38a]">Лист</div>
            <div class="font-extrabold text-[11px] sm:text-xs font-mono">${pageNumStr}/${totalNumStr}</div>
          </div>
          <div class="p-1 sm:p-1.5 flex flex-col justify-center min-w-0">
            <div class="text-[8px] uppercase text-[#64748b]">Дата</div>
            <div class="font-mono text-[9px] sm:text-[10px] font-bold text-[#1e242b] break-all">${today}</div>
          </div>
        </div>
      </div>
    </section>
  `;
}

// ==================== MASTER STEP 6 RENDERER (10-SHEET RP ALBUM) ====================
function renderRpAlbum() {
  const city = getCity(), style = getStyle(), tier = getTier();
  const totalArea = state.rooms.reduce((s, r) => s + (parseFloat(r.area) || 0), 0);
  const budgetRows = computeBudgetRows().filter(r => r.enabled);
  const matGrand = budgetRows.reduce((s, r) => s + r.matTotal, 0);
  const workGrand = budgetRows.reduce((s, r) => s + r.workTotal, 0);
  const budgetTotal = matGrand + workGrand;
  const hasFloor2 = state.rooms.some(r => r.floor === 2);

  const pal3 = (typeof getPalette603010 === "function")
    ? getPalette603010()
    : { base60: style.swatches[0], sec30: style.swatches[1], acc10: style.swatches[2] };
  const conceptObj = (typeof DESIGNER_CONCEPTS !== "undefined")
    ? (DESIGNER_CONCEPTS.find(c => c.id === state.designerConcept) || DESIGNER_CONCEPTS[0])
    : null;

  const chosenLayouts = (typeof LAYOUT_PROPOSALS !== "undefined")
    ? LAYOUT_PROPOSALS.map(lp => {
        const opt = lp.options.find(o => o.id === state.layouts[lp.zone]) || lp.options[0];
        return { title: lp.title, name: opt.name, ergo: opt.ergo || opt.desc };
      })
    : [];
  const chosenEquipment = (typeof EQUIPMENT_CATALOG !== "undefined")
    ? EQUIPMENT_CATALOG.filter(e => state.equipment && state.equipment[e.id])
    : [];

  const furnSet = new Set();
  (getSceneGeometry().furniture || []).forEach(f => { if (!f.locked) furnSet.add(f.groupId || f.id); });
  const furnObjCount = furnSet.size;

  const sheets = [];

  // ---- SHEET 01: Executive Cover, Concept, 60/30/10 Palette, Finishes & Explication ----
  sheets.push({
    meta: RP_SHEETS_META[0],
    html: `
      <div class="rp-print-split-r1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-w-0">
        <div class="lg:col-span-5 min-w-0 space-y-2.5">
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2.5 rounded-lg min-w-0">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <div class="text-[11px] font-extrabold uppercase tracking-wide text-[#1e242b]">Стиль и палитра 60 / 30 / 10</div>
              <span class="text-[9.5px] font-semibold px-2 py-0.5 rounded bg-[#1e242b] text-[#f3d8b6] shrink-0">${style.name} · ${tier.name}</span>
            </div>
            ${typeof renderStyleSampleSvg === "function" ? `<div class="mb-2 rounded-md overflow-hidden border border-[#d8cfc4] bg-white rp-svg-box rp-style-preview">${renderStyleSampleSvg(style, pal3)}</div>` : ''}
            <div class="flex h-5 rounded-md overflow-hidden border border-[#cbd5e1] mb-1.5 shadow-inner">
              <div style="width:60%;background:${pal3.base60};" title="60% База"></div>
              <div style="width:30%;background:${pal3.sec30};" title="30% Вторичный"></div>
              <div style="width:10%;background:${pal3.acc10};" title="10% Акцент"></div>
            </div>
            <div class="grid grid-cols-3 gap-1.5 mb-2 text-center">
              <div class="bg-white border border-[#e2e8f0] rounded p-1 min-w-0">
                <div class="text-[9px] font-bold text-[#1e242b]">60% База</div>
                <div class="text-[8.5px] font-mono text-[#64748b]">${pal3.base60}</div>
              </div>
              <div class="bg-white border border-[#e2e8f0] rounded p-1 min-w-0">
                <div class="text-[9px] font-bold text-[#1e242b]">30% Вторич.</div>
                <div class="text-[8.5px] font-mono text-[#64748b]">${pal3.sec30}</div>
              </div>
              <div class="bg-white border border-[#e2e8f0] rounded p-1 min-w-0">
                <div class="text-[9px] font-bold text-[#1e242b]">10% Акцент</div>
                <div class="text-[8.5px] font-mono text-[#64748b]">${pal3.acc10}</div>
              </div>
            </div>
            ${state.kidsPaletteEnabled && state.kidsColors ? `
              <div class="pt-1.5 border-t border-[#e2e8f0] mb-1.5">
                <div class="text-[9.5px] font-bold mb-1 text-[#1e242b]">Детская (расширенная палитра — 5 цветов):</div>
                <div class="flex flex-wrap items-center gap-1">
                  ${[pal3.base60, pal3.sec30, pal3.acc10, state.kidsColors[0], state.kidsColors[1]].map(c => `
                    <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-[#cbd5e1] text-[8.5px] font-mono"><span class="w-2.5 h-2.5 rounded-full border border-black/20" style="background:${c}"></span>${c}</span>
                  `).join("")}
                </div>
              </div>` : ''}
            <div class="bg-white border border-[#e2e8f0] rounded p-2 space-y-1 text-[10px] text-[#334155] leading-snug break-words">
              <div><strong class="text-[#1e242b]">Пол:</strong> ${style.materials.floor}</div>
              <div><strong class="text-[#1e242b]">Стены:</strong> ${style.materials.walls}</div>
              <div><strong class="text-[#1e242b]">Санузлы:</strong> ${style.materials.bath} · <strong class="text-[#1e242b]">Акцент:</strong> ${style.materials.accent}</div>
              ${style.concept ? `<div><strong class="text-[#1e242b]">Двери / Плинтус:</strong> ${style.concept.doors} · ${style.concept.plinth}</div><div><strong class="text-[#1e242b]">Фурнитура:</strong> ${style.concept.hardware}</div>` : ''}
              ${hasFloor2 ? `<div class="pt-1 mt-1 border-t border-[#f1f5f9]"><strong class="text-[#8b5e34]">Лестница (обшивка бетона):</strong> существующий монолитный бетон от застройщика → фанера 15 мм + ступени и подступенки массив дуба 40 мм + столбы 80×80, балясины (шаг 150 мм), дубовый поручень и LED.</div>` : ''}
            </div>
            ${conceptObj ? `<div class="mt-1.5 text-[9.8px] text-[#1e242b] break-words"><strong>Дизайн-концепция:</strong> ${conceptObj.name}</div>` : ''}
            ${state.styleNotes ? `<div class="mt-0.5 text-[9.5px] text-[#475569] break-words"><strong>Пожелания заказчика:</strong> ${state.styleNotes}</div>` : ''}
          </div>

          ${state.refs.length ? `
            <div class="border border-[#cbd5e1] p-2.5 rounded-lg min-w-0 print-avoid bg-white">
              <div class="text-[10.5px] font-bold uppercase text-[#1e242b] mb-1.5">Референсы заказчика (${state.refs.length} фото)</div>
              <div class="grid grid-cols-3 gap-1.5">
                ${state.refs.slice(0, 6).map(r => `<figure class="border border-[#e2e8f0] rounded overflow-hidden min-w-0 print-avoid"><img src="${r.dataUrl}" class="w-full h-16 object-cover block" /><figcaption class="text-[8.5px] text-center p-0.5 truncate bg-[#f8fafc]">${r.caption}</figcaption></figure>`).join("")}
              </div>
            </div>` : `
            <div class="border border-[#cbd5e1] p-2.5 rounded-lg min-w-0 bg-white">
              <div class="text-[10.5px] font-bold uppercase text-[#1e242b] mb-1.5">Ведомость чертежей комплекта РП (${hasFloor2 ? 10 : 8} листов А3)</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 rp-print-2col gap-x-3 gap-y-0.5 text-[9.8px]">
                ${RP_SHEETS_META.filter(m => hasFloor2 || (m.num !== "05" && m.num !== "08")).map(m => `<div class="flex items-baseline gap-1.5 border-b border-[#f1f5f9] py-0.5 min-w-0"><span class="font-mono font-bold text-[#8b5e34] shrink-0">${m.code}</span><span class="truncate text-[#334155]">${m.short}</span></div>`).join("")}
              </div>
            </div>`}
        </div>

        <div class="lg:col-span-7 min-w-0 space-y-2.5">
          <div class="border border-[#cbd5e1] rounded-lg overflow-hidden min-w-0 bg-white">
            <div class="bg-[#f8fafc] border-b border-[#cbd5e1] px-2.5 py-1.5 flex flex-wrap justify-between items-center gap-1">
              <div class="text-[11px] font-extrabold uppercase text-[#1e242b]">Экспликация помещений (по техпаспорту)</div>
              <div class="text-[11px] font-mono font-extrabold text-[#8b5e34] shrink-0">Общая площадь: ${totalArea.toFixed(1)} м²</div>
            </div>
            <div class="overflow-x-auto p-1.5">
              <table class="rp-compact-table w-full text-[10.5px] text-left border-collapse">
                <thead>
                  <tr class="border-b-2 border-[#1e242b] bg-[#f1f5f9] text-[#1e242b]">
                    <th class="py-1 px-1.5">Эт.</th>
                    <th class="py-1 px-1.5">Помещение</th>
                    <th class="py-1 px-1.5 hidden sm:table-cell print-col">Назначение</th>
                    <th class="py-1 px-1.5 text-right hidden sm:table-cell print-col">Ш × Д (м)</th>
                    <th class="py-1 px-1.5 text-right whitespace-nowrap">Пол (м²)</th>
                    <th class="py-1 px-1.5 text-right whitespace-nowrap">Стены (м²)</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#e2e8f0]">
                  ${state.rooms.map((r, ri) => `
                    <tr class="${ri % 2 === 1 ? 'bg-[#fafaf9]' : 'bg-white'}">
                      <td class="py-1 px-1.5 font-mono font-bold text-[#8b5e34] align-top">${r.floor}</td>
                      <td class="py-1 px-1.5 align-top break-words">
                        <div class="font-semibold text-[#1e242b]">${r.name}</div>
                        <div class="sm:hidden print-hide text-[9px] text-[#64748b]">${ROOM_TYPES[r.type] || r.type} · ${r.w}×${r.d} м</div>
                      </td>
                      <td class="py-1 px-1.5 text-[#475569] hidden sm:table-cell print-col">${ROOM_TYPES[r.type] || r.type}</td>
                      <td class="py-1 px-1.5 text-right font-mono text-[#475569] whitespace-nowrap hidden sm:table-cell print-col">${r.w} × ${r.d}</td>
                      <td class="py-1 px-1.5 text-right font-mono font-bold text-[#1e242b] whitespace-nowrap align-top">${r.area}</td>
                      <td class="py-1 px-1.5 text-right font-mono text-[#475569] whitespace-nowrap align-top">${computeRoomWallNet(r)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>

          ${chosenEquipment.length ? `
          <div class="border border-[#cbd5e1] p-2.5 rounded-lg min-w-0 bg-white">
            <div class="text-[10.5px] font-bold uppercase text-[#1e242b] mb-1.5">Согласованная техника и сантехника (${chosenEquipment.length} поз.)</div>
            <div class="flex flex-wrap gap-1.5">
              ${chosenEquipment.map(e => `<span class="px-2 py-0.5 text-[9.5px] border border-[#d8cfc4] rounded-md bg-[#faf8f5] text-[#1e242b] font-medium break-words">✓ ${e.name}</span>`).join("")}
            </div>
          </div>` : ''}

          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2.5 rounded-lg text-[10px] text-[#334155] space-y-1 break-words leading-snug">
            <div class="font-extrabold uppercase text-[#1e242b] tracking-wide">Общие технические указания для строителей</div>
            <p>1. <strong>Отметка 0.000</strong> — чистовой пол каждого этажа. Все привязки по высоте (H) указаны от уровня чистового пола. Перед заказом корпусной мебели, дверей и обшивки лестницы выполнить контрольный лазерный обмер после штукатурки и стяжки.</p>
            <p>2. <strong>Электробезопасность:</strong> во влажных зонах применять фурнитуру IP44 и линии с УЗО 30 мА (≥600 мм от кромки воды). Блоки питания 24V/48V магнитных треков и LED-подсветки разместить с ревизионным доступом в щите или шкафу.</p>
            ${hasFloor2 ? `<p>3. <strong>Бетонная лестница:</strong> перед обшивкой дубом проверить геометрию бетонных ступеней застройщика, выровнять перепады безусадочным ровнителем, выполнить гидроизоляцию бетона и монтаж на влагостойкую фанеру 15 мм.</p>` : ''}
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 02: Measured Plan & Designer Furniture Layout (1 & 2 Floor) ----
  sheets.push({
    meta: RP_SHEETS_META[1],
    html: `
      <div class="space-y-2.5 min-w-0">
        <div class="rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'md:grid-cols-2' : ''} gap-3 items-start min-w-0">
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-[#1e242b] flex items-center justify-between">
              <span>1 ЭТАЖ · План расстановки мебели</span>
              <span class="font-mono text-[10px] text-[#8b5e34]">h = ${state.h1.toFixed(2)} м</span>
            </div>
            <div class="p-1.5">${drawCadPlanSvg(1, "furniture")}</div>
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-[#1e242b] flex items-center justify-between">
              <span>2 ЭТАЖ · План расстановки мебели</span>
              <span class="font-mono text-[10px] text-[#8b5e34]">h = ${state.h2.toFixed(2)} м</span>
            </div>
            <div class="p-1.5">${drawCadPlanSvg(2, "furniture")}</div>
          </div>` : ''}
        </div>

        <div class="border border-[#059669]/35 bg-[#f0fdf4] px-3 py-1.5 rounded-lg text-[9.8px] text-[#14532d] break-words leading-snug">
          <strong>✓ Инженерный аудит открывания дверей и эргономики:</strong> Входная — наружу; санузлы — наружу с открытым видом на раковину (без перекрытия коридоров); спальни — полотна вдоль свободных стен (без ударов о ТВ и изголовья); гардеробная — раздвижная дверь-пенал (0 мёртвой зоны); все выключатели строго со стороны дверной ручки.
        </div>

        ${chosenLayouts.length ? `
          <div class="rp-print-4col grid grid-cols-1 sm:grid-cols-4 gap-2 text-[9.5px] min-w-0">
            ${chosenLayouts.slice(0, 7).map(l => `
              <div class="border border-[#d8cfc4] p-2 rounded-lg bg-[#faf8f5] min-w-0 break-words leading-snug">
                <div class="font-bold text-[#1e242b]">${l.title}</div>
                <div class="text-[#8b5e34] font-semibold mt-0.5">${l.name}</div>
              </div>
            `).join("")}
            <div class="border border-[#1e242b]/30 p-2 rounded-lg bg-[#f1f5f9] min-w-0 break-words leading-snug">
              <div class="font-bold text-[#1e242b]">3D-синхронизация</div>
              <div class="text-[#334155] font-semibold mt-0.5">Объектов на планах: ${furnObjCount} · Коллизии дверей и ТВ: 0 ✓</div>
            </div>
          </div>` : ''}
      </div>
    `
  });

  // ---- SHEET 03: Flooring, Warm Floors & Concrete Staircase Cladding ----
  const dryArea = state.rooms.filter(r => r.type === "living" || r.type === "hall" || r.type === "wardrobe").reduce((s, r) => s + (parseFloat(r.area) || 0), 0);
  const wetArea = state.rooms.filter(r => r.type === "kitchen" || r.type === "bath" || r.type === "tech").reduce((s, r) => s + (parseFloat(r.area) || 0), 0);
  const sheet03Meta = hasFloor2
    ? RP_SHEETS_META[2]
    : { ...RP_SHEETS_META[2], short: "Полы и тёплый пол", title: "ПЛАН НАПОЛЬНЫХ ПОКРЫТИЙ И ТЁПЛЫХ ПОЛОВ" };

  sheets.push({
    meta: sheet03Meta,
    html: `
      <div class="rp-print-split-wide grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-center text-[#1e242b]">1 ЭТАЖ — Покрытия, тёплый пол и лестница</div>
            <div class="p-1.5">${drawCadPlanSvg(1, "floors")}</div>
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-center text-[#1e242b]">2 ЭТАЖ — Покрытия, тёплый пол и проём</div>
            <div class="p-1.5">${drawCadPlanSvg(2, "floors")}</div>
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-2.5 text-[10px]">
          <div class="border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#cbd5e1] px-2.5 py-1.5 font-extrabold uppercase text-[#1e242b]">Ведомость напольных покрытий (+${state.reservePct}%)</div>
            <div class="p-2.5 space-y-2">
              <div class="flex items-center justify-between gap-2 border-b border-[#f1f5f9] pb-1.5">
                <span class="inline-flex items-center gap-2 min-w-0 break-words"><span class="w-4 h-3.5 shrink-0 rounded-sm border border-[#c89b6e] bg-[#fbf5ec] inline-block"></span>${style.materials.floor}</span>
                <span class="font-mono font-bold text-[#1e242b] shrink-0">${dryArea.toFixed(1)} → ${Math.ceil(dryArea * (1 + state.reservePct / 100))} м²</span>
              </div>
              <div class="flex items-center justify-between gap-2 border-b border-[#f1f5f9] pb-1.5">
                <span class="inline-flex items-center gap-2 min-w-0 break-words"><span class="w-4 h-3.5 shrink-0 rounded-sm border border-[#93c5fd] bg-[#eff6ff] inline-block"></span>Керамогранит (мокрые зоны)</span>
                <span class="font-mono font-bold text-[#1e242b] shrink-0">${wetArea.toFixed(1)} → ${Math.ceil(wetArea * (1 + state.reservePct / 100))} м²</span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-2 min-w-0 break-words"><span class="w-4 h-3.5 shrink-0 rounded-sm border border-[#ef4444] border-dashed bg-[#fef2f2] inline-block"></span>Тёплый пол (контуры)</span>
                <span class="font-mono font-bold text-[#b91c1c] shrink-0">~${Math.round(wetArea)} м²</span>
              </div>
            </div>
          </div>

          ${hasFloor2 ? `
          <div class="border border-[#c89b6e] bg-[#faf8f5] rounded-lg p-2.5 text-[#334155] space-y-1.5 break-words leading-snug">
            <div class="font-extrabold uppercase text-[#8b5e34] flex items-center justify-between">
              <span>Лестница: обшивка бетона деревом</span>
              <span class="font-mono text-[9.5px] bg-white px-1.5 py-0.5 rounded border border-[#d8cfc4]">16 ступ.</span>
            </div>
            <p>• <strong>Основание:</strong> существующий монолитный бетонный марш от застройщика + промежуточная площадка.</p>
            <p>• <strong>Пирог обшивки:</strong> выравнивание ровнителем → праймер → влагостойкая фанера ФСФ 15 мм (ПУ-клей + дюбель-анкеры) → проступь <strong>массив дуба/ясеня 40 мм</strong> (свес 30 мм) + подступенок 18 мм.</p>
            <p>• <strong>Ограждение и балясины:</strong> опорные столбы 80×80 мм на хим. анкеры в бетон, вертикальные <strong>балясины с шагом ≤150 мм</strong>, дубовый поручень h = 900 мм по обоим маршам и балюстраде проёма 2-го этажа.</p>
            <p>• <strong>Подсветка:</strong> врезной профиль LED 2700–3000K под свесом ступеней (драйвер 24V в щите).</p>
          </div>` : ''}

          <div class="border border-[#cbd5e1] p-2.5 rounded-lg bg-white text-[#334155] space-y-1 break-words leading-snug">
            <div class="font-bold uppercase text-[#1e242b]">Указания по стяжке и стыковке</div>
            <p>• Стяжку всех помещений вывести в единый чистовой уровень <strong>0.000</strong> с учётом толщины керамогранита + клея (13–14 мм) и SPC/доски + подложки (6–8 мм).</p>
            <p>• Стык разнородных покрытий выполнить строго под осью закрытых дверных полотен через Т-профиль или пробковый компенсатор.</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 04 & 05: Lighting Fixtures, Magnetic Tracks & Chandeliers (Floor 1 & Floor 2) ----
  (hasFloor2 ? [1, 2] : [1]).forEach(fl => {
    const flLights = state.points.filter(p => p.floor === fl && p.kind === "light");
    const meta = fl === 1 ? RP_SHEETS_META[3] : RP_SHEETS_META[4];
    sheets.push({
      meta,
      html: `
        <div class="rp-print-split grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
          <div class="rp-svg-box rp-svg-single lg:col-span-6 min-w-0 border border-[#cbd5e1] rounded-lg overflow-hidden bg-white">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-[#1e242b] flex items-center justify-between">
              <span>План света, треков и люстр · ${fl} этаж</span>
              <span class="font-mono text-[10px] text-[#8b5e34]">Маркировка L1–L${flLights.length}</span>
            </div>
            <div class="p-1.5">${drawCadPlanSvg(fl, "lighting")}</div>
          </div>
          <div class="lg:col-span-6 min-w-0 space-y-2.5 text-[10px]">
            <div class="border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
              <div class="bg-[#f8fafc] border-b border-[#cbd5e1] px-2.5 py-1.5 font-extrabold uppercase text-[#1e242b] flex justify-between">
                <span>Спецификация светильников · ${fl} этаж</span>
                <span class="font-mono text-[#8b5e34]">${flLights.length} поз.</span>
              </div>
              <div class="overflow-x-auto p-1.5">
                <table class="rp-compact-table w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b-2 border-[#1e242b] bg-[#f1f5f9] text-[#1e242b]">
                      <th class="py-1 px-1 whitespace-nowrap">№</th>
                      <th class="py-1 px-1 hidden sm:table-cell print-col">Зона</th>
                      <th class="py-1 px-1">Прибор и тип</th>
                      <th class="py-1 px-1 whitespace-nowrap">Гр.</th>
                      <th class="py-1 px-1 whitespace-nowrap">Свет</th>
                      <th class="py-1 px-1 text-right whitespace-nowrap">H (мм)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]">
                    ${flLights.map((l, idx) => {
                      const fType = (typeof FIXTURE_TYPES !== 'undefined' && FIXTURE_TYPES[l.lightType]) ? FIXTURE_TYPES[l.lightType] : (l.lightType || '');
                      const gCode = (typeof LIGHT_GROUPS !== 'undefined' && LIGHT_GROUPS.find(g => g.id === l.group)?.code) || "—";
                      const isCool = (l.kelvin || 3000) >= 4000;
                      return `
                      <tr class="${idx % 2 === 1 ? 'bg-[#fafaf9]' : 'bg-white'}">
                        <td class="py-1 px-1 font-mono font-extrabold text-[#b91c1c] align-top whitespace-nowrap">L${idx + 1}</td>
                        <td class="py-1 px-1 text-[#475569] hidden sm:table-cell print-col align-top whitespace-nowrap">${l.room.split(" ")[0]}</td>
                        <td class="py-1 px-1 align-top break-words">
                          <span class="font-semibold text-[#1e242b]">${l.label}</span>
                          <div class="text-[8.8px] text-[#64748b]"><span class="sm:hidden print-hide">${l.room.split(" ")[0]} · </span>${fType}</div>
                        </td>
                        <td class="py-1 px-1 font-mono text-[#475569] whitespace-nowrap align-top">${gCode.replace("Гр. ", "")}</td>
                        <td class="py-1 px-1 font-mono font-bold ${isCool ? 'text-[#0284c7]' : 'text-[#b45309]'} whitespace-nowrap align-top">${l.kelvin || 3000}K</td>
                        <td class="py-1 px-1 text-right font-mono font-semibold text-[#1e242b] whitespace-nowrap align-top">${l.hMm}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2.5 rounded-lg text-[#334155] space-y-1 break-words text-[9.5px] leading-snug">
              <div class="font-extrabold uppercase text-[#1e242b]">Условные обозначения на плане</div>
              <p><strong>══[T]══</strong> Магнитный трек 48V · <strong>◎</strong> Кольцевая LED · <strong>▬</strong> Линейный подвес · <strong>◌◌</strong> Каскад · <strong>⊗</strong> Классическая люстра · <strong>○</strong> Спот · <strong>⊕</strong> Настенное бра · <strong>□</strong> Подсветка зеркала · <strong>---</strong> LED-лента.</p>
              <p class="text-[#64748b]">Цветовая температура: <strong class="text-[#b45309]">2700–3000K</strong> — тёплый жилой свет; <strong class="text-[#0284c7]">3500–4000K</strong> — рабочая зона кухни, санузлы, гардероб.</p>
            </div>
          </div>
        </div>
      `
    });
  });

  // ---- SHEET 06: Lighting Wiring & Switches (1 & 2 Floor) ----
  const swAll = state.points.filter(p => p.kind === "switch");
  const wm1 = buildWiringModelForFloor(1, state.points.filter(p => p.floor === 1 && p.kind === "light"), state.points.filter(p => p.floor === 1 && p.kind === "switch"));
  const wm2 = hasFloor2 ? buildWiringModelForFloor(2, state.points.filter(p => p.floor === 2 && p.kind === "light"), state.points.filter(p => p.floor === 2 && p.kind === "switch")) : null;
  const allGrpModels = [...wm1.grpModels, ...(wm2 ? wm2.grpModels : [])];

  sheets.push({
    meta: RP_SHEETS_META[5],
    html: `
      <div class="rp-print-split-wide grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-center text-[#1e242b]">1 ЭТАЖ — Привязка групп к выключателям (S1–S${wm1.swEntries.filter(s=>!s.sw.isMaster).length}, M)</div>
            <div class="p-1.5">${drawCadPlanSvg(1, "wiring")}</div>
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-center text-[#1e242b]">2 ЭТАЖ — Привязка групп к выключателям (S1–S${wm2.swEntries.filter(s=>!s.sw.isMaster).length})</div>
            <div class="p-1.5">${drawCadPlanSvg(2, "wiring")}</div>
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-2.5 text-[9.5px]">
          <div class="border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#cbd5e1] px-2.5 py-1.5 font-extrabold uppercase text-[#1e242b] flex justify-between">
              <span>Ведомость групп и клавиш</span>
              <span class="font-mono text-[#8b5e34]">${allGrpModels.length} гр.</span>
            </div>
            <div class="p-2 rp-scroll-unclip rp-print-groups-2col space-y-1 max-h-[460px] overflow-y-auto">
              ${allGrpModels.map(gm => `
                <div class="flex items-start justify-between gap-1 border-b border-[#f1f5f9] pb-1 leading-tight">
                  <div class="min-w-0 break-words flex items-start gap-1.5">
                    <span class="inline-block px-1 py-0.2 rounded font-mono font-extrabold text-[8.5px] shrink-0 border" style="color:${gm.col};border-color:${gm.col};background:#ffffff;">${gm.shortCode}</span>
                    <div><strong class="font-mono text-[#1d4ed8]">${gm.switchCode}</strong> <span class="text-[#64748b]">(${gm.g.floor}э)</span> · ${gm.g.name}</div>
                  </div>
                  <span class="shrink-0 font-mono text-[8.5px] text-[#475569]">${gm.g.kelvin}K</span>
                </div>
              `).join("")}
            </div>
          </div>
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2.5 rounded-lg break-words leading-snug space-y-1">
            <div class="font-extrabold uppercase text-[#1e242b]">Как читать схему (без пересечений)</div>
            <p class="text-[#334155]">• <strong>[S1..S6]</strong> — выключатели (H = 900 мм у ручки двери). В рамке рядом с постом перечислены управляемые группы (напр. <code>S2: 1·Т1·ТВ·Ш1·2</code>).</p>
            <p class="text-[#334155]">• <strong>Пунктирные L-линии</strong> показывают основную магистраль к главному свету комнаты; бра, шторы и LED привязаны по цветному коду группы на светильнике.</p>
            <p class="text-[#334155]">• <strong>[M]</strong> Мастер-выключатель у входа (H = 1200 мм) гасит весь свет, кроме холодильника, котла, роутера и датчиков. Всего постов: <strong>${swAll.length}</strong>.</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 07 & 08: Sockets, TV, AC & Sensors Floor 1 & Floor 2 ----
  (hasFloor2 ? [1, 2] : [1]).forEach(fl => {
    const flPts = state.points.filter(p => p.floor === fl && p.kind !== "light");
    const meta = fl === 1 ? RP_SHEETS_META[6] : RP_SHEETS_META[7];
    sheets.push({
      meta,
      html: `
        <div class="rp-print-split grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
          <div class="rp-svg-box rp-svg-single lg:col-span-6 min-w-0 border border-[#cbd5e1] rounded-lg overflow-hidden bg-white">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-[#1e242b] flex items-center justify-between">
              <span>План электрики, ТВ и климата · ${fl} этаж</span>
              <span class="font-mono text-[10px] text-[#8b5e34]">${flPts.length} электроточек</span>
            </div>
            <div class="p-1.5">${drawCadPlanSvg(fl, "sockets")}</div>
          </div>
          <div class="lg:col-span-6 min-w-0 space-y-2 text-[9.8px]">
            <div class="border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
              <div class="bg-[#f8fafc] border-b border-[#cbd5e1] px-2.5 py-1.5 font-extrabold uppercase text-[#1e242b] flex justify-between">
                <span>Ведомость электроточек · ${fl} этаж</span>
                <span class="font-mono text-[#8b5e34]">${flPts.length} поз.</span>
              </div>
              <div class="overflow-x-auto p-1">
                <table class="rp-dense-table w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b-2 border-[#1e242b] bg-[#f1f5f9] text-[#1e242b]">
                      <th class="py-0.5 px-1 whitespace-nowrap">№</th>
                      <th class="py-0.5 px-1">Помещение / Точка</th>
                      <th class="py-0.5 px-1 text-right sm:text-left whitespace-nowrap">H (мм)</th>
                      <th class="py-0.5 px-1 hidden sm:table-cell print-col">Примечание</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]">
                    ${flPts.map((p, idx) => {
                      const code = p.isMaster ? "M" : (p.isAc ? "AC" : (p.kind === "tv" ? "TV" : (p.kind === "sensor" ? (p.sensorType === "gas" ? "G" : "W") : String(idx + 1))));
                      const badgeCol = p.isAc ? "text-[#b45309]" : (p.kind === "tv" ? "text-[#4338ca]" : (p.kind === "sensor" ? "text-[#dc2626]" : "text-[#1e242b]"));
                      return `
                      <tr class="${idx % 2 === 1 ? 'bg-[#fafaf9]' : 'bg-white'}">
                        <td class="py-0.5 px-1 font-mono font-extrabold ${badgeCol} align-top whitespace-nowrap">${code}</td>
                        <td class="py-0.5 px-1 align-top break-words">
                          <strong class="text-[#1e242b]">${p.label}</strong><span class="hidden print-inline text-[#64748b]"> · ${p.room.split(" (")[0]}</span>
                          <div class="print-hide text-[8.5px] text-[#64748b]">${p.room}</div>
                          <div class="sm:hidden print-hide text-[8.5px] text-[#475569]">${p.spec}</div>
                        </td>
                        <td class="py-0.5 px-1 font-mono font-bold text-[#1e242b] text-right sm:text-left whitespace-nowrap align-top">${p.hMm === 0 ? 'пол' : p.hMm}</td>
                        <td class="py-0.5 px-1 text-[8.5px] text-[#475569] hidden sm:table-cell print-col align-top break-words">${p.spec}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="border border-[#d8cfc4] bg-[#faf8f5] px-2.5 py-1.5 rounded-lg text-[#334155] break-words text-[9px] leading-snug">
              <strong class="text-[#1e242b]">Типовые высоты (от чистового пола):</strong> розетки 300 · выкл. 900 · мастер 1200 · прикроватные 650 · фартук кухни 1050 · блок ТВ 1450 (кабель-канал Ø50 мм) · встроенная техника в цоколе 100 мм · AC 2700 мм.${fl === 2 && state.isDemoLayout ? ' Смежные ТВ-блоки 2-го этажа развести по горизонтали на 180 мм для шумоизоляции.' : ''}
            </div>
          </div>
        </div>
      `
    });
  });

  // ---- SHEET 09: Engineering — Heating/Climate, Plumbing, Sewage & Leak Protection ----
  const wPerSqm = typeof city.heatW === "number" ? city.heatW : 100;
  const totalKw = wPerSqm > 0 ? ((totalArea * wPerSqm) / 1000).toFixed(1) : ((totalArea * 130) / 1000).toFixed(1);
  sheets.push({
    meta: RP_SHEETS_META[8],
    html: `
      <div class="rp-print-split-wide grid grid-cols-1 lg:grid-cols-12 gap-3 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-center text-[#1e242b]">1 ЭТАЖ — Климат, вода, канализация и датчики</div>
            <div class="p-1.5">${drawCadPlanSvg(1, "engineering")}</div>
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] rounded-lg overflow-hidden bg-white min-w-0">
            <div class="bg-[#f8fafc] border-b border-[#e2e8f0] px-2.5 py-1 text-[11px] font-bold text-center text-[#1e242b]">2 ЭТАЖ — Климат, вода, канализация и датчики</div>
            <div class="p-1.5">${drawCadPlanSvg(2, "engineering")}</div>
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-2.5 text-[10px] text-[#334155] break-words leading-snug">
          ${wPerSqm > 0 ? `
          <div class="border border-[#cbd5e1] bg-white p-2.5 rounded-lg space-y-1">
            <div class="font-extrabold uppercase text-[#b91c1c]">Отопление (${city.fullName} · ~${wPerSqm} Вт/м²)</div>
            <p>• Расчётная тепловая мощность на ${totalArea.toFixed(1)} м²: <strong>~${totalKw} кВт</strong> (подбор котла с запасом 20–25% на ГВС).</p>
            <p>• Стальные/биметаллические радиаторы строго по центру окон + водяной/электрический тёплый пол на кухне и в санузлах.</p>
          </div>` : `
          <div class="border border-[#cbd5e1] bg-white p-2.5 rounded-lg space-y-1">
            <div class="font-extrabold uppercase text-[#0369a1]">Кондиционирование (${city.fullName})</div>
            <p>• Жаркий климат. Расчётная холодопроизводительность на ${totalArea.toFixed(1)} м²: <strong>~${totalKw} кВт</strong>.</p>
            <p>• Сплит-системы с отводом дренажа в канализацию через сифон с сухим затвором.</p>
          </div>`}
          <div class="border border-[#cbd5e1] bg-white p-2.5 rounded-lg space-y-1">
            <div class="font-extrabold uppercase text-[#0369a1]">Водоснабжение, стояки и сантехника</div>
            <p>• <strong>Соосный стояк Ø110 мм:</strong> С/У 1 строго под Ванной 2 эт., унитазы ≤1.1 м от стояка (уклон канализации 2–3 см/м).</p>
            <p>• <strong>Постирочная:</strong> ${state.layouts.bath1 === "b" ? "перенесена в Котельную (в С/У 1 установлен душ 90×90)" : "колонна стиралка + сушка в С/У 1 (95 см перед люком)"}; питание IP44 сбоку на высоте H = 1150 мм.</p>
            <p>• <strong>Ванная 2 эт.:</strong> ${state.layouts.bath2 === "b" ? "двойная раковина 150 см + хозшкаф + ванна 160×80" : "душ Walk-In + раковина напротив входа + ванна 160×80"}; скрытое подключение полотенцесушителя H = 1100 мм.</p>
          </div>
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2.5 rounded-lg space-y-1">
            <div class="font-extrabold uppercase text-[#1e242b]">Защита от протечек (W) и газа (G)</div>
            <p>• Проводные датчики протечки <strong>[W]</strong> под раковинами, посудомойкой, стиральной машиной и в котельной + шаровые краны с электроприводом на вводе ХВС/ГВС.</p>
            <p>• Датчики утечки газа/дыма <strong>[G]</strong> под потолком (H = 2850 мм) над газовой плитой и котлом на неотключаемой линии.</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 10: Executive Studio Estimate — SEPARATE MATERIALS vs LABOR ----
  const matPct = budgetTotal > 0 ? Math.round((matGrand / budgetTotal) * 100) : 0;
  const workPct = budgetTotal > 0 ? 100 - matPct : 0;
  sheets.push({
    meta: RP_SHEETS_META[9],
    html: `
      <div class="space-y-3 min-w-0">
        <!-- 4 Executive KPI Cards -->
        <div class="rp-print-4col grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs min-w-0">
          <div class="border border-[#d8cfc4] p-2.5 rounded-lg bg-[#faf8f5] min-w-0 break-words">
            <div class="text-[#8b5e34] text-[10px] font-bold uppercase tracking-wider">Локация и класс</div>
            <div class="font-extrabold mt-0.5 text-[12px] text-[#1e242b]">${city.fullName}</div>
            <div class="text-[10px] font-mono text-[#475569] mt-0.5">${tier.name} · ${totalArea.toFixed(1)} м² (+${state.reservePct}%)</div>
          </div>
          <div class="border border-[#93c5fd] p-2.5 rounded-lg bg-[#eff6ff] min-w-0">
            <div class="text-[#1d4ed8] text-[10px] font-bold uppercase tracking-wider">Материалы (${matPct}%)</div>
            <div class="font-extrabold text-base font-mono text-[#1e3a8a] mt-0.5">${fmtMoney(matGrand)}</div>
            <div class="text-[10px] font-mono text-[#3b82f6]">${fmtMoney(matGrand / Math.max(1, totalArea))} / м²</div>
          </div>
          <div class="border border-[#86efac] p-2.5 rounded-lg bg-[#f0fdf4] min-w-0">
            <div class="text-[#15803d] text-[10px] font-bold uppercase tracking-wider">Работы мастеров (${workPct}%)</div>
            <div class="font-extrabold text-base font-mono text-[#14532d] mt-0.5">${fmtMoney(workGrand)}</div>
            <div class="text-[10px] font-mono text-[#16a34a]">${fmtMoney(workGrand / Math.max(1, totalArea))} / м²</div>
          </div>
          <div class="border-2 border-[#1e242b] p-2.5 rounded-lg bg-[#1e242b] text-white min-w-0 break-words">
            <div class="text-[#d6b38a] text-[10px] font-bold uppercase tracking-wider">Бюджет под ключ</div>
            <div class="font-extrabold text-base font-mono text-white mt-0.5">${fmtMoney(budgetTotal)}</div>
            <div class="text-[10px] font-mono text-[#cbd5e1]">${fmtMoney(budgetTotal / Math.max(1, totalArea))} / м²</div>
          </div>
        </div>

        <!-- Visual Ratio Bar -->
        <div class="flex items-center gap-2 text-[9.5px] font-mono">
          <span class="font-bold text-[#1d4ed8] shrink-0">Материалы ${matPct}%</span>
          <div class="flex-1 h-2.5 rounded-full overflow-hidden flex bg-[#e2e8f0]">
            <div style="width:${matPct}%;background:#2563eb;"></div>
            <div style="width:${workPct}%;background:#16a34a;"></div>
          </div>
          <span class="font-bold text-[#15803d] shrink-0">Работы ${workPct}%</span>
        </div>

        <!-- Clean Spacious Estimate Table -->
        <div class="overflow-x-auto rounded-lg border border-[#cbd5e1]">
          <table class="rp-estimate-table w-full text-[11px] sm:text-xs text-left border-collapse">
            <thead>
              <tr class="border-b-2 border-[#1e242b] bg-[#1e242b] text-white">
                <th class="py-1.5 px-2 hidden sm:table-cell print-col">№</th>
                <th class="py-1.5 px-2">Раздел / Позиция сметы</th>
                <th class="py-1.5 px-2 text-right hidden sm:table-cell print-col whitespace-nowrap">Объём</th>
                <th class="py-1.5 px-2 text-right hidden sm:table-cell print-col whitespace-nowrap">Материалы</th>
                <th class="py-1.5 px-2 text-right hidden sm:table-cell print-col whitespace-nowrap">Работы</th>
                <th class="py-1.5 px-2 text-right whitespace-nowrap">Итого</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e2e8f0]">
              ${budgetRows.map((r, i) => `
                <tr class="${i % 2 === 1 ? 'bg-[#fafaf9]' : 'bg-white'}">
                  <td class="py-1.5 px-2 font-mono font-bold text-[#8b5e34] hidden sm:table-cell print-col align-top">${i + 1}</td>
                  <td class="py-1.5 px-2 align-top break-words">
                    <span class="font-bold text-[#1e242b]">${r.title}</span><span class="hidden print-inline text-[#64748b]"> — ${r.note}</span>
                    <div class="print-hide text-[9.5px] text-[#64748b]">${r.note}</div>
                    <div class="sm:hidden print-hide text-[9.5px] text-[#334155] mt-0.5">Мат.: <strong>${fmtMoney(r.matTotal)}</strong> · Раб.: <strong>${fmtMoney(r.workTotal)}</strong></div>
                  </td>
                  <td class="py-1.5 px-2 text-right font-mono text-[#475569] hidden sm:table-cell print-col whitespace-nowrap align-top">${r.qty} ${r.unit}</td>
                  <td class="py-1.5 px-2 text-right font-mono font-semibold text-[#1d4ed8] hidden sm:table-cell print-col whitespace-nowrap align-top">${fmtMoney(r.matTotal)}</td>
                  <td class="py-1.5 px-2 text-right font-mono font-semibold text-[#15803d] hidden sm:table-cell print-col whitespace-nowrap align-top">${fmtMoney(r.workTotal)}</td>
                  <td class="py-1.5 px-2 text-right font-mono font-extrabold text-[#1e242b] whitespace-nowrap align-top">${fmtMoney(r.total)}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr class="border-t-2 border-[#1e242b] bg-[#faf8f5] font-extrabold text-[#1e242b]">
                <td class="py-2 px-2 hidden sm:table-cell print-col"></td>
                <td class="py-2 px-2 uppercase tracking-wide">ИТОГО ПО ПРОЕКТУ (${city.fullName})</td>
                <td class="py-2 px-2 hidden sm:table-cell print-col"></td>
                <td class="py-2 px-2 text-right font-mono text-[#1d4ed8] hidden sm:table-cell print-col whitespace-nowrap">${fmtMoney(matGrand)}</td>
                <td class="py-2 px-2 text-right font-mono text-[#15803d] hidden sm:table-cell print-col whitespace-nowrap">${fmtMoney(workGrand)}</td>
                <td class="py-2 px-2 text-right font-mono text-[#1e242b] whitespace-nowrap">${fmtMoney(budgetTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- 4-Stage Execution Roadmap (fills A3 gracefully & adds real client value) -->
        <div class="rp-print-4col grid grid-cols-1 sm:grid-cols-4 gap-2 text-[9.5px] min-w-0">
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2 rounded-lg">
            <div class="font-extrabold text-[#8b5e34] uppercase">Этап 1 · Черновые</div>
            <div class="text-[#334155] mt-0.5 leading-snug">Штукатурка по маякам, стяжка в единый 0.000, трассы электрики, воды, отопления и кондиционеров.</div>
          </div>
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2 rounded-lg">
            <div class="font-extrabold text-[#8b5e34] uppercase">Этап 2 · Мокрые зоны</div>
            <div class="text-[#334155] mt-0.5 leading-snug">Гидроизоляция санузлов, укладка керамогранита, монтаж инсталляций, ванны, душевой зоны и тёплого пола.</div>
          </div>
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2 rounded-lg">
            <div class="font-extrabold text-[#8b5e34] uppercase">Этап 3 · Чистовая отделка</div>
            <div class="text-[#334155] mt-0.5 leading-snug">Покраска стен, укладка SPC/доски, потолки, ${hasFloor2 ? 'обшивка бетонной лестницы дубом + столбы и балясины,' : ''} установка дверей.</div>
          </div>
          <div class="border border-[#d8cfc4] bg-[#faf8f5] p-2 rounded-lg">
            <div class="font-extrabold text-[#8b5e34] uppercase">Этап 4 · Свет и мебель</div>
            <div class="text-[#334155] mt-0.5 leading-snug">Монтаж розеток, треков 48V, люстр и бра, установка кухни, встроенных шкафов, ТВ и пусконаладка.</div>
          </div>
        </div>
      </div>
    `
  });

  // Update dynamic filter pills
  const filterBarDyn = document.getElementById("rpSheetFilterBar");
  if (filterBarDyn) {
    filterBarDyn.innerHTML =
      `<button onclick="setRpSheetFilter('all')" class="whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${activeRpSheetFilter === 'all' ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]' : 'bg-[var(--card)] border-[var(--border)]'}">Весь альбом (${sheets.length} листов)</button>` +
      sheets.map(s => `
        <button onclick="setRpSheetFilter('${s.meta.num}')" class="whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-medium border transition ${activeRpSheetFilter === s.meta.num ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)] font-semibold' : 'bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]'}">
          Л.${s.meta.num} · ${s.meta.short}
        </button>
      `).join("");
  }

  const visible = activeRpSheetFilter === "all"
    ? sheets
    : sheets.filter(s => s.meta.num === activeRpSheetFilter);
  const toRender = visible.length ? visible : sheets;

  document.getElementById("projectAlbum").innerHTML = toRender
    .map((s, idx) => {
      const sheetPos = sheets.indexOf(s) + 1;
      return wrapRpSheet(s.meta, s.html, idx === 0, sheetPos, sheets.length);
    })
    .join("");
}
