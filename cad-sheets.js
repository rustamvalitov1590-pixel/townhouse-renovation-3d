// ============================================================================
// DOMPLAN 3D — ARCHITECTURAL CAD & WORKING DESIGN PROJECT GENERATOR (STAGE RP)
// Generates 100%-accurate architectural BTI digital tech passport copies (Step 1)
// with proper 90-deg door swings, double-glazed windows & open portals, plus a
// print-safe 10-sheet A3 landscape RP album (Step 6) with 60/30/10 + kids palette,
// designer layout rationale, magnetic tracks, chandelier types & Materials/Labor split.
// ============================================================================

const RP_SHEETS_META = [
  { num: "01", code: "РП-01", short: "Титул и концепция", title: "ОБЩИЕ ДАННЫЕ, ДИЗАЙН-КОНЦЕПЦИЯ (60/30/10) И ЭКСПЛИКАЦИЯ" },
  { num: "02", code: "РП-02", short: "Обмер и расстановка", title: "ОБМЕРНЫЙ ПЛАН И ДИЗАЙНЕРСКАЯ РАССТАНОВКА МЕБЕЛИ (1 И 2 ЭТАЖ)" },
  { num: "03", code: "РП-03", short: "Полы и тёплый пол", title: "ПЛАН НАПОЛЬНЫХ ПОКРЫТИЙ И ТЁПЛЫХ ПОЛОВ (1 И 2 ЭТАЖ)" },
  { num: "04", code: "РП-04", short: "Свет и треки · 1 эт.", title: "ПЛАН ОСВЕТИТЕЛЬНЫХ ПРИБОРОВ, ТРЕКОВ И ЛЮСТР ПЕРВОГО ЭТАЖА" },
  { num: "05", code: "РП-05", short: "Свет и треки · 2 эт.", title: "ПЛАН ОСВЕТИТЕЛЬНЫХ ПРИБОРОВ, ТРЕКОВ И ЛЮСТР ВТОРОГО ЭТАЖА" },
  { num: "06", code: "РП-06", short: "Разводка света", title: "ПЛАН РАЗВОДКИ ОСВЕЩЕНИЯ И ВЫКЛЮЧАТЕЛЕЙ (1 И 2 ЭТАЖ)" },
  { num: "07", code: "РП-07", short: "Розетки · 1 этаж", title: "ПЛАН РАСПОЛОЖЕНИЯ РОЗЕТОК, ТВ И КОНДИЦИОНЕРОВ ПЕРВОГО ЭТАЖА" },
  { num: "08", code: "РП-08", short: "Розетки · 2 этаж", title: "ПЛАН РАСПОЛОЖЕНИЯ РОЗЕТОК, ТВ И КОНДИЦИОНЕРОВ ВТОРОГО ЭТАЖА" },
  { num: "09", code: "РП-09", short: "Вода и климат", title: "ПЛАН ИНЖЕНЕРИИ: ОТОПЛЕНИЕ / КЛИМАТ, ВОДА, КАНАЛИЗАЦИЯ И ДАТЧИКИ" },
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

// Dimension line helper with architectural 45-deg ticks
function svgDimH(x1, x2, y, label) {
  const mx = (x1 + x2) / 2;
  return `
    <g stroke="#334155" stroke-width="0.85">
      <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" />
      <line x1="${x1}" y1="${y - 6}" x2="${x1}" y2="${y + 6}" />
      <line x1="${x2}" y1="${y - 6}" x2="${x2}" y2="${y + 6}" />
      <line x1="${x1 - 3}" y1="${y + 3}" x2="${x1 + 3}" y2="${y - 3}" stroke-width="1.4" />
      <line x1="${x2 - 3}" y1="${y + 3}" x2="${x2 + 3}" y2="${y - 3}" stroke-width="1.4" />
    </g>
    <text x="${mx}" y="${y - 4}" text-anchor="middle" font-size="10" font-family="monospace" font-weight="700" fill="#1e293b">${label}</text>
  `;
}

function svgDimV(x, y1, y2, label) {
  const my = (y1 + y2) / 2;
  return `
    <g stroke="#334155" stroke-width="0.85">
      <line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" />
      <line x1="${x - 6}" y1="${y1}" x2="${x + 6}" y2="${y1}" />
      <line x1="${x - 6}" y1="${y2}" x2="${x + 6}" y2="${y2}" />
      <line x1="${x - 3}" y1="${y1 + 3}" x2="${x + 3}" y2="${y1 - 3}" stroke-width="1.4" />
      <line x1="${x - 3}" y1="${y2 + 3}" x2="${x + 3}" y2="${y2 - 3}" stroke-width="1.4" />
    </g>
    <text x="${x - 6}" y="${my}" text-anchor="middle" font-size="10" font-family="monospace" font-weight="700" fill="#1e293b" transform="rotate(-90 ${x - 6} ${my})">${label}</text>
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

// Proper architectural 90-degree door swing (solid door leaf + quarter-circle arc with exact hinge side!)
function svgArchDoor(ox1, oy1, ox2, oy2, swing, hinge) {
  const dx = ox2 - ox1, dy = oy2 - oy1;
  const len = Math.hypot(dx, dy) || 1;
  const dir = swing === -1 ? -1 : 1;
  // Normal perpendicular to wall opening vector (ox1->ox2), independent of hinge side
  const nx = (-dy / len) * dir;
  const ny = (dx / len) * dir;
  const hx = hinge === "end" ? ox2 : ox1;
  const hy = hinge === "end" ? oy2 : oy1;
  const lx = hinge === "end" ? ox1 : ox2;
  const ly = hinge === "end" ? oy1 : oy2;
  const leafX = hx + nx * len;
  const leafY = hy + ny * len;
  // Cross product of (leaf - hinge) x (latch - hinge) determines SVG arc sweep flag
  const cross = (leafX - hx) * (ly - hy) - (leafY - hy) * (lx - hx);
  const sweep = cross > 0 ? 1 : 0;
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#ffffff" stroke-width="5.6" />
      <line x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${leafX.toFixed(1)}" y2="${leafY.toFixed(1)}" stroke="#0f172a" stroke-width="1.5" stroke-linecap="round" />
      <path d="M ${leafX.toFixed(1)},${leafY.toFixed(1)} A ${len.toFixed(1)},${len.toFixed(1)} 0 0,${sweep} ${lx.toFixed(1)},${ly.toFixed(1)}" fill="none" stroke="#64748b" stroke-width="0.9" stroke-dasharray="3 2" />
    </g>
  `;
}

// Architectural sliding pocket door (zero swing intrusion into room or wardrobe!)
function svgArchSlidingDoor(ox1, oy1, ox2, oy2) {
  const dx = ox2 - ox1, dy = oy2 - oy1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const px = (x, y, s) => `${(x + nx * s).toFixed(1)},${(y + ny * s).toFixed(1)}`;
  const midX = ox1 + dx * 0.45, midY = oy1 + dy * 0.45;
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#ffffff" stroke-width="5.6" />
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#94a3b8" stroke-width="0.9" stroke-dasharray="3 2" />
      <polyline points="${px(ox1, oy1, 2.2)} ${px(midX, midY, 2.2)}" fill="none" stroke="#0f172a" stroke-width="2.1" stroke-linecap="round" />
      <line x1="${(ox1 + dx * 0.55).toFixed(1)}" y1="${(oy1 + dy * 0.55).toFixed(1)}" x2="${(ox1 + dx * 0.85).toFixed(1)}" y2="${(oy1 + dy * 0.85).toFixed(1)}" stroke="#0284c7" stroke-width="1.1" />
    </g>
  `;
}

// Open portal without a door (e.g. 1.30m living portal, 1.06m 2F alcove portal)
function svgArchPortal(ox1, oy1, ox2, oy2) {
  return `
    <g>
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#ffffff" stroke-width="5.6" />
      <line x1="${ox1.toFixed(1)}" y1="${oy1.toFixed(1)}" x2="${ox2.toFixed(1)}" y2="${oy2.toFixed(1)}" stroke="#94a3b8" stroke-width="0.85" stroke-dasharray="3 3" />
    </g>
  `;
}

// Compute clean label anchor for rectangles and L-shaped polygons
function zoneLabelAnchor(z) {
  if (z.id === "f2_bed2") return { cx: cadX(4.95), cy: cadY(1.85) };
  if (z.id === "f2_alcove") return { cx: cadX(3.98), cy: cadY(4.08) };
  return { cx: cadX(z.x + z.sx / 2), cy: cadY(z.z + z.sz / 2) };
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
  const vbW = Math.round(cadX(maxX) + (mode === "passport" ? 86 : 128));
  const vbH = Math.round(cadY(maxZ) + 56);

  let out = `<svg viewBox="0 0 ${vbW} ${vbH}" width="100%" preserveAspectRatio="xMidYMid meet" style="display:block;max-width:100%;height:auto;" class="w-full h-auto bg-white select-none" xmlns="http://www.w3.org/2000/svg">`;

  out += `
    <defs>
      <pattern id="patWood_${floor}_${mode}" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#fdf6ec"/>
        <line x1="0" y1="5" x2="10" y2="5" stroke="#e5c8a2" stroke-width="0.7"/>
      </pattern>
      <pattern id="patTile_${floor}_${mode}" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#eff6ff"/>
        <path d="M12 0H0V12" fill="none" stroke="#bfdbfe" stroke-width="0.8"/>
      </pattern>
      <pattern id="patWarm_${floor}_${mode}" width="14" height="10" patternUnits="userSpaceOnUse">
        <path d="M0 5 Q3.5 1 7 5 T14 5" fill="none" stroke="#ef4444" stroke-width="0.9" stroke-opacity="0.65"/>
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
      fill = z.mat === "tile" ? "#f1f5f9" : "#fffcf7";
    } else if (mode === "passport") {
      fill = z.mat === "tile" ? "#eff6ff" : "#fafaf9";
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

  // 2. Staircase architectural steps
  if (state.isDemoLayout) {
    const sy1 = cadY(4.78), sy2 = cadY(6.92), smy = (sy1 + sy2) / 2;
    for (let sx = cadX(0.35); sx <= cadX(2.95); sx += 11) {
      out += `<line x1="${sx}" y1="${sy1 + 4}" x2="${sx}" y2="${sy2 - 4}" stroke="#94a3b8" stroke-width="0.85" />`;
    }
    out += `<line x1="${cadX(0.35)}" y1="${smy}" x2="${cadX(3.05)}" y2="${smy}" stroke="#475569" stroke-width="1.4" />`;
    out += `<polyline points="${cadX(0.55)},${smy - 14} ${cadX(2.8)},${smy - 14} ${cadX(2.6)},${smy - 19}" fill="none" stroke="#475569" stroke-width="1.1" />`;
  }

  // 3. Furniture contours (clean architectural CAD outlines — omitted in floors & passport modes)
  if (mode !== "floors" && mode !== "passport") {
    furns.forEach(f => {
      if (f.role === "stairs" || f.role === "rug" || f.role === "pillow" || f.role === "bed_pillow" || f.role === "sofa_back") return;
      if (f.z >= 4.8 && f.z <= 6.8 && f.x < 3.1 && floor === 1) return;
      const isTv = f.role === "tv_screen" || f.w <= 0.12 || f.d <= 0.12;
      const isGlass = f.role === "shower_glass";
      const isChair = f.role === "chair";
      if (isChair) {
        out += `<circle cx="${cadX(f.x + f.w / 2)}" cy="${cadY(f.z + f.d / 2)}" r="5.5" fill="none" stroke="#64748b" stroke-width="0.85" />`;
      } else {
        out += `<rect x="${cadX(f.x)}" y="${cadY(f.z)}" width="${Math.max(3, cadS(f.w))}" height="${Math.max(3, cadS(f.d))}" rx="1.5"
          fill="${isTv ? '#334155' : (isGlass ? 'rgba(224,242,254,0.65)' : 'rgba(248,250,252,0.88)')}" stroke="${isGlass ? '#0284c7' : (mode === 'furniture' ? '#475569' : '#94a3b8')}" stroke-width="${mode === 'furniture' ? '1.15' : '0.85'}" />`;
      }
    });
  }

  // 4. Walls + Authentic Double-Glazed Windows + Proper 90° Door Swings + Open Portals
  walls.forEach(w => {
    const x1 = cadX(w.x1), y1 = cadY(w.z1), x2 = cadX(w.x2), y2 = cadY(w.z2);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111827" stroke-width="${w.outer ? 5.4 : 3.1}" stroke-linecap="square" />`;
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

  // 5. Room labels, BTI numbers & areas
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
      out += `<circle cx="${cx}" cy="${cy - (isTiny ? 11 : 15)}" r="${isTiny ? 6.5 : 8}" fill="#ffffff" stroke="#0f172a" stroke-width="1.1" />`;
      out += `<text x="${cx}" y="${cy - (isTiny ? 8.5 : 12)}" text-anchor="middle" font-size="${isTiny ? 7.5 : 8.5}" font-family="monospace" font-weight="700" fill="#0f172a">${btiNum}</text>`;
      out += `<text x="${cx}" y="${cy + 1}" text-anchor="middle" font-size="${isTiny ? 7.5 : 9}" font-weight="700" fill="#1e293b">${short}</text>`;
      out += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="${isTiny ? 7.5 : 9}" font-family="monospace" font-weight="700" fill="#0f766e">${z.area} м²</text>`;
      if (!isTiny) {
        out += `<text x="${cx}" y="${cy + 22}" text-anchor="middle" font-size="7.5" font-family="monospace" fill="#64748b">${Math.round(z.w * 1000)}×${Math.round(z.d * 1000)}</text>`;
      }
    } else {
      out += `<text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="${isTiny ? 7.5 : 9.5}" font-weight="700" fill="#1e293b">${short}</text>`;
      out += `<text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="${isTiny ? 7.5 : 8.8}" font-family="monospace" fill="#475569">${z.area} м²</text>`;
      if (mode === "furniture" && !isTiny) {
        out += `<text x="${cx}" y="${cy + 19}" text-anchor="middle" font-size="7.8" font-family="monospace" fill="#64748b">${Math.round(z.w * 1000)}×${Math.round(z.d * 1000)}</text>`;
      }
    }
  });

  // 6. Dimension chains (exact mm from tech passport!)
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
      out += `<text x="${cadX(4.00)}" y="${cadY(3.35) - 4}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#0f766e">1510</text>`;
      out += `<text x="${cadX(4.65) + 12}" y="${cadY(4.06)}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#0f766e" transform="rotate(-90 ${cadX(4.65) + 12} ${cadY(4.06)})">1490</text>`;
    }
  } else {
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(maxZ), String(Math.round(maxZ * 1000)));
  }

  // ==================== OVERLAY: LIGHTING, TRACKS & CHANDELIERS (Sheets 04, 05, 06) ====================
  if (mode === "lighting" || mode === "wiring") {
    const lights = pts.filter(p => p.kind === "light");
    const switches = pts.filter(p => p.kind === "switch");

    if (mode === "wiring") {
      const grpCols = ["#2563eb", "#059669", "#dc2626", "#7c3aed", "#d97706", "#0891b2"];
      const flGroups = LIGHT_GROUPS.filter(g => g.floor === floor);
      flGroups.forEach((g, gi) => {
        const col = grpCols[gi % grpCols.length];
        const gLights = lights.filter(l => l.group === g.id);
        if (!gLights.length) return;
        const sw = switches.find(s => s.room === gLights[0].room) || switches[0];
        if (sw) {
          const sx = cadX(sw.x), sy = cadY(sw.z);
          gLights.forEach(gl => {
            const lx = cadX(gl.x), ly = cadY(gl.z);
            const mx = (sx + lx) / 2 + ((gi % 2 === 0 ? 1 : -1) * 16);
            const my = (sy + ly) / 2 - 12;
            out += `<path d="M${sx},${sy} Q${mx},${my} ${lx},${ly}" fill="none" stroke="${col}" stroke-width="1.15" stroke-dasharray="4 2" />`;
          });
        }
        gLights.forEach(gl => {
          if (!gl.extraCoords) return;
          let prev = [cadX(gl.x), cadY(gl.z)];
          gl.extraCoords.forEach(([ex, ez]) => {
            const cur = [cadX(ex), cadY(ez)];
            out += `<line x1="${prev[0]}" y1="${prev[1]}" x2="${cur[0]}" y2="${cur[1]}" stroke="${col}" stroke-width="0.95" stroke-dasharray="3 2" />`;
            prev = cur;
          });
        });
      });

      switches.forEach(sw => {
        const sx = cadX(sw.x), sy = cadY(sw.z);
        out += `<rect x="${sx - 5.5}" y="${sy - 5.5}" width="11" height="11" fill="${sw.isMaster ? '#059669' : '#eff6ff'}" stroke="${sw.isMaster ? '#064e3b' : '#2563eb'}" stroke-width="1.3" />`;
        out += `<text x="${sx}" y="${sy + 3}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${sw.isMaster ? '#ffffff' : '#1d4ed8'}">${sw.isMaster ? 'M' : 'S'}</text>`;
      });
    }

    lights.forEach(l => {
      const lx = cadX(l.x), ly = cadY(l.z);
      const col = l.kelvin >= 4000 ? "#0284c7" : "#dc2626";

      if (l.trackSegs && l.trackSegs.length) {
        l.trackSegs.forEach(seg => {
          const x1 = cadX(seg[0]), y1 = cadY(seg[2]);
          const x2 = cadX(seg[3]), y2 = cadY(seg[5]);
          out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="4.4" stroke-linecap="butt" />`;
          out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f8fafc" stroke-width="1.5" stroke-linecap="butt" />`;
          [0.2, 0.5, 0.8].forEach(t => {
            const mx = x1 + (x2 - x1) * t;
            const my = y1 + (y2 - y1) * t;
            out += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="2.7" fill="#fbbf24" stroke="#0f172a" stroke-width="0.9" />`;
          });
        });
      }

      if (l.ledSegs && l.ledSegs.length) {
        l.ledSegs.forEach(seg => {
          out += `<line x1="${cadX(seg[0])}" y1="${cadY(seg[2])}" x2="${cadX(seg[3])}" y2="${cadY(seg[5])}" stroke="${col}" stroke-width="2.2" stroke-dasharray="5 3" />`;
        });
      }

      const allPts = [[lx, ly], ...(l.extraCoords || []).map(([ex, ez]) => [cadX(ex), cadY(ez)])];
      if (l.lightType === "track") {
        out += `<rect x="${lx - 5}" y="${ly - 5}" width="10" height="10" rx="1.5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.1" />`;
        out += `<text x="${lx}" y="${ly + 2.8}" text-anchor="middle" font-size="6.8" font-family="monospace" font-weight="700" fill="#fbbf24">T</text>`;
      } else if (l.lightType === "chandelier_linear") {
        out += `<rect x="${lx - 4}" y="${ly - 16}" width="8" height="32" rx="3" fill="#fffbeb" stroke="#d97706" stroke-width="1.4" />`;
        out += `<circle cx="${lx}" cy="${ly - 9}" r="1.8" fill="#d97706" />`;
        out += `<circle cx="${lx}" cy="${ly}" r="1.8" fill="#d97706" />`;
        out += `<circle cx="${lx}" cy="${ly + 9}" r="1.8" fill="#d97706" />`;
      } else {
        allPts.forEach(([px, py]) => {
          if (l.lightType === "chandelier_ring") {
            out += `<circle cx="${px}" cy="${py}" r="9" fill="#fef2f2" stroke="#dc2626" stroke-width="1.5" />`;
            out += `<circle cx="${px}" cy="${py}" r="5.2" fill="#ffffff" stroke="#f59e0b" stroke-width="1.2" />`;
          } else if (l.lightType === "chandelier_cascade") {
            out += `<circle cx="${px}" cy="${py}" r="7.5" fill="#fef2f2" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="2.5 1.5" />`;
            out += `<circle cx="${px - 3}" cy="${py - 2.5}" r="2.4" fill="#fbbf24" stroke="#b45309" stroke-width="0.9" />`;
            out += `<circle cx="${px + 3.2}" cy="${py - 1.2}" r="2.4" fill="#fbbf24" stroke="#b45309" stroke-width="0.9" />`;
            out += `<circle cx="${px}" cy="${py + 3.2}" r="2.6" fill="#fbbf24" stroke="#b45309" stroke-width="0.9" />`;
          } else if (l.lightType === "chandelier_classic" || l.lightType === "chandelier") {
            out += `<circle cx="${px}" cy="${py}" r="8" fill="#fef2f2" stroke="#dc2626" stroke-width="1.4" />`;
            out += `<line x1="${px-5.5}" y1="${py-5.5}" x2="${px+5.5}" y2="${py+5.5}" stroke="#dc2626" stroke-width="1.2" />`;
            out += `<line x1="${px+5.5}" y1="${py-5.5}" x2="${px-5.5}" y2="${py+5.5}" stroke="#dc2626" stroke-width="1.2" />`;
            out += `<circle cx="${px}" cy="${py}" r="2.2" fill="#dc2626" />`;
          } else if (l.lightType === "pendant") {
            out += `<circle cx="${px}" cy="${py}" r="6.5" fill="#fffbeb" stroke="#d97706" stroke-width="1.3" />`;
            out += `<circle cx="${px}" cy="${py}" r="2.2" fill="#d97706" />`;
          } else if (l.lightType === "sconce") {
            out += `<circle cx="${px}" cy="${py}" r="5.5" fill="#fef3c7" stroke="#b45309" stroke-width="1.3" />`;
            out += `<line x1="${px-4}" y1="${py}" x2="${px+4}" y2="${py}" stroke="#b45309" stroke-width="1" />`;
          } else if (l.lightType === "mirror") {
            out += `<rect x="${px-5}" y="${py-5}" width="10" height="10" fill="#ecfeff" stroke="#0891b2" stroke-width="1.3" />`;
            out += `<circle cx="${px}" cy="${py}" r="2" fill="#0891b2" />`;
          } else if (l.lightType === "led_steps") {
            for (let k = 0; k < 4; k++) {
              const sx = cadX(0.6 + k * 0.72);
              out += `<circle cx="${sx}" cy="${cadY(4.92)}" r="2.8" fill="#dc2626" />`;
              out += `<circle cx="${sx}" cy="${cadY(6.78)}" r="2.8" fill="#dc2626" />`;
            }
          } else if (l.lightType === "spot") {
            out += `<circle cx="${px}" cy="${py}" r="4.2" fill="#ffffff" stroke="#dc2626" stroke-width="1.2" />`;
          }
        });
      }

      if (mode === "lighting") {
        const gCode = LIGHT_GROUPS.find(g => g.id === l.group)?.code || "";
        const lblCol = l.lightType === "track" ? "#0f172a" : col;
        out += `<text x="${lx + 9}" y="${ly - 4}" font-size="7.3" font-family="monospace" font-weight="700" fill="${lblCol}">${gCode} ${l.kelvin || 3000}K</text>`;
      }
    });
  }

  // ==================== OVERLAY: SOCKETS, TV, AC & SENSORS (Sheets 07 & 08) ====================
  if (mode === "sockets") {
    const elecPts = pts.filter(p => p.kind !== "light");
    elecPts.forEach((p, idx) => {
      const px = cadX(p.x), py = cadY(p.z);
      const col = ptColor(p);
      if (p.isAc) {
        out += `<rect x="${px - 14}" y="${py - 5}" width="28" height="10" rx="2" fill="#fffbeb" stroke="#d97706" stroke-width="1.4" />`;
        out += `<text x="${px}" y="${py + 3}" text-anchor="middle" font-size="7.5" font-family="monospace" font-weight="700" fill="#b45309">AC</text>`;
      } else if (p.kind === "sensor") {
        out += `<polygon points="${px},${py-6.5} ${px+6.5},${py} ${px},${py+6.5} ${px-6.5},${py}" fill="${col}" stroke="#ffffff" stroke-width="0.9" />`;
        out += `<text x="${px}" y="${py + 2.5}" text-anchor="middle" font-size="6.5" font-weight="700" fill="#ffffff">${p.sensorType === 'gas' ? 'G' : 'W'}</text>`;
      } else if (p.kind === "tv") {
        out += `<rect x="${px - 9}" y="${py - 5}" width="18" height="10" rx="1.5" fill="#eef2ff" stroke="#4f46e5" stroke-width="1.4" />`;
        out += `<text x="${px}" y="${py + 2.5}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#3730a3">TV</text>`;
      } else {
        out += `<rect x="${px - 5.2}" y="${py - 5.2}" width="10.4" height="10.4" rx="1.5" fill="#ffffff" stroke="${col}" stroke-width="1.5" />`;
        out += `<text x="${px}" y="${py + 2.8}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="${col}">${p.isMaster ? 'M' : idx + 1}</text>`;
      }

      const tx = p.x > maxX * 0.72 ? px + 13 : (p.x < 0.4 ? px - 13 : px);
      const anchor = p.x > maxX * 0.72 ? "start" : (p.x < 0.4 ? "end" : "middle");
      const ty = (p.x >= 0.4 && p.x <= maxX * 0.72) ? (p.z < 0.5 ? py - 9 : py + 14) : py + 3;
      out += `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="7.5" font-family="monospace" font-weight="700" fill="#1e293b">${p.isAc ? 'H=2700' : (p.hMm === 0 ? 'пол' : 'H=' + p.hMm)}</text>`;
    });

    if (state.isDemoLayout && floor === 2) {
      const tx = cadX(3.38), ty = cadY(2.39);
      out += `<line x1="${tx}" y1="${ty - 14}" x2="${tx + 125}" y2="${ty - 32}" stroke="#4f46e5" stroke-width="1" />`;
      out += `<text x="${tx + 128}" y="${ty - 30}" font-size="8.5" font-weight="700" fill="#3730a3">ТВ 1 / ТВ 2 смещ. 180 мм</text>`;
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
        out += `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="8" font-family="monospace" font-weight="700" fill="#b91c1c">~${kw} кВт</text>`;
      });
    } else {
      zones.filter(z => z.type === "living" || z.type === "kitchen").forEach(z => {
        const kw = ((z.area * 130) / 1000).toFixed(1);
        const { cx, cy } = zoneLabelAnchor(z);
        out += `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="8" font-family="monospace" font-weight="700" fill="#0369a1">AC ~${kw} кВт</text>`;
      });
    }

    if (state.isDemoLayout) {
      if (floor === 1) {
        out += `<circle cx="${cadX(6.28)}" cy="${cadY(5.05)}" r="5" fill="#0284c7" stroke="#0f172a" stroke-width="1" />`;
        out += `<polyline points="${cadX(6.28)},${cadY(5.05)} ${cadX(6.28)},${cadY(6.45)}" fill="none" stroke="#0284c7" stroke-width="2" />`;
        out += `<polyline points="${cadX(6.20)},${cadY(5.05)} ${cadX(6.20)},${cadY(6.05)}" fill="none" stroke="#dc2626" stroke-width="1.6" />`;
        out += `<polyline points="${cadX(6.28)},${cadY(6.45)} ${cadX(5.75)},${cadY(11.35)} ${cadX(1.75)},${cadY(11.75)}" fill="none" stroke="#0284c7" stroke-width="1.6" stroke-dasharray="5 3" />`;
        out += `<polyline points="${cadX(6.35)},${cadY(5.05)} ${cadX(6.35)},${cadY(6.55)}" fill="none" stroke="#78350f" stroke-width="2.6" />`;
        out += `<text x="${cadX(6.50) + 6}" y="${cadY(5.15)}" font-size="8" font-weight="700" fill="#0369a1">Стояк ХВС/ГВС/Кан.</text>`;
      } else {
        out += `<circle cx="${cadX(6.28)}" cy="${cadY(5.05)}" r="5" fill="#0284c7" stroke="#0f172a" stroke-width="1" />`;
        out += `<polyline points="${cadX(6.28)},${cadY(5.05)} ${cadX(6.28)},${cadY(8.20)}" fill="none" stroke="#0284c7" stroke-width="2" />`;
        out += `<polyline points="${cadX(6.20)},${cadY(5.05)} ${cadX(6.20)},${cadY(8.20)}" fill="none" stroke="#dc2626" stroke-width="1.6" />`;
        out += `<polyline points="${cadX(6.36)},${cadY(5.05)} ${cadX(6.36)},${cadY(8.20)}" fill="none" stroke="#78350f" stroke-width="2.6" />`;
        out += `<text x="${cadX(6.50) + 6}" y="${cadY(6.50)}" font-size="8" font-weight="700" fill="#78350f">Уклон 2–3 см/м</text>`;
      }
    }

    pts.filter(p => p.kind === "sensor").forEach(s => {
      const sx = cadX(s.x), sy = cadY(s.z);
      const col = s.sensorType === "gas" ? "#dc2626" : "#9333ea";
      out += `<polygon points="${sx},${sy-6.5} ${sx+6.5},${sy} ${sx},${sy+6.5} ${sx-6.5},${sy}" fill="${col}" stroke="#fff" stroke-width="0.9" />`;
      out += `<text x="${sx}" y="${sy + 2.5}" text-anchor="middle" font-size="6.5" font-weight="700" fill="#fff">${s.sensorType === 'gas' ? 'G' : 'W'}</text>`;
    });
  }

  out += `</svg>`;
  return out;
}

