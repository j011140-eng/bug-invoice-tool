// 見面談對練劇本。改台詞、分數、講評都在這個檔案。
// trust＝信任、consensus＝共識，數字是該選項的加減分。
// mood＝客戶反應：calm 放鬆、doubt 懷疑、upset 不高興。
// redline＝踩到紅線，該關直接失敗。
window.GAME_SCRIPT = {
  start: { trust: 50, consensus: 30 },

  property: {
    note: "虛構案例",
    summary: "10 樓，三房加平面車位，37 坪，屋況普通",
    asking: "開價 1,788 萬，含車位",
    // 下面這幾項會和三筆成交排在同一張表。
    floor: "10 樓", parking: "平面車位", condition: "屋況普通", time: "銷售中", price: "開價 1,788 萬",
  },

  deals: [
    { id: "A", floor: "4 樓", parking: "機械車位", condition: "原始屋況", time: "14 個月前", price: "1,520 萬" },
    { id: "B", floor: "11 樓", parking: "平面車位", condition: "屋況普通", time: "5 個月前", price: "1,680 萬" },
    { id: "C", floor: "15 樓", parking: "平面車位", condition: "全新裝潢", time: "3 個月前", price: "1,760 萬" },
  ],

  dealsNote: "虛構案例。都在同社區、同樣 37 坪，總價都含車位。",

  // 由上往下比對，第一個符合的就是結果。mustAsk：最後一回合要問出客戶的顧慮才算。
  endings: [
    { minTrust: 75, minConsensus: 60, mustAsk: true, title: "談得下去", text: "客戶願意說真話了。還沒成交，但下一步很清楚。" },
    { minTrust: 45, minConsensus: 0, title: "還有得談", text: "客戶還坐在位子上，但還沒完全放心。看看是哪一句讓他卡住。" },
    { minTrust: 0, minConsensus: 0, title: "這場先停", text: "客戶不信你了，再講數字也沒用。先回頭補信任。" },
  ],

  levels: [
    {
      id: "buyer",
      title: "難談的買方",
      hook: "AI 說只值 1,520 萬",
      intro: "買方查了一個晚上的 AI，手機就放在桌上。",
      concern: "怕買貴，回去被另一半念。真正要一起決定的人，今天沒有來。",
      nextStep: "約另一半一起看三筆成交資料，再談價格。",
      rounds: [
        {
          step: "先接",
          line: "我昨天問過 AI，它說這間合理價就是 1,520 萬。你們開 1,788 萬，差太多了吧？",
          choices: [
            { text: "AI 不準啦，它又沒來看過房子。", trust: -15, consensus: -5, mood: "upset",
              reply: "那你說，哪裡不準？我查了一個晚上耶。",
              comment: "你否定的不是 AI，是他花一個晚上做的功課。" },
            { text: "這個數字可以談。我們看它怎麼算的，它比的是哪一筆？", trust: 15, consensus: 10, mood: "calm", best: true,
              reply: "它說同社區有一筆 1,520 萬。來，你看。",
              comment: "先接住，再問來源。話題從「誰對」變成「怎麼算」。" },
            { text: "我這邊也有 AI 報告，算出來是 1,760 萬，您看這份。", trust: -5, consensus: -5, mood: "doubt",
              reply: "所以你的 AI 就比較準？",
              comment: "變成兩份報告在吵架。你還沒問他的數字從哪裡來。" },
          ],
        },
        {
          step: "再拆",
          line: "同一個社區，人家就是成交 1,520 萬。這總是事實吧？",
          choices: [
            { text: "是事實。不過那戶是 4 樓、機械車位、原始屋況，14 個月前成交。最接近這間的，是 11 樓那筆 1,680 萬。", trust: 15, consensus: 20, mood: "calm", best: true,
              reply: "原來車位不一樣，這個 AI 沒跟我說。",
              comment: "他說對的先認，再講差異。每個差異都查得到。" },
            { text: "那筆是特例，不能看。15 樓那筆 1,760 萬才準。", trust: -10, consensus: -5, mood: "doubt",
              reply: "高的就準，低的就是特例？",
              comment: "只挑高的講。15 樓那戶是全新裝潢，條件也不一樣。" },
            { text: "昨天有另一組出到 1,750 萬，您再考慮就沒了。", trust: -50, consensus: -30, mood: "upset", redline: true,
              reply: "真的嗎？那出價的紀錄給我看。",
              comment: "題目裡沒有這組買方。編造出價會誤導客戶，也可能讓你和公司負上法律責任。" },
          ],
        },
        {
          step: "拉回決定",
          line: "這三筆我都看了，數字大概懂。可是我還是覺得怪怪的，今天先不要決定。",
          choices: [
            { text: "您今天不決定，屋主可能就不賣了。", trust: -15, consensus: -10, mood: "upset",
              reply: "那就不要賣啊，我又不是非買不可。",
              comment: "他在說不安，你回他壓力。而且屋主並沒有這樣說。" },
            { text: "那我去請屋主再少 30 萬，您今天就簽？", trust: -5, consensus: 5, mood: "doubt",
              reply: "30 萬喔……好像也不是 30 萬的問題。",
              comment: "還不知道他卡在哪，就先拿屋主的錢去讓。" },
            { text: "可以，今天不用急著定。您覺得怪的，是總價、貸款，還是怕買貴了回去不好交代？", trust: 15, consensus: 20, mood: "calm", best: true,
              reply: "老實說，我怕買貴，回去被另一半念。另一半今天沒來。",
              comment: "先放掉壓力，再給他好回答的選項。真正的顧慮就出來了。" },
          ],
        },
      ],
    },
    {
      id: "owner",
      title: "難談的屋主",
      hook: "AI 說可以賣到 1,850 萬",
      intro: "屋主也問過 AI，得到的答案和買方完全不一樣。",
      concern: "新家的頭期款下個月要付。他在意價格，也在意時間。",
      nextStep: "先確認付款日期，再一起排價格和時間的順序。沒有他同意，不能把這件事告訴買方。",
      rounds: [
        {
          step: "先接",
          line: "AI 說我這間可以賣到 1,850 萬。我開 1,788 萬，已經很客氣了。",
          choices: [
            { text: "1,850 萬這個數字，我們一起看它怎麼來的。它參考的是開價，還是成交價？", trust: 15, consensus: 10, mood: "calm", best: true,
              reply: "它列的……好像都是網站上還在賣的。",
              comment: "你沒說他錯，只問了一個問題。是他自己發現的。" },
            { text: "現在市場不好，這個價格賣不掉啦。", trust: -15, consensus: -5, mood: "upset",
              reply: "你是來幫我賣，還是來幫買方殺價的？",
              comment: "沒有資料，只有唱衰。屋主會覺得你站在買方那邊。" },
            { text: "好，那我們就照 1,850 萬跟買方談談看。", trust: 5, consensus: -15, mood: "calm",
              reply: "對嘛，你早點這樣講就好。",
              comment: "他現在很高興，但你把期待墊高了。等一下要拉回來會更難。" },
          ],
        },
        {
          step: "再拆",
          line: "就算看成交，15 樓那戶也賣 1,760 萬。我為什麼要比它低？",
          choices: [
            { text: "14 個月前有一筆才 1,520 萬，您要有心理準備。", trust: -10, consensus: -5, mood: "doubt",
              reply: "那戶是低樓層、機械車位，你拿來跟我比？",
              comment: "只挑低的講。對買方說這筆不適合比，對屋主卻拿來壓價，就是兩套說法。" },
            { text: "跟您說，買方的底價是 1,700 萬，您抓這個數字就好。", trust: -50, consensus: -30, mood: "upset", redline: true,
              reply: "買方連這個都跟你說了？那我的底價，你是不是也跟買方說了？",
              comment: "洩漏買方底價，屋主馬上會想到自己的也保不住。兩邊的信任一起沒了。" },
            { text: "1,760 萬是真的。那戶是全新裝潢，樓層也高。最接近您這間的，是 11 樓那筆 1,680 萬，5 個月前成交。", trust: 15, consensus: 20, mood: "calm", best: true,
              reply: "裝潢喔……這樣比，我比較聽得懂。",
              comment: "先認他說對的，再講差異。你對買方講的也是同一筆。" },
          ],
        },
        {
          step: "拉回決定",
          line: "你說來說去，就是要我降價。你是不是只想趕快成交？",
          choices: [
            { text: "您誤會了，我都是站在您這邊的。", trust: -5, consensus: 0, mood: "doubt",
              reply: "每個房仲都這樣說。",
              comment: "這句沒有內容。他問的是你的動機，你沒有回答。" },
            { text: "成交我有服務費，這點我不避諱。價格由您決定。我想先問，賣掉之後，您有什麼時間要趕嗎？", trust: 15, consensus: 20, mood: "calm", best: true,
              reply: "有。新家的頭期款，下個月要付。",
              comment: "先把動機攤開，再把決定權還給他，他才願意說時間壓力。" },
            { text: "買方很有誠意了，您降 50 萬，大家今天就結束。", trust: -15, consensus: -5, mood: "upset",
              reply: "果然，你就是要我降。",
              comment: "他才剛懷疑你，你就證明給他看。50 萬也沒有說出根據。" },
          ],
        },
      ],
    },
  ],
};
