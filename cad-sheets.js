// ============================================================================
// DOMPLAN 3D — WORKING DESIGN PROJECT GENERATOR (STAGE RP · A3 LANDSCAPE)
// Generates vector digital tech passport copies (Step 1) and a complete
// 10-sheet CAD architectural album (Step 6): millimeter dimensions, L-shaped
// rooms, dynamic furniture layouts, magnetic track rails, chandelier varieties,
// switch wiring, sockets/TV/AC, plumbing/heating, title blocks & estimates.
// ============================================================================

const RP_SHEETS_META = [
  { num: "01", code: "РП-01", short: "Титул и экспликация", title: "ОБЩИЕ ДАННЫЕ, КОНЦЕПЦИЯ, ПАЛИТРА И ЭКСПЛИКАЦИЯ ПОМЕЩЕНИЙ" },
  { num: "02", code: "РП-02", short: "Обмер и мебель", title: "ОБМЕРНЫЙ ПЛАН И РАССТАНОВКА МЕБЕЛИ / ТЕХНИКИ (1 И 2 ЭТАЖ)" },
  { num: "03", code: "РП-03", short: "Полы и тёплый пол", title: "ПЛАН НАПОЛЬНЫХ ПОКРЫТИЙ И ТЁПЛЫХ ПОЛОВ (1 И 2 ЭТАЖ)" },
  { num: "04", code: "РП-04", short: "Свет и треки · 1 эт.", title: "ПЛАН ОСВЕТИТЕЛЬНЫХ ПРИБОРОВ, ТРЕКОВ И ЛЮСТР ПЕРВОГО ЭТАЖА" },
  { num: "05", code: "РП-05", short: "Свет и треки · 2 эт.", title: "ПЛАН ОСВЕТИТЕЛЬНЫХ ПРИБОРОВ, ТРЕКОВ И ЛЮСТР ВТОРОГО ЭТАЖА" },
  { num: "06", code: "РП-06", short: "Разводка света", title: "ПЛАН РАЗВОДКИ ОСВЕЩЕНИЯ И ВЫКЛЮЧАТЕЛЕЙ (1 И 2 ЭТАЖ)" },
  { num: "07", code: "РП-07", short: "Розетки · 1 этаж", title: "ПЛАН РАСПОЛОЖЕНИЯ РОЗЕТОК, ТВ И КОНДИЦИОНЕРОВ ПЕРВОГО ЭТАЖА" },
  { num: "08", code: "РП-08", short: "Розетки · 2 этаж", title: "ПЛАН РАСПОЛОЖЕНИЯ РОЗЕТОК, ТВ И КОНДИЦИОНЕРОВ ВТОРОГО ЭТАЖА" },
  { num: "09", code: "РП-09", short: "Вода и климат", title: "ПЛАН ИНЖЕНЕРИИ: ОТОПЛЕНИЕ / КЛИМАТ, ВОДА, КАНАЛИЗАЦИЯ И ДАТЧИКИ" },
  { num: "10", code: "РП-10", short: "Смета и ведомость", title: "СВОДНАЯ СМЕТА РЕМОНТА И ВЕДОМОСТЬ МАТЕРИАЛОВ" }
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

// Compute clean label anchor for rectangles and L-shaped polygons
function zoneLabelAnchor(z) {
  if (z.id === "f2_bed2") return { cx: cadX(4.95), cy: cadY(1.85) };
  if (z.id === "f2_alcove") return { cx: cadX(3.85), cy: cadY(4.08) };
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

  // Compute bounding box in meters
  let maxX = 6.50, maxZ = 12.00;
  if (!state.isDemoLayout && zones.length) {
    maxX = Math.max(4, ...zones.map(z => z.x + z.sx));
    maxZ = Math.max(4, ...zones.map(z => z.z + z.sz));
  }
  const vbW = Math.round(cadX(maxX) + (mode === "passport" ? 86 : 128));
  const vbH = Math.round(cadY(maxZ) + 56);

  let out = `<svg viewBox="0 0 ${vbW} ${vbH}" class="w-full h-auto bg-white select-none" xmlns="http://www.w3.org/2000/svg">`;

  // Patterns for floor hatch / tile grid / passport blueprint grid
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

  // 1. Floor zone fills (supports both rects and L-shaped polygons via z.poly)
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

    // Warm floor red wave overlay on kitchen / bathrooms
    if ((mode === "floors" || mode === "engineering") && (z.type === "kitchen" || z.type === "bath")) {
      out += `<rect x="${cadX(z.x) + 5}" y="${cadY(z.z) + 5}" width="${Math.max(4, cadS(z.sx) - 10)}" height="${Math.max(4, cadS(z.sz) - 10)}" fill="url(#patWarm_${floor}_${mode})" stroke="#ef4444" stroke-dasharray="4 3" stroke-width="0.9" />`;
    }
  });

  // 2. Staircase architectural steps (if demo layout)
  if (state.isDemoLayout) {
    const sy1 = cadY(4.78), sy2 = cadY(6.92), smy = (sy1 + sy2) / 2;
    for (let sx = cadX(0.35); sx <= cadX(2.95); sx += 11) {
      out += `<line x1="${sx}" y1="${sy1 + 4}" x2="${sx}" y2="${sy2 - 4}" stroke="#94a3b8" stroke-width="0.85" />`;
    }
    out += `<line x1="${cadX(0.35)}" y1="${smy}" x2="${cadX(3.05)}" y2="${smy}" stroke="#475569" stroke-width="1.4" />`;
    out += `<polyline points="${cadX(0.55)},${smy - 14} ${cadX(2.8)},${smy - 14} ${cadX(2.6)},${smy - 19}" fill="none" stroke="#64748b" stroke-width="1" />`;
  }

  // 3. Furniture contours (clean architectural CAD outlines — omitted in floors & passport modes)
  if (mode !== "floors" && mode !== "passport") {
    furns.forEach(f => {
      if (f.z >= 4.8 && f.z <= 6.8 && f.x < 3.1 && floor === 1) return; // skip 3D stair blocks in 2D CAD
      const isTv = f.w <= 0.12 || f.d <= 0.12;
      out += `<rect x="${cadX(f.x)}" y="${cadY(f.z)}" width="${Math.max(3, cadS(f.w))}" height="${Math.max(3, cadS(f.d))}" rx="1.5"
        fill="${isTv ? '#334155' : 'rgba(248,250,252,0.86)'}" stroke="${mode === 'furniture' ? '#475569' : '#94a3b8'}" stroke-width="${mode === 'furniture' ? '1.15' : '0.85'}" />`;
    });
    // Dining chairs hints on floor 1 demo (adapted to chosen living layout)
    if (state.isDemoLayout && floor === 1 && state.layouts) {
      const chairs = state.layouts.living === "b"
        ? [[4.15,1.25],[4.15,1.95],[4.15,2.65],[4.15,3.35],[5.65,1.25],[5.65,1.95],[5.65,2.65],[5.65,3.35]]
        : state.layouts.living === "c"
        ? [[4.35,2.35],[4.35,3.15],[5.75,2.35],[5.75,3.15]]
        : [[4.25,1.50],[4.25,2.25],[4.25,3.00],[5.70,1.50],[5.70,2.25],[5.70,3.00]];
      chairs.forEach(([cx, cz]) => {
        out += `<circle cx="${cadX(cx)}" cy="${cadY(cz)}" r="5.5" fill="none" stroke="#94a3b8" stroke-width="0.8" />`;
      });
    }
  }

  // 4. Walls + Windows + Door swings
  walls.forEach(w => {
    const x1 = cadX(w.x1), y1 = cadY(w.z1), x2 = cadX(w.x2), y2 = cadY(w.z2);
    out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111827" stroke-width="${w.outer ? 5.2 : 3}" stroke-linecap="square" />`;
    if (w.openings) {
      w.openings.forEach(op => {
        const ox1 = x1 + (x2 - x1) * op.t0, oy1 = y1 + (y2 - y1) * op.t0;
        const ox2 = x1 + (x2 - x1) * op.t1, oy2 = y1 + (y2 - y1) * op.t1;
        if (op.kind === "window") {
          out += `<line x1="${ox1}" y1="${oy1}" x2="${ox2}" y2="${oy2}" stroke="#ffffff" stroke-width="4.4" />`;
          out += `<line x1="${ox1}" y1="${oy1}" x2="${ox2}" y2="${oy2}" stroke="#0284c7" stroke-width="1.9" />`;
        } else {
          out += `<line x1="${ox1}" y1="${oy1}" x2="${ox2}" y2="${oy2}" stroke="#ffffff" stroke-width="3.8" />`;
          const len = Math.hypot(ox2 - ox1, oy2 - oy1);
          out += `<circle cx="${ox1}" cy="${oy1}" r="${Math.min(25, len)}" fill="none" stroke="#64748b" stroke-width="0.75" stroke-dasharray="2.5 2" />`;
        }
      });
    }
  });

  // 5. Room labels, BTI numbers & areas
  zones.forEach((z, zi) => {
    const { cx, cy } = zoneLabelAnchor(z);
    const isTiny = z.id === "f2_alcove" || z.sx < 1.5;
    const short = z.name
      .replace(" (тамбур спален)", "")
      .replace(" (объед.)", "")
      .replace(" / холл 1 эт.", "")
      .replace(" (левая)", "")
      .replace(" (правая)", "");

    if (mode === "passport") {
      // BTI circle number badge + name + area + dimensions in meters
      out += `<circle cx="${cx}" cy="${cy - (isTiny ? 11 : 15)}" r="${isTiny ? 6.5 : 8}" fill="#ffffff" stroke="#0f172a" stroke-width="1.1" />`;
      out += `<text x="${cx}" y="${cy - (isTiny ? 8.5 : 12)}" text-anchor="middle" font-size="${isTiny ? 7.5 : 8.5}" font-family="monospace" font-weight="700" fill="#0f172a">${zi + 1}</text>`;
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

  // 6. Dimension chains (exact mm!)
  out += svgDimH(cadX(0), cadX(maxX), cadY(0) - 24, String(Math.round(maxX * 1000)));
  if (state.isDemoLayout && floor === 1) {
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(4.72), "4720");
    out += svgDimV(cadX(0) - 24, cadY(4.72), cadY(7.00), "2280");
    out += svgDimV(cadX(0) - 24, cadY(7.00), cadY(12.00), "4960");
    out += svgDimV(cadX(0) - 46, cadY(0), cadY(12.00), "12000");
    out += svgDimH(cadX(0), cadX(3.55), cadY(12.00) + 22, "3580");
    out += svgDimH(cadX(3.55), cadX(6.50), cadY(12.00) + 22, "2920");
  } else if (state.isDemoLayout && floor === 2) {
    out += svgDimH(cadX(0), cadX(3.25), cadY(0) - 11, "3380");
    out += svgDimH(cadX(3.25), cadX(6.50), cadY(0) - 11, "3100");
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(4.78), "4780");
    out += svgDimV(cadX(0) - 24, cadY(4.78), cadY(7.00), "2220");
    out += svgDimV(cadX(0) - 24, cadY(7.00), cadY(12.00), "5000");
    out += svgDimV(cadX(0) - 46, cadY(0), cadY(12.00), "12000");
    out += svgDimH(cadX(0), cadX(4.85), cadY(12.00) + 22, "4970");
    out += svgDimH(cadX(4.85), cadX(6.50), cadY(12.00) + 22, "1500");
    // Highlight corridor alcove interior dimensions in passport / furniture modes
    if (mode === "passport" || mode === "furniture") {
      out += `<text x="${cadX(3.85)}" y="${cadY(3.35) - 3}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#0f766e">1200</text>`;
      out += `<text x="${cadX(4.45) + 12}" y="${cadY(4.06)}" text-anchor="middle" font-size="7" font-family="monospace" font-weight="700" fill="#0f766e" transform="rotate(-90 ${cadX(4.45) + 12} ${cadY(4.06)})">1430</text>`;
    }
  } else {
    out += svgDimV(cadX(0) - 24, cadY(0), cadY(maxZ), String(Math.round(maxZ * 1000)));
  }

  // ==================== OVERLAY: LIGHTING, TRACKS & CHANDELIERS (Sheets 04, 05, 06) ====================
  if (mode === "lighting" || mode === "wiring") {
    const lights = pts.filter(p => p.kind === "light");
    const switches = pts.filter(p => p.kind === "switch");

    // In wiring mode, draw colored curved wiring arcs from switches to groups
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

      // Draw switch boxes
      switches.forEach(sw => {
        const sx = cadX(sw.x), sy = cadY(sw.z);
        out += `<rect x="${sx - 5.5}" y="${sy - 5.5}" width="11" height="11" fill="${sw.isMaster ? '#059669' : '#eff6ff'}" stroke="${sw.isMaster ? '#064e3b' : '#2563eb'}" stroke-width="1.3" />`;
        out += `<text x="${sx}" y="${sy + 3}" text-anchor="middle" font-size="7.5" font-weight="700" fill="${sw.isMaster ? '#ffffff' : '#1d4ed8'}">${sw.isMaster ? 'M' : 'S'}</text>`;
      });
    }

    // Draw luminaires, magnetic track rails & LED strips
    lights.forEach(l => {
      const lx = cadX(l.x), ly = cadY(l.z);
      const col = l.kelvin >= 4000 ? "#0284c7" : "#dc2626";

      // Magnetic track busbars (double rail + directional spot module ticks)
      if (l.trackSegs && l.trackSegs.length) {
        l.trackSegs.forEach(seg => {
          const x1 = cadX(seg[0]), y1 = cadY(seg[2]);
          const x2 = cadX(seg[3]), y2 = cadY(seg[5]);
          out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="4.4" stroke-linecap="butt" />`;
          out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#f8fafc" stroke-width="1.5" stroke-linecap="butt" />`;
          // 3 spot heads along each track rail
          [0.2, 0.5, 0.8].forEach(t => {
            const mx = x1 + (x2 - x1) * t;
            const my = y1 + (y2 - y1) * t;
            out += `<circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="2.7" fill="#fbbf24" stroke="#0f172a" stroke-width="0.9" />`;
          });
        });
      }

      // LED strip segments
      if (l.ledSegs && l.ledSegs.length) {
        l.ledSegs.forEach(seg => {
          out += `<line x1="${cadX(seg[0])}" y1="${cadY(seg[2])}" x2="${cadX(seg[3])}" y2="${cadY(seg[5])}" stroke="${col}" stroke-width="2.2" stroke-dasharray="5 3" />`;
        });
      }

      // Distinct fixture symbols
      const allPts = [[lx, ly], ...(l.extraCoords || []).map(([ex, ez]) => [cadX(ex), cadY(ez)])];
      if (l.lightType === "track") {
        // Track power feed node
        out += `<rect x="${lx - 5}" y="${ly - 5}" width="10" height="10" rx="1.5" fill="#0f172a" stroke="#fbbf24" stroke-width="1.1" />`;
        out += `<text x="${lx}" y="${ly + 2.8}" text-anchor="middle" font-size="6.8" font-family="monospace" font-weight="700" fill="#fbbf24">T</text>`;
      } else if (l.lightType === "chandelier_linear") {
        // Long linear pendant bar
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

    // Special callout on Floor 2 highlighting 180 mm TV1 / TV2 offset
    if (state.isDemoLayout && floor === 2) {
      const tx = cadX(3.25), ty = cadY(2.39);
      out += `<line x1="${tx}" y1="${ty - 14}" x2="${tx + 125}" y2="${ty - 32}" stroke="#4f46e5" stroke-width="1" />`;
      out += `<text x="${tx + 128}" y="${ty - 30}" font-size="8.5" font-weight="700" fill="#3730a3">ТВ 1 / ТВ 2 смещ. 180 мм</text>`;
    }
  }

  // ==================== OVERLAY: ENGINEERING — RADIATORS/CLIMATE, WATER, SEWAGE (Sheet 09) ====================
  if (mode === "engineering") {
    const city = getCity();
    const wPerSqm = typeof city.heatW === "number" ? city.heatW : 100;

    // Radiators under windows only when region needs heating (heatW > 0)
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
      // Cooling load tags for hot climates (e.g., UAE)
      zones.filter(z => z.type === "living" || z.type === "kitchen").forEach(z => {
        const kw = ((z.area * 130) / 1000).toFixed(1);
        const { cx, cy } = zoneLabelAnchor(z);
        out += `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="8" font-family="monospace" font-weight="700" fill="#0369a1">AC ~${kw} кВт</text>`;
      });
    }

    // Plumbing risers & lines (Cold blue, Hot red, Sewage brown) on demo layout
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

    // Water leak & gas sensors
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

// Official CAD Sheet Frame + GOST-style RP Title Block (Штамп РП)
function wrapRpSheet(meta, bodyHtml, isFirst) {
  const city = getCity();
  const today = new Date().toLocaleDateString("ru-RU");
  const totalArea = state.rooms.reduce((s, r) => s + (parseFloat(r.area) || 0), 0).toFixed(1);
  return `
    <div class="rp-sheet min-w-0 overflow-hidden bg-white text-[#111827] border-2 border-[#111827] rounded-lg p-2.5 sm:p-5 flex flex-col justify-between gap-4 shadow-sm ${isFirst ? '' : 'print-break'}" data-sheet="${meta.num}">
      <!-- Sheet Title Banner -->
      <div class="border-b-2 border-[#111827] pb-2 flex flex-wrap items-center justify-between gap-2 min-w-0">
        <h2 class="text-xs sm:text-base font-extrabold tracking-wide uppercase text-[#111827] break-words min-w-0">${meta.title}</h2>
        <span class="shrink-0 text-[11px] font-mono font-bold px-2 py-0.5 border border-[#111827] bg-[#f8fafc]">${meta.code} · Формат А3</span>
      </div>

      <!-- Main CAD Sheet Content -->
      <div class="flex-1 space-y-4 min-w-0">
        ${bodyHtml}
      </div>

      <!-- Official GOST-style Title Block (Штамп РП) -->
      <div class="border-2 border-[#111827] grid grid-cols-12 text-[11px] leading-tight min-w-0">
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
    </div>
  `;
}

// ==================== MASTER STEP 6 RENDERER (10-SHEET RP ALBUM) ====================
function renderRpAlbum() {
  const city = getCity(), style = getStyle(), tier = getTier();
  const totalArea = state.rooms.reduce((s, r) => s + (parseFloat(r.area) || 0), 0);
  const budgetRows = computeBudgetRows().filter(r => r.enabled);
  const budgetTotal = budgetRows.reduce((s, r) => s + r.total, 0);
  const hasFloor2 = state.rooms.some(r => r.floor === 2);

  const activePalette = (state.palette && state.palette.length === 5) ? state.palette : style.swatches;
  const chosenLayouts = (typeof LAYOUT_PROPOSALS !== "undefined")
    ? LAYOUT_PROPOSALS.map(lp => {
        const opt = lp.options.find(o => o.id === state.layouts[lp.zone]) || lp.options[0];
        return { title: lp.title, name: opt.name, desc: opt.desc };
      })
    : [];
  const chosenEquipment = (typeof EQUIPMENT_CATALOG !== "undefined")
    ? EQUIPMENT_CATALOG.filter(e => state.equipment && state.equipment[e.id])
    : [];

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

  // ---- SHEET 01: General Data, Concept, Custom Palette, Equipment & Explication ----
  sheets.push({
    meta: RP_SHEETS_META[0],
    html: `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 min-w-0">
        <div class="lg:col-span-5 min-w-0 space-y-3">
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded min-w-0">
            <div class="text-xs font-bold uppercase mb-1.5 break-words">Концепция и палитра (${style.name} · ${tier.name})</div>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-1.5 mb-2">
              ${activePalette.map((c, idx) => `
                <div class="border border-[#cbd5e1] rounded p-1.5 text-center min-w-0">
                  <div class="w-full h-4 rounded-sm border border-black/10" style="background:${c}"></div>
                  <div class="text-[10px] sm:text-[8.5px] font-semibold text-[#334155] mt-0.5 leading-tight break-words">${(typeof COLOR_ROLES !== 'undefined' && COLOR_ROLES[idx]) ? COLOR_ROLES[idx].label : ''}</div>
                  <div class="text-[9px] sm:text-[8px] font-mono text-[#64748b]">${c}</div>
                </div>
              `).join("")}
            </div>
            <ul class="text-[11px] space-y-1 text-[#334155] break-words">
              <li><strong>Пол жилых зон:</strong> ${style.materials.floor}</li>
              <li><strong>Стены:</strong> ${style.materials.walls}</li>
              <li><strong>Санузлы:</strong> ${style.materials.bath}</li>
              <li><strong>Кухня и акценты:</strong> ${style.materials.counter}; ${style.materials.accent}</li>
            </ul>
            ${state.styleNotes ? `<div class="mt-2 pt-2 border-t border-[#e2e8f0] text-[11px] break-words"><strong>Пожелания заказчика:</strong> ${state.styleNotes}</div>` : ''}
          </div>

          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded min-w-0">
            <div class="text-xs font-bold uppercase mb-1.5">Ведомость чертежей основного комплекта РП</div>
            <div class="grid grid-cols-1 gap-0.5 text-[11px]">
              ${RP_SHEETS_META.map(m => `<div class="flex justify-between gap-2 border-b border-[#f1f5f9] py-0.5"><span class="font-mono font-bold shrink-0">${m.code}</span><span class="flex-1 min-w-0 break-words">${m.short}</span></div>`).join("")}
            </div>
          </div>

          ${state.refs.length ? `
            <div class="border border-[#cbd5e1] p-2.5 rounded min-w-0">
              <div class="text-xs font-bold uppercase mb-1.5">Референсы заказчика (${state.refs.length} фото)</div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                ${state.refs.slice(0, 6).map(r => `<figure class="border border-[#e2e8f0] min-w-0"><img src="${r.dataUrl}" class="w-full h-20 object-cover" /><figcaption class="text-[9px] text-center p-0.5 truncate">${r.caption}</figcaption></figure>`).join("")}
              </div>
            </div>` : ''}
        </div>

        <div class="lg:col-span-7 min-w-0 space-y-3">
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded min-w-0">
            <div class="flex flex-wrap justify-between items-center gap-1 mb-2">
              <div class="text-xs font-bold uppercase">Экспликация помещений (по техпаспорту)</div>
              <div class="text-xs font-mono font-bold shrink-0">Итого: ${totalArea.toFixed(1)} м²</div>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-[11px] text-left border-collapse">
                <thead>
                  <tr class="border-b-2 border-[#111827] bg-[#f8fafc]">
                    <th class="py-1.5 px-1">Эт.</th>
                    <th class="py-1.5 px-1">Помещение</th>
                    <th class="py-1.5 px-1 hidden sm:table-cell print-col">Назначение</th>
                    <th class="py-1.5 px-1 text-right hidden sm:table-cell print-col">Ш × Д (м)</th>
                    <th class="py-1.5 px-1 text-right whitespace-nowrap">Пол</th>
                    <th class="py-1.5 px-1 text-right whitespace-nowrap">Стены</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#e2e8f0]">
                  ${state.rooms.map(r => `
                    <tr>
                      <td class="py-1 px-1 font-mono align-top">${r.floor}</td>
                      <td class="py-1 px-1 align-top break-words">
                        <div class="font-semibold">${r.name}</div>
                        <div class="sm:hidden print-hide text-[9.5px] text-[#64748b]">${ROOM_TYPES[r.type] || r.type} · ${r.w}×${r.d} м</div>
                      </td>
                      <td class="py-1 px-1 text-[#475569] hidden sm:table-cell print-col">${ROOM_TYPES[r.type] || r.type}</td>
                      <td class="py-1 px-1 text-right font-mono whitespace-nowrap hidden sm:table-cell print-col">${r.w} × ${r.d}</td>
                      <td class="py-1 px-1 text-right font-mono font-bold whitespace-nowrap align-top">${r.area}</td>
                      <td class="py-1 px-1 text-right font-mono whitespace-nowrap align-top">${computeRoomWallNet(r)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>

          ${chosenEquipment.length ? `
          <div class="border border-[#cbd5e1] p-2.5 rounded min-w-0">
            <div class="text-[11px] font-bold uppercase mb-1.5">Согласованная техника и сантехника (${chosenEquipment.length} поз.)</div>
            <div class="flex flex-wrap gap-1">
              ${chosenEquipment.map(e => `<span class="px-1.5 py-0.5 text-[10px] border border-[#cbd5e1] rounded bg-[#f8fafc] break-words">✓ ${e.name}</span>`).join("")}
            </div>
          </div>` : ''}

          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded text-[11px] text-[#334155] space-y-1 break-words">
            <div class="font-bold uppercase text-[#111827]">Общие примечания (обязательно для прораба)</div>
            <p>1. За условную отметку 0.000 принят уровень чистового пола каждого этажа. Все высоты (H) указаны от чистового пола.</p>
            <p>2. Перед заказом встроенной мебели (кухня, шкафы, двери) выполнить контрольный лазерный обмер оштукатуренных стен.</p>
            <p>3. Во влажных помещениях применять оборудование и розетки со степенью защиты не ниже IP44 и линии через УЗО 30 мА.</p>
            <p>4. Ко всем блокам питания (трансформаторам 24V/48V) магнитных треков и LED-подсветок обеспечить ревизионный доступ.</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 02: Measured Plan & Dynamic Furniture Layout (1 & 2 Floor) ----
  sheets.push({
    meta: RP_SHEETS_META[1],
    html: `
      <div class="space-y-3 min-w-0">
        <div class="grid grid-cols-1 ${hasFloor2 ? 'md:grid-cols-2' : ''} gap-4 items-start min-w-0">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">1 ЭТАЖ · h = ${state.h1.toFixed(2)} м (размеры в мм)</div>
            ${drawCadPlanSvg(1, "furniture")}
          </div>
          ${hasFloor2 ? `
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">2 ЭТАЖ · h = ${state.h2.toFixed(2)} м (размеры в мм)</div>
            ${drawCadPlanSvg(2, "furniture")}
          </div>` : ''}
        </div>
        ${chosenLayouts.length ? `
          <div class="grid grid-cols-1 sm:grid-cols-5 gap-2 text-[10.5px] sm:text-[10px] min-w-0">
            ${chosenLayouts.map(l => `
              <div class="border border-[#cbd5e1] p-2 rounded bg-[#f8fafc] min-w-0 break-words">
                <div class="font-bold text-[#111827]">${l.title}</div>
                <div class="text-[#0f766e] font-semibold mt-0.5">${l.name}</div>
              </div>
            `).join("")}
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
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-3">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">1 ЭТАЖ — Покрытия и тёплый пол</div>
            ${drawCadPlanSvg(1, "floors")}
          </div>
          ${hasFloor2 ? `
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">2 ЭТАЖ — Покрытия и тёплый пол</div>
            ${drawCadPlanSvg(2, "floors")}
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-3 text-[11px]">
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded space-y-2 min-w-0">
            <div class="font-bold uppercase">Ведомость напольных покрытий (запас +${state.reservePct}%)</div>
            <div class="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-1.5">
              <span class="inline-flex items-center gap-1.5 min-w-0 break-words"><span class="w-4 h-3 shrink-0 border border-[#d4a373] bg-[#fdf6ec] inline-block"></span>${style.materials.floor}</span>
              <span class="font-mono font-bold shrink-0">${dryArea.toFixed(1)} → ${Math.ceil(dryArea*(1+state.reservePct/100))} м²</span>
            </div>
            <div class="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-1.5">
              <span class="inline-flex items-center gap-1.5 min-w-0 break-words"><span class="w-4 h-3 shrink-0 border border-[#93c5fd] bg-[#eff6ff] inline-block"></span>Керамогранит (кухня, с/у, котельн.)</span>
              <span class="font-mono font-bold shrink-0">${wetArea.toFixed(1)} → ${Math.ceil(wetArea*(1+state.reservePct/100))} м²</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 min-w-0 break-words"><span class="w-4 h-3 shrink-0 border border-[#ef4444] border-dashed bg-[#fef2f2] inline-block"></span>Тёплый пол (контуры + терморегуляторы)</span>
              <span class="font-mono font-bold shrink-0">~${Math.round(wetArea)} м²</span>
            </div>
          </div>
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded text-[#334155] space-y-1 break-words">
            <div class="font-bold uppercase text-[#111827]">Указания по стыковке</div>
            <p>• Вывести стяжку всех зон в единый уровень 0.000 с учётом толщины керамогранита + клея (12–14 мм) и SPC + подложки (6–7 мм).</p>
            <p>• Стык плитки и SPC выполнить строго под полотном закрытых дверей через Т-профиль или пробковый компенсатор.</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 04 & 05: Lighting Fixtures, Magnetic Tracks & Chandeliers (Floor 1 & Floor 2) ----
  [1, 2].forEach(fl => {
    const flLights = state.points.filter(p => p.floor === fl && p.kind === "light");
    const meta = fl === 1 ? RP_SHEETS_META[3] : RP_SHEETS_META[4];
    sheets.push({
      meta,
      html: `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0">
          <div class="lg:col-span-7 min-w-0 border border-[#cbd5e1] p-2 rounded">
            ${drawCadPlanSvg(fl, "lighting")}
          </div>
          <div class="lg:col-span-5 min-w-0 space-y-3 text-[11px]">
            <div class="border border-[#cbd5e1] p-2.5 rounded min-w-0">
              <div class="font-bold uppercase mb-1.5">Осветительные приборы и треки · ${fl} этаж (${flLights.length} поз.)</div>
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-[#111827] bg-[#f8fafc]">
                      <th class="py-1 pr-1.5 hidden sm:table-cell print-col">Зона</th>
                      <th class="py-1 pr-1.5">Прибор / Тип</th>
                      <th class="py-1 pr-1.5 whitespace-nowrap">K</th>
                      <th class="py-1 text-right whitespace-nowrap">H (мм)</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]">
                    ${flLights.map(l => `
                      <tr>
                        <td class="py-1 pr-1.5 text-[#475569] hidden sm:table-cell print-col align-top">${l.room.split(" ")[0]}</td>
                        <td class="py-1 pr-1.5 align-top break-words">
                          <div class="font-semibold">${l.label}</div>
                          <div class="text-[9.5px] text-[#64748b]"><span class="sm:hidden print-hide">${l.room.split(" ")[0]} · </span>${(typeof FIXTURE_TYPES !== 'undefined' && FIXTURE_TYPES[l.lightType]) ? FIXTURE_TYPES[l.lightType] : l.lightType}</div>
                        </td>
                        <td class="py-1 pr-1.5 font-mono whitespace-nowrap align-top">${l.kelvin || 3000}K</td>
                        <td class="py-1 text-right font-mono whitespace-nowrap align-top">${l.hMm}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="border border-[#cbd5e1] p-2.5 rounded text-[#334155] space-y-1 break-words">
              <div class="font-bold uppercase text-[#111827]">Условные обозначения и нормы</div>
              <p><strong>══[T]══</strong> Магнитный трек 48V · <strong>◎</strong> Кольцевая LED-люстра · <strong>▬</strong> Линейный подвес · <strong>◌◌</strong> Каскадная люстра · <strong>⊗</strong> Классическая люстра · <strong>○</strong> Спот · <strong>⊕</strong> Бра · <strong>□</strong> Зеркало · <strong>---</strong> LED-лента.</p>
              <p>Цветовая температура: спальни/отдых <strong>2700K</strong>, треки/кухня/холл <strong>3000K</strong>, санузлы <strong>3500K</strong>, фартук и зеркала <strong>4000K</strong>.</p>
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
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-3">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">1 ЭТАЖ — Разводка групп света и треков</div>
            ${drawCadPlanSvg(1, "wiring")}
          </div>
          ${hasFloor2 ? `
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">2 ЭТАЖ — Разводка групп света и треков</div>
            ${drawCadPlanSvg(2, "wiring")}
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-3 text-[11px]">
          <div class="border border-[#cbd5e1] p-2.5 rounded min-w-0">
            <div class="font-bold uppercase mb-1.5">Таблица групп освещения (${LIGHT_GROUPS.length} групп)</div>
            <div class="space-y-1 max-h-[340px] overflow-y-auto">
              ${LIGHT_GROUPS.map(g => `
                <div class="flex items-start justify-between gap-2 border-b border-[#f1f5f9] pb-1">
                  <div class="min-w-0 break-words"><strong class="font-mono">${g.code}</strong> (${g.floor} эт.) · ${g.name}</div>
                  <span class="shrink-0 font-mono text-[10px] text-[#475569]">${g.kelvin}K</span>
                </div>
              `).join("")}
            </div>
          </div>
          <div class="border border-[#cbd5e1] p-2.5 rounded break-words">
            <div class="font-bold uppercase mb-1">Выключатели (высота H=900 мм, Мастер H=1200)</div>
            <div class="text-[#334155]">Всего постов на планах: <strong>${swAll.length}</strong> + прикроватные дубль-выключатели в 3 спальнях (по высоте тумб H=650 мм). Блоки питания 48V для треков вынести в щит или ревизионный люк.</div>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 07 & 08: Sockets, TV, AC & Sensors Floor 1 & Floor 2 ----
  [1, 2].forEach(fl => {
    const flPts = state.points.filter(p => p.floor === fl && p.kind !== "light");
    const meta = fl === 1 ? RP_SHEETS_META[6] : RP_SHEETS_META[7];
    sheets.push({
      meta,
      html: `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0">
          <div class="lg:col-span-7 min-w-0 border border-[#cbd5e1] p-2 rounded">
            ${drawCadPlanSvg(fl, "sockets")}
          </div>
          <div class="lg:col-span-5 min-w-0 space-y-3 text-[11px]">
            <div class="border border-[#cbd5e1] p-2.5 rounded min-w-0">
              <div class="font-bold uppercase mb-1.5">Спецификация электроточек · ${fl} этаж (${flPts.length} поз.)</div>
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                  <thead>
                    <tr class="border-b border-[#111827] bg-[#f8fafc]">
                      <th class="py-1 pr-1.5">№</th>
                      <th class="py-1 pr-1.5">Помещение / Точка</th>
                      <th class="py-1 pr-1.5 text-right sm:text-left whitespace-nowrap">H (мм)</th>
                      <th class="py-1 hidden sm:table-cell print-col">Примечание</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]">
                    ${flPts.map((p, idx) => `
                      <tr>
                        <td class="py-1 pr-1.5 font-mono font-bold align-top whitespace-nowrap">${p.isMaster ? 'M' : (p.isAc ? 'AC' : (p.kind==='sensor' ? (p.sensorType==='gas'?'G':'W') : idx+1))}</td>
                        <td class="py-1 pr-1.5 align-top break-words">
                          <strong>${p.label}</strong>
                          <div class="text-[10px] text-[#64748b]">${p.room}</div>
                          <div class="sm:hidden print-hide text-[9.5px] text-[#475569] mt-0.5">${p.spec}</div>
                        </td>
                        <td class="py-1 pr-1.5 font-mono text-right sm:text-left whitespace-nowrap align-top">${p.hMm === 0 ? 'пол' : p.hMm}</td>
                        <td class="py-1 text-[10px] text-[#475569] hidden sm:table-cell print-col align-top break-words">${p.spec}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
            <div class="border border-[#cbd5e1] p-2.5 rounded text-[#334155] space-y-1 break-words">
              <div class="font-bold uppercase text-[#111827]">Единый стандарт высот и привязок</div>
              <p>• Обычные розетки: <strong>300 мм</strong> · Выключатели: <strong>900 мм</strong> · Мастер: <strong>1200 мм</strong> · Прикроватные: <strong>650 мм</strong> · Фартук: <strong>1050 мм</strong> · ТВ 1 эт.: <strong>1600 мм</strong> · ТВ 2 эт.: <strong>1400 мм</strong> (смещение ТВ1/ТВ2 на общей стене <strong>180 мм</strong>).</p>
              <p>• Вторые концы всех UTP RJ45 свести к роутеру в щитовой. Встроенная техника кухни (духовка, холодильник, ПММ) — розетки в цоколе H=100 мм.</p>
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
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-w-0">
        <div class="lg:col-span-8 min-w-0 grid grid-cols-1 ${hasFloor2 ? 'sm:grid-cols-2' : ''} gap-3">
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">1 ЭТАЖ — Климат, вода, канализация, датчики</div>
            ${drawCadPlanSvg(1, "engineering")}
          </div>
          ${hasFloor2 ? `
          <div class="border border-[#cbd5e1] p-2 rounded min-w-0">
            <div class="text-xs font-bold text-center mb-1">2 ЭТАЖ — Климат, вода, канализация, датчики</div>
            ${drawCadPlanSvg(2, "engineering")}
          </div>` : ''}
        </div>
        <div class="lg:col-span-4 min-w-0 space-y-3 text-[11px] text-[#334155] break-words">
          ${wPerSqm > 0 ? `
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded space-y-1">
            <div class="font-bold uppercase text-[#111827]">Отопление (${city.fullName} · ~${wPerSqm} Вт/м²)</div>
            <p>• Ориентировочная тепловая мощность на ${totalArea.toFixed(1)} м²: <strong>~${totalKw} кВт</strong> (рекомендуемый котёл с запасом на ГВС).</p>
            <p>• Радиаторы под всеми окнами + тёплый пол на кухне и в санузлах с термоголовками.</p>
          </div>` : `
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded space-y-1">
            <div class="font-bold uppercase text-[#111827]">Кондиционирование (${city.fullName})</div>
            <p>• Жаркий климат (отопление радиаторами не требуется). Расчётная холодопроизводительность на ${totalArea.toFixed(1)} м²: <strong>~${totalKw} кВт</strong>.</p>
            <p>• Предусмотреть канальные или сплит-системы с отводом дренажа в канализацию через сифон с сухим затвором.</p>
          </div>`}
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded space-y-1">
            <div class="font-bold uppercase text-[#111827]">Водоснабжение и канализация</div>
            <p>• Стояки ХВС (синий) / ГВС (красный): ПП 25 мм, коллекторная разводка 20 мм, фильтр + редуктор давления на вводе.</p>
            <p>• Канализация (коричневый): унитазы Ø110 мм, ванна/душ/раковины/СМ/ПММ Ø50 мм, обязательный уклон 2–3 см/м и ревизия.</p>
          </div>
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded space-y-1">
            <div class="font-bold uppercase text-[#111827]">Защита от протечек (W) и газа/дыма (G)</div>
            <p>• Проводные датчики протечки в мокрых зонах + контроллер с электроприводами перекрытия ХВС/ГВС.</p>
            <p>• Датчики газа/дыма под потолком над газовой плитой и котлом (H=2850 мм).</p>
          </div>
        </div>
      </div>
    `
  });

  // ---- SHEET 10: Consolidated Estimate & Material Schedule ----
  sheets.push({
    meta: RP_SHEETS_META[9],
    html: `
      <div class="space-y-4 min-w-0">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs min-w-0">
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded bg-[#f8fafc] min-w-0 break-words">
            <div class="text-[#64748b]">Локация и класс</div>
            <div class="font-bold text-sm mt-0.5">${city.fullName} · ${tier.name}</div>
          </div>
          <div class="border border-[#cbd5e1] p-2.5 sm:p-3 rounded bg-[#f8fafc] min-w-0">
            <div class="text-[#64748b]">Общая площадь / запас</div>
            <div class="font-bold text-sm font-mono mt-0.5">${totalArea.toFixed(1)} м² (+${state.reservePct}% запас)</div>
          </div>
          <div class="border-2 border-[#111827] p-2.5 sm:p-3 rounded bg-[#fffcf7] min-w-0 break-words">
            <div class="text-[#64748b]">Итоговая оценка ремонта</div>
            <div class="font-extrabold text-sm sm:text-base font-mono mt-0.5">${fmtMoney(budgetTotal)} <span class="text-xs font-semibold text-[#475569]">(${fmtMoney(budgetTotal / Math.max(1, totalArea))}/м²)</span></div>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-[11px] sm:text-xs text-left border-collapse border border-[#cbd5e1]">
            <thead>
              <tr class="border-b-2 border-[#111827] bg-[#f8fafc]">
                <th class="py-2 px-1.5 sm:px-2 hidden sm:table-cell print-col">№</th>
                <th class="py-2 px-1.5 sm:px-2">Статья расходов / Материалы и работы</th>
                <th class="py-2 px-1.5 sm:px-2 hidden sm:table-cell print-col">База расчёта</th>
                <th class="py-2 px-1.5 sm:px-2 text-right hidden sm:table-cell print-col whitespace-nowrap">Объём</th>
                <th class="py-2 px-1.5 sm:px-2 text-right hidden sm:table-cell print-col whitespace-nowrap">Цена за ед.</th>
                <th class="py-2 px-1.5 sm:px-2 text-right whitespace-nowrap">Сумма</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e2e8f0]">
              ${budgetRows.map((r, i) => `
                <tr>
                  <td class="py-1.5 px-1.5 sm:px-2 font-mono hidden sm:table-cell print-col align-top">${i + 1}</td>
                  <td class="py-1.5 px-1.5 sm:px-2 align-top break-words">
                    <div class="font-semibold">${r.title}</div>
                    <div class="sm:hidden print-hide text-[10px] text-[#64748b] mt-0.5">${r.note} · ${r.qty} ${r.unit} × ${fmtMoney(r.unitPrice)}</div>
                  </td>
                  <td class="py-1.5 px-1.5 sm:px-2 text-[#475569] hidden sm:table-cell print-col align-top">${r.note}</td>
                  <td class="py-1.5 px-1.5 sm:px-2 text-right font-mono hidden sm:table-cell print-col whitespace-nowrap align-top">${r.qty} ${r.unit}</td>
                  <td class="py-1.5 px-1.5 sm:px-2 text-right font-mono hidden sm:table-cell print-col whitespace-nowrap align-top">${fmtMoney(r.unitPrice)}</td>
                  <td class="py-1.5 px-1.5 sm:px-2 text-right font-mono font-bold whitespace-nowrap align-top">${fmtMoney(r.total)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `
  });

  // Render filtered or all 10 sheets
  const visible = activeRpSheetFilter === "all"
    ? sheets
    : sheets.filter(s => s.meta.num === activeRpSheetFilter);

  document.getElementById("projectAlbum").innerHTML = visible
    .map((s, idx) => wrapRpSheet(s.meta, s.html, idx === 0))
    .join("");
}
