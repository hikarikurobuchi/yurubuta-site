// スタンプの一覧と検索。データは stamps.json(どの絵が、どの作品のLINE版・App Store版に入っているか)
const STAMP = (() => {
  const B = window.BASE || '';
  let A, line, app, ver, set = 'line', q = '', open = {};
  try { set = localStorage.getItem('stamp-set') === 'app' ? 'app' : 'line' } catch {}
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
  // ひらがな・カタカナ、全角・半角、記号の違いを無視して比べる
  const norm = s => s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt() - 96)).replace(/[ー〜~…・!?、。.\s]/g, '');
  // 同じ意味の言葉。ここに足すと検索で拾えるようになる
  const SAME = ['ありがとう 感謝 お礼 サンキュー thanks thx あざす', 'おはよう 朝 おはよ グッドモーニング', 'おやすみ 寝る ねる 眠い ねむい 睡眠 就寝', 'ごめん 謝る すみません 申し訳 謝罪 ごめんなさい 反省', '了解 りょうかい りょ わかった 承知 ラジャー 把握', 'お疲れ おつかれ 乙 おつ', '疲れた つかれた しんどい 疲労 へとへと', 'おめでとう お祝い 祝 おめ', '嬉しい うれしい 喜ぶ 喜び ハッピー やった', '悲しい かなしい 泣く なく 涙 号泣', '怒る おこる 怒り 激おこ むかつく いらいら', '驚く びっくり おどろき 衝撃', '落ち込む おちこむ へこむ しょんぼり がっかり 憂鬱', '食べる たべる ごはん ご飯 食事 めし 飯', 'お腹すいた 空腹 はらへ おなかすいた 食べたい', '美味しい おいしい うまい', '風邪 かぜ 病気 体調 熱 咳', '痛い いたい 腰痛 腹痛', 'お酒 酒 飲み会 ビール 乾杯 さけ', '仕事 しごと 会社 出勤 通勤 残業', '勉強 べんきょう 学校 授業 テスト 宿題', '帰る かえる 帰宅', '急ぐ いそぐ 急げ 遅刻 ダッシュ', '移動 いどう 乗り物 向かう', '雨 あめ 傘 梅雨', '暑い あつい 夏', '寒い さむい 冬', '誕生日 たんじょうび バースデー birthday', '正月 しょうがつ 新年 年始 あけおめ', '年末 大晦日 よいお年を', 'クリスマス christmas xmas サンタ', 'ハロウィン halloween', '好き すき 愛 love ラブ 恋 ハート', '嫌 いや きらい 嫌い 拒否', '断る ことわる 無理 むり だめ 拒否 no', 'はい yes ok 賛成', '暇 ひま 退屈', '笑う わらう 笑 爆笑 www 面白い', '応援 がんばれ がんばって ファイト がんばる', '焦る あせる やばい 汗', '待つ まつ 待って 待ち合わせ', 'バイバイ またね さようなら じゃあね ばいばい', '運動 スポーツ', '掃除 そうじ 家事 洗濯', '買い物 かいもの ショッピング', 'トイレ お手洗い', '風呂 お風呂 ふろ 温泉 シャワー', 'お願い おねがい 頼む よろしく', 'わからない 知らない 疑問 はてな', '同意 わかる それな 共感', 'ダイエット 太る 体重 痩せる', '子豚 ブタ 豚', 'ウサギ うさぎ 兎', 'ネズミ ねずみ 鼠'].map(l => l.split(' ').map(norm));
  const load = () => fetch(B + 'stamps.json' + (window.AUTO_SYNC ? '?t=' + Math.floor(Date.now() / 6e5) : '')).then(r => r.json()).then(d => { A = d.arts.map((a, i) => ({ ...a, i, n: a.w.map(norm), l: a.w[0] })); line = d.line; app = d.app; ver = d.ver });
  // 12月と1月は〈正月〉(15番)を先頭に出す
  const NY = 15, season = [0, 11].includes(new Date().getMonth());
  const packs = s => { const l = Object.entries(s === 'line' ? line : app).map(([k, v]) => [+k, v]); return season ? [...l.filter(x => x[0] === NY), ...l.filter(x => x[0] !== NY)] : l };
  const href = (s, p) => s === 'line' ? `https://store.line.me/stickershop/product/${ST[p - 1][2]}/ja` : `https://apps.apple.com/jp/app/id${ST[p - 1][1]}`;
  const tile = (n, p, s) => { const a = A[n], [sp, x, y, rows] = a.p;
    return `<a class="tile" href="${href(s, p)}" title="${esc(a.l)}" aria-label="${esc(a.l)}(${esc(ST[p - 1][0])}をストアで見る)"><i style="background-image:url(${B}img/st/${String(sp).padStart(2, '0')}.webp${window.AUTO_SYNC ? '?v=' + ver : ''});background-size:1000% ${rows * 100}%;background-position:${x / 9 * 100}% ${rows > 1 ? y / (rows - 1) * 100 : 0}%"></i></a>` };
  const has = (w, t) => /^[ぁ-んa-z]{1,2}$/.test(t) ? w === t || w.startsWith(t) : w.includes(t);
  const score = (a, t) => { // 言葉そのもの > 同じ意味の言葉。先頭の言葉(絵の台詞)を優先
    let b = 0;
    a.n.forEach((w, i) => { if (!w) return; const v = w === t ? 9 : has(w, t) ? 7 : w.length > 2 && t.includes(w) ? 4 : 0; if (v) b = Math.max(b, v + (i ? 0 : 1)) });
    if (b < 7) for (const g of SAME) if (g.some(m => m === t || t.length > 2 && m.startsWith(t))) a.n.forEach(w => { if (g.includes(w)) b = Math.max(b, 5) });
    return b };
  const find = s => { const ts = q.normalize('NFKC').split(/\s+/).map(norm).filter(Boolean); if (!ts.length) return [];
    const seen = {}, out = [];
    for (const [p, v] of packs(s)) for (const n of v) { const sc = ts.map(t => score(A[n], t)); if (sc.some(x => !x)) continue;
      const c = A[n].c; if (seen[c]) continue; seen[c] = 1; out.push([sc.reduce((a, b) => a + b) - (A[n].o ? 5 : 0), n, p]) }
    return out.sort((a, b) => b[0] - a[0]) };
  const other = { line: 'app', app: 'line' }, NAME = { line: 'LINE版', app: 'App Store版' };
  const CHIPS = ['おはよう', 'ありがとう', '了解', 'おつかれ', 'ごめん', 'おやすみ', '嬉しい', '泣く', '怒る', 'ごはん', '風邪', '正月'];
  if (season) CHIPS.unshift(...CHIPS.splice(-1));
  const chips = () => `<div class="chips">${CHIPS.map(c => `<button type="button" data-q="${c}" ${c === q ? 'aria-pressed="true"' : ''}>${c}</button>`).join('')}</div>`;
  const FIRST = 8;
  const result = () => {
    if (norm(q)) { // 選んでいる版の結果を先に、もう一方の版も続けて見せる
      return `<div class="gap">${[set, other[set]].map((k, i) => { const r = find(k);
        return `<h2 ${i ? '' : 'role="status"'}>${NAME[k]}の「${esc(q.trim())}」 ${r.length ? r.length + '件' : 'はありません'}</h2>${r.length ? `<div class="tiles">${r.map(x => tile(x[1], x[2], k)).join('')}</div>` : ''}` }).join('')}${find(set).length + find(other[set]).length ? '' : '<p>「おはよう」「眠い」のように、短い言葉で試してみてください。</p>'}<p><button type="button" class="link" data-q="">検索をやめて一覧に戻る</button></p></div>` }
    return packs(set).map(([p, v]) => { const all = open[set + p], url = href(set, p);
      return `<section class="pack"><div class="phead"><img src="${B}img/s${String(p).padStart(2, '0')}.png" alt=""><h2>${esc(ST[p - 1][0])}</h2><a class="btn" href="${url}">${set === 'line' ? 'LINE STORE' : 'App Store'}で見る</a></div><div class="tiles">${(all ? v : v.slice(0, FIRST)).map(n => tile(n, p, set)).join('')}</div>${v.length > FIRST ? `<button type="button" class="link" data-open="${set + p}" aria-expanded="${!!all}">${all ? '閉じる' : `残り${v.length - FIRST}個も見る`}</button>` : ''}</section>` }).join('') };
  const view = () => `<section class="band pink sbar"><div class="gap"><h1>スタンプ・<wbr>ステッカー</h1>
<form id="sform" role="search"><input id="sq" type="search" autocomplete="off" aria-label="スタンプを言葉で探す" enterkeyhint="search" placeholder="言葉で探す(例:眠い)" value="${esc(q)}"></form>${chips()}</div></section>
<section class="band slist"><div class="gap"><div class="seg" role="group" aria-label="使う場所">${[['line', 'LINEで使う'], ['app', 'iPhoneのメッセージで使う']].map(([k, t]) => `<button type="button" data-set="${k}" aria-pressed="${k === set}">${t}</button>`).join('')}</div><p>絵を押すと販売ページが開きます。</p><div id="sres">${result()}</div></div></section>`;
  const draw = () => { document.getElementById('sres').innerHTML = result();
    document.querySelectorAll('.chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.q === q)); document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === set)) };
  document.addEventListener('input', e => { if (e.target.id === 'sq') { q = e.target.value; draw() } });
  document.addEventListener('submit', e => { if (e.target.id === 'sform') { e.preventDefault(); document.getElementById('sq').blur() } });
  document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('q' in d) { q = d.q; const i = document.getElementById('sq'); if (i) { i.value = q; draw() } else location.hash = 'stickers' }
    else if (d.set) { set = d.set; try { localStorage.setItem('stamp-set', set) } catch {} draw() }
    else if (d.open) { open[d.open] = !open[d.open]; draw(); document.querySelector(`[data-open="${d.open}"]`).focus({ preventScroll: true }) } });
  return { load, view, chips, find: (s, t) => { q = t; const r = find(s).map(x => A[x[1]].l); q = ''; return r }, get q() { return q }, set q(v) { q = v } };
})();
