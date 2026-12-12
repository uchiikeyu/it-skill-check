/* ITしごと力チェック ― 5つのミッション
   名前・スコアはこの端末の localStorage にだけ保存し、どこにも送りません。
   人数を数えるため「開いた」「1回遊んだ」「認定証を出した」の回数だけを
   カウンター（abacus.jasoncameron.dev）に送ります。名前・点数は送りません。 */
(function(){
'use strict';

var SCHOOL = '中央情報大学校';
var ISSUER = '中央情報大学校 教務部長 内池 雄';
var SITE = 'https://www.chuo.ac.jp/cid/';
var KEY = 'itskill_oc';

var M = [
  {id:'pita', mark:'集', name:'ピタッと10秒', skill:'集中力', color:'var(--c-pita)', hex:'#3B7DD8',
   job:'プログラマー', jobText:'何百行ものプログラムを、最後まで気をぬかずに書き上げる仕事。',
   how:['「スタート」で時計が動く','3秒たつと、数字が消える','頭の中で数えて、10.00秒で「ストップ」']},
  {id:'iai', mark:'反', name:'居合い斬り', skill:'反射神経', color:'var(--c-iai)', hex:'#E8453C',
   job:'ゲームクリエイター', jobText:'0.1秒の「手ごたえ」を調整して、さわって気持ちいいゲームを作る仕事。',
   how:['画面が赤くなり「斬」が出たら合図','すぐにタップ（PCはスペースキー）','早すぎると「お手つき」。3本勝負']},
  {id:'memo', mark:'記', name:'光る順番', skill:'記憶力', color:'var(--c-memo)', hex:'#8A5CD6',
   job:'ネットワークエンジニア', jobText:'何百台もの機器のつながりを頭に入れて、インターネットを止めない仕事。',
   how:['9つのパネルが、順番に光る','光り終わったら、同じ順番でタップ','成功するたびに、1つずつ長くなる','2回まちがえたら、おしまい']},
  {id:'bug', mark:'観', name:'バグさがし', skill:'観察力', color:'var(--c-bug)', hex:'#1FA3A3',
   job:'セキュリティエンジニア', jobText:'何万行ものプログラムの中から、あやしい1か所を見つけ出す仕事。',
   how:['1つだけちがう文字（バグ）を探す','見つけたら、そこをタップ','制限時間は25秒。まちがえると2秒へる']},
  {id:'sort', mark:'論', name:'仕分けライン', skill:'論理力', color:'var(--c-robo)', hex:'#F08A24',
   job:'システムエンジニア', jobText:'「もしも〜なら」を組み合わせて、世の中の仕組みを設計する仕事。',
   how:['上に「仕分けのルール」が出る','落ちてくる物を、ルールどおりに左か右へ','ルールはだんだん変わる。全部で24個']}
];

/* ---------- storage ---------- */
var S = load();
function load(){
  try{ var s = JSON.parse(localStorage.getItem(KEY)); if(s && s.scores) return s; }catch(e){}
  return {name:'', scores:{}, iaiBest:null};
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

/* ---------- play counter (回数だけ・個人情報なし) ---------- */
var CNT_NS = 'itskill-oc';
function ymd(){ var d = new Date(); return '' + d.getFullYear() + ('0'+(d.getMonth()+1)).slice(-2) + ('0'+d.getDate()).slice(-2); }
function hit(k){
  if(location.protocol === 'file:' || /^(localhost|127.0.0.1)$/.test(location.hostname)) return;
  [k, k + '-' + ymd()].forEach(function(key){
    try{ fetch('https://abacus.jasoncameron.dev/hit/' + CNT_NS + '/' + key, {mode:'cors', cache:'no-store'}).catch(function(){}); }catch(e){}
  });
}
function hitOncePerDay(k){
  var f = 'itskill_cnt_' + k;
  try{ if(localStorage.getItem(f) === ymd()) return; localStorage.setItem(f, ymd()); }catch(e){}
  hit(k);
}

/* ---------- みんなのプレイ回数（元総社中版の回数も合算） ---------- */
var POP_MIN = 30;           // 合計がこれ未満なら表示しない
var popStats = null, popAt = 0;
function getCount(ns, key){
  return fetch('https://abacus.jasoncameron.dev/get/' + ns + '/' + key, {cache:'no-store'})
    .then(function(r){ return r.json(); })
    .then(function(j){ return typeof j.value === 'number' ? j.value : 0; })
    .catch(function(){ return null; });
}
function loadPop(){
  if(location.protocol === 'file:') return;
  if(popStats && performance.now() - popAt < 60000){ applyPop(); return; }
  // 3つの版（元総社中版・芳賀中版以降・オープンキャンパス版）を合算。ロボット道順は合計にだけ入れる
  var ids = ['pita','iai','memo','bug','sort'], NS2 = ['itskillcheck-2026','itskill-v2','itskill-oc'];
  var jobs = [];
  ids.forEach(function(id){ NS2.forEach(function(ns){ jobs.push(getCount(ns, 'play-' + id)); }); });
  jobs.push(getCount('itskillcheck-2026', 'play-robo'));
  Promise.all(jobs).then(function(v){
    if(v.every(function(x){ return x === null; })) return;
    var n = function(x){ return x || 0; }, per = {}, k = NS2.length, total = n(v[ids.length * k]);
    ids.forEach(function(id, i){ per[id] = 0; for(var j = 0; j < k; j++) per[id] += n(v[i*k + j]); total += per[id]; });
    var top = Object.keys(per).sort(function(a,b){ return per[b] - per[a]; })[0];
    popStats = {total:total, top:top}; popAt = performance.now();
    applyPop();
  });
}
function applyPop(){
  var el = document.getElementById('pop');
  if(!el || !popStats || popStats.total < POP_MIN) return;
  el.innerHTML = 'みんなで <b>' + popStats.total.toLocaleString() + '回</b> プレイ！';
  el.hidden = false;
  var hot = document.querySelector('[data-hot="' + popStats.top + '"]');
  if(hot) hot.hidden = false;
}

/* ---------- helpers ---------- */
var app = document.getElementById('app');
var timers = [];
function later(fn, ms){ var t = setTimeout(fn, ms); timers.push(t); return t; }
var rafId = 0;
function clearAll(){ timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(rafId); keyHandler = null; arrowHandler = null; }
function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function clamp(v){ return Math.max(0, Math.min(100, Math.round(v))); }
function byId(id){ return document.getElementById(id); }
function mission(id){ for(var i=0;i<M.length;i++) if(M[i].id===id) return M[i]; }
function rnd(a,b){ return a + Math.random()*(b-a); }

var keyHandler = null, arrowHandler = null;
document.addEventListener('keydown', function(e){
  if(arrowHandler && (e.code==='ArrowLeft' || e.code==='ArrowRight')){
    e.preventDefault(); if(!e.repeat) arrowHandler(e.code==='ArrowLeft' ? 'L' : 'R');
  }
});
document.addEventListener('keydown', function(e){
  if(keyHandler && (e.code==='Space' || e.code==='Enter') && document.activeElement.tagName!=='INPUT'){
    e.preventDefault(); if(!e.repeat) keyHandler(e);
  }
});

/* tiny sounds */
var actx = null;
function beep(freq, dur, type, vol){
  try{
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    var o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || .08, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
  }catch(e){}
}
function tap(el, fn){
  el.addEventListener('pointerdown', function(e){ if(e.button>0) return; e.preventDefault(); fn(e); });
}

/* ---------- screens ---------- */
function showTitle(){
  clearAll();
  app.innerHTML =
    '<div class="title-top">' +
      '<span class="terminal" style="font-weight:700">はじめ</span>' +
      '<span class="arrow"></span>' +
      '<div class="process" style="display:block;padding:18px">' +
        '<div class="kicker">' + SCHOOL + ' ／ オープンキャンパス</div>' +
        '<h1>ITしごと力<br>チェック<small>5つのミッション</small></h1>' +
      '</div>' +
    '</div>' +
    '<p class="lead">ITの仕事に使う5つの力を、ミニゲームで調べます。5つ全部クリアすると、あなただけの認定証がもらえます。</p>' +
    '<div class="name-box">' +
      '<label for="nm">認定証にのせる名前</label>' +
      '<input id="nm" maxlength="10" autocomplete="off" placeholder="ニックネームでもOK" value="' + esc(S.name) + '">' +
      '<p class="note">名前と記録はこの端末の中だけに保存され、どこにも送られません（遊んだ回数だけを数えています）。</p>' +
    '</div>' +
    '<div class="stack" style="margin-top:20px"><button class="btn" id="go">ミッションへ進む</button></div>' +
    '<p class="foot">' + SCHOOL + '</p>';
  byId('go').onclick = function(){ S.name = byId('nm').value.trim(); save(); beep(660,.08); showMap(); };
}

function showMap(){
  clearAll();
  var done = M.filter(function(m){ return S.scores[m.id] != null; }).length;
  var h = '<div class="map-head"><h2>ミッション</h2><span class="who">' + (S.name ? esc(S.name)+' さん' : '') + '　' + done + '/5 クリア</span></div>' +
    '<p class="pop" id="pop" hidden></p>';
  h += '<span class="terminal" style="font-weight:700;padding:8px">はじめ</span><span class="arrow"></span>';
  M.forEach(function(m){
    var sc = S.scores[m.id];
    h += '<button class="process mission' + (sc!=null?' done':'') + '" data-id="' + m.id + '">' +
         '<span class="chip" style="background:' + m.color + '">' + m.mark + '</span>' +
         '<span class="txt"><b>' + m.name + '<em class="hot" data-hot="' + m.id + '" hidden>人気No.1</em></b><span>' + m.skill + 'をチェック</span></span>' +
         (sc!=null ? '<span class="score">' + sc + '</span>' : '<span class="score empty">未挑戦</span>') +
         '</button><span class="arrow"></span>';
  });
  var ready = done === 5;
  h += '<button class="decision' + (ready?' ready':'') + '" id="dec" style="border:0;background:none;padding:0"' + (ready?'':' aria-disabled="true"') + '>' +
       '<svg viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true"><polygon points="100,2 198,60 100,118 2,60"/></svg>' +
       '<span>5つ全部<br>クリアした？</span></button>';
  h += '<div class="yes-no"><span class="no">いいえ → 上のミッションへ</span><span>はい ↓</span></div>';
  h += '<span class="arrow"></span>';
  h += '<button class="terminal" id="toCert" style="font-weight:700;' + (ready?'background:var(--run)':'opacity:.45') + '"' + (ready?'':' disabled') + '>認定証を見る</button>';
  h += '<div class="stack" style="margin-top:22px"><button class="back" id="toTitle">名前を変える</button></div>';
  app.innerHTML = h;
  Array.prototype.forEach.call(app.querySelectorAll('.mission'), function(b){
    b.onclick = function(){ beep(520,.06); showGame(b.getAttribute('data-id')); };
  });
  if(ready){ byId('toCert').onclick = showCert; byId('dec').onclick = showCert; }
  loadPop();
  byId('toTitle').onclick = showTitle;
}

function head(m){
  return '<button class="back" id="bk">← ミッション一覧</button>' +
    '<div class="g-head"><span class="chip" style="background:' + m.color + '">' + m.mark + '</span>' +
    '<div><h2>' + m.name + '</h2><div class="skill">' + m.skill + 'をチェック</div></div></div>' +
    '<div class="howto"><h3>遊び方</h3><ol>' + m.how.map(function(t){ return '<li>' + t + '</li>'; }).join('') + '</ol></div>';
}
function bindBack(){ byId('bk').onclick = showMap; }

function showGame(id){
  clearAll();
  ({pita:gPita, iai:gIai, memo:gMemo, bug:gBug, sort:gSort})[id]();
  window.scrollTo(0,0);
}

function comment(sc){
  if(sc>=90) return 'プロ級！この力は大きな武器になります。';
  if(sc>=70) return 'すごい！かなり向いています。';
  if(sc>=50) return 'いい感じ。練習するとまだまだ伸びます。';
  return 'ここからが伸びしろ。もう一回やってみよう。';
}
function result(m, sc, detail, extra){
  var prev = S.scores[m.id];
  var isBest = prev==null || sc>prev;
  hit('play-' + m.id);
  if(isBest){ S.scores[m.id] = sc; save(); }
  var box = document.createElement('div');
  box.className = 'result';
  box.innerHTML =
    '<div class="detail">' + detail + '</div>' +
    '<div class="pts" style="color:' + m.color + '">' + sc + '<small> 点</small></div>' +
    '<div class="comment">' + comment(sc) + '</div>' +
    (extra || '') +
    '<div class="best">' + (isBest ? (prev==null ? '記録しました' : '自己ベスト更新！') : 'あなたのベストは ' + prev + ' 点') + '</div>' +
    '<div class="row" style="margin-top:14px"><button class="btn sub" id="again">もう一回</button><button class="btn" id="next">次へ</button></div>';
  app.appendChild(box);
  beep(sc>=70?880:440,.15,'triangle',.12);
  byId('again').onclick = function(){ showGame(m.id); };
  byId('next').onclick = function(){
    var nxt = M.filter(function(x){ return S.scores[x.id]==null; })[0];
    if(nxt) showGame(nxt.id); else showMap();
  };
  setTimeout(function(){ box.scrollIntoView({behavior:'smooth', block:'center'}); }, 50);
}

/* ---------- 1. ピタッと10秒 ---------- */
function gPita(){
  var m = mission('pita');
  app.innerHTML = head(m) +
    '<div class="stage" id="st"><div class="big-num" id="num">0.00</div><div class="hint" id="hint">10.00秒ちょうどを目指そう</div>' +
    '<button class="btn" id="b" style="margin-top:22px;max-width:260px">スタート</button></div>';
  bindBack();
  var t0 = 0, running = false, finished = false;
  function loop(){
    var e = (performance.now()-t0)/1000;
    byId('num').textContent = e < 3 ? e.toFixed(2) : '?.??';
    if(e>=3) byId('hint').textContent = 'ここからは頭の中で数えよう';
    rafId = requestAnimationFrame(loop);
  }
  function press(){
    if(finished) return;
    if(!running){
      running = true; t0 = performance.now(); beep(660,.08);
      byId('b').textContent = 'ストップ'; loop();
    }else{
      finished = true; cancelAnimationFrame(rafId);
      var e = (performance.now()-t0)/1000, diff = e-10;
      byId('num').textContent = e.toFixed(2);
      byId('b').style.display = 'none';
      byId('hint').textContent = Math.abs(diff)<0.005 ? 'ぴったり！' : (diff>0 ? (diff.toFixed(2)+'秒 おそい') : ((-diff).toFixed(2)+'秒 はやい'));
      keyHandler = null;
      result(m, clamp(100 - Math.abs(diff)*60), '記録 ' + e.toFixed(2) + '秒（ずれ ' + Math.abs(diff).toFixed(2) + '秒）');
    }
  }
  tap(byId('b'), press);
  keyHandler = press;
}

/* ---------- 2. 居合い斬り ---------- */
function gIai(){
  var m = mission('iai');
  app.innerHTML = head(m) +
    '<div class="stage iai-stage" id="st"><div id="msg" style="font-weight:700;font-size:20px">画面をタップしてはじめる</div>' +
    '<div class="kanji" id="kj" style="visibility:hidden">斬</div>' +
    '<div class="rounds" id="rd"><span>1本目 −</span><span>2本目 −</span><span>3本目 −</span></div></div>';
  bindBack();
  var st = byId('st'), state = 'idle', round = 0, times = [], goAt = 0;
  var FOUL = 600;
  function setRound(i, txt){ byId('rd').children[i].textContent = (i+1) + '本目 ' + txt; }
  function arm(){
    state = 'wait'; st.className = 'stage iai-stage wait';
    byId('msg').textContent = 'かまえて…'; byId('kj').style.visibility = 'hidden';
    later(function(){
      state = 'go'; goAt = performance.now();
      st.className = 'stage iai-stage go'; byId('msg').textContent = ''; byId('kj').style.visibility = 'visible';
      beep(1200,.06,'sawtooth',.1);
    }, rnd(1500, 4000));
  }
  function press(){
    if(state==='idle'){ arm(); return; }
    if(state==='wait'){
      clearAll(); keyHandler = press;
      times.push(FOUL); setRound(round, 'お手つき'); round++;
      st.className = 'stage iai-stage foul'; byId('msg').textContent = 'お手つき！ 早すぎ';
      beep(160,.2,'square',.1); next(); return;
    }
    if(state==='go'){
      var t = Math.round(performance.now()-goAt);
      times.push(Math.min(t, FOUL)); setRound(round, t + 'ms'); round++;
      if(S.iaiBest==null || t<S.iaiBest){ S.iaiBest = t; save(); }
      st.className = 'stage iai-stage'; byId('kj').style.visibility = 'hidden';
      byId('msg').textContent = t + ' ミリ秒'; beep(880,.08);
      next(); return;
    }
  }
  function next(){
    state = 'pause';
    if(round<3){ later(function(){ byId('msg').textContent = '次へ…'; later(arm, 500); }, 900); }
    else{
      state = 'end'; keyHandler = null;
      var avg = Math.round(times.reduce(function(a,b){return a+b;},0)/3);
      result(m, clamp((FOUL-avg)/4.2), '3本の平均 ' + avg + ' ミリ秒（1ミリ秒＝1000分の1秒）',
        '<div class="best">この端末のいちばん速い記録：' + (S.iaiBest!=null ? S.iaiBest + 'ms' : '−') + '</div>');
    }
  }
  tap(st, press);
  keyHandler = press;
}

/* ---------- 3. 光る順番 ---------- */
function gMemo(){
  var m = mission('memo');
  var h = head(m) + '<div class="stage" id="st"><div class="memo-info"><span id="lv">レベル 3</span><span id="lf">のこり ●●</span></div><div class="memo-grid" id="gr">';
  for(var i=0;i<9;i++) h += '<button aria-label="パネル' + (i+1) + '" disabled></button>';
  h += '</div><div class="hint" id="hint">画面の「スタート」を押してね</div><button class="btn" id="b" style="margin-top:16px;max-width:240px">スタート</button></div>';
  app.innerHTML = h; bindBack();
  var cells = byId('gr').children, seq = [], len = 3, pos = 0, lives = 2, best = 0, input = false;
  var tones = [262,294,330,349,392,440,494,523,587];
  function enable(on){ for(var i=0;i<9;i++) cells[i].disabled = !on; input = on; }
  function flash(i, cls, ms){ cells[i].classList.add(cls); later(function(){ cells[i].classList.remove(cls); }, ms); }
  function play(newSeq){
    enable(false);
    if(newSeq){ seq = []; for(var k=0;k<len;k++){ var r; do{ r = Math.floor(Math.random()*9); }while(k>0 && r===seq[k-1]); seq.push(r); } }
    byId('lv').textContent = 'レベル ' + len; byId('hint').textContent = 'よく見て…';
    var gap = Math.max(380, 620 - len*25);
    seq.forEach(function(c, k){ later(function(){ flash(c,'lit',gap*0.7); beep(tones[c],.18,'sine',.12); }, 900 + k*gap); });
    later(function(){ pos = 0; enable(true); byId('hint').textContent = '同じ順番でタップ！'; }, 900 + seq.length*gap);
  }
  Array.prototype.forEach.call(cells, function(c, i){
    tap(c, function(){
      if(!input) return;
      if(i===seq[pos]){
        flash(i,'hit',180); beep(tones[i],.12,'sine',.12); pos++;
        if(pos===seq.length){ best = len; len++; enable(false); byId('hint').textContent = 'せいかい！ 次は ' + len + ' 個'; later(function(){ play(true); }, 1500); }
      }else{
        flash(i,'miss',400); beep(150,.25,'square',.1); lives--; enable(false);
        byId('lf').textContent = 'のこり ' + (lives>0 ? '●' : '−');
        if(lives>0){
          byId('hint').textContent = 'おしい！ のこり1回。準備ができたら押してね';
          var rb = byId('b'); rb.textContent = 'もう一度見る'; rb.style.display = '';
          rb.onclick = function(){ rb.style.display = 'none'; keyHandler = null; play(false); };
          keyHandler = function(){ rb.onclick(); };
        }
        else end();
      }
    });
  });
  function end(){
    byId('hint').textContent = 'おしまい';
    result(m, clamp((best-2)*17), '覚えられた長さ：' + (best||'−') + ' 個');
  }
  byId('b').onclick = function(){ byId('b').style.display='none'; play(true); };
}

/* ---------- 4. バグさがし ---------- */
function gBug(){
  var m = mission('bug');
  var PAIRS = [['if','lf'],['0','O'],['let','1et'],['{}','{)'],[';',':'],['for','fon'],['==','=-'],['ok','0k'],['B','8'],['[]','[|'],['run','rnu'],['++','+t']];
  var LIMIT = 25;
  app.innerHTML = head(m) +
    '<div class="stage" id="st" style="justify-content:flex-start"><div class="bug-info"><span id="fd">見つけた数 0</span><span id="tm">25.0秒</span></div>' +
    '<div class="timebar"><i id="tb" style="width:100%"></i></div><div class="bug-grid" id="gr"></div>' +
    '<button class="btn" id="b" style="margin-top:20px;max-width:240px">スタート</button></div>';
  bindBack();
  var found = 0, endAt = 0, playing = false, used = [];
  function build(){
    var n = found < 2 ? 4 : found < 5 ? 5 : 6;
    var p; do{ p = PAIRS[Math.floor(Math.random()*PAIRS.length)]; }while(used.length && p===used[used.length-1]);
    used.push(p);
    var odd = Math.floor(Math.random()*n*n), gr = byId('gr');
    gr.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
    var h = '';
    for(var i=0;i<n*n;i++) h += '<button data-o="' + (i===odd?1:0) + '">' + esc(i===odd?p[1]:p[0]) + '</button>';
    gr.innerHTML = h;
    Array.prototype.forEach.call(gr.children, function(b){
      tap(b, function(){
        if(!playing) return;
        if(b.getAttribute('data-o')==='1'){
          b.classList.add('found'); found++; byId('fd').textContent = '見つけた数 ' + found; beep(990,.08);
          playing = false; later(function(){ playing = true; build(); }, 250);
        }else{
          b.classList.add('wrong'); endAt -= 2000; beep(150,.15,'square',.1);
          byId('st').classList.remove('shake'); void byId('st').offsetWidth; byId('st').classList.add('shake');
          later(function(){ b.classList.remove('wrong'); }, 300);
        }
      });
    });
  }
  function loop(){
    var left = Math.max(0, endAt - performance.now());
    byId('tm').textContent = (left/1000).toFixed(1) + '秒';
    byId('tb').style.width = (left/(LIMIT*10)) + '%';
    if(left<=0){ finish(); return; }
    rafId = requestAnimationFrame(loop);
  }
  function finish(){
    playing = false; clearAll();
    Array.prototype.forEach.call(byId('gr').children, function(b){ if(b.getAttribute('data-o')==='1') b.classList.add('found'); b.disabled = true; });
    result(m, clamp(found*11), '25秒で見つけたバグ：' + found + ' 個');
  }
  byId('b').onclick = function(){ byId('b').style.display='none'; playing = true; endAt = performance.now()+LIMIT*1000; build(); loop(); };
}

/* ---------- 5. 仕分けライン ---------- */
var COLORS = [{n:'赤', hex:'#E8453C'}, {n:'青', hex:'#3B7DD8'}, {n:'黄', hex:'#FFC93C'}];
var SHAPES = ['丸', '三角', '四角'];
var RULES = [
  {text:'赤い物は 右へ', q:'赤い？', f:function(o){ return o.c==='赤'; }, sec:2.6},
  {text:'丸い物は 右へ', q:'丸い？', f:function(o){ return o.s==='丸'; }, sec:2.4},
  {text:'赤くて丸い物 だけ 右へ', q:'赤くて丸い？', f:function(o){ return o.c==='赤' && o.s==='丸'; }, sec:2.3},
  {text:'赤い物 か 丸い物 は 右へ', q:'赤い？ それとも 丸い？', f:function(o){ return o.c==='赤' || o.s==='丸'; }, sec:2.1}
];
var PER = 6;
function shapeSVG(o){
  var c = COLORS.filter(function(x){ return x.n===o.c; })[0].hex, st = 'stroke="#1B2A4A" stroke-width="5"';
  var body = o.s==='丸' ? '<circle cx="50" cy="50" r="40" fill="' + c + '" ' + st + '/>' :
             o.s==='三角' ? '<polygon points="50,8 93,88 7,88" fill="' + c + '" ' + st + ' stroke-linejoin="round"/>' :
             '<rect x="12" y="12" width="76" height="76" rx="6" fill="' + c + '" ' + st + '/>';
  return '<svg viewBox="0 0 100 100" aria-label="' + o.c + 'い' + o.s + '">' + body + '</svg>';
}
function gSort(){
  var m = mission('sort');
  app.innerHTML = head(m) +
    '<div class="stage sort-stage" id="st">' +
      '<div class="sort-rule" id="rl"><span class="lv" id="lv">ルール 1 / 4</span><span class="dia" id="dq"></span><span class="yn"><b>はい → 右</b>　いいえ → 左</span></div>' +
      '<div class="belt" id="bt"><div class="item" id="it"></div><div class="floor"></div><div class="sort-msg" id="sm">スタートを押してね</div></div>' +
      '<div class="bins"><button id="bl" disabled>← 左</button><button id="br" disabled>右 →</button></div>' +
      '<div class="sort-info"><span id="ok">正解 0</span><span id="cnt">0 / 24</span></div>' +
      '<button class="btn" id="b" style="margin-top:14px;max-width:240px">スタート</button>' +
    '</div>';
  bindBack();
  var lvl = 0, n = 0, correct = 0, pts = 0, cur = null, t0 = 0, lim = 0, live = false;
  var it = byId('it');
  function pick(rule){
    var want = Math.random() < .5, o;
    do{ o = {c:COLORS[Math.floor(Math.random()*3)].n, s:SHAPES[Math.floor(Math.random()*3)]}; }while(rule.f(o) !== want);
    return o;
  }
  function showRule(){
    var r = RULES[lvl];
    byId('lv').textContent = 'ルール ' + (lvl+1) + ' / 4';
    byId('dq').textContent = 'もしも ' + r.q;
    byId('rl').classList.remove('flash'); void byId('rl').offsetWidth; byId('rl').classList.add('flash');
  }
  function next(){
    if(n >= RULES.length*PER){ finish(); return; }
    var nl = Math.floor(n / PER);
    if(nl !== lvl || n === 0){
      lvl = nl; showRule();
      if(n > 0){
        live = false; it.innerHTML = ''; byId('sm').textContent = 'ルールが変わった！'; beep(740,.08); later(function(){ beep(988,.1); }, 110);
        later(function(){ byId('sm').textContent = ''; spawn(); }, 1300);
        return;
      }
    }
    spawn();
  }
  function spawn(){
    var r = RULES[lvl];
    cur = pick(r); lim = r.sec*1000; t0 = performance.now(); live = true;
    it.className = 'item'; it.style.transform = ''; it.innerHTML = shapeSVG(cur); it.style.top = '0px';
    loop();
  }
  function loop(){
    if(!live) return;
    var p = (performance.now()-t0)/lim, h = byId('bt').clientHeight - it.offsetHeight - 8;
    it.style.top = Math.min(1,p)*h + 'px';
    if(p >= 1){ judge(null); return; }
    rafId = requestAnimationFrame(loop);
  }
  function judge(side){
    if(!live) return;
    live = false; cancelAnimationFrame(rafId);
    var right = RULES[lvl].f(cur), ok = side !== null && ((side==='R') === right);
    var left = Math.max(0, 1 - (performance.now()-t0)/lim);
    n++;
    if(ok){ correct++; pts += 3 + 1.17*left; beep(880,.06,'triangle'); }
    else{ beep(150,.18,'square',.1); byId('st').classList.remove('shake'); void byId('st').offsetWidth; byId('st').classList.add('shake'); }
    it.classList.add(side===null ? 'drop' : (side==='L' ? 'go-l' : 'go-r'));
    it.classList.add(ok ? 'good' : 'bad');
    byId('sm').textContent = side===null ? '時間切れ！ 正しくは ' + (right ? '右' : '左') : (ok ? '' : 'ざんねん！ 正しくは ' + (right ? '右' : '左'));
    byId('ok').textContent = '正解 ' + correct; byId('cnt').textContent = n + ' / 24';
    later(function(){ if(byId('sm')) { if(ok) byId('sm').textContent = ''; next(); } }, ok ? 260 : 800);
  }
  function press(side){ if(live) judge(side); }
  tap(byId('bl'), function(){ press('L'); });
  tap(byId('br'), function(){ press('R'); });
  function finish(){
    live = false; arrowHandler = null; byId('bl').disabled = byId('br').disabled = true;
    it.innerHTML = ''; byId('sm').textContent = 'おしまい';
    result(m, clamp(pts), '24個のうち 正解 ' + correct + ' 個',
      '<p style="margin:8px 0 0;font-size:15px">「もしも〜なら右、ちがえば左」のように、条件で道を分けることを「条件分岐」と言います。どんなプログラムにも出てくる、いちばん大事な考え方です。</p>');
  }
  byId('b').onclick = function(){
    byId('b').style.display = 'none'; byId('bl').disabled = byId('br').disabled = false; byId('sm').textContent = '';
    arrowHandler = press; next();
  };
  showRule();
}

/* ---------- 認定証 ---------- */
function radarSVG(size){
  var cx = size/2, cy = size/2 + 8, R = size*0.36, n = M.length, h = '';
  function pt(i, r){ var a = -Math.PI/2 + i*2*Math.PI/n; return [cx + r*Math.cos(a), cy + r*Math.sin(a)]; }
  [0.25,0.5,0.75,1].forEach(function(f){
    h += '<polygon points="' + M.map(function(_,i){ return pt(i,R*f).join(','); }).join(' ') + '" fill="none" stroke="#C4D7EC" stroke-width="1.5"/>';
  });
  M.forEach(function(_,i){ var p = pt(i,R); h += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#C4D7EC" stroke-width="1.5"/>'; });
  h += '<polygon points="' + M.map(function(m,i){ return pt(i, R*Math.max(.04,(S.scores[m.id]||0)/100)).join(','); }).join(' ') + '" fill="rgba(255,201,60,.55)" stroke="#1B2A4A" stroke-width="3" stroke-linejoin="round"/>';
  M.forEach(function(m,i){
    var p = pt(i, R+26), anchor = Math.abs(p[0]-cx)<5 ? 'middle' : (p[0]>cx ? 'start' : 'end');
    if(anchor!=='middle') p[0] += (p[0]>cx ? -14 : 14);
    h += '<text x="' + p[0] + '" y="' + (p[1]-4) + '" text-anchor="' + anchor + '" font-size="17" font-weight="700" fill="' + m.hex + '">' + m.skill + '</text>';
    h += '<text x="' + p[0] + '" y="' + (p[1]+15) + '" text-anchor="' + anchor + '" font-size="17" fill="#1B2A4A">' + (S.scores[m.id]||0) + '</text>';
  });
  return '<svg class="radar" viewBox="-34 -6 ' + (size+68) + ' ' + (size+24) + '" role="img" aria-label="5つの力のレーダーチャート">' + h + '</svg>';
}
function topMission(){
  var best = M[0];
  M.forEach(function(m){ if((S.scores[m.id]||0) > (S.scores[best.id]||0)) best = m; });
  return best;
}
function today(){ var d = new Date(); return d.getFullYear() + '年' + (d.getMonth()+1) + '月' + d.getDate() + '日'; }

function showCert(){
  clearAll();
  hitOncePerDay('cert');
  var t = topMission(), total = M.reduce(function(a,m){ return a + (S.scores[m.id]||0); }, 0);
  app.innerHTML =
    '<button class="back" id="bk">← ミッション一覧</button>' +
    '<div class="cert" id="cert">' +
      '<div class="cert-kicker">5つのミッション 全クリア</div>' +
      '<h2>ITしごと力 認定証</h2>' +
      '<div class="cert-name">' + (S.name ? esc(S.name) : 'あなた') + ' さん</div>' +
      radarSVG(340) +
      '<div class="total">5つの合計 ' + total + ' 点 ／ 500点</div>' +
      '<div class="top" style="margin-top:8px">いちばんの力<b style="color:' + t.hex + '">' + t.skill + '</b></div>' +
      '<div class="job">この力がいきる仕事<br><b>' + t.job + '</b><br>' + t.jobText + '</div>' +
      '<div class="issuer">' + today() + '<br>' + ISSUER + '</div>' +
    '</div>' +
    '<div class="stack" style="margin-top:18px">' +
      '<button class="btn" id="dl">認定証を画像で保存</button>' +
      '<p class="hint" style="text-align:center;margin:0">うまく保存できないときは、画面のスクリーンショットでもOK</p>' +
    '</div>' +
    '<div class="message"><h3>AIがあれば、ITの人はいらない？</h3>' +
      '<p>AIはプログラムを速く書けます。でも「何を作るか決める」「それが正しいか確かめる」「まちがっていたら直して責任をもつ」のは人です。</p>' +
      '<p style="margin:0">今日の5つの力は、AIを使いこなす側の人に欠かせない力です。</p></div>' +
    '<div class="dept"><h3>この5つの力を、仕事にできる力へ</h3>' +
      '<div class="dept-row"><b>情報システム学科</b><span>プログラム・ネットワーク・セキュリティ。世の中を動かすシステムを作る</span></div>' +
      '<div class="dept-row"><b>スペーステックエンジニア学科</b><span>2028年4月 新設。人工衛星や宇宙データをITで動かす</span></div>' +
      '<a class="btn site" href="' + SITE + '" target="_blank" rel="noopener">中央情報大学校のサイトを見る</a></div>' +
    '<div class="stack" style="margin-top:18px"><button class="btn sub" id="retry">点数を上げにいく</button><button class="back" id="reset" style="display:block;margin:10px auto 0">記録をすべて消して最初から</button></div>' +
    '<p class="foot">' + SCHOOL + '</p>';
  bindBack();
  byId('retry').onclick = showMap;
  byId('reset').onclick = function(){ if(confirm('この端末の記録をすべて消しますか？')){ S = {name:'', scores:{}, iaiBest:S.iaiBest}; save(); showTitle(); } };
  byId('dl').onclick = function(){ saveCertImage(t, total); };
  beep(784,.1,'triangle',.12); later(function(){ beep(1047,.2,'triangle',.12); }, 130);
}

function saveCertImage(t, total){
  var W = 1080, H = 1500, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  var F = '"BIZ UDPGothic","Meiryo",sans-serif', D = '"Dela Gothic One","BIZ UDPGothic",sans-serif';
  function draw(){
    x.fillStyle = '#fff'; x.fillRect(0,0,W,H);
    for(var g=0; g<=W; g+=24){ x.strokeStyle = g%120===0 ? '#C4D7EC' : '#E6EEF7'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(g,0); x.lineTo(g,H); x.stroke(); }
    for(var g2=0; g2<=H; g2+=24){ x.strokeStyle = g2%120===0 ? '#C4D7EC' : '#E6EEF7'; x.beginPath(); x.moveTo(0,g2); x.lineTo(W,g2); x.stroke(); }
    x.strokeStyle = '#1B2A4A'; x.lineWidth = 10; x.strokeRect(40,40,W-80,H-80);
    x.textAlign = 'center'; x.fillStyle = '#4A5A7A'; x.font = '34px ' + F; x.fillText('5つのミッション 全クリア', W/2, 150);
    x.fillStyle = '#1B2A4A'; x.font = '84px ' + D; x.fillText('ITしごと力 認定証', W/2, 260);
    x.font = 'bold 60px ' + F; var nm = (S.name || 'あなた') + ' さん'; x.fillText(nm, W/2, 380);
    var nw = x.measureText(nm).width; x.lineWidth = 6; x.beginPath(); x.moveTo(W/2-nw/2-30, 405); x.lineTo(W/2+nw/2+30, 405); x.stroke();
    // radar
    var cx = W/2, cy = 765, R = 210, n = M.length;
    function pt(i,r){ var a = -Math.PI/2 + i*2*Math.PI/n; return [cx + r*Math.cos(a), cy + r*Math.sin(a)]; }
    x.strokeStyle = '#C4D7EC'; x.lineWidth = 3;
    [0.25,0.5,0.75,1].forEach(function(f){ x.beginPath(); M.forEach(function(_,i){ var p = pt(i,R*f); i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]); }); x.closePath(); x.stroke(); });
    M.forEach(function(_,i){ var p = pt(i,R); x.beginPath(); x.moveTo(cx,cy); x.lineTo(p[0],p[1]); x.stroke(); });
    x.beginPath(); M.forEach(function(m,i){ var p = pt(i, R*Math.max(.04,(S.scores[m.id]||0)/100)); i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]); }); x.closePath();
    x.fillStyle = 'rgba(255,201,60,.6)'; x.fill(); x.strokeStyle = '#1B2A4A'; x.lineWidth = 6; x.lineJoin = 'round'; x.stroke();
    M.forEach(function(m,i){
      var p = pt(i, R+70); x.textAlign = 'center';
      x.fillStyle = m.hex; x.font = 'bold 38px ' + F; x.fillText(m.skill, p[0], p[1]);
      x.fillStyle = '#1B2A4A'; x.font = '36px ' + F; x.fillText(String(S.scores[m.id]||0), p[0], p[1]+42);
    });
    x.textAlign = 'center'; x.fillStyle = '#1B2A4A'; x.font = '34px ' + F; x.fillText('5つの合計 ' + total + ' 点 ／ 500点', W/2, 1100);
    x.font = '34px ' + F; x.fillText('いちばんの力', W/2, 1160);
    x.fillStyle = t.hex; x.font = '70px ' + D; x.fillText(t.skill, W/2, 1235);
    x.fillStyle = '#FFF6DA'; x.fillRect(110,1265,W-220,100); x.strokeStyle = '#1B2A4A'; x.lineWidth = 4; x.strokeRect(110,1265,W-220,100);
    x.fillStyle = '#1B2A4A'; x.font = 'bold 36px ' + F; x.fillText('この力がいきる仕事：' + t.job, W/2, 1330);
    x.fillStyle = '#4A5A7A'; x.font = '30px ' + F; x.fillText(today() + '　' + ISSUER, W/2, 1420);
    c.toBlob(function(b){
      var url = URL.createObjectURL(b), a = document.createElement('a');
      a.href = url; a.download = 'ITしごと力認定証.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
    }, 'image/png');
  }
  if(document.fonts && document.fonts.load){
    Promise.all([document.fonts.load('84px "Dela Gothic One"'), document.fonts.load('bold 40px "BIZ UDPGothic"')]).then(draw, draw);
  }else draw();
}

/* ---------- start ---------- */
hitOncePerDay('open');
if(S.scores && Object.keys(S.scores).length) showMap(); else showTitle();
})();
