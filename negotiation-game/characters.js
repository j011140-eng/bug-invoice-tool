// 對面的客戶：買方、屋主，各有三種反應。
// setPerson("buyer" | "owner") 換人，setMood("calm" | "doubt" | "upset") 換表情，名稱和 script.js 一致。
window.createClient = function (room) {
  const PEOPLE = {
    buyer: { skin: "#efb78d", hair: "#33211a", top: "#2f7480", shirt: "#f6ecdc", lip: "#8e3b30" },
    owner: { skin: "#dfa47c", hair: "#d8d3cb", top: "#d79b35", shirt: "#fbf4e6", lip: "#84382d", senior: true },
  };

  // 數字都是相對位置：手、手肘是 [x, y, z]，左右以畫面為準。
  const POSES = {
    calm: {
      lean: 0.1, pitch: 0.02, yaw: 0, roll: 0.05, lid: 0.1, browL: 0.012, browR: 0.012, tiltL: 0.12, tiltR: -0.12,
      curve: 0.036, open: 0.026, skew: 0, blush: 0.35,
      elbowL: [-0.33, 0.79, 0.2], handL: [-0.085, 0.785, 0.47], elbowR: [0.33, 0.79, 0.2], handR: [0.085, 0.785, 0.46],
    },
    doubt: {
      lean: 0, pitch: 0.02, yaw: 0.16, roll: -0.15, lid: 0.42, browL: -0.006, browR: 0.034, tiltL: -0.16, tiltR: -0.24,
      curve: -0.008, open: 0.004, skew: 0.016, blush: 0.15,
      elbowL: [-0.28, 0.79, 0.3], handL: [0.1, 0.79, 0.42], elbowR: [0.25, 0.8, 0.34], handR: [0.075, 1.075, 0.26],
    },
    upset: {
      lean: -0.1, pitch: 0.1, yaw: -0.05, roll: 0, lid: 0.5, browL: -0.022, browR: -0.022, tiltL: -0.5, tiltR: 0.5,
      curve: -0.034, open: 0.008, skew: 0, blush: 0.8,
      elbowL: [-0.31, 0.83, 0.13], handL: [0.15, 0.9, 0.24], elbowR: [0.31, 0.83, 0.13], handR: [-0.15, 0.86, 0.27],
    },
  };

  const R = 0.18, TALL = 1.1, HIP = 0.5;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
  const faceZ = (x, y) => Math.sqrt(Math.max(0, R * R - x * x - (y / TALL) ** 2));
  const mat = (color, roughness = 0.75, extra) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const ball = new THREE.SphereGeometry(1, 32, 24);
  const rod = new THREE.CylinderGeometry(1, 1, 1, 20);

  function add(parent, geometry, material, pos, scale) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(...pos);
    if (scale) m.scale.set(...[scale].flat().length === 1 ? [scale, scale, scale] : scale);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // 把一根圓柱拉到 a、b 兩點之間。
  function between(mesh, a, b) {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.y = a.distanceTo(b);
    mesh.quaternion.setFromUnitVectors(UP, b.clone().sub(a).normalize());
  }

  function build(look) {
    const M = {
      skin: mat(look.skin, 0.65), hair: mat(look.hair, 0.85), top: mat(look.top, 0.9), shirt: mat(look.shirt, 0.85),
      lip: mat(look.lip, 0.8, { side: THREE.DoubleSide }), white: mat("#ffffff", 0.3), iris: mat("#2a1a14", 0.2),
      blush: mat("#e2604a", 1, { transparent: true, depthWrite: false }), frame: mat("#3b2a24", 0.4),
    };
    const body = new THREE.Group();
    body.position.copy(room.clientSeat).setY(0);
    room.scene.add(body);

    // ---------- 身體 ----------
    const upper = new THREE.Group();
    upper.position.set(0, HIP, 0.05);
    body.add(upper);
    const shape = new THREE.SplineCurve([[0.17, -0.02], [0.185, 0.1], [0.2, 0.28], [0.215, 0.41], [0.17, 0.5], [0.07, 0.545]]
      .map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28);
    add(upper, new THREE.LatheGeometry(shape, 40), M.top, [0, 0, 0], [1, 1, 0.66]);
    add(upper, rod, M.skin, [0, 0.57, 0], [0.058, 0.12, 0.058]);
    if (look.senior) {
      // 開襟毛衣，裡面一件淺色襯衫。
      add(upper, ball, M.shirt, [0, 0.36, 0.05], [0.07, 0.185, 0.095]);
      [0.2, 0.28, 0.36].forEach((y) => add(upper, ball, M.frame, [0, y, 0.152], [0.007, 0.007, 0.004]));
    }
    [-1, 1].forEach((s) => {
      const flap = add(upper, ball, M.shirt, [s * 0.046, 0.525, 0.062], [0.05, 0.02, 0.03]);
      flap.rotation.set(0.5, 0, s * 0.55);
    });

    // ---------- 頭 ----------
    const head = new THREE.Group();
    head.position.set(0, 0.79, 0.02);
    upper.add(head);
    add(head, ball, M.skin, [0, 0, 0], [R, R * TALL, R]);
    [-1, 1].forEach((s) => add(head, ball, M.skin, [s * R * 0.98, -0.01, 0], [0.024, 0.038, 0.026]));
    add(head, ball, M.skin, [0, -0.026, R + 0.004], [0.02, 0.022, 0.022]);

    // 頭髮：一片往後倒的半球，加上髮束。
    const cap = new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.52);
    if (look.senior) {
      add(head, cap, M.hair, [0, 0.008, -0.012], [R * 1.05, R * TALL * 1.04, R * 1.05]).rotation.x = -0.78;
      [-1, 1].forEach((s) => add(head, ball, M.hair, [s * 0.163, 0.03, -0.015], [0.034, 0.062, 0.062]));
    } else {
      add(head, cap, M.hair, [0, 0.014, -0.008], [R * 1.09, R * TALL * 1.08, R * 1.08]).rotation.x = -0.66;
      [[-0.095, 0.16, 0.075, 0.55], [-0.03, 0.182, 0.085, 0.3], [0.05, 0.18, 0.08, -0.1], [0.11, 0.152, 0.062, -0.6]].forEach(([x, y, z, r]) => {
        add(head, ball, M.hair, [x, y, z], [0.062, 0.036, 0.055]).rotation.set(0.5, 0, r);
      });
      [-1, 1].forEach((s) => add(head, ball, M.hair, [s * 0.166, 0.045, 0.012], [0.024, 0.062, 0.05]));
    }

    const lidGeo = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const side = (s) => {
      const x = s * 0.066, y = 0.014, eye = new THREE.Group();
      eye.position.set(x, y, faceZ(x, y) - 0.014);
      eye.rotation.y = s * 0.14;
      head.add(eye);
      add(eye, ball, M.white, [0, 0, 0], [0.031, 0.035, 0.024]);
      add(eye, ball, M.iris, [-s * 0.003, -0.001, 0.0165], [0.0165, 0.0195, 0.01]);
      add(eye, ball, M.white, [-s * 0.003 + 0.006, 0.008, 0.0255], 0.0042);
      const lid = add(eye, lidGeo, M.skin, [0, 0, 0], [0.034, 0.038, 0.029]);
      const brow = add(head, ball, M.hair, [x, 0.078, faceZ(x, 0.078) + 0.003], [0.037, 0.0095, 0.011]);
      const cheek = add(head, ball, M.blush, [s * 0.105, -0.042, faceZ(0.105, 0.042) - 0.004], [0.028, 0.018, 0.008]);
      cheek.castShadow = false;
      cheek.rotation.y = s * 0.6;
      if (look.senior) add(head, new THREE.TorusGeometry(0.046, 0.0045, 10, 40), M.frame, [x, 0.008, R + 0.006]);
      return { lid, brow, browY: 0.078 };
    };
    const left = side(-1), right = side(1);
    if (look.senior) {
      add(head, rod, M.frame, [0, 0.018, R + 0.007], [0.004, 0.042, 0.004]).rotation.z = Math.PI / 2;
      [-1, 1].forEach((s) => between(add(head, rod, M.frame, [0, 0, 0], [0.004, 1, 0.004]), V(s * 0.11, 0.014, R + 0.004), V(s * 0.178, 0.012, 0.01)));
    }

    // 嘴巴：上下兩條弧線圍起來的一片，貼著臉。
    const N = 16, lip = new THREE.BufferGeometry(), index = [];
    lip.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3));
    lip.setAttribute("normal", new THREE.BufferAttribute(new Float32Array((N + 1) * 6).map((_, i) => +(i % 3 === 2)), 3));
    for (let i = 0; i < N; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    lip.setIndex(index);
    const mouth = add(head, lip, M.lip, [0, 0, 0]);
    mouth.castShadow = false; mouth.frustumCulled = false;
    function setMouth(curve, open, skew) {
      const p = lip.attributes.position;
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * 2 - 1, x = t * 0.056, round = Math.sqrt(1 - t * t);
        const mid = -0.092 + curve * (t * t - 0.5) + skew * t;
        [mid + 0.0035 * round + 0.001, mid - 0.0035 * round - 0.001 - open * (1 - t * t)]
          .forEach((y, k) => p.setXYZ(i * 2 + k, x, y, faceZ(x, y) + 0.004));
      }
      p.needsUpdate = true;
    }

    // ---------- 手臂 ----------
    const arm = (s) => {
      const part = (m, r) => add(body, rod, m, [0, 0, 0], [r, 1, r]);
      return {
        s, upperArm: part(M.top, 0.053), foreArm: part(M.top, 0.045),
        shoulder: add(body, ball, M.top, [0, 0, 0], 0.062), elbow: add(body, ball, M.top, [0, 0, 0], 0.053),
        cuff: add(body, ball, M.shirt, [0, 0, 0], 0.051), hand: add(body, ball, M.skin, [0, 0, 0], [0.04, 0.034, 0.05]),
        thumb: add(body, ball, M.skin, [0, 0, 0], [0.014, 0.014, 0.03]),
      };
    };
    const armL = arm(-1), armR = arm(1);
    function setArm(a, lean, elbow, hand) {
      const sh = V(a.s * 0.19, 0.425, 0).applyAxisAngle(V(1, 0, 0), lean).add(upper.position);
      const el = V(...elbow), ha = V(...hand);
      const wrist = ha.clone().lerp(el, 0.17);
      a.shoulder.position.copy(sh); a.elbow.position.copy(el); a.hand.position.copy(ha); a.cuff.position.copy(wrist);
      between(a.upperArm, sh, el); between(a.foreArm, el, wrist);
      a.hand.lookAt(body.localToWorld(ha.clone().multiplyScalar(2).sub(el)));
      a.thumb.quaternion.copy(a.hand.quaternion);
      a.thumb.position.copy(V(-a.s * 0.03, 0.018, 0.018).applyQuaternion(a.hand.quaternion).add(ha));
    }

    function apply(p, blink) {
      upper.rotation.x = p.lean;
      head.rotation.set(p.pitch - p.lean, p.yaw, p.roll, "YXZ");
      [[left, p.browL, p.tiltL], [right, p.browR, p.tiltR]].forEach(([e, up, tilt]) => {
        // 眼皮：0 全開，1 全閉。
        e.lid.rotation.x = -1.35 + Math.max(p.lid, blink) * 2.75;
        e.brow.position.y = e.browY + up;
        e.brow.rotation.z = tilt;
      });
      setMouth(p.curve, p.open, p.skew);
      M.blush.opacity = p.blush * 0.55;
      setArm(armL, p.lean, p.elbowL, p.handL);
      setArm(armR, p.lean, p.elbowR, p.handR);
    }
    return { body, apply };
  }

  // 買方的手機：螢幕上是他問 AI 的對話。
  function phone() {
    const g = new THREE.Group();
    g.position.set(-0.3, room.tableTop, -0.36);
    g.rotation.y = 0.3;
    room.scene.add(g);
    add(g, new THREE.RoundedBoxGeometry(0.085, 0.01, 0.17, 4, 0.005), mat("#2b2320", 0.35), [0, 0.005, 0]);
    const c = document.createElement("canvas");
    c.width = 128; c.height = 256;
    const d = c.getContext("2d");
    d.fillStyle = "#fffaf2"; d.fillRect(0, 0, 128, 256);
    [["#2f7480", 46, 20, 70, 26], ["#ead9c4", 12, 58, 92, 74], ["#2f7480", 60, 144, 56, 24], ["#ead9c4", 12, 180, 84, 50]]
      .forEach(([color, x, y, w, h]) => { d.fillStyle = color; d.beginPath(); d.roundRect(x, y, w, h, 9); d.fill(); });
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const screen = add(g, new THREE.PlaneGeometry(0.076, 0.156), new THREE.MeshBasicMaterial({ map }), [0, 0.0107, 0]);
    screen.rotation.x = -Math.PI / 2;
    screen.castShadow = false;
    return g;
  }

  const people = { buyer: build(PEOPLE.buyer), owner: build(PEOPLE.owner) };
  const buyerPhone = phone();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const copy = (pose) => structuredClone(pose);
  let who = "buyer", mood = "calm", pose = copy(POSES.calm), blinkAt = -1e9, frame = 0, last = 0;

  function step(t) {
    frame = 0;
    const k = still.matches ? 1 : 1 - Math.exp(-Math.min(t - last, 60) / 110);
    last = t;
    let gap = 0;
    const ease = (a, b) => { const d = b - a; gap = Math.max(gap, Math.abs(d)); return a + d * k; };
    const goal = POSES[mood];
    for (const key in goal) {
      pose[key] = Array.isArray(goal[key]) ? goal[key].map((v, i) => ease(pose[key][i], v)) : ease(pose[key], goal[key]);
    }
    const b = (t - blinkAt) / 170;
    people[who].apply(pose, b >= 0 && b < 1 ? Math.sin(b * Math.PI) : 0);
    room.invalidate();
    if (gap > 0.0005 || b < 1) play();
  }
  function play() {
    if (frame) return;
    frame = requestAnimationFrame(step);
  }
  function wake() { if (!frame) last = performance.now() - 16; play(); }

  (function blink() {
    setTimeout(() => {
      if (!document.hidden && !still.matches) { blinkAt = performance.now(); wake(); }
      blink();
    }, 2600 + Math.random() * 2800);
  })();

  function setMood(name) {
    if (!POSES[name]) throw new Error("沒有這種反應：" + name);
    mood = name; wake();
  }
  function setPerson(name) {
    if (!people[name]) throw new Error("沒有這個人：" + name);
    who = name;
    for (const key in people) people[key].body.visible = key === who;
    buyerPhone.visible = who === "buyer";
    wake();
  }
  setPerson("buyer");
  return { setPerson, setMood };
};
