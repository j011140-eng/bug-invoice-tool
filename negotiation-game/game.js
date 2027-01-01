// 對話流程：選關 → 開場 → 三回合（客戶說、你選、客戶回）→ 談完看結果 → 復盤。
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
    $("review").close();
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
  // 主要按鈕放最右邊，左邊固定有一顆「選別關」。
  function actions(main, ...others) {
    const row = document.createElement("div");
    row.className = "actions";
    row.append(button("選別關", menu, "plain"), ...others, main);
    return row;
  }
  const again = () => start(level.id);
  const afterTalk = () => actions(nextButton("看復盤", review), button("再談一次", again, "plain"));

  function start(id) {
    $("review").close();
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
      actions(nextButton("坐下來談", ask)));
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
      afterTalk());
  }
  function finish() {
    const asked = Boolean(picks.at(-1).best);
    const end = script.endings.find((e) => score.trust >= e.minTrust && score.consensus >= e.minConsensus && (asked || !e.mustAsk));
    setScore(score);
    bubble.hidden = true;
    show("card",
      el("h1", end.title),
      el("p", end.text),
      afterTalk());
  }

  // ---------- 復盤 ----------
  const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
  function reviewRound(c, i) {
    const r = level.rounds[i], box = document.createElement("section");
    const mark = c.best ? "接得好" : c.redline ? "紅線" : "可以更好";
    const head = el("h3", `第 ${i + 1} 回合：${r.step}`);
    head.append(el("span", mark, c.best ? "good" : c.redline ? "red" : ""));
    box.append(head,
      el("p", `${NAMES[level.id]}：「${r.line}」`, "theirs"),
      el("p", `你說：「${c.text}」`, "yours"),
      el("p", `信任 ${signed(c.trust)}，共識 ${signed(c.consensus)}。${c.comment}`));
    if (!c.best) box.append(el("p", `可以這樣說：「${r.choices.find((x) => x.best).text}」`, "better"));
    return box;
  }
  function review() {
    const done = picks.length === level.rounds.length && !picks.some((c) => c.redline);
    const title = el("h2", `${level.title}：復盤`);
    title.tabIndex = -1;
    title.autofocus = true; // 從最上面開始看，不要跳到最下面的按鈕
    const secret = document.createElement("section");
    secret.className = "secret";
    if (done) {
      const asked = picks.at(-1).best;
      secret.append(el("h3", asked ? "你問出來的顧慮" : "客戶沒說出口的顧慮"), el("p", level.concern),
        el("h3", "下一步"), el("p", level.nextStep));
    } else {
      secret.append(el("h3", "客戶的顧慮"), el("p", "這場沒談完，他還沒有機會說。再談一次，看你問不問得出來。"));
    }
    $("review").replaceChildren(title,
      el("p", `最後信任 ${score.trust}，共識 ${score.consensus}。`),
      ...picks.map(reviewRound), secret,
      actions(button("再談一次", again, "main")));
    $("review").showModal();
    $("review").scrollTop = 0;
  }

  return { menu };
};
