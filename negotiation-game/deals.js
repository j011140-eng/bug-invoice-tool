// 桌上的三張成交資料卡。點卡片或「成交資料」按鈕，都會打開同一張對照表。
window.createDeals = function (room, script) {
  const $ = (id) => document.getElementById(id);
  const sheet = $("deals"), table = $("dealsTable"), canvas = room.renderer.domElement;
  const columns = [{ id: "本案", ...script.property }, ...script.deals];
  const rows = [["樓層", "floor"], ["車位", "parking"], ["屋況", "condition"], ["時間", "time"], ["總價", "price"]];

  function cell(tag, text, id) {
    const c = document.createElement(tag);
    c.textContent = text;
    if (id) c.dataset.col = id;
    return c;
  }
  function row(cells) {
    const r = document.createElement("tr");
    r.append(...cells);
    return r;
  }
  const corner = cell("td", "");
  table.replaceChildren(
    row([corner, ...columns.map((c) => { const h = cell("th", c.id, c.id); h.scope = "col"; return h; })]),
    ...rows.map(([label, key]) => {
      const h = cell("th", label);
      h.scope = "row";
      return row([h, ...columns.map((c) => cell("td", c[key], c.id))]);
    }));
  $("dealsNote").textContent = script.dealsNote;

  function open(id) {
    table.querySelectorAll("[data-col]").forEach((c) => c.classList.toggle("on", c.dataset.col === id));
    if (!sheet.open) sheet.showModal();
  }
  $("dealsOpen").addEventListener("click", () => open());
  $("dealsClose").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });

  // ---------- 桌上的卡片 ----------
  const W = 0.17, D = 0.125, LEAN = 1.05;
  const cards = script.deals.map((deal, i) => {
    const c = document.createElement("canvas");
    c.width = 408; c.height = 300;
    const g = c.getContext("2d"), font = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
    g.fillStyle = "#fffaf2"; g.fillRect(0, 0, 408, 300);
    g.fillStyle = "#2f7480"; g.fillRect(0, 0, 408, 104);
    g.textBaseline = "middle";
    g.fillStyle = "#fffaf2"; g.font = `700 76px ${font}`; g.fillText(deal.id, 26, 56);
    g.textAlign = "right"; g.font = `600 52px ${font}`; g.fillText(deal.floor, 382, 56);
    g.textAlign = "center"; g.fillStyle = "#2b1a12"; g.font = `700 82px ${font}`; g.fillText(deal.price, 204, 206, 370);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const paper = new THREE.MeshStandardMaterial({ color: "#fffaf2", roughness: 0.9 });
    const face = new THREE.MeshStandardMaterial({ map, roughness: 0.9 });
    const card = new THREE.Mesh(new THREE.BoxGeometry(W, 0.004, D), [paper, paper, face, paper, paper, paper]);
    // 做成立牌，斜斜面向玩家，字才看得清楚。
    const stand = new THREE.Group(), back = new THREE.Mesh(card.geometry, paper);
    stand.position.set((i - 1) * 0.2, room.tableTop, -0.08);
    stand.rotation.y = [0.09, 0, -0.09][i];
    [[card, 1], [back, -1]].forEach(([m, side]) => {
      m.rotation.x = side * LEAN;
      m.position.set(0, (D / 2) * Math.sin(LEAN), side * (D / 2) * Math.cos(LEAN));
      m.castShadow = m.receiveShadow = true;
      stand.add(m);
    });
    card.userData.id = deal.id;
    room.scene.add(stand);
    return card;
  });

  const ray = new THREE.Raycaster();
  function cardAt(e) {
    if ($("meters").hidden) return; // 還沒坐下來談，先不能翻資料
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), room.camera);
    return ray.intersectObjects(cards, false)[0]?.object.userData.id;
  }
  // 手指幾乎沒移動才算點，拖曳是轉頭。
  let down = null;
  canvas.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("click", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const id = cardAt(e);
    if (id) open(id);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !e.buttons) canvas.style.cursor = cardAt(e) ? "pointer" : "";
  });
  room.invalidate(true);
};
