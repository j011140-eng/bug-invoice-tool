// 對話流程：選關 → 開場 → 三回合（客戶說、你選、客戶回）→ 談完看結果。
// 每個選項會加減信任和共識；踩到紅線，當場結束。
// 台詞都來自 script.js，這裡只負責顯示和換下一句。
window.createGame = function (room, client, script) {
  const $ = (id) => document.getElementById(id);
  const bubble = $("bubble"), who = $("who"), line = $("line"), panel = $("panel");
  const NAMES = { buyer: "買方", owner: "屋主" };
  let level, round, picks, score;

  // 數字和單位黏在一起，「1,520 萬」不會被拆成兩行。
  const glue = (text) => text.replace(/(\d) /g, "$1\u00a0");

  function el(tag, text, className) {
    const e = document.createElement(tag);
    e.textContent = glue(text);
    if (className) e.className = className;
    return e;
  }
  function button(text, onClick, className) {
    const b = el("button", text, className);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function show(kind, ...items) {
    panel.className = kind;
    panel.replaceChildren(...items);
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
  }
  // 換畫面後按鈕先鎖一下，免得連點兩下就跳過客戶的回應。
  function nextButton(text, onClick) {
    const b = button(text, onClick, "main");
    b.disabled = true;
    setTimeout(() => { b.disabled = false; }, 450);
    return b;
  }
  function say(text) {
    const r = level.rounds[round];
    who.textContent = `${NAMES[level.id]}｜第 ${round + 1} 回合：${r.step}`;
    line.textContent = glue(text);
    bubble.hidden = false;
    room.reset();
  }

  function setScore(next, change) {
    score = next;
    for (const key of ["trust", "consensus"]) {
      const m = $(key), diff = change ? change[key] : 0;
      m.setAttribute("aria-valuenow", score[key]);
      m.querySelector("b").textContent = score[key];
      m.querySelector("i").style.width = score[key] + "%";
      const d = m.querySelector("em");
      d.textContent = diff ? (diff > 0 ? "+" : "−") + Math.abs(diff) : "";
      d.className = diff < 0 ? "down" : "";
    }
  }
  function applyChoice(c) {
    const add = (key) => Math.min(100, Math.max(0, score[key] + c[key]));
    setScore({ trust: add("trust"), consensus: add("consensus") }, c);
  }

  function menu() {
    $("meters").hidden = true;
    bubble.hidden = true;
    client.setPerson("buyer");
    client.setMood("calm");
    room.reset();
    const levels = document.createElement("div");
    levels.className = "levels";
    levels.append(...script.levels.map((l) => {
      const b = button("", () => start(l.id));
      b.append(el("strong", l.title), el("span", l.hook));
      return b;
    }));
    show("card", el("h1", "客戶帶著 AI 來了"), el("p", "同一間房子，兩邊問到的答案不一樣。你先跟誰談？"), levels);
  }
  // 主要按鈕旁邊，固定放一顆「選別關」。
  function actions(text, onClick) {
    const row = document.createElement("div");
    row.className = "actions";
    row.append(button("選別關", menu, "plain"), nextButton(text, onClick));
    return row;
  }

  function start(id) {
    level = script.levels.find((l) => l.id === id);
    round = 0;
    picks = [];
    setScore({ ...script.start });
    $("meters").hidden = true;
    bubble.hidden = true;
    client.setPerson(id);
    client.setMood("doubt");
    room.reset();
    show("card",
      el("h1", level.title),
      el("p", level.intro),
      el("p", `${script.property.summary}。${script.property.asking}。（${script.property.note}）`, "facts"),
      actions("坐下來談", ask));
  }
  function ask() {
    const r = level.rounds[round];
    setScore(score);
    $("meters").hidden = false;
    say(r.line);
    show("choices", ...r.choices.map((c) => button(c.text, () => answer(c))));
  }
  function answer(choice) {
    picks.push(choice);
    applyChoice(choice);
    client.setMood(choice.mood);
    say(choice.reply);
    if (choice.redline) return fail(choice);
    const last = round === level.rounds.length - 1;
    show("said",
      el("p", `你說：「${choice.text}」`),
      nextButton(last ? "談完了" : "繼續談", last ? finish : () => { round++; ask(); }));
  }
  function fail(choice) {
    show("card",
      el("h1", "踩到紅線，這場結束"),
      el("p", `你說：「${choice.text}」`, "facts"),
      el("p", choice.comment),
      actions("再談一次", () => start(level.id)));
  }
  function finish() {
    const end = script.endings.find((e) => score.trust >= e.minTrust && score.consensus >= e.minConsensus);
    setScore(score);
    bubble.hidden = true;
    show("card",
      el("h1", end.title),
      el("p", end.text),
      actions("再談一次", () => start(level.id)));
  }

  return { menu };
};
