// 對話流程：開場 → 三回合（客戶說、你選、客戶回）→ 談完。
// 台詞都來自 script.js，這裡只負責顯示和換下一句。
window.createGame = function (room, client, script) {
  const $ = (id) => document.getElementById(id);
  const bubble = $("bubble"), who = $("who"), line = $("line"), panel = $("panel");
  const NAMES = { buyer: "買方", owner: "屋主" };
  let level, round, picks;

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

  function start(id) {
    level = script.levels.find((l) => l.id === id);
    round = 0;
    picks = [];
    bubble.hidden = true;
    client.setPerson(id);
    client.setMood("doubt");
    room.reset();
    show("card",
      el("h1", level.title),
      el("p", level.intro),
      el("p", `${script.property.summary}。${script.property.price}。（${script.property.note}）`, "facts"),
      nextButton("坐下來談", ask));
  }
  function ask() {
    const r = level.rounds[round];
    say(r.line);
    show("choices", ...r.choices.map((c) => button(c.text, () => answer(c))));
  }
  function answer(choice) {
    picks.push(choice);
    client.setMood(choice.mood);
    say(choice.reply);
    const last = round === level.rounds.length - 1;
    show("said",
      el("p", `你說：「${choice.text}」`),
      nextButton(last ? "談完了" : "繼續談", last ? finish : () => { round++; ask(); }));
  }
  function finish() {
    bubble.hidden = true;
    show("card",
      el("h1", "三回合談完了"),
      el("p", "茶還沒涼，這一場先到這裡。"),
      nextButton("再談一次", () => start(level.id)));
  }

  return { start };
};
