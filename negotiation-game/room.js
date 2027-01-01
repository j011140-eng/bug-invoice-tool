// 3D 議價室：房間、桌椅、燈光、第一人稱視角。單位是公尺。
// 玩家坐在桌子這一側，客戶的位子在對面（clientSeat）。
window.createRoom = function (canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // 只有人物動的時候才重算陰影，轉頭不用
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d9b898");
  scene.environmentIntensity = 0.38;
  function lightUp() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
  }
  lightUp();

  // ---------- 材質 ----------
  function paint(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  // 固定亂數，讓每次打開的木紋都一樣。
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function wood(base, dark, planks) {
    return paint(1024, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      const ph = h / planks;
      for (let p = 0; p < planks; p++) {
        g.globalAlpha = rnd() * 0.22; g.fillStyle = dark; g.fillRect(0, p * ph, w, ph);
        g.strokeStyle = dark;
        for (let i = 0; i < 260 / planks; i++) {
          const y = p * ph + rnd() * ph, bend = (rnd() - 0.5) * 14;
          g.globalAlpha = 0.05 + rnd() * 0.16; g.lineWidth = 0.5 + rnd() * 1.8;
          g.beginPath(); g.moveTo(0, y);
          g.bezierCurveTo(w * 0.3, y + bend, w * 0.7, y - bend, w, y); g.stroke();
        }
        if (planks > 1) { g.globalAlpha = 0.5; g.lineWidth = 2; g.strokeRect(-4, p * ph, w + 8, ph); }
      }
    });
  }
  const mat = (color, roughness = 0.8, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const floorMap = wood("#a8764c", "#54301a", 6);
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping; floorMap.repeat.set(2, 2);
  const M = {
    wall: mat("#e6cfb5", 0.95), trim: mat("#f4e8d8", 0.7), ceiling: mat("#f3e6d6", 1),
    floor: mat("#ffffff", 0.55, { map: floorMap }),
    table: mat("#ffffff", 0.32, { map: wood("#7d4a2b", "#35190c", 1) }),
    slat: mat("#8f5836", 0.6), dark: mat("#2b2320", 0.5),
    fabric: mat("#a8402f", 0.9), rug: mat("#c98f6a", 1),
    metal: mat("#3a3431", 0.35, { metalness: 0.8 }), brass: mat("#c79a55", 0.3, { metalness: 0.9 }),
    china: mat("#fbf6ee", 0.25), tea: mat("#9a5518", 0.1), pot: mat("#efe3d2", 0.8),
    leaf: mat("#4d7347", 0.7, { side: THREE.DoubleSide }), soil: mat("#3c2a20", 1), paper: mat("#fffaf0", 0.9),
  };

  function add(parent, geometry, material, x, y, z, shadow = true) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.castShadow = shadow; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const soft = (w, h, d, r) => new THREE.RoundedBoxGeometry(w, h, d, 4, r);
  const tube = (top, bottom, h) => new THREE.CylinderGeometry(top, bottom, h, 32);

  // ---------- 房間 ----------
  const W = 6, H = 2.8, BACK = -2.6, FRONT = 2.6, D = FRONT - BACK;
  add(scene, box(W, 0.1, D), M.floor, 0, -0.05, 0, false);
  add(scene, box(W, 0.1, D), M.ceiling, 0, H + 0.05, 0);
  add(scene, box(W, H, 0.1), M.wall, 0, H / 2, BACK - 0.05);
  add(scene, box(W, H, 0.1), M.wall, 0, H / 2, FRONT + 0.05);
  add(scene, box(0.1, H, D), M.wall, W / 2 + 0.05, H / 2, 0);
  add(scene, box(W, 0.1, 0.02), M.trim, 0, 0.05, BACK + 0.01);
  add(scene, box(0.02, 0.1, D), M.trim, W / 2 - 0.01, 0.05, 0);

  // 左牆開一扇大窗，陽光從這裡進來。
  const LX = -W / 2 - 0.05, win = { z0: -2.1, z1: 0.9, y0: 0.7, y1: 2.45 };
  const wz = (win.z0 + win.z1) / 2, wl = win.z1 - win.z0, wy = (win.y0 + win.y1) / 2, wh = win.y1 - win.y0;
  add(scene, box(0.1, win.y0, D), M.wall, LX, win.y0 / 2, 0);
  add(scene, box(0.1, H - win.y1, D), M.wall, LX, (H + win.y1) / 2, 0);
  add(scene, box(0.1, wh, win.z0 - BACK), M.wall, LX, wy, (BACK + win.z0) / 2);
  add(scene, box(0.1, wh, FRONT - win.z1), M.wall, LX, wy, (FRONT + win.z1) / 2);
  add(scene, box(0.22, 0.05, wl + 0.1), M.trim, LX + 0.06, win.y0, wz);
  for (let i = 0; i <= 3; i++) add(scene, box(0.06, wh, 0.05), M.trim, LX, wy, win.z0 + (wl * i) / 3);
  add(scene, box(0.06, 0.05, wl), M.trim, LX, win.y1, wz);

  const view = add(scene, new THREE.PlaneGeometry(9, 4.5), new THREE.MeshBasicMaterial({
    toneMapped: false,
    map: paint(1024, 512, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#9fcbd9"); sky.addColorStop(0.75, "#fbe3bd");
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      [["#d9c3ae", 0.42, 62], ["#bd9a86", 0.3, 84]].forEach(([color, tall, bw]) => {
        for (let x = -20; x < w; x += bw * (0.8 + rnd() * 0.5)) {
          const bh = h * tall * (0.55 + rnd() * 0.75);
          g.fillStyle = color; g.fillRect(x, h - bh, bw, bh);
          g.fillStyle = "rgba(255,244,220,.55)";
          for (let y = h - bh + 12; y < h - 10; y += 17)
            for (let c = 9; c < bw - 10; c += 15) if (rnd() > 0.3) g.fillRect(x + c, y, 7, 9);
        }
      });
    }),
  }), -5.2, 1.7, -0.6, false);
  view.rotation.y = Math.PI / 2;
  view.receiveShadow = false;

  // 正面牆：木格柵，讓客戶的臉後面乾淨。
  add(scene, box(2.9, H, 0.03), M.dark, 0, H / 2, BACK + 0.015, false);
  const slats = new THREE.InstancedMesh(box(0.055, H, 0.05), M.slat, 32);
  const at = new THREE.Matrix4();
  for (let i = 0; i < 32; i++) slats.setMatrixAt(i, at.makeTranslation(-1.41 + i * 0.091, H / 2, BACK + 0.055));
  slats.castShadow = slats.receiveShadow = true;
  scene.add(slats);

  // 右後方：矮櫃、盆栽、畫。
  add(scene, soft(1.1, 0.62, 0.42, 0.02), M.slat, 2.25, 0.4, BACK + 0.25);
  [1.8, 2.7].forEach((x) => add(scene, box(0.04, 0.1, 0.3), M.metal, x, 0.05, BACK + 0.25));
  add(scene, box(0.012, 0.56, 0.01), M.dark, 2.25, 0.4, BACK + 0.462);
  add(scene, soft(0.3, 0.05, 0.22, 0.01), M.fabric, 2.0, 0.735, BACK + 0.24);
  add(scene, soft(0.26, 0.04, 0.2, 0.01), M.paper, 2.01, 0.78, BACK + 0.24);
  add(scene, box(0.86, 0.66, 0.03), M.slat, 2.25, 1.62, BACK + 0.02);
  add(scene, new THREE.PlaneGeometry(0.8, 0.6), mat("#ffffff", 0.9, {
    map: paint(512, 384, (g, w, h) => {
      g.fillStyle = "#f6e9d5"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#d9694a"; g.beginPath(); g.arc(w * 0.66, h * 0.36, 62, 0, 7); g.fill();
      [["#c9a184", 0.56], ["#8a5a48", 0.7], ["#4c3430", 0.84]].forEach(([c, y], i) => {
        g.fillStyle = c; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * y);
        g.bezierCurveTo(w * 0.3, h * (y - 0.24 + i * 0.1), w * 0.55, h * (y + 0.16), w, h * (y - 0.06));
        g.lineTo(w, h); g.fill();
      });
    }),
  }), 2.25, 1.62, BACK + 0.037, false);

  const plant = new THREE.Group();
  plant.position.set(-2.2, 0, BACK + 0.5);
  scene.add(plant);
  add(plant, tube(0.2, 0.15, 0.36), M.pot, 0, 0.18, 0);
  add(plant, tube(0.18, 0.18, 0.01), M.soil, 0, 0.36, 0);
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.13, 0.22, 0, 0.5);
  leafShape.quadraticCurveTo(-0.13, 0.22, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 10);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, lp.getY(i) ** 2 * 0.7);
  leafGeo.computeVertexNormals();
  for (let i = 0; i < 17; i++) {
    const stem = new THREE.Group();
    stem.rotation.y = i * 2.4;
    plant.add(stem);
    const tall = 0.35 + rnd() * 0.6, lean = 0.06 + rnd() * 0.12;
    const s = add(stem, tube(0.006, 0.009, tall), M.leaf, 0, 0.36 + tall / 2, lean / 2);
    s.rotation.x = Math.atan2(lean, tall);
    const leaf = add(stem, leafGeo, M.leaf, 0, 0.34 + tall, lean);
    leaf.rotation.x = 0.25 + rnd() * 0.5;
    leaf.scale.setScalar(0.75 + rnd() * 0.45);
  }

  // ---------- 桌子 ----------
  const TOP = 0.75;
  add(scene, new THREE.CylinderGeometry(2.1, 2.1, 0.012, 64), M.rug, 0, 0.006, -0.1, false);
  const top = add(scene, soft(2.1, 0.05, 1.05, 0.02), M.table, 0, TOP - 0.025, 0);
  // 圓角方塊的貼圖改成從上往下投影，木紋才會順著桌面走。
  const tp = top.geometry.attributes.position, tuv = top.geometry.attributes.uv;
  for (let i = 0; i < tp.count; i++) tuv.setXY(i, tp.getX(i) / 2.1 + 0.5, tp.getZ(i) / 1.05 + 0.5);
  [-0.75, 0.75].forEach((x) => {
    add(scene, soft(0.09, TOP - 0.07, 0.6, 0.02), M.dark, x, (TOP - 0.05) / 2, 0);
    add(scene, soft(0.13, 0.04, 0.8, 0.015), M.dark, x, 0.035, 0);
  });

  // ---------- 椅子 ----------
  function chair(x, z, turn) {
    const c = new THREE.Group();
    c.position.set(x, 0, z); c.rotation.y = turn;
    scene.add(c);
    add(c, soft(0.52, 0.1, 0.5, 0.045), M.fabric, 0, 0.44, 0);
    const back = add(c, soft(0.52, 0.5, 0.08, 0.04), M.fabric, 0, 0.74, -0.25);
    back.rotation.x = -0.14;
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => {
      const leg = add(c, tube(0.016, 0.011, 0.41), M.metal, sx * 0.22, 0.2, sz * 0.2);
      leg.rotation.set(sz * 0.08 * -1, 0, sx * 0.08);
    });
  }
  const clientSeat = new THREE.Vector3(0, 0.49, -0.92);
  chair(clientSeat.x, clientSeat.z, 0);
  chair(0.82, -0.95, -0.22); // 旁邊這張是空的：要一起決定的人不一定有來。

  // ---------- 桌上的茶 ----------
  function cup(x, z) {
    const c = new THREE.Group();
    c.position.set(x, TOP, z); scene.add(c);
    add(c, tube(0.065, 0.045, 0.01), M.china, 0, 0.005, 0);
    add(c, new THREE.LatheGeometry([[0, 0.01], [0.022, 0.01], [0.034, 0.03], [0.038, 0.062], [0.035, 0.062], [0.031, 0.03], [0, 0.016]]
      .map(([a, b]) => new THREE.Vector2(a, b)), 32), M.china, 0, 0, 0);
    add(c, new THREE.CircleGeometry(0.034, 24), M.tea, 0, 0.05, 0, false).rotation.x = -Math.PI / 2;
  }
  cup(0.42, -0.3);
  cup(-0.27, 0.2);
  const pot = new THREE.Group();
  pot.position.set(0.68, TOP, -0.06); pot.rotation.y = -0.15; scene.add(pot);
  add(pot, new THREE.LatheGeometry(new THREE.SplineCurve([[0, 0], [0.05, 0.002], [0.083, 0.045], [0.07, 0.093], [0.035, 0.113], [0, 0.119]]
    .map(([a, b]) => new THREE.Vector2(a, b))).getPoints(28).map((p) => p.setX(Math.max(0, p.x))), 48), M.china, 0, 0, 0);
  add(pot, new THREE.SphereGeometry(0.012, 16, 12), M.brass, 0, 0.127, 0);
  add(pot, new THREE.TorusGeometry(0.036, 0.007, 10, 24, Math.PI), M.china, 0.078, 0.06, 0).rotation.z = -Math.PI / 2;
  add(pot, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.07, 0.045, 0), new THREE.Vector3(-0.115, 0.05, 0), new THREE.Vector3(-0.125, 0.1, 0)), 12, 0.01, 10), M.china, 0, 0, 0);

  // 房間不會動，同材質的零件併成一塊，手機少畫很多次。
  scene.updateMatrixWorld(true);
  const batches = new Map();
  scene.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m === view) return;
    const key = [m.material.uuid, m.castShadow, m.receiveShadow].join();
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(m);
  });
  for (const list of batches.values()) {
    if (list.length < 2) continue;
    const parts = list.map((m) => (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld));
    const one = add(scene, THREE.mergeGeometries(parts), list[0].material, 0, 0, 0, list[0].castShadow);
    one.receiveShadow = list[0].receiveShadow;
    list.forEach((m) => m.removeFromParent());
  }

  // ---------- 燈光 ----------
  const sun = new THREE.DirectionalLight("#ffd9a3", 4.2);
  sun.position.set(-6.5, 4.15, 0.5);
  sun.target.position.set(0, 0.95, -0.55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 3, bottom: -3, near: 1, far: 14 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight("#fff2df", "#a8714b", 0.9));

  const lampY = 2.3;
  add(scene, tube(0.004, 0.004, H - lampY), M.metal, 0, (H + lampY) / 2, -0.15, false);
  const shade = add(scene, new THREE.CylinderGeometry(0.07, 0.24, 0.17, 40, 1, true), mat("#a8402f", 0.6, { side: THREE.DoubleSide }), 0, lampY, -0.15, false);
  add(scene, new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshBasicMaterial({ color: "#fff1d0" }), 0, lampY - 0.03, -0.15, false);
  const lamp = new THREE.PointLight("#ffdcae", 2.2, 5, 2);
  lamp.position.set(0, lampY - 0.12, -0.15);
  scene.add(lamp);

  // ---------- 第一人稱視角 ----------
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 30);
  camera.position.set(0, 1.26, 1.2);
  camera.rotation.order = "YXZ";
  const REST = -0.13, MAX_YAW = 0.7, UP = 0.2, DOWN = -0.55;
  const look = { yaw: 0, pitch: REST };
  const now = { yaw: 0, pitch: REST };
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;

  // 連續畫面太慢，就把解析度降一級，最多降到 1 倍。
  let sharp = Math.min(devicePixelRatio, 2), lastDraw = 0, slow = 0;
  function pace() {
    const t = performance.now(), gap = t - lastDraw;
    lastDraw = t;
    if (gap > 200) return; // 中間停過，不算
    slow = gap > 34 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 12 || sharp <= 1) return;
    slow = 0;
    sharp = Math.max(1, sharp - 0.5);
    renderer.setPixelRatio(sharp);
    invalidate();
  }

  function draw() {
    frame = 0;
    const ease = calm.matches ? 1 : 0.16;
    now.yaw += (look.yaw - now.yaw) * ease;
    now.pitch += (look.pitch - now.pitch) * ease;
    camera.rotation.set(now.pitch, now.yaw, 0);
    renderer.render(scene, camera);
    pace();
    if (Math.abs(look.yaw - now.yaw) + Math.abs(look.pitch - now.pitch) > 0.0004) invalidate();
  }
  // 畫面有變才重畫，手機比較不會發燙。moved：有東西移動，陰影也要重算。
  function invalidate(moved) {
    if (moved) renderer.shadowMap.needsUpdate = true;
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function turn(dYaw, dPitch) {
    look.yaw = THREE.MathUtils.clamp(look.yaw + dYaw, -MAX_YAW, MAX_YAW);
    look.pitch = THREE.MathUtils.clamp(look.pitch + dPitch, DOWN, UP);
    invalidate();
  }
  function reset() { look.yaw = 0; look.pitch = REST; invalidate(); }

  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (drag) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    turn((e.clientX - drag.x) * 0.0032, (e.clientY - drag.y) * 0.0032);
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const drop = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.09], ArrowDown: [0, -0.09] }[e.key];
    if (step) { e.preventDefault(); turn(...step); }
  });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(sharp);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 直式手機把視野拉高，左右才不會只剩一條縫。
    const wide = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(22)) / camera.aspect));
    camera.fov = THREE.MathUtils.clamp(wide, 48, 74);
    camera.updateProjectionMatrix();
    draw();
  }
  // 手機切到別的 App 再回來，畫面可能被系統清掉，這裡重建。
  canvas.addEventListener("webglcontextrestored", () => { lightUp(); invalidate(true); });
  renderer.shadowMap.needsUpdate = true;
  const sizeWatch = new ResizeObserver(resize);
  sizeWatch.observe(canvas);

  return { scene, camera, renderer, clientSeat, tableTop: TOP, invalidate, reset, turn };
};
