// ==================== THREE.JS WEBGL 3D ENGINE (DOMPLAN 3D PRO) ====================
// Real WebGL PBR architecture, procedural wood/tile textures, shadows, evening lighting pools,
// 3D raycast furniture/MEP dragging, live RED collision wireframes, and 1.65m First-Person Walkthrough!
// Seamlessly falls back to 2.5D Canvas if WebGL or Three.js is unavailable.

(function() {
  const FLOOR2_Y = 3.40;
  let renderer = null, scene = null, camera = null;
  let worldGroup = null, lightGroup = null, pickMeshes = [];
  let webglReady = false, mountedHost = null;
  let lastSceneSig = "";
  let texCache = {};
  let hudEl = null, walkPadEl = null;

  // Camera state (shared orbit + first-person walk!)
  const tCam = {
    mode: "orbit", // 'orbit' | 'top' | 'walk'
    tx: 3.25, ty: 1.2, tz: 6.0,
    yaw: -0.62, pitch: 0.68, dist: 14.5,
    // Target for smooth interpolation
    ttx: 3.25, tty: 1.2, ttz: 6.0,
    tyaw: -0.62, tpitch: 0.68, tdist: 14.5,
    // First-person walkthrough eye position
    wx: 2.2, wy: 1.65, wz: 3.2, wyaw: 0.0, wpitch: -0.05
  };

  const keysHeld = {};
  let dragKind = null; // 'orbit' | 'pan' | 'look' | 'dragFurn' | 'dragPoint'
  let dragInfo = { x: 0, y: 0, moved: false, targetId: null, planeY: 0, lastW: null };

  function makeWoodTexture(hexBase) {
    const key = "wood_" + hexBase;
    if (texCache[key]) return texCache[key];
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = hexBase || "#c8a47e";
    g.fillRect(0, 0, 256, 256);
    // Subtle oak planks + grain lines
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = (y % 64 === 0) ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.035)";
      g.fillRect(0, y, 256, 32);
      g.strokeStyle = "rgba(35,22,12,0.16)";
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
      const joint = ((y * 3 + 70) % 200) + 20;
      g.beginPath(); g.moveTo(joint, y); g.lineTo(joint, y + 32); g.stroke();
    }
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = i % 2 ? "rgba(60,35,15,0.05)" : "rgba(255,255,255,0.04)";
      g.beginPath();
      const gy = (i * 19) % 256;
      g.moveTo(0, gy); g.lineTo(256, gy + (i % 3 - 1) * 2); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache[key] = tex;
    return tex;
  }

  function makeTileTexture(hexBase) {
    const key = "tile_" + hexBase;
    if (texCache[key]) return texCache[key];
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const g = c.getContext("2d");
    g.fillStyle = hexBase || "#e2e8f0";
    g.fillRect(0, 0, 256, 256);
    // Porcelain stone subtle veining
    g.strokeStyle = "rgba(100,116,139,0.12)";
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(10, 40); g.bezierCurveTo(90, 90, 170, 20, 250, 110); g.stroke();
    g.beginPath(); g.moveTo(0, 180); g.bezierCurveTo(80, 140, 180, 220, 256, 175); g.stroke();
    // Large-format 60x60 grout grid
    g.strokeStyle = "rgba(71,85,105,0.25)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, 126, 126); g.strokeRect(129, 1, 126, 126);
    g.strokeRect(1, 129, 126, 126); g.strokeRect(129, 129, 126, 126);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache[key] = tex;
    return tex;
  }

  function hexMix(hexA, hexB, t) {
    const a = parseInt((hexA || "#ffffff").replace("#", ""), 16);
    const b = parseInt((hexB || "#000000").replace("#", ""), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
  }

  function getRoleHex(role, pal, curStyle, kidsCols) {
    switch (role) {
      case "rug": return hexMix(pal.base60, pal.acc10, 0.22);
      case "kids_rug": return hexMix(pal.base60, kidsCols[0], 0.55);
      case "kids_pillow": return kidsCols[1];
      case "kids_desk": return hexMix(pal.base60, kidsCols[0], 0.35);
      case "sofa_base": return hexMix(pal.base60, pal.sec30, 0.42);
      case "sofa_back": return hexMix(pal.base60, pal.sec30, 0.56);
      case "pillow": return pal.acc10;
      case "chair": return hexMix(pal.sec30, pal.acc10, 0.35);
      case "table_top": return pal.sec30;
      case "wood_mid": return hexMix(pal.sec30, "#3b2c20", 0.16);
      case "wood_dark": return pal.acc10;
      case "desk": return hexMix(pal.sec30, pal.base60, 0.25);
      case "bed_frame": return hexMix(pal.sec30, pal.base60, 0.32);
      case "mattress": return "#f8fafc";
      case "bed_pillow": return hexMix("#ffffff", pal.acc10, 0.16);
      case "kitchen_low": return hexMix(pal.base60, pal.sec30, 0.24);
      case "kitchen_counter": return curStyle.id === "loft" ? "#475569" : "#f1f5f9";
      case "kitchen_tall": return hexMix(pal.base60, pal.sec30, 0.44);
      case "tv_panel": return curStyle.vibe === "slats" || curStyle.vibe === "stone" ? pal.sec30 : hexMix(pal.base60, pal.acc10, 0.28);
      case "tv_screen": return "#0f172a";
      case "bath_tub": return "#f8fafc";
      case "vanity": return hexMix(pal.base60, pal.sec30, 0.30);
      case "wardrobe": return hexMix(pal.base60, pal.sec30, 0.18);
      case "stairs": return hexMix(pal.sec30, "#5c4028", 0.18);
      default: return pal.sec30;
    }
  }

  function initThree() {
    if (typeof THREE === "undefined") return false;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.domElement.id = "threeScene3d";
      renderer.domElement.className = "block w-full h-full cursor-grab active:cursor-grabbing";
      renderer.domElement.style.touchAction = "none";

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(44, 1.4, 0.08, 120);
      worldGroup = new THREE.Group();
      lightGroup = new THREE.Group();
      scene.add(worldGroup);
      scene.add(lightGroup);

      // Floating HTML HUD badge (selected object / clash alert / walkthrough hint)
      hudEl = document.createElement("div");
      hudEl.id = "threeHudBadge";
      hudEl.className = "pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 z-10";

      // On-screen First-Person Walk Control Pad (great on mobile & desktop!)
      walkPadEl = document.createElement("div");
      walkPadEl.id = "threeWalkPad";
      walkPadEl.className = "hidden absolute bottom-3 right-3 z-10 bg-slate-900/80 backdrop-blur text-white p-2 rounded-2xl border border-white/15 shadow-lg select-none";
      walkPadEl.innerHTML = `
        <div class="text-[10px] text-center text-sky-300 font-semibold mb-1">Прогулка (WASD)</div>
        <div class="grid grid-cols-3 gap-1 w-28">
          <div></div>
          <button onpointerdown="window.Three3D.stepWalk(0.65,0)" class="h-8 rounded-lg bg-white/15 hover:bg-white/30 font-bold text-xs">▲</button>
          <div></div>
          <button onpointerdown="window.Three3D.stepWalk(0,-0.55)" class="h-8 rounded-lg bg-white/15 hover:bg-white/30 font-bold text-xs">◀</button>
          <button onpointerdown="window.Three3D.stepWalk(-0.65,0)" class="h-8 rounded-lg bg-white/15 hover:bg-white/30 font-bold text-xs">▼</button>
          <button onpointerdown="window.Three3D.stepWalk(0,0.55)" class="h-8 rounded-lg bg-white/15 hover:bg-white/30 font-bold text-xs">▶</button>
        </div>
      `;

      bindEvents(renderer.domElement);
      webglReady = true;
      return true;
    } catch (e) {
      console.warn("WebGL Three.js unavailable, using 2.5D canvas fallback:", e.message);
      webglReady = false;
      return false;
    }
  }

  function disposeGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children.pop();
      ch.traverse?.(obj => {
        if (obj.geometry) obj.geometry.dispose?.();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose?.());
          else obj.material.dispose?.();
        }
      });
    }
  }

  function getPlanCenter(geo) {
    const vis = geo.zones.filter(z => isFlVis(z.floor));
    if (!vis.length) return { cx: 3.25, cz: 5.0, span: 10 };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    vis.forEach(z => { x0 = Math.min(x0, z.x); x1 = Math.max(x1, z.x + z.sx); z0 = Math.min(z0, z.z); z1 = Math.max(z1, z.z + z.sz); });
    return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, span: Math.max(6, Math.hypot(x1 - x0, z1 - z0)) };
  }

  function buildScene(geo, showElec, isNight, isDark) {
    disposeGroup(worldGroup);
    disposeGroup(lightGroup);
    pickMeshes = [];

    const pal = getPalette603010();
    const curStyle = getStyle();
    const kidsCols = (state.kidsPaletteEnabled && state.kidsColors) ? state.kidsColors : [pal.sec30, pal.acc10];
    const liveAudit = typeof runLiveGeometryAudit === "function" ? runLiveGeometryAudit(geo) : { clashCount: 0, clashFurnIds: new Set(), clashGroupIds: new Set(), clashes: [] };

    // Background sky / atmosphere
    scene.background = new THREE.Color(isNight ? 0x0b1120 : (isDark ? 0x141a26 : 0xefeae0));

    // Lighting rig
    const hemi = new THREE.HemisphereLight(
      isNight ? 0x334155 : 0xfffcf5,
      isNight ? 0x0f172a : 0xc4b59d,
      isNight ? 0.38 : 1.05
    );
    lightGroup.add(hemi);

    const sun = new THREE.DirectionalLight(isNight ? 0x64748b : 0xfff7e6, isNight ? 0.22 : 1.05);
    const pc = getPlanCenter(geo);
    sun.position.set(pc.cx + 9, 14, pc.cz - 8);
    sun.target.position.set(pc.cx, 0, pc.cz);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0008;
    lightGroup.add(sun);
    lightGroup.add(sun.target);

    // Subtle ground grid plane beneath the house
    const gridHelper = new THREE.GridHelper(32, 32, isNight ? 0x1e293b : 0xc8bfb0, isNight ? 0x111827 : 0xded6c8);
    gridHelper.position.set(pc.cx, -0.03, pc.cz);
    worldGroup.add(gridHelper);

    const woodFloorHex = hexMix(pal.sec30, pal.base60, 0.28);
    const tileFloorHex = hexMix(pal.base60, "#cbd5e1", 0.30);
    const woodTex = makeWoodTexture(woodFloorHex);
    const tileTex = makeTileTexture(tileFloorHex);

    // 1. FLOOR SLABS (with real stairwell shaft cutout on Floor 2 for multi-floor buildings!)
    const stairInfo = typeof getStairwellInfo === "function" ? getStairwellInfo(geo) : null;

    const addFloorBox = (x0, z0, x1, z1, yb, mat) => {
      const bw = x1 - x0, bd = z1 - z0;
      if (bw <= 0.03 || bd <= 0.03) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.08, bd), mat);
      m.position.set(x0 + bw / 2, yb - 0.04, z0 + bd / 2);
      m.receiveShadow = true;
      worldGroup.add(m);
    };

    geo.zones.forEach(z => {
      if (!isFlVis(z.floor)) return;
      const yb = (state.floorView === "both" && z.floor === 2) ? FLOOR2_Y : 0;
      const isTile = z.mat === "tile";
      const isKids = (z.name || "").toLowerCase().includes("детск") && state.kidsPaletteEnabled;
      let mat;
      if (isTile) {
        mat = new THREE.MeshStandardMaterial({ map: tileTex, color: isNight ? 0x64748b : 0xffffff, roughness: 0.42, metalness: 0.05 });
      } else {
        mat = new THREE.MeshStandardMaterial({ map: woodTex, color: isNight ? 0x7c6f64 : (isKids ? new THREE.Color(hexMix("#ffffff", kidsCols[0], 0.14)) : 0xffffff), roughness: 0.65, metalness: 0.02 });
      }

      // If Floor 2 zone overlaps stairwell opening, cut out the stairwell shaft!
      if (z.floor === 2 && stairInfo && !z.poly) {
        const rx0 = z.x, rz0 = z.z, rx1 = z.x + z.sx, rz1 = z.z + z.sz;
        const hx0 = Math.max(rx0, stairInfo.x), hz0 = Math.max(rz0, stairInfo.z);
        const hx1 = Math.min(rx1, stairInfo.x1), hz1 = Math.min(rz1, stairInfo.z1);
        if (hx1 > hx0 + 0.10 && hz1 > hz0 + 0.10) {
          addFloorBox(rx0, rz0, rx1, hz0, yb, mat); // top strip
          addFloorBox(rx0, hz1, rx1, rz1, yb, mat); // bottom strip
          addFloorBox(rx0, hz0, hx0, hz1, yb, mat); // left strip
          addFloorBox(hx1, hz0, rx1, hz1, yb, mat); // right landing strip (where stairs arrive!)
          return;
        }
      }

      let mesh;
      if (z.poly && z.poly.length >= 3) {
        const shape = new THREE.Shape();
        shape.moveTo(z.poly[0][0], -z.poly[0][1]);
        for (let i = 1; i < z.poly.length; i++) shape.lineTo(z.poly[i][0], -z.poly[i][1]);
        shape.closePath();
        const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
        geom.rotateX(-Math.PI / 2);
        mesh = new THREE.Mesh(geom, mat);
        mesh.position.y = yb - 0.08;
      } else {
        const geom = new THREE.BoxGeometry(z.sx, 0.08, z.sz);
        mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(z.x + z.sx / 2, yb - 0.04, z.z + z.sz / 2);
      }
      mesh.receiveShadow = true;
      worldGroup.add(mesh);
    });

    // 1B. FULL ARCHITECTURAL 16-STEP U-SHAPED STAIRCASE CONNECTING FLOOR 1 <-> FLOOR 2!
    if (stairInfo) {
      const f2Y = FLOOR2_Y;
      const totalRise = state.floorView === "1" ? (state.h1 || 2.85) : f2Y;
      const baseY = state.floorView === "2" ? -f2Y : 0;
      const topY = baseY + totalRise;
      const stGroup = new THREE.Group();

      const oakMat = new THREE.MeshStandardMaterial({
        map: woodTex, color: new THREE.Color(hexMix(pal.sec30, "#7c5334", 0.35)), roughness: 0.48, metalness: 0.04
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: isNight ? 0x1e293b : 0x2c3038, roughness: 0.42, metalness: 0.65
      });
      const railGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.05
      });
      const ledTreadMat = new THREE.MeshBasicMaterial({ color: 0xffd28a });

      const sx = stairInfo.x, sz = stairInfo.z, sw = stairInfo.w, sd = stairInfo.d;
      const landW = Math.min(1.02, Math.max(0.82, sw * 0.34));
      const runLen = Math.max(1.05, sw - landW);
      const wellGap = 0.14;
      const flightD = Math.max(0.72, (sd - wellGap) / 2);
      const nHalf = 8;
      const stepH = totalRise / (nHalf * 2);
      const stepRun = runLen / nHalf;

      // Mid-landing platform at exact half height + slim steel support legs
      const midY = baseY + totalRise / 2;
      const landMesh = new THREE.Mesh(new THREE.BoxGeometry(landW, 0.09, sd), oakMat);
      landMesh.position.set(sx + landW / 2, midY - 0.045, sz + sd / 2);
      landMesh.castShadow = true; landMesh.receiveShadow = true;
      stGroup.add(landMesh);

      if (state.floorView !== "2") {
        [[sx + 0.07, sz + 0.07], [sx + 0.07, sz + sd - 0.07], [sx + landW - 0.06, sz + 0.07], [sx + landW - 0.06, sz + sd - 0.07]].forEach(([px, pz]) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, totalRise / 2, 0.06), steelMat);
          post.position.set(px, baseY + totalRise / 4, pz);
          post.castShadow = true;
          stGroup.add(post);
        });
      }

      // Flight 1 (Lower: climbs WEST from x=sx+sw to x=sx+landW along top lane z=sz..sz+flightD)
      for (let i = 0; i < nHalf; i++) {
        const tx = sx + sw - (i + 0.5) * stepRun;
        const ty = baseY + (i + 1) * stepH;
        const tz = sz + flightD / 2;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(stepRun + 0.03, 0.048, flightD), oakMat);
        tread.position.set(tx, ty - 0.024, tz);
        tread.castShadow = true; tread.receiveShadow = true;
        stGroup.add(tread);

        // Open architectural riser support block under tread
        const supp = new THREE.Mesh(new THREE.BoxGeometry(stepRun * 0.45, stepH * 0.95, flightD * 0.78), steelMat);
        supp.position.set(tx, ty - 0.048 - stepH * 0.45, tz);
        stGroup.add(supp);

        if (isNight) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, flightD - 0.08), ledTreadMat);
          led.position.set(tx + stepRun * 0.48, ty - 0.052, tz);
          stGroup.add(led);
        }
      }

      // Flight 2 (Upper: turns 180° & climbs EAST from x=sx+landW to x=sx+sw along bottom lane z=sz+sd-flightD..sz+sd, flush with Floor 2!)
      for (let i = 0; i < nHalf; i++) {
        const tx = sx + landW + (i + 0.5) * stepRun;
        const ty = midY + (i + 1) * stepH;
        const tz = sz + sd - flightD / 2;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(stepRun + 0.03, 0.048, flightD), oakMat);
        tread.position.set(tx, ty - 0.024, tz);
        tread.castShadow = true; tread.receiveShadow = true;
        stGroup.add(tread);

        const supp = new THREE.Mesh(new THREE.BoxGeometry(stepRun * 0.45, stepH * 0.95, flightD * 0.78), steelMat);
        supp.position.set(tx, ty - 0.048 - stepH * 0.45, tz);
        stGroup.add(supp);

        if (isNight) {
          const led = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, flightD - 0.08), ledTreadMat);
          led.position.set(tx - stepRun * 0.48, ty - 0.052, tz);
          stGroup.add(led);
        }
      }

      // Sloped Oak Handrails + Steel Posts along both flights (inner stairwell side)
      const addSlopedRail = (xA, yA, xB, yB, rz) => {
        const len = Math.hypot(xB - xA, yB - yA);
        const ang = Math.atan2(yB - yA, xB - xA);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.05), oakMat);
        rail.position.set((xA + xB) / 2, (yA + yB) / 2 + 0.92, rz);
        rail.rotation.z = ang;
        rail.castShadow = true;
        stGroup.add(rail);
        // 3 vertical slim balusters + glass infill strip
        [0.08, 0.5, 0.92].forEach(t => {
          const px = xA + (xB - xA) * t, py = yA + (yB - yA) * t;
          const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, 0.03), steelMat);
          b.position.set(px, py + 0.46, rz);
          stGroup.add(b);
        });
      };
      addSlopedRail(sx + sw, baseY + stepH, sx + landW, midY, sz + flightD + 0.02);
      addSlopedRail(sx + landW, midY, sx + sw, topY, sz + sd - flightD - 0.02);

      // Floor 2 Stairwell Opening Guard Balustrade (Glass + Oak top handrail on Floor 2 & Both-Floors views!)
      if (state.floorView === "2" || state.floorView === "both") {
        const guardY = topY;
        const addGuard = (gx, gz, gw, gd) => {
          const glass = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.92, gd), railGlassMat);
          glass.position.set(gx, guardY + 0.46, gz);
          stGroup.add(glass);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.02, 0.05, gd + 0.02), oakMat);
          cap.position.set(gx, guardY + 0.94, gz);
          cap.castShadow = true;
          stGroup.add(cap);
        };
        // Guard along top edge (z = sz), left edge (x = sx), and lower-flight return on right edge (x = sx+sw, top half only — bottom half stays OPEN for walking off step 16 onto Floor 2!)
        addGuard(sx + sw / 2, sz + 0.02, sw, 0.03);
        addGuard(sx + 0.02, sz + sd / 2, 0.03, sd);
        addGuard(sx + sw - 0.02, sz + flightD / 2, 0.03, flightD + 0.08);
        // Vertical corner posts
        [[sx + 0.02, sz + 0.02], [sx + sw - 0.02, sz + 0.02], [sx + sw - 0.02, sz + flightD + 0.04], [sx + 0.02, sz + sd - 0.02]].forEach(([px, pz]) => {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.05), steelMat);
          p.position.set(px, guardY + 0.48, pz);
          stGroup.add(p);
        });
      }

      worldGroup.add(stGroup);
    }

    // 2. ARCHITECTURAL WALLS WITH REAL CUTOUT OPENINGS (WINDOWS, DOORS, PORTALS, 3D DOOR SWING ARCS!)
    const wallMatSolid = new THREE.MeshStandardMaterial({
      color: isNight ? 0x334155 : new THREE.Color(pal.base60),
      roughness: 0.88, metalness: 0.0
    });
    const wallMatCut = new THREE.MeshStandardMaterial({
      color: isNight ? 0x475569 : new THREE.Color(hexMix(pal.base60, pal.acc10, 0.25)),
      roughness: 0.85, transparent: true, opacity: 0.82
    });
    const wallMatXray = new THREE.MeshStandardMaterial({
      color: 0x94a3b8, transparent: true, opacity: 0.18, depthWrite: false
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd, transparent: true, opacity: 0.36, roughness: 0.1, metalness: 0.1
    });
    const doorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(pal.sec30), roughness: 0.55
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(pal.acc10), roughness: 0.5, metalness: 0.2
    });

    const addWallBox = (cx, cy, cz, len, ht, thick, angle, mat) => {
      if (len <= 0.02 || ht <= 0.02) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, ht, thick), mat);
      m.position.set(cx, cy, cz);
      m.rotation.y = angle;
      m.castShadow = state.wallMode !== "xray";
      m.receiveShadow = true;
      worldGroup.add(m);
    };

    // Camera position for cutaway dot test (only in orbit mode; full walls in walkthrough!)
    const camPos = new THREE.Vector3(
      tCam.tx + tCam.dist * Math.cos(tCam.pitch) * Math.sin(tCam.yaw),
      tCam.ty + tCam.dist * Math.sin(tCam.pitch),
      tCam.tz + tCam.dist * Math.cos(tCam.pitch) * Math.cos(tCam.yaw)
    );

    geo.walls.forEach(w => {
      if (!isFlVis(w.floor)) return;
      const yb = (state.floorView === "both" && w.floor === 2) ? FLOOR2_Y : 0;
      const dx = w.x2 - w.x1, dz = w.z2 - w.z1;
      const fullLen = Math.hypot(dx, dz);
      if (fullLen < 0.05) return;
      const angle = -Math.atan2(dz, dx);
      const thick = w.outer ? 0.14 : 0.09;

      const mx = (w.x1 + w.x2) / 2, mz = (w.z1 + w.z2) / 2;
      const dot = (camPos.x - mx) * w.nx + (camPos.z - mz) * w.nz;
      const isCut = tCam.mode !== "walk" && state.wallMode === "cutaway" && w.outer && dot > 0.2;
      const wh = isCut ? 0.44 : w.h;
      const mat = state.wallMode === "xray" ? wallMatXray : (isCut ? wallMatCut : wallMatSolid);

      const ops = (w.openings || []).slice().sort((a, b) => a.t0 - b.t0);
      if (!ops.length || isCut) {
        addWallBox(mx, yb + wh / 2, mz, fullLen, wh, thick, angle, mat);
      } else {
        let curT = 0;
        ops.forEach(op => {
          const t0 = Math.max(curT, op.t0), t1 = Math.min(1, op.t1);
          // Solid segment before opening
          if (t0 - curT > 0.005) {
            const sm = (curT + t0) / 2, sl = (t0 - curT) * fullLen;
            addWallBox(w.x1 + dx * sm, yb + wh / 2, w.z1 + dz * sm, sl, wh, thick, angle, mat);
          }
          const om = (t0 + t1) / 2, ol = (t1 - t0) * fullLen;
          const ox = w.x1 + dx * om, oz = w.z1 + dz * om;
          // Sill below window
          if (op.y0 > 0.02) {
            addWallBox(ox, yb + op.y0 / 2, oz, ol, op.y0, thick, angle, mat);
          }
          // Lintel above opening
          if (wh - op.y1 > 0.02) {
            addWallBox(ox, yb + op.y1 + (wh - op.y1) / 2, oz, ol, wh - op.y1, thick, angle, mat);
          }
          // Glass pane or door frame
          if (op.kind === "window") {
            addWallBox(ox, yb + (op.y0 + op.y1) / 2, oz, ol, op.y1 - op.y0, 0.03, angle, glassMat);
            addWallBox(ox, yb + op.y0 + 0.02, oz, ol, 0.04, thick + 0.02, angle, frameMat);
            addWallBox(ox, yb + op.y1 - 0.02, oz, ol, 0.04, thick + 0.02, angle, frameMat);
          } else if (op.kind === "sliding") {
            addWallBox(ox, yb + op.y1 / 2, oz, ol * 0.92, op.y1 - 0.02, 0.04, angle, doorMat);
          }
          curT = t1;
        });
        if (1 - curT > 0.005) {
          const sm = (curT + 1) / 2, sl = (1 - curT) * fullLen;
          addWallBox(w.x1 + dx * sm, yb + wh / 2, w.z1 + dz * sm, sl, wh, thick, angle, mat);
        }
      }

      // Floor 90° Door Swing Arc + Open Door Leaf!
      ops.forEach(op => {
        if (op.kind !== "door") return;
        const ox1 = w.x1 + dx * op.t0, oz1 = w.z1 + dz * op.t0;
        const ox2 = w.x1 + dx * op.t1, oz2 = w.z1 + dz * op.t1;
        const ddx = ox2 - ox1, ddz = oz2 - oz1, dlen = Math.hypot(ddx, ddz) || 0.82;
        const dir = op.swing === -1 ? -1 : 1;
        const nx = (-ddz / dlen) * dir, nz = (ddx / dlen) * dir;
        const hx = op.hinge === "end" ? ox2 : ox1, hz = op.hinge === "end" ? oz2 : oz1;
        const lx = op.hinge === "end" ? ox1 : ox2, lz = op.hinge === "end" ? oz1 : oz2;
        const vx = lx - hx, vz = lz - hz;
        const leafX = hx + nx * dlen, leafZ = hz + nz * dlen;

        // Subtle floor sweep arc line
        const arcPts = [];
        for (let k = 0; k <= 14; k++) {
          const a = (k / 14) * (Math.PI / 2);
          arcPts.push(new THREE.Vector3(hx + vx * Math.cos(a) + nx * dlen * Math.sin(a), yb + 0.015, hz + vz * Math.cos(a) + nz * dlen * Math.sin(a)));
        }
        const arcGeom = new THREE.BufferGeometry().setFromPoints(arcPts);
        worldGroup.add(new THREE.Line(arcGeom, new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.65 })));

        // Subtle 3D slightly-ajar wooden door leaf (35° open so user sees swing side in 3D!)
        const aOpen = Math.PI * 0.24;
        const openEndX = hx + vx * Math.cos(aOpen) + nx * dlen * Math.sin(aOpen);
        const openEndZ = hz + vz * Math.cos(aOpen) + nz * dlen * Math.sin(aOpen);
        const lAngle = -Math.atan2(openEndZ - hz, openEndX - hx);
        const leafH = isCut ? 0.44 : Math.min(2.08, op.y1);
        addWallBox((hx + openEndX) / 2, yb + leafH / 2, (hz + openEndZ) / 2, dlen, leafH, 0.038, lAngle, doorMat);
      });
    });

    // 3. FURNITURE, TV, SANITARY & LIVE CLASH / SELECTION WIREFRAMES
    if (state.showFurn) {
      const selF = !showElec ? (state.furniture || []).find(it => it.id === state.selectedFurnId) : null;
      const selG = selF && selF.groupId ? selF.groupId : null;

      geo.furniture.forEach(f => {
        if (!isFlVis(f.floor)) return;
        if (f.role === "stairs" || f.groupId === "grp_stairs") return;
        const yb = (state.floorView === "both" && f.floor === 2) ? FLOOR2_Y : 0;
        const isSel = !showElec && !f.locked && (f.id === state.selectedFurnId || (selG && f.groupId === selG));
        const isClash = !f.locked && (liveAudit.clashFurnIds.has(f.id) || (f.groupId && liveAudit.clashGroupIds.has(f.groupId)));

        let mat;
        if (f.role === "shower_glass") {
          mat = glassMat;
        } else if (f.role === "tv_screen") {
          mat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.45, emissive: isNight ? 0x1e3a5f : 0x000000, emissiveIntensity: 0.35 });
        } else if (f.role === "bath_tub" || f.role === "kitchen_counter") {
          mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(f.color || getRoleHex(f.role, pal, curStyle, kidsCols)), roughness: 0.22, metalness: 0.06 });
        } else {
          mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(f.color || getRoleHex(f.role, pal, curStyle, kidsCols)), roughness: 0.72, metalness: 0.04 });
        }

        const geom = new THREE.BoxGeometry(Math.max(0.02, f.w), Math.max(0.015, f.h), Math.max(0.02, f.d));
        const mesh = new THREE.Mesh(geom, mat);
        mesh.position.set(f.x + f.w / 2, yb + f.y + f.h / 2, f.z + f.d / 2);
        mesh.castShadow = f.role !== "rug" && f.role !== "kids_rug";
        mesh.receiveShadow = true;
        mesh.userData = { pickType: "furn", id: f.id, floor: f.floor, locked: !!f.locked, isRug: f.role === "rug" || f.role === "kids_rug" };
        worldGroup.add(mesh);
        if (!showElec && !f.locked) pickMeshes.push(mesh);

        // Selection (cyan) or Collision (RED!) highlight wireframe
        if (isSel || isClash) {
          const edges = new THREE.EdgesGeometry(geom);
          const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: isClash ? 0xef4444 : 0x38bdf8, linewidth: 2 }));
          line.position.copy(mesh.position);
          line.scale.set(1.02, 1.02, 1.02);
          worldGroup.add(line);
        }
      });
    }

    // 4. ELECTRICAL, MAGNETIC TRACKS, CHANDELIERS & REAL EVENING POINT LIGHTS (STEP 5)
    if (showElec) {
      let activePointLights = 0;

      state.points.forEach(p => {
        if (!isFlVis(p.floor)) return;
        if (p.kind === "light" && !state.elecLayers.lights) return;
        if (p.kind === "switch" && !state.elecLayers.switches) return;
        if (p.kind === "sensor" && !state.elecLayers.sensors) return;
        if (["socket", "ip44", "tv", "power"].includes(p.kind) && !state.elecLayers.sockets) return;

        const yb = (state.floorView === "both" && p.floor === 2) ? FLOOR2_Y : 0;
        const py = yb + p.y;
        const isSel = p.id === state.selectedPointId;

        if (p.kind === "light") {
          const on = state.lightsOn[p.group] !== false;
          const kc = kelvinColor(p.kelvin);
          const kHex = new THREE.Color(kc.fill);

          // Track rails
          if (p.trackSegs) {
            p.trackSegs.forEach(s => {
              const l = Math.hypot(s[3] - s[0], s[5] - s[2]);
              const ang = -Math.atan2(s[5] - s[2], s[3] - s[0]);
              const rail = new THREE.Mesh(
                new THREE.BoxGeometry(l, 0.04, 0.05),
                new THREE.MeshStandardMaterial({ color: isSel ? 0x38bdf8 : 0x111827, emissive: on ? kHex : 0x000000, emissiveIntensity: on ? 0.55 : 0 })
              );
              rail.position.set((s[0] + s[3]) / 2, yb + (s[1] + s[4]) / 2, (s[2] + s[5]) / 2);
              rail.rotation.y = ang;
              rail.userData = { pickType: "point", id: p.id };
              worldGroup.add(rail);
              pickMeshes.push(rail);
            });
          }

          // LED strips
          if (p.ledSegs) {
            p.ledSegs.forEach(s => {
              const l = Math.hypot(s[3] - s[0], s[5] - s[2]);
              const ang = -Math.atan2(s[5] - s[2], s[3] - s[0]);
              const strip = new THREE.Mesh(
                new THREE.BoxGeometry(l, 0.025, 0.03),
                new THREE.MeshBasicMaterial({ color: on ? kHex : 0x64748b })
              );
              strip.position.set((s[0] + s[3]) / 2, yb + (s[1] + s[4]) / 2, (s[2] + s[5]) / 2);
              strip.rotation.y = ang;
              strip.userData = { pickType: "point", id: p.id };
              worldGroup.add(strip);
              pickMeshes.push(strip);
            });
          }

          // Fixture body (Ring / Linear / Cascade / Classic / Spot / Sconce / Mirror)
          const fMat = new THREE.MeshStandardMaterial({
            color: on ? kHex : 0x64748b,
            emissive: on ? kHex : 0x000000,
            emissiveIntensity: on ? (isNight ? 1.4 : 0.8) : 0,
            roughness: 0.3
          });
          let mesh;
          if (p.lightType === "chandelier_ring") {
            mesh = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 10, 28), fMat);
            mesh.rotation.x = Math.PI / 2;
          } else if (p.lightType === "chandelier_linear") {
            mesh = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.95), fMat);
          } else if (p.lightType === "mirror") {
            mesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.65), fMat);
          } else {
            mesh = new THREE.Mesh(new THREE.SphereGeometry(p.lightType === "spot" ? 0.09 : 0.14, 14, 10), fMat);
          }
          mesh.position.set(p.x, py, p.z);
          mesh.userData = { pickType: "point", id: p.id };
          worldGroup.add(mesh);
          pickMeshes.push(mesh);

          // Real warm/neutral PointLight in Night mode (capped at 10 for 60fps mobile GPU)
          if (on && isNight && activePointLights < 10 && (p.lightType !== "led" || p.group === "g_k_led")) {
            const pl = new THREE.PointLight(kHex, 2.2, 6.2, 1.6);
            pl.position.set(p.x, Math.max(yb + 0.4, py - 0.15), p.z);
            lightGroup.add(pl);
            activePointLights++;
          }
        } else {
          // Electrical points (Sockets, IP44, TV+LAN, Switches, AC, Sensors)
          const col = new THREE.Color(ptColor(p));
          let geom;
          if (p.isAc) geom = new THREE.BoxGeometry(0.75, 0.24, 0.20);
          else if (p.kind === "tv") geom = new THREE.BoxGeometry(0.24, 0.14, 0.14);
          else if (p.kind === "sensor") geom = new THREE.OctahedronGeometry(0.11);
          else geom = new THREE.BoxGeometry(0.14, 0.14, 0.14);

          const m = new THREE.Mesh(geom, new THREE.MeshStandardMaterial({
            color: p.isAc ? 0xf8fafc : col,
            emissive: isSel ? 0x38bdf8 : col,
            emissiveIntensity: isSel ? 0.7 : 0.25,
            roughness: 0.35
          }));
          m.position.set(p.x, py, p.z);
          m.userData = { pickType: "point", id: p.id };
          worldGroup.add(m);
          pickMeshes.push(m);

          if (isSel) {
            const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geom), new THREE.LineBasicMaterial({ color: 0x38bdf8 }));
            wire.position.copy(m.position);
            wire.scale.set(1.25, 1.25, 1.25);
            worldGroup.add(wire);

            // Height vertical drop-line to floor
            const lGeom = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(p.x, yb + 0.02, p.z),
              new THREE.Vector3(p.x, py, p.z)
            ]);
            worldGroup.add(new THREE.Line(lGeom, new THREE.LineBasicMaterial({ color: 0x38bdf8 })));
          }
        }
      });
    }

    // Update Floating HUD Banner
    updateHud(geo, showElec, liveAudit);
  }

  function updateHud(geo, showElec, liveAudit) {
    if (!hudEl) return;
    let leftBadge = "";
    if (!showElec && state.selectedFurnId) {
      const members = getFurnGroupMembers(state.selectedFurnId);
      if (members.length) {
        const bnd = getFurnGroupBounds(members);
        const sid = members[0].id;
        leftBadge = `<div class="pointer-events-auto inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-xl text-white text-[11px] font-semibold border border-sky-400/70 shadow" style="background:rgba(15,23,42,0.86)">
          <span>${members[0].label} · ${bnd.w}×${bnd.d}м · 🖐 тяните</span>
          <button onclick="rotateFurniture90('${sid}');if(window.Three3D)window.Three3D.invalidate();" class="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/30 text-[10.5px] font-bold" title="Повернуть 90°">↻ 90°</button>
          <button onclick="duplicateFurniture('${sid}');if(window.Three3D)window.Three3D.invalidate();" class="px-1.5 py-0.5 rounded bg-white/15 hover:bg-white/30 text-[10.5px] font-bold" title="Копия">⧉</button>
          <button onclick="deleteFurniture('${sid}');if(window.Three3D)window.Three3D.invalidate();" class="px-1.5 py-0.5 rounded bg-red-500/80 hover:bg-red-500 text-[10.5px] font-bold" title="Удалить">✕</button>
        </div>`;
      }
    } else if (showElec && state.selectedPointId) {
      const pt = state.points.find(p => p.id === state.selectedPointId);
      if (pt) {
        leftBadge = `<div class="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-white text-[11px] font-semibold border border-sky-400/70 shadow" style="background:rgba(15,23,42,0.86)">
          <span>${pt.label} · H=${pt.hMm} мм · 🖐 тяните</span>
        </div>`;
      }
    }

    let rightBadge = "";
    if (liveAudit.clashCount > 0) {
      rightBadge = `<div class="px-2.5 py-1 rounded-xl bg-red-600 text-white text-[11px] font-bold shadow">
        ⚠ ${liveAudit.clashes[0].label}
      </div>`;
    } else if (tCam.mode === "walk") {
      rightBadge = `<div class="px-2.5 py-1 rounded-xl text-white text-[11px] font-semibold shadow" style="background:rgba(4,120,87,0.9)">
        🚶 Режим прогулки (глаза 1.65 м) · крутите обзор мышкой, идите WASD / стрелками
      </div>`;
    } else {
      rightBadge = `<div class="px-2 py-0.5 rounded-lg text-slate-100 text-[10px] font-mono" style="background:rgba(15,23,42,0.72)">WebGL 3D · 0 коллизий ✓</div>`;
    }

    hudEl.innerHTML = leftBadge + rightBadge;
    if (walkPadEl) walkPadEl.classList.toggle("hidden", tCam.mode !== "walk");
  }

  function raycastFloor(clientX, clientY, planeY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    const hit = new THREE.Vector3();
    return rc.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
  }

  function raycastPick(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const rc = new THREE.Raycaster();
    rc.setFromCamera(ndc, camera);
    const hits = rc.intersectObjects(pickMeshes, false);
    if (!hits.length) return null;
    // Prefer non-rug objects over floor rugs
    const nonRug = hits.find(h => !h.object.userData.isRug);
    return (nonRug || hits[0]).object.userData;
  }

  function bindEvents(dom) {
    const activePointers = new Map();
    let pinchLast = null;

    dom.addEventListener("contextmenu", e => e.preventDefault());

    dom.addEventListener("pointerdown", e => {
      try { dom.setPointerCapture(e.pointerId); } catch (_) {}
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // Two-finger pinch zoom & pan on touchscreens!
      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        pinchLast = {
          dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
          cx: (pts[0].x + pts[1].x) / 2,
          cy: (pts[0].y + pts[1].y) / 2
        };
        dragKind = "pinch";
        return;
      }

      if (tCam.mode === "walk") {
        dragKind = "look";
        dragInfo = { x: e.clientX, y: e.clientY, moved: false };
        return;
      }

      // Direct Mouse OR Finger drag: works immediately on ANY already-selected item OR any item when dragObjectMode is ON!
      const isPrimary = e.button === 0 || e.pointerType === "touch" || e.pointerType === "pen";
      if (isPrimary && !e.shiftKey) {
        const hit = raycastPick(e.clientX, e.clientY);
        if (hit && hit.pickType === "furn" && state.step === 2) {
          const f = (state.furniture || []).find(it => it.id === hit.id);
          const selMembers = getFurnGroupMembers(state.selectedFurnId);
          const isAlreadySelected = f && selMembers.some(m => m.id === f.id);
          if (f && !f.locked && (state.dragObjectMode || e.altKey || isAlreadySelected)) {
            state.selectedFurnId = f.id;
            const py = ((state.floorView === "both" && f.floor === 2) ? FLOOR2_Y : 0) + Math.max(0.02, f.y);
            dragKind = "dragFurn";
            dragInfo = { x: e.clientX, y: e.clientY, moved: false, targetId: f.id, planeY: py, lastW: raycastFloor(e.clientX, e.clientY, py) };
            dom.style.cursor = "grabbing";
            lastSceneSig = "";
            return;
          }
        } else if (hit && hit.pickType === "point" && state.step === 5) {
          const p = state.points.find(it => it.id === hit.id);
          const isAlreadySelected = p && state.selectedPointId === p.id;
          if (p && (state.dragObjectMode || e.altKey || isAlreadySelected)) {
            state.selectedPointId = p.id;
            const py = ((state.floorView === "both" && p.floor === 2) ? FLOOR2_Y : 0) + p.y;
            dragKind = "dragPoint";
            dragInfo = { x: e.clientX, y: e.clientY, moved: false, targetId: p.id, planeY: py, lastW: raycastFloor(e.clientX, e.clientY, py) };
            dom.style.cursor = "grabbing";
            lastSceneSig = "";
            return;
          }
        }
      }

      dragKind = (e.button === 2 || e.shiftKey) ? "pan" : "orbit";
      dragInfo = { x: e.clientX, y: e.clientY, moved: false };
    });

    dom.addEventListener("pointermove", e => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (dragKind === "pinch" && activePointers.size === 2 && pinchLast) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
        if (pinchLast.dist > 10 && dist > 10) {
          const ratio = pinchLast.dist / dist;
          tCam.tdist = Math.max(3.2, Math.min(30, tCam.tdist * ratio));
        }
        const dx = cx - pinchLast.cx, dy = cy - pinchLast.cy;
        const sp = tCam.tdist * 0.0016;
        tCam.ttx -= (Math.cos(tCam.tyaw) * dx + Math.sin(tCam.tyaw) * dy) * sp;
        tCam.ttz -= (-Math.sin(tCam.tyaw) * dx + Math.cos(tCam.tyaw) * dy) * sp;
        pinchLast = { dist, cx, cy };
        return;
      }

      if (dragKind === "dragFurn" && dragInfo.targetId) {
        const wNow = raycastFloor(e.clientX, e.clientY, dragInfo.planeY);
        if (wNow && dragInfo.lastW) {
          const sdx = Math.round((wNow.x - dragInfo.lastW.x) / 0.05) * 0.05;
          const sdz = Math.round((wNow.z - dragInfo.lastW.z) / 0.05) * 0.05;
          if (Math.abs(sdx) >= 0.04 || Math.abs(sdz) >= 0.04) {
            dragInfo.moved = true;
            moveFurnitureBy(dragInfo.targetId, sdx, sdz, true);
            dragInfo.lastW = { x: dragInfo.lastW.x + sdx, z: dragInfo.lastW.z + sdz };
            lastSceneSig = "";
          }
        }
        return;
      }
      if (dragKind === "dragPoint" && dragInfo.targetId) {
        const wNow = raycastFloor(e.clientX, e.clientY, dragInfo.planeY);
        if (wNow && dragInfo.lastW) {
          const sdx = Math.round((wNow.x - dragInfo.lastW.x) / 0.05) * 0.05;
          const sdz = Math.round((wNow.z - dragInfo.lastW.z) / 0.05) * 0.05;
          if (Math.abs(sdx) >= 0.04 || Math.abs(sdz) >= 0.04) {
            dragInfo.moved = true;
            moveElecPointBy(dragInfo.targetId, sdx, sdz, true);
            dragInfo.lastW = { x: dragInfo.lastW.x + sdx, z: dragInfo.lastW.z + sdz };
            lastSceneSig = "";
          }
        }
        return;
      }

      if (dragKind) {
        const dx = e.clientX - dragInfo.x, dy = e.clientY - dragInfo.y;
        if (Math.hypot(dx, dy) > 4) dragInfo.moved = true;
        dragInfo.x = e.clientX; dragInfo.y = e.clientY;
        if (dragKind === "look") {
          tCam.wyaw -= dx * 0.0055;
          tCam.wpitch = Math.max(-0.55, Math.min(0.45, tCam.wpitch - dy * 0.0045));
        } else if (dragKind === "orbit") {
          tCam.tyaw -= dx * 0.008;
          tCam.tpitch = Math.max(0.12, Math.min(1.52, tCam.tpitch + dy * 0.007));
        } else if (dragKind === "pan") {
          const sp = tCam.tdist * 0.0015;
          tCam.ttx -= (Math.cos(tCam.tyaw) * dx + Math.sin(tCam.tyaw) * dy) * sp;
          tCam.ttz -= (-Math.sin(tCam.tyaw) * dx + Math.cos(tCam.tyaw) * dy) * sp;
        }
        return;
      }

      if (tCam.mode !== "walk") {
        const hit = raycastPick(e.clientX, e.clientY);
        if (hit && ((hit.pickType === "furn" && state.step === 2) || (hit.pickType === "point" && state.step === 5))) {
          dom.style.cursor = "move";
        } else {
          dom.style.cursor = "grab";
        }
      }
    });

    const endPointer = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchLast = null;
      const prev = dragKind, click = prev && !dragInfo.moved;
      if (activePointers.size === 0) {
        dragKind = null;
        dom.style.cursor = "grab";
      }

      if (prev === "dragFurn") {
        save(); state.step2Tab = "editor"; renderStep2(); lastSceneSig = ""; return;
      }
      if (prev === "dragPoint") {
        save(); state.elecTab = "inspect"; renderStep5(); lastSceneSig = ""; return;
      }
      if (click && tCam.mode !== "walk") {
        const hit = raycastPick(e.clientX, e.clientY);
        if (hit && hit.pickType === "furn" && state.step === 2) {
          state.selectedFurnId = hit.id; state.step2Tab = "editor"; save(); renderStep2(); lastSceneSig = "";
        } else if (hit && hit.pickType === "point" && state.step === 5) {
          state.selectedPointId = hit.id; state.elecTab = "inspect"; renderStep5(); lastSceneSig = "";
        }
      }
    };
    dom.addEventListener("pointerup", endPointer);
    dom.addEventListener("pointercancel", endPointer);

    dom.addEventListener("wheel", e => {
      e.preventDefault();
      if (tCam.mode === "walk") {
        stepWalk(e.deltaY < 0 ? 0.55 : -0.55, 0);
      } else {
        tCam.tdist = Math.max(3.2, Math.min(30, tCam.tdist * (e.deltaY > 0 ? 1.09 : 0.91)));
      }
    }, { passive: false });

    window.addEventListener("keydown", e => {
      if (tCam.mode !== "walk") return;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
      keysHeld[e.code] = true;
    });
    window.addEventListener("keyup", e => { keysHeld[e.code] = false; });
  }

  function stepWalk(forward, strafe) {
    const fx = -Math.sin(tCam.wyaw), fz = -Math.cos(tCam.wyaw);
    const rx = Math.cos(tCam.wyaw), rz = -Math.sin(tCam.wyaw);
    tCam.wx += fx * forward + rx * strafe;
    tCam.wz += fz * forward + rz * strafe;
  }

  function mountTo(hostEl) {
    if (!webglReady || !hostEl || mountedHost === hostEl) return;
    mountedHost = hostEl;
    // Hide legacy 2D canvas cleanly when WebGL is active
    const oldCanvas = document.getElementById("scene3d");
    if (oldCanvas) oldCanvas.style.display = "none";
    hostEl.prepend(renderer.domElement);
    hostEl.appendChild(hudEl);
    hostEl.appendChild(walkPadEl);
  }

  function setCameraMode(mode) {
    tCam.mode = mode;
    const geo = getSceneGeometry();
    const pc = getPlanCenter(geo);
    if (mode === "top") {
      tCam.ttx = pc.cx; tCam.tty = 0.5; tCam.ttz = pc.cz;
      tCam.tyaw = 0; tCam.tpitch = 1.50; tCam.tdist = Math.max(12, pc.span * 1.15);
    } else if (mode === "walk") {
      const fl = state.floorView === "2" ? 2 : 1;
      const room = geo.zones.find(z => z.floor === fl && z.type === "living") || geo.zones.find(z => z.floor === fl) || geo.zones[0];
      const yb = (state.floorView === "both" && fl === 2) ? FLOOR2_Y : 0;
      tCam.wx = room ? room.x + Math.min(1.15, room.sx * 0.28) : pc.cx;
      tCam.wz = room ? room.z + room.sz * 0.80 : pc.cz;
      tCam.wy = yb + 1.65;
      tCam.wyaw = -0.58; tCam.wpitch = -0.10;
    } else {
      resetCamera();
    }
    lastSceneSig = "";
    document.querySelectorAll(".cam-mode-btn").forEach(b => {
      const act = b.dataset.cm === mode;
      b.className = act
        ? "cam-mode-btn px-2 py-0.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
        : "cam-mode-btn px-2 py-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--muted)] hover:border-[var(--primary)]";
    });
  }

  function resetCamera() {
    const geo = getSceneGeometry();
    const pc = getPlanCenter(geo);
    tCam.mode = "orbit";
    tCam.ttx = pc.cx; tCam.tty = state.floorView === "both" ? 2.6 : 1.1; tCam.ttz = pc.cz;
    tCam.tyaw = -0.62; tCam.tpitch = state.floorView === "both" ? 0.50 : 0.70;
    tCam.tdist = Math.max(10.5, pc.span * (state.floorView === "both" ? 1.48 : 1.15));
    lastSceneSig = "";
  }

  function focusRoom(z) {
    if (!z) return;
    const yb = (state.floorView === "both" && z.floor === 2) ? FLOOR2_Y : 0;
    if (tCam.mode === "walk") {
      tCam.wx = z.x + z.sx * 0.5;
      tCam.wz = z.z + z.sz * 0.65;
      tCam.wy = yb + 1.65;
    } else {
      tCam.ttx = z.x + z.sx / 2;
      tCam.tty = yb + 1.0;
      tCam.ttz = z.z + z.sz / 2;
      tCam.tdist = Math.max(5.8, Math.max(z.sx, z.sz) * 1.45);
      tCam.tpitch = tCam.mode === "top" ? 1.50 : 0.52;
    }
    lastSceneSig = "";
  }

  function renderFrame() {
    if (!webglReady || (state.step !== 2 && state.step !== 5)) return false;
    const host = document.getElementById(state.step === 2 ? "archCanvasHost" : "elecCanvasHost");
    if (!host || !host.clientWidth) return true;
    mountTo(host);

    const W = host.clientWidth, H = host.clientHeight;
    if (renderer.domElement.width !== Math.round(W * renderer.getPixelRatio()) || renderer.domElement.height !== Math.round(H * renderer.getPixelRatio())) {
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
    }

    // Smooth camera interpolation or WASD walking
    if (tCam.mode === "walk") {
      const spd = 0.065;
      if (keysHeld.KeyW || keysHeld.ArrowUp) stepWalk(spd, 0);
      if (keysHeld.KeyS || keysHeld.ArrowDown) stepWalk(-spd, 0);
      if (keysHeld.KeyA || keysHeld.ArrowLeft) stepWalk(0, -spd);
      if (keysHeld.KeyD || keysHeld.ArrowRight) stepWalk(0, spd);
      camera.position.set(tCam.wx, tCam.wy, tCam.wz);
      const lx = tCam.wx - Math.sin(tCam.wyaw) * Math.cos(tCam.wpitch);
      const ly = tCam.wy + Math.sin(tCam.wpitch);
      const lz = tCam.wz - Math.cos(tCam.wyaw) * Math.cos(tCam.wpitch);
      camera.lookAt(lx, ly, lz);
    } else {
      const k = 0.16;
      tCam.tx += (tCam.ttx - tCam.tx) * k; tCam.ty += (tCam.tty - tCam.ty) * k; tCam.tz += (tCam.ttz - tCam.tz) * k;
      tCam.yaw += (tCam.tyaw - tCam.yaw) * k; tCam.pitch += (tCam.tpitch - tCam.pitch) * k; tCam.dist += (tCam.tdist - tCam.dist) * k;
      const cp = Math.cos(tCam.pitch), sp = Math.sin(tCam.pitch);
      camera.position.set(
        tCam.tx + tCam.dist * cp * Math.sin(tCam.yaw),
        tCam.ty + tCam.dist * sp,
        tCam.tz + tCam.dist * cp * Math.cos(tCam.yaw)
      );
      camera.lookAt(tCam.tx, tCam.ty, tCam.tz);
    }

    const showElec = state.step === 5;
    const isNight = showElec && state.atmosphere === "night";
    const isDark = document.documentElement.classList.contains("dark");
    const pal = getPalette603010();
    const geo = getSceneGeometry();

    // Cutaway wall refresh bucketed by yaw quadrant + state hash
    const yawQ = Math.round(tCam.yaw * 2);
    const furnHash = (geo.furniture || []).map(f => `${f.id}:${f.x},${f.z},${f.w},${f.d}`).join("|");
    const ptsHash = showElec ? state.points.map(p => `${p.id}:${p.x},${p.z},${p.hMm},${p.lightType||''}`).join("|") : "";
    const sig = [
      state.step, state.floorView, state.wallMode, state.showFurn, state.atmosphere,
      isDark, state.styleId, pal.base60, pal.sec30, pal.acc10, state.kidsPaletteEnabled,
      (state.kidsColors || []).join(","), state.selectedFurnId, state.selectedPointId,
      state.dragObjectMode, tCam.mode, yawQ, JSON.stringify(state.elecLayers), JSON.stringify(state.lightsOn),
      geo.zones.length, furnHash, ptsHash
    ].join(";");

    if (sig !== lastSceneSig) {
      lastSceneSig = sig;
      buildScene(geo, showElec, isNight, isDark);
    }

    renderer.render(scene, camera);
    return true;
  }

  window.Three3D = {
    init: initThree,
    isReady: () => webglReady,
    renderFrame,
    setCameraMode,
    getCameraMode: () => tCam.mode,
    resetCamera,
    focusRoom,
    zoom: (f) => { tCam.tdist = Math.max(3.2, Math.min(30, tCam.tdist * f)); },
    rotate: (d) => { tCam.tyaw += d; },
    stepWalk,
    invalidate: () => { lastSceneSig = ""; }
  };
})();