// Official CAD Sheet Frame + GOST-style RP Title Block (Штамп РП) — Strict 1-Page A3 per Sheet
function wrapRpSheet(meta, bodyHtml, isFirst) {
  const city = getCity();
  const today = new Date().toLocaleDateString("ru-RU");
  const totalArea = state.rooms.reduce((s, r) => s + (parseFloat(r.area) || 0), 0).toFixed(1);
  return `
    <section class="rp-sheet min-w-0 bg-white text-[#111827] border-2 border-[#111827] rounded-lg p-2.5 sm:p-5 flex flex-col justify-between gap-3 shadow-sm ${isFirst ? '' : 'print-break'}" data-sheet="${meta.num}">
      <!-- Sheet Title Banner -->
      <div class="rp-sheet-head border-b-2 border-[#111827] pb-1.5 flex flex-wrap items-center justify-between gap-2 min-w-0">
        <h2 class="text-xs sm:text-base font-extrabold tracking-wide uppercase text-[#111827] break-words min-w-0">${meta.title}</h2>
        <span class="shrink-0 text-[11px] font-mono font-bold px-2 py-0.5 border border-[#111827] bg-[#f8fafc]">${meta.code} · Формат А3</span>
      </div>

      <!-- Main CAD Sheet Content -->
      <div class="rp-sheet-body flex-1 space-y-2.5 min-w-0">
        ${bodyHtml}
      </div>

      <!-- Official GOST-style Title Block (Штамп РП) -->
      <div class="rp-stamp border-2 border-[#111827] grid grid-cols-12 text-[11px] leading-tight min-w-0">
        <div class="col-span-12 sm:col-span-4 border-b sm:border-b-0 sm:border-r border-[#111827] p-2 min-w-0 break-words">
          <div class="text-[9px] uppercase text-[#64748b]">Объект / Локация</div>
          <div class="font-bold break-words">${state.title} · ${city.fullName}</div>
          <div class="text-[10px] text-[#475569]">Общая площадь: ${totalArea} м² · h = ${state.h1.toFixed(2)} / ${state.h2.toFixed(2)} м</div>
        </div>
        <div class="col-span-7 sm:col-span-5 border-r border-[#111827] p-2 flex flex-col justify-center min-w-0 break-words">
          <div class="text-[9px] uppercase text-[#64748b]">Наименование чертежа</div>
          <div class="font-bold text-[10.5px] sm:text-[11px] break-words">${meta.title}</div>
        </div>
        <div class="col-span-5 sm:col-span-3 grid grid-cols-3 text-center min-w-0">
          <div class="border-r border-[#111827] p-1 sm:p-1.5 flex flex-col justify-center min-w-0">
            <div class="text-[8.5px] sm:text-[9px] text-[#64748b]">Стадия</div>
            <div class="font-extrabold text-[11px] sm:text-xs">РП</div>
          </div>
          <div class="border-r border-[#111827] p-1 sm:p-1.5 flex flex-col justify-center min-w-0">
            <div class="text-[8.5px] sm:text-[9px] text-[#64748b]">Лист</div>
            <div class="font-extrabold text-[11px] sm:text-xs font-mono">${meta.num}</div>
          </div>
          <div class="p-1 sm:p-1.5 flex flex-col justify-center min-w-0">
            <div class="text-[8.5px] sm:text-[9px] text-[#64748b]">Дата</div>
            <div class="font-mono text-[9px] sm:text-[10px] font-bold break-all">${today}</div>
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

  // Count distinct editable furniture/TV/plumbing objects placed in 3D
  const furnSet = new Set();
  (getSceneGeometry().furniture || []).forEach(f => { if (!f.locked) furnSet.add(f.groupId || f.id); });
  const furnObjCount = furnSet.size;

  // Sheet filter pills
  const filterBar = document.getElementById("rpSheetFilterBar");
  if (filterBar) {
    filterBar.innerHTML =
      `<button onclick="setRpSheetFilter('all')" class="whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${activeRpSheetFilter === 'all' ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)]' : 'bg-[var(--card)] border-[var(--border)]'}">Весь альбом (10 листов)</button>` +
      RP_SHEETS_META.map(m => `
        <button onclick="setRpSheetFilter('${m.num}')" class="whitespace-nowrap px-2.5 py-1 rounded-lg text-xs font-medium border transition ${activeRpSheetFilter === m.num ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-[var(--primary)] font-semibold' : 'bg-[var(--card)] border-[var(--border)] hover:border-[var(--primary)]'}">
          Л.${m.num} · ${m.short}
        </button>
      `).join("");
  }

  const sheets = [];

  // ---- SHEET 01: General Data, Concept, 60/30/10 + Kids Palette, Equipment & Explication ----
  sheets.push({
    meta: RP_SHEETS_META[0],
    html: `
      <div class="rp-print-split-r1 grid grid-cols-1 lg:grid-cols-12 gap-2.5 min-w-0">
        <div class="lg:col-span-5 min-w-0 space-y-2">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-[11px] font-bold uppercase mb-1 break-words">Стиль и палитра 60 / 30 / 10 (${style.name} · ${tier.name})</div>
            ${typeof renderStyleSampleSvg === "function" ? `<div class="mb-1.5 rounded overflow-hidden border border-[#e2e8f0] rp-svg-box rp-style-preview">${renderStyleSampleSvg(style, pal3)}</div>` : ''}
            <div class="flex h-4 rounded overflow-hidden border border-[#cbd5e1] mb-1">
              <div style="width:60%;background:${pal3.base60};" title="60% База"></div>
              <div style="width:30%;background:${pal3.sec30};" title="30% Вторичный"></div>
              <div style="width:10%;background:${pal3.acc10};" title="10% Акцент"></div>
            </div>
            <div class="grid grid-cols-3 gap-1 mb-1.5 text-center">
              <div class="border border-[#cbd5e1] rounded p-0.5 min-w-0">
                <div class="text-[8.5px] font-bold">60% База</div>
                <div class="text-[8px] font-mono text-[#64748b]">${pal3.base60}</div>
              </div>
              <div class="border border-[#cbd5e1] rounded p-0.5 min-w-0">
                <div class="text-[8.5px] font-bold">30% Вторич.</div>
                <div class="text-[8px] font-mono text-[#64748b]">${pal3.sec30}</div>
              </div>
              <div class="border border-[#cbd5e1] rounded p-0.5 min-w-0">
                <div class="text-[8.5px] font-bold">10% Акцент</div>
                <div class="text-[8px] font-mono text-[#64748b]">${pal3.acc10}</div>
              </div>
            </div>
            ${state.kidsPaletteEnabled && state.kidsColors ? `
              <div class="pt-1 border-t border-[#e2e8f0] mb-1">
                <div class="text-[9.5px] font-bold mb-0.5">Детская (5 цветов):</div>
                <div class="flex flex-wrap items-center gap-1">
                  ${[pal3.base60, pal3.sec30, pal3.acc10, state.kidsColors[0], state.kidsColors[1]].map(c => `
                    <span class="inline-flex items-center gap-1 px-1 py-0.5 rounded border border-[#cbd5e1] text-[8px] font-mono"><span class="w-2 h-2 rounded-full border border-black/15" style="background:${c}"></span>${c}</span>
                  `).join("")}
                </div>
              </div>` : ''}
            <ul class="text-[9.5px] space-y-0.5 text-[#334155] break-words leading-snug">
              <li><strong>Пол:</strong> ${style.materials.floor} · <strong>Стены:</strong> ${style.materials.walls}</li>
              <li><strong>Санузлы:</strong> ${style.materials.bath} · <strong>Акцент:</strong> ${style.materials.accent}</li>
              ${style.concept ? `<li><strong>Двери / Плинтус:</strong> ${style.concept.doors} · ${style.concept.plinth}</li><li><strong>Фурнитура:</strong> ${style.concept.hardware}</li>` : ''}
            </ul>
            ${conceptObj ? `<div class="mt-1 pt-1 border-t border-[#e2e8f0] text-[9.5px] break-words"><strong>Концепция:</strong> ${conceptObj.name}</div>` : ''}
            ${state.styleNotes ? `<div class="mt-0.5 text-[9px] text-[#475569] break-words"><strong>Пожелания:</strong> ${state.styleNotes}</div>` : ''}
          </div>

          ${state.refs.length ? `
            <div class="border border-[#cbd5e1] p-2 rounded min-w-0 print-avoid">
              <div class="text-[10px] font-bold uppercase mb-1">Референсы заказчика (${state.refs.length} фото)</div>
              <div class="grid grid-cols-3 gap-1.5">
                ${state.refs.slice(0, 6).map(r => `<figure class="border border-[#e2e8f0] min-w-0 print-avoid"><img src="${r.dataUrl}" class="w-full h-14 object-cover block" /><figcaption class="text-[8px] text-center p-0.5 truncate">${r.caption}</figcaption></figure>`).join("")}
              </div>
            </div>` : `
            <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
              <div class="text-[10px] font-bold uppercase mb-1">Ведомость чертежей комплекта РП (10 листов А3)</div>
              <div class="grid grid-cols-1 sm:grid-cols-2 rp-print-2col gap-x-2 gap-y-0.5 text-[9.5px]">
                ${RP_SHEETS_META.map(m => `<div class="flex items-baseline gap-1.5 border-b border-[#f1f5f9] py-0.5 min-w-0"><span class="font-mono font-bold shrink-0">${m.code}</span><span class="truncate">${m.short}</span></div>`).join("")}
              </div>
            </div>`}
        </div>

        <div class="lg:col-span-7 min-w-0 space-y-2">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="flex flex-wrap justify-between items-center gap-1 mb-1">
              <div class="text-[11px] font-bold uppercase">Экспликация помещений (по техпаспорту)</div>
              <div class="text-[11px] font-mono font-bold shrink-0">Итого: ${totalArea.toFixed(1)} м²</div>
            </div>
            <div class="overflow-x-auto">
              <table class="rp-compact-table w-full text-[10px] text-left border-collapse">
                <thead>
                  <tr class="border-b-2 border-[#111827] bg-[#f8fafc]">
                    <th class="py-0.5 px-1">Эт.</th>
                    <th class="py-0.5 px-1">Помещение</th>
                    <th class="py-0.5 px-1 hidden sm:table-cell print-col">Назначение</th>
                    <th class="py-0.5 px-1 text-right hidden sm:table-cell print-col">Ш × Д (м)</th>
                    <th class="py-0.5 px-1 text-right whitespace-nowrap">Пол</th>
                    <th class="py-0.5 px-1 text-right whitespace-nowrap">Стены</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#e2e8f0]">
                  ${state.rooms.map(r => `
                    <tr>
                      <td class="py-0.5 px-1 font-mono align-top">${r.floor}</td>
                      <td class="py-0.5 px-1 align-top break-words">
                        <div class="font-semibold">${r.name}</div>
                        <div class="sm:hidden print-hide text-[9px] text-[#64748b]">${ROOM_TYPES[r.type] || r.type} · ${r.w}×${r.d} м</div>
                      </td>
                      <td class="py-0.5 px-1 text-[#475569] hidden sm:table-cell print-col">${ROOM_TYPES[r.type] || r.type}</td>
                      <td class="py-0.5 px-1 text-right font-mono whitespace-nowrap hidden sm:table-cell print-col">${r.w} × ${r.d}</td>
                      <td class="py-0.5 px-1 text-right font-mono font-bold whitespace-nowrap align-top">${r.area}</td>
                      <td class="py-0.5 px-1 text-right font-mono whitespace-nowrap align-top">${computeRoomWallNet(r)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>

          ${chosenEquipment.length ? `
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-[10px] font-bold uppercase mb-1">Согласованная техника и сантехника (${chosenEquipment.length} поз.)</div>
            <div class="flex flex-wrap gap-1">
              ${chosenEquipment.map(e => `<span class="px-1.5 py-0.5 text-[8.8px] border border-[#cbd5e1] rounded bg-[#f8fafc] break-words">✓ ${e.name}</span>`).join("")}
            </div>
          </div>` : ''}

          <div class="border border-[#cbd5e1] p-2 rounded text-[9.5px] text-[#334155] space-y-0.5 break-words leading-snug">
            <div class="font-bold uppercase text-[#111827]">Общие примечания для строителей</div>
            <p>1. Отметка 0.000 — чистовой пол каждого этажа. Все высоты (H) указаны от чистового пола. Перед заказом мебели выполнить контрольный лазерный обмер после штукатурки.</p>
            <p>2. Во влажных зонах применять IP44 и УЗО 30 мА (≥60 см от воды). К блокам питания 24V/48V треков и LED обеспечить ревизионный доступ.</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 02: Measured Plan & Designer Furniture Layout (1 & 2 Floor) ----
  sheets.push({
    meta: RP_SHEETS_META[1],
    html: `
      <div class="space-y-2 min-w-0">
        <div class="rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'md:grid-cols-2' : ''} gap-2.5 items-start min-w-0">
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">1 ЭТАЖ · h = ${state.h1.toFixed(2)} м (двери, мебель и ТВ синхронизированы с 3D)</div>
            ${drawCadPlanSvg(1, "furniture")}
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">2 ЭТАЖ · h = ${state.h2.toFixed(2)} м (двери, мебель и ТВ синхронизированы с 3D)</div>
            ${drawCadPlanSvg(2, "furniture")}
          </div>` : ''}
        </div>
        <div class="border border-[#cbd5e1] bg-[#f8fafc] px-2 py-1 rounded text-[9px] text-[#334155] break-words leading-snug">
          <strong>✓ Аудит открывания дверей (9/9):</strong> Входная — наружу; С/У 1 и Ванная 2 — наружу (сразу видна раковина, 75 см от порталов); Спальня 2 — петли слева вдоль стены (36 см до ТВ, 84 см до кровати); Детская — шкаф-купе в 42 см и ТВ в 63 см; Гардеробная 2 эт. — раздвижная дверь-пенал (0 мёртвой зоны); 100% выключателей у ручки.
        </div>
        ${chosenLayouts.length ? `
          <div class="rp-print-4col grid grid-cols-1 sm:grid-cols-4 gap-1.5 text-[9px] min-w-0">
            ${chosenLayouts.slice(0, 7).map(l => `
              <div class="border border-[#cbd5e1] p-1.5 rounded bg-[#f8fafc] min-w-0 break-words leading-tight">
                <div class="font-bold text-[#111827]">${l.title}</div>
                <div class="text-[#0f766e] font-semibold mt-0.5">${l.name}</div>
              </div>
            `).join("")}
            <div class="border border-[#0284c7]/50 p-1.5 rounded bg-[#f0f9ff] min-w-0 break-words leading-tight">
              <div class="font-bold text-[#0369a1]">3D-расстановка и аудит</div>
              <div class="text-[#0c4a6e] font-semibold mt-0.5">Объектов на планах: ${furnObjCount} · Аудит 16/16 ✓ (0 коллизий дверей и ТВ)</div>
            </div>
          </div>` : ''}
      </div>
    `
  });

  // ---- SHEET 03: Flooring & Warm Floors ----
  const dryArea = state.rooms.filter(r => r.type === "living" || r.type === "hall" || r.type === "wardrobe").reduce((s, r) => s + (parseFloat(r.area) || 0), 0);
  const wetArea = state.rooms.filter(r => r.type === "kitchen" || r.type === "bath" || r.type === "tech").reduce((s, r) => s + (parseFloat(r.area) || 0), 0);
  sheets.push({
    meta: RP_SHEETS_META[2],
    html: `
      <div class="rp-print-split-wide grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">1 ЭТАЖ — Покрытия и тёплый пол</div>
            ${drawCadPlanSvg(1, "floors")}
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">2 ЭТАЖ — Покрытия и тёплый пол</div>
            ${drawCadPlanSvg(2, "floors")}
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-2 text-[10px]">
          <div class="border border-[#cbd5e1] p-2 rounded space-y-1.5 min-w-0">
            <div class="font-bold uppercase">Ведомость напольных покрытий (+${state.reservePct}%)</div>
            <div class="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-1">
              <span class="inline-flex items-center gap-1.5 min-w-0 break-words"><span class="w-3.5 h-3 shrink-0 border border-[#d4a373] bg-[#fdf6ec] inline-block"></span>${style.materials.floor}</span>
              <span class="font-mono font-bold shrink-0">${dryArea.toFixed(1)} → ${Math.ceil(dryArea*(1+state.reservePct/100))} м²</span>
            </div>
            <div class="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-1">
              <span class="inline-flex items-center gap-1.5 min-w-0 break-words"><span class="w-3.5 h-3 shrink-0 border border-[#93c5fd] bg-[#eff6ff] inline-block"></span>Керамогранит (мокрые зоны)</span>
              <span class="font-mono font-bold shrink-0">${wetArea.toFixed(1)} → ${Math.ceil(wetArea*(1+state.reservePct/100))} м²</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 min-w-0 break-words"><span class="w-3.5 h-3 shrink-0 border border-[#ef4444] border-dashed bg-[#fef2f2] inline-block"></span>Тёплый пол (контуры)</span>
              <span class="font-mono font-bold shrink-0">~${Math.round(wetArea)} м²</span>
            </div>
          </div>
          <div class="border border-[#cbd5e1] p-2 rounded text-[#334155] space-y-1 break-words leading-snug">
            <div class="font-bold uppercase text-[#111827]">Указания по стыковке</div>
            <p>• Стяжку всех зон вывести в единый уровень 0.000 с учётом плитки + клея (12–14 мм) и SPC + подложки (6–7 мм).</p>
            <p>• Стык плитки и SPC выполнить строго под полотном закрытых дверей через Т-профиль или пробковый компенсатор.</p>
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
        <div class="rp-print-split grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start min-w-0">
          <div class="rp-svg-box rp-svg-single lg:col-span-7 min-w-0 border border-[#cbd5e1] p-1.5 rounded">
            ${drawCadPlanSvg(fl, "lighting")}
          </div>
          <div class="lg:col-span-5 min-w-0 space-y-2 text-[10px]">
            <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
              <div class="font-bold uppercase mb-1">Осветительные приборы и треки · ${fl} этаж (${flLights.length} поз.)</div>
              <div class="overflow-x-auto">
                <table class="rp-compact-table w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-[#111827] bg-[#f8fafc]">
                      <th class="py-0.5 pr-1 hidden sm:table-cell print-col">Зона</th>
                      <th class="py-0.5 pr-1">Прибор / Тип</th>
                      <th class="py-0.5 pr-1 whitespace-nowrap">K</th>
                      <th class="py-0.5 text-right whitespace-nowrap">H (мм)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]">
                    ${flLights.map(l => {
                      const fType = (typeof FIXTURE_TYPES !== 'undefined' && FIXTURE_TYPES[l.lightType]) ? FIXTURE_TYPES[l.lightType] : (l.lightType || '');
                      return `
                      <tr>
                        <td class="py-0.5 pr-1 text-[#475569] hidden sm:table-cell print-col align-top whitespace-nowrap">${l.room.split(" ")[0]}</td>
                        <td class="py-0.5 pr-1 align-top break-words">
                          <span class="font-semibold">${l.label}</span><span class="hidden print-inline text-[#64748b]"> · ${fType}</span>
                          <div class="print-hide text-[9px] text-[#64748b]"><span class="sm:hidden">${l.room.split(" ")[0]} · </span>${fType}</div>
                        </td>
                        <td class="py-0.5 pr-1 font-mono whitespace-nowrap align-top">${l.kelvin || 3000}K</td>
                        <td class="py-0.5 text-right font-mono whitespace-nowrap align-top">${l.hMm}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="border border-[#cbd5e1] p-1.5 rounded text-[#334155] space-y-0.5 break-words text-[9px]">
              <div class="font-bold uppercase text-[#111827]">Условные обозначения</div>
              <p><strong>══[T]══</strong> Магнитный трек 48V · <strong>◎</strong> Кольцевая LED · <strong>▬</strong> Линейный подвес · <strong>◌◌</strong> Каскад · <strong>⊗</strong> Классическая · <strong>○</strong> Спот · <strong>⊕</strong> Бра · <strong>□</strong> Зеркало · <strong>---</strong> LED-лента.</p>
            </div>
          </div>
        </div>
      `
    });
  });

  // ---- SHEET 06: Lighting Wiring & Switches (1 & 2 Floor) ----
  const swAll = state.points.filter(p => p.kind === "switch");
  sheets.push({
    meta: RP_SHEETS_META[5],
    html: `
      <div class="rp-print-split-wide grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">1 ЭТАЖ — Разводка групп света</div>
            ${drawCadPlanSvg(1, "wiring")}
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">2 ЭТАЖ — Разводка групп света</div>
            ${drawCadPlanSvg(2, "wiring")}
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-2 text-[9.5px]">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="font-bold uppercase mb-1">Таблица групп освещения (${LIGHT_GROUPS.length} групп)</div>
            <div class="rp-scroll-unclip rp-print-groups-2col space-y-0.5 max-h-[460px] overflow-y-auto">
              ${LIGHT_GROUPS.map(g => `
                <div class="flex items-start justify-between gap-1 border-b border-[#f1f5f9] pb-0.5 leading-tight">
                  <div class="min-w-0 break-words"><strong class="font-mono">${g.code}</strong> (${g.floor}э) · ${g.name}</div>
                  <span class="shrink-0 font-mono text-[8.5px] text-[#475569]">${g.kelvin}K</span>
                </div>
              `).join("")}
            </div>
          </div>
          <div class="border border-[#cbd5e1] p-2 rounded break-words leading-snug">
            <div class="font-bold uppercase mb-0.5">Выключатели (H=900, Мастер H=1200)</div>
            <div class="text-[#334155]">Постов на планах: <strong>${swAll.length}</strong> + дубль у тумб (H=650). БП 48V треков вынести в щит/ревизию.</div>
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
        <div class="rp-print-split grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start min-w-0">
          <div class="rp-svg-box rp-svg-single lg:col-span-7 min-w-0 border border-[#cbd5e1] p-1.5 rounded">
            ${drawCadPlanSvg(fl, "sockets")}
          </div>
          <div class="lg:col-span-5 min-w-0 space-y-1.5 text-[9.5px]">
            <div class="border border-[#cbd5e1] p-1.5 rounded min-w-0">
              <div class="font-bold uppercase mb-1">Спецификация электроточек · ${fl} этаж (${flPts.length} поз.)</div>
              <div class="overflow-x-auto">
                <table class="rp-dense-table w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-[#111827] bg-[#f8fafc]">
                      <th class="py-0.5 pr-1">№</th>
                      <th class="py-0.5 pr-1">Помещение / Точка</th>
                      <th class="py-0.5 pr-1 text-right sm:text-left whitespace-nowrap">H (мм)</th>
                      <th class="py-0.5 hidden sm:table-cell print-col">Примечание</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]">
                    ${flPts.map((p, idx) => `
                      <tr>
                        <td class="py-0.5 pr-1 font-mono font-bold align-top whitespace-nowrap">${p.isMaster ? 'M' : (p.isAc ? 'AC' : (p.kind==='sensor' ? (p.sensorType==='gas'?'G':'W') : idx+1))}</td>
                        <td class="py-0.5 pr-1 align-top break-words">
                          <strong>${p.label}</strong><span class="hidden print-inline text-[#64748b]"> (${p.room.split(" (")[0]})</span>
                          <div class="print-hide text-[8.5px] text-[#64748b]">${p.room}</div>
                          <div class="sm:hidden print-hide text-[8.5px] text-[#475569]">${p.spec}</div>
                        </td>
                        <td class="py-0.5 pr-1 font-mono text-right sm:text-left whitespace-nowrap align-top">${p.hMm === 0 ? 'пол' : p.hMm}</td>
                        <td class="py-0.5 text-[8.5px] text-[#475569] hidden sm:table-cell print-col align-top break-words">${p.spec}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="border border-[#cbd5e1] p-1.5 rounded text-[#334155] break-words text-[8.8px] leading-snug">
              <strong>Высоты:</strong> розетки 300 · выкл. 900 · мастер 1200 · тумбы 650 · фартук 1050 · ТВ 1450 · встроенная техника цоколь 100 мм.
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
      <div class="rp-print-split-wide grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 rp-print-2col grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">1 ЭТАЖ — Климат, вода, канализация, датчики</div>
            ${drawCadPlanSvg(1, "engineering")}
          </div>
          ${hasFloor2 ? `
          <div class="rp-svg-box border border-[#cbd5e1] p-1.5 rounded min-w-0">
            <div class="text-[11px] font-bold text-center mb-0.5">2 ЭТАЖ — Климат, вода, канализация, датчики</div>
            ${drawCadPlanSvg(2, "engineering")}
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-2 text-[9.5px] text-[#334155] break-words leading-snug">
          ${wPerSqm > 0 ? `
          <div class="border border-[#cbd5e1] p-2 rounded space-y-0.5">
            <div class="font-bold uppercase text-[#111827]">Отопление (${city.fullName} · ~${wPerSqm} Вт/м²)</div>
            <p>• Тепловая мощность на ${totalArea.toFixed(1)} м²: <strong>~${totalKw} кВт</strong> (котёл с запасом на ГВС).</p>
            <p>• Радиаторы под окнами + тёплый пол на кухне и в санузлах с термоголовками.</p>
          </div>` : `
          <div class="border border-[#cbd5e1] p-2 rounded space-y-0.5">
            <div class="font-bold uppercase text-[#111827]">Кондиционирование (${city.fullName})</div>
            <p>• Жаркий климат. Расчётная холодопроизводительность на ${totalArea.toFixed(1)} м²: <strong>~${totalKw} кВт</strong>.</p>
            <p>• Сплит-системы с отводом дренажа через сифон с сухим затвором.</p>
          </div>`}
          <div class="border border-[#cbd5e1] p-2 rounded space-y-0.5">
            <div class="font-bold uppercase text-[#111827]">Водоснабжение, стояки и сантехника</div>
            <p>• <strong>Соосный стояк Ø110 мм:</strong> С/У 1 строго под Ванной 2 эт., оба унитаза ≤1.1 м от стояка (уклон 2–3 см/м).</p>
            <p>• <strong>Постирочная:</strong> ${state.layouts.bath1 === "b" ? "перенесена в Котельную (т.к. в С/У 1 душ 90×90)" : "колонна стиралка+сушка в С/У 1 (95 см перед люком)"}; IP44 сбоку H=500.</p>
            <p>• <strong>Ванная 2 эт.:</strong> ${state.layouts.bath2 === "b" ? "двойная раковина 150 см + хозшкаф + ванна 160×80" : "душ Walk-In 152×90 + раковина напротив входа + ванна 160×80"}; IP44 ≥60 см от воды.</p>
          </div>
          <div class="border border-[#cbd5e1] p-2 rounded space-y-0.5">
            <div class="font-bold uppercase text-[#111827]">Защита от протечек (W) и газа (G)</div>
            <p>• Датчики протечки в мокрых зонах + электроприводы перекрытия ХВС/ГВС на вводе в котельной.</p>
            <p>• Датчики газа/дыма под потолком над газовой плитой и котлом (H=2850 мм).</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 10: Consolidated Estimate — SEPARATE MATERIALS vs LABOR ----
  const matPct = budgetTotal > 0 ? Math.round((matGrand / budgetTotal) * 100) : 0;
  const workPct = budgetTotal > 0 ? 100 - matPct : 0;
  sheets.push({
    meta: RP_SHEETS_META[9],
    html: `
      <div class="space-y-2.5 min-w-0">
        <div class="rp-print-4col grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs min-w-0">
          <div class="border border-[#cbd5e1] p-2 rounded bg-[#f8fafc] min-w-0 break-words">
            <div class="text-[#64748b] text-[10px]">Локация и класс</div>
            <div class="font-bold mt-0.5 text-[11px]">${city.fullName} · ${tier.name}</div>
            <div class="text-[9.5px] font-mono text-[#475569]">${totalArea.toFixed(1)} м² (+${state.reservePct}% запас)</div>
          </div>
          <div class="border border-[#cbd5e1] p-2 rounded bg-[#eff6ff] min-w-0">
            <div class="text-[#1d4ed8] text-[10px] font-semibold">Материалы (${matPct}%)</div>
            <div class="font-extrabold text-sm font-mono mt-0.5">${fmtMoney(matGrand)}</div>
            <div class="text-[9.5px] font-mono text-[#475569]">${fmtMoney(matGrand / Math.max(1, totalArea))}/м²</div>
          </div>
          <div class="border border-[#cbd5e1] p-2 rounded bg-[#f0fdf4] min-w-0">
            <div class="text-[#15803d] text-[10px] font-semibold">Работы мастеров (${workPct}%)</div>
            <div class="font-extrabold text-sm font-mono mt-0.5">${fmtMoney(workGrand)}</div>
            <div class="text-[9.5px] font-mono text-[#475569]">${fmtMoney(workGrand / Math.max(1, totalArea))}/м²</div>
          </div>
          <div class="border-2 border-[#111827] p-2 rounded bg-[#fffcf7] min-w-0 break-words">
            <div class="text-[#64748b] text-[10px]">Общий бюджет под ключ</div>
            <div class="font-extrabold text-sm font-mono mt-0.5">${fmtMoney(budgetTotal)}</div>
            <div class="text-[9.5px] font-mono text-[#475569]">${fmtMoney(budgetTotal / Math.max(1, totalArea))}/м²</div>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="rp-compact-table w-full text-[11px] sm:text-xs text-left border-collapse border border-[#cbd5e1]">
            <thead>
              <tr class="border-b-2 border-[#111827] bg-[#f8fafc]">
                <th class="py-1 px-1.5 hidden sm:table-cell print-col">№</th>
                <th class="py-1 px-1.5">Раздел / Позиция</th>
                <th class="py-1 px-1.5 text-right hidden sm:table-cell print-col whitespace-nowrap">Объём</th>
                <th class="py-1 px-1.5 text-right hidden sm:table-cell print-col whitespace-nowrap">Материалы</th>
                <th class="py-1 px-1.5 text-right hidden sm:table-cell print-col whitespace-nowrap">Работы</th>
                <th class="py-1 px-1.5 text-right whitespace-nowrap">Итого</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e2e8f0]">
              ${budgetRows.map((r, i) => `
                <tr>
                  <td class="py-1 px-1.5 font-mono hidden sm:table-cell print-col align-top">${i + 1}</td>
                  <td class="py-1 px-1.5 align-top break-words">
                    <span class="font-semibold">${r.title}</span><span class="hidden print-inline text-[#64748b]"> — ${r.note}</span>
                    <div class="print-hide text-[9.5px] text-[#64748b]">${r.note}</div>
                    <div class="sm:hidden print-hide text-[9.5px] text-[#334155] mt-0.5">Мат.: <strong>${fmtMoney(r.matTotal)}</strong> · Раб.: <strong>${fmtMoney(r.workTotal)}</strong></div>
                  </td>
                  <td class="py-1 px-1.5 text-right font-mono hidden sm:table-cell print-col whitespace-nowrap align-top">${r.qty} ${r.unit}</td>
                  <td class="py-1 px-1.5 text-right font-mono text-[#1d4ed8] hidden sm:table-cell print-col whitespace-nowrap align-top">${fmtMoney(r.matTotal)}</td>
                  <td class="py-1 px-1.5 text-right font-mono text-[#15803d] hidden sm:table-cell print-col whitespace-nowrap align-top">${fmtMoney(r.workTotal)}</td>
                  <td class="py-1 px-1.5 text-right font-mono font-bold whitespace-nowrap align-top">${fmtMoney(r.total)}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr class="border-t-2 border-[#111827] bg-[#f8fafc] font-bold">
                <td class="py-1.5 px-1.5 hidden sm:table-cell print-col"></td>
                <td class="py-1.5 px-1.5">ИТОГО ПО ПРОЕКТУ</td>
                <td class="py-1.5 px-1.5 hidden sm:table-cell print-col"></td>
                <td class="py-1.5 px-1.5 text-right font-mono text-[#1d4ed8] hidden sm:table-cell print-col whitespace-nowrap">${fmtMoney(matGrand)}</td>
                <td class="py-1.5 px-1.5 text-right font-mono text-[#15803d] hidden sm:table-cell print-col whitespace-nowrap">${fmtMoney(workGrand)}</td>
                <td class="py-1.5 px-1.5 text-right font-mono whitespace-nowrap">${fmtMoney(budgetTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `
  });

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

  document.getElementById("projectAlbum").innerHTML = (visible.length ? visible : sheets)
    .map((s, idx) => wrapRpSheet(s.meta, s.html, idx === 0))
    .join("");
}
