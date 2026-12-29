const HUB_STRINGS = {
  en: {
    title: "Games",
    tagline: "Play together, right in the browser. Nothing to install.",
    play: "Play",
    headsUpBlurb: "The phone goes on your forehead. Your friends describe or act out the word on it. Guess as many as you can.",
    headsUpPlayers: "2 or more players, one phone",
    headsUpSample: "Penguin",
    impostorTitle: "Impostor",
    impostorBlurb: "Everyone gets the same secret word, except one of you. Give clues, stay calm and find out who is bluffing.",
    impostorPlayers: "3 to 10 players, one phone",
    moreSoon: "More games are on the way."
  },
  es: {
    title: "Juegos",
    tagline: "Jugad juntos en el navegador, sin instalar nada.",
    play: "Jugar",
    headsUpBlurb: "Ponte el móvil en la frente. Tus amigos describen o representan la palabra. Adivina todas las que puedas.",
    headsUpPlayers: "2 o más jugadores, un móvil",
    headsUpSample: "Pingüino",
    impostorTitle: "Impostor",
    impostorBlurb: "Todos reciben la misma palabra secreta, menos uno. Da pistas, mantén la calma y descubre quién está fingiendo.",
    impostorPlayers: "De 3 a 10 jugadores, un móvil",
    moreSoon: "Pronto habrá más juegos."
  },
  pt: {
    title: "Jogos",
    tagline: "Joguem juntos no navegador, sem instalar nada.",
    play: "Jogar",
    headsUpBlurb: "Coloque o celular na testa. Seus amigos descrevem ou encenam a palavra. Adivinhe o máximo que puder.",
    headsUpPlayers: "2 ou mais jogadores, um celular",
    headsUpSample: "Pinguim",
    impostorTitle: "Impostor",
    impostorBlurb: "Todos recebem a mesma palavra secreta, menos um. Dê pistas, mantenha a calma e descubra quem está blefando.",
    impostorPlayers: "3 a 10 jogadores, um celular",
    moreSoon: "Mais jogos em breve."
  },
  fr: {
    title: "Jeux",
    tagline: "Jouez ensemble dans le navigateur, sans rien installer.",
    play: "Jouer",
    headsUpBlurb: "Pose le téléphone sur ton front. Tes amis décrivent ou miment le mot. Devines-en un maximum.",
    headsUpPlayers: "2 joueurs ou plus, un téléphone",
    headsUpSample: "Pingouin",
    impostorTitle: "Imposteur",
    impostorBlurb: "Tout le monde reçoit le même mot secret, sauf une personne. Donne des indices, reste calme et trouve qui bluffe.",
    impostorPlayers: "3 à 10 joueurs, un téléphone",
    moreSoon: "D'autres jeux arrivent bientôt."
  },
  de: {
    title: "Spiele",
    tagline: "Zusammen im Browser spielen, ganz ohne Installation.",
    play: "Spielen",
    headsUpBlurb: "Halte das Handy an die Stirn. Deine Freunde beschreiben das Wort oder spielen es vor. Errate so viele wie möglich.",
    headsUpPlayers: "Ab 2 Personen, ein Handy",
    headsUpSample: "Pinguin",
    impostorTitle: "Impostor",
    impostorBlurb: "Alle bekommen dasselbe geheime Wort, nur eine Person nicht. Gib Hinweise, bleib ruhig und finde heraus, wer blufft.",
    impostorPlayers: "3 bis 10 Personen, ein Handy",
    moreSoon: "Weitere Spiele folgen."
  },
  it: {
    title: "Giochi",
    tagline: "Giocate insieme nel browser, senza installare nulla.",
    play: "Gioca",
    headsUpBlurb: "Metti il telefono sulla fronte. I tuoi amici descrivono o mimano la parola. Indovinane il più possibile.",
    headsUpPlayers: "2 o più giocatori, un telefono",
    headsUpSample: "Pinguino",
    impostorTitle: "Impostore",
    impostorBlurb: "Tutti ricevono la stessa parola segreta, tranne uno. Dai indizi, resta calmo e scopri chi sta bluffando.",
    impostorPlayers: "Da 3 a 10 giocatori, un telefono",
    moreSoon: "Altri giochi in arrivo."
  },
  zh: {
    title: "游戏",
    tagline: "打开浏览器就能一起玩，无需安装。",
    play: "开始玩",
    headsUpBlurb: "把手机放在额头上，朋友们用语言或动作提示屏幕上的词。猜得越多越好！",
    headsUpPlayers: "2 人以上，一部手机",
    headsUpSample: "企鹅",
    impostorTitle: "谁是卧底",
    impostorBlurb: "所有人拿到同一个秘密词语，只有一个人没有。给出线索，保持镇定，找出谁在假装。",
    impostorPlayers: "3 至 10 人，一部手机",
    moreSoon: "更多游戏即将推出。"
  },
  hi: {
    title: "गेम्स",
    tagline: "सीधे ब्राउज़र में साथ खेलें। कुछ इंस्टॉल नहीं करना।",
    play: "खेलें",
    headsUpBlurb: "फ़ोन अपने माथे पर रखें। दोस्त शब्द को बोलकर या अभिनय करके समझाएँगे। जितने हो सकें उतने पहचानें।",
    headsUpPlayers: "2 या ज़्यादा खिलाड़ी, एक फ़ोन",
    headsUpSample: "पेंगुइन",
    impostorTitle: "बहरूपिया",
    impostorBlurb: "सबको एक ही गुप्त शब्द मिलता है, बस एक को नहीं। इशारे दें, शांत रहें और पता लगाएँ कि कौन झाँसा दे रहा है।",
    impostorPlayers: "3 से 10 खिलाड़ी, एक फ़ोन",
    moreSoon: "और गेम जल्द आ रहे हैं।"
  },
  ar: {
    title: "ألعاب",
    tagline: "العبوا معاً في المتصفح مباشرة، دون تثبيت أي شيء.",
    play: "العب",
    headsUpBlurb: "ضع الهاتف على جبهتك، وسيصف أصدقاؤك الكلمة أو يمثلونها. خمّن أكبر عدد ممكن.",
    headsUpPlayers: "لاعبان أو أكثر، هاتف واحد",
    headsUpSample: "بطريق",
    impostorTitle: "المحتال",
    impostorBlurb: "يحصل الجميع على الكلمة السرية نفسها ما عدا شخصاً واحداً. قدّم التلميحات واهدأ واكتشف من يخادع.",
    impostorPlayers: "من 3 إلى 10 لاعبين، هاتف واحد",
    moreSoon: "المزيد من الألعاب قريباً."
  },
  ja: {
    title: "ゲーム",
    tagline: "ブラウザですぐ一緒に遊べます。インストール不要。",
    play: "遊ぶ",
    headsUpBlurb: "スマホをおでこに当てると、友だちが言葉やジェスチャーでお題を伝えます。できるだけたくさん当てよう。",
    headsUpPlayers: "2人以上、スマホ1台",
    headsUpSample: "ペンギン",
    impostorTitle: "インポスター",
    impostorBlurb: "全員に同じ秘密の言葉が配られますが、1人だけもらえません。ヒントを出して、うそをついている人を見つけよう。",
    impostorPlayers: "3〜10人、スマホ1台",
    moreSoon: "ほかのゲームも準備中です。"
  }
};

function applyHubLanguage(code) {
  translatePage(HUB_STRINGS, code);
  document.title = HUB_STRINGS[code].title;
}

const initialLang = loadLanguage();
setupLanguageSelect(document.getElementById("lang-select"), initialLang, applyHubLanguage);
applyHubLanguage(initialLang);
