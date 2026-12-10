// FLUID GROOVE / K: DEVICE
// 한 화면 위젯 대시보드: 세션마다 작은 악기 위젯, 펼치면 상자가 화면 가득(FLIP) 커지는 집중 보기,
// FINAL MIX는 눈금 다이얼 위를 다섯 트랙 점이 지나가고 시간은 굴러가는 숫자
(() => {
  const D = window.FG_DATA, S = D.sessions;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = KIT.h;
  const nbh = s => s.replace(/ /g, '&nbsp;');
  const reduced = () => KIT.reduced();
  const mobile = matchMedia('(max-width: 767px)');
  const TOTAL0 = 244.5;
  const STEM_DUR = { drum: 237.9, guitar: 219.6, bass: 237.9, keyboard: 244.5, vocal: 237.9 };
  const ICON_OPEN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5l7-7M5.75 4.5h5.75v5.75"/></svg>';
  const quiet = p => p && p.catch && p.catch(() => {});
  // 시안 끼우기 자리: fav.js(MY FAV 버튼 시안)·goo.js(쫀득한 시안)가 채움, 주소 ?fav=·?goo=
  const KX = window.KX = window.KX || {};
  const hook = (n, ...a) => { try { KX[n] && KX[n](...a); } catch (e) { console.error(e); } };

  // ------------------------------------------------------------ 누르면 보이는 반응 (같은 소리의 모든 자리에)
  const reg = new Map();
  const addReg = (k, el) => { if (!reg.has(k)) reg.set(k, new Set()); reg.get(k).add(el); };
  const flash = k => (reg.get(k) || []).forEach(el => el._hit());

  let active = 'final';
  const setActive = id => {
    if (active === id) return;
    active = id;
    $$('.w[data-w]').forEach(w => w.classList.toggle('k-on', w.dataset.w === id));
  };

  const playPad = (s, p) => { if (!p) return; quiet(FG.hit(p.src, { id: p.id })); flash(s.id + ':' + p.id); setActive(s.id); };
  const playKey = k => { if (!k) return; quiet(FG.hit(k.src, { rate: k.rate, id: k.id })); flash('keyboard:' + k.id); setActive('keyboard'); };

  const preloaded = new Set();
  const preload = s => {
    if (preloaded.has(s.id)) return;
    preloaded.add(s.id);
    FG.preload([...new Set(KIT.keysFor(s, D).map(x => x.src))]);
  };

  // ------------------------------------------------------------ 드럼: x/y/r 배치의 원 패드
  function drum(s, root, big) {
    const st = h('div', 'drum');
    s.pads.forEach(p => {
      const pedal = p.shape === 'pedal';
      const b = h('button', 'pad' + (pedal ? ' pedal' : '') + (/crash|ride|hihat/.test(p.id) ? ' cym' : ''));
      b.type = 'button';
      b.style.cssText = `--x:${p.x};--y:${p.y};--r:${p.r}`;
      b.setAttribute('aria-label', `${p.label} (${p.key.toUpperCase()})`);
      b.innerHTML = (big ? `<span class="pad-l">${p.label}</span>` : '') + `<kbd>${p.key.toUpperCase()}</kbd>`;
      b._hit = () => {
        b.classList.add('hit');
        clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('hit'), 110);
        if (reduced()) return;
        const r = h('span', 'ring' + (pedal ? ' sq' : ''));
        r.style.cssText = `left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px`;
        r.addEventListener('animationend', () => r.remove());
        st.appendChild(r);
      };
      addReg(s.id + ':' + p.id, b);
      KIT.press(b, () => playPad(s, p));
      st.appendChild(b);
    });
    root.appendChild(st);
  }

  // ------------------------------------------------------------ 기타·베이스: 굵기가 다른 줄, 긁기
  function strings(s, root, big) {
    const wrap = h('div', 'strs ' + s.id);
    const vib = new Set();
    s.pads.forEach(p => {
      const b = h('button', 'str');
      b.type = 'button'; b.dataset.id = p.id;
      b.style.setProperty('--w', p.w);
      b.setAttribute('aria-label', `${p.label} string (${p.key})`);
      b.innerHTML = '<svg class="str-svg" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50H1000"/></svg>';
      b._path = b.querySelector('path');
      b._hit = () => {
        b.classList.add('hit');
        clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('hit'), 240);
        if (reduced()) return;
        b._v = { t0: performance.now() / 1000, a: big ? 30 : 36 };
        vib.add(b);
      };
      b.addEventListener('click', e => { if (e.detail === 0) playPad(s, p); });
      addReg(s.id + ':' + p.id, b);
      wrap.appendChild(b);
    });
    wrap.addEventListener('pointerdown', e => e.preventDefault());
    FG.strum(wrap, '.str', el => playPad(s, s.pads.find(x => x.id === el.dataset.id)), { anywhere: true });
    KIT.stage(wrap, (dt, t) => {
      vib.forEach(b => {
        const e = t - b._v.t0, A = b._v.a * Math.exp(-e * 3.4);
        if (A < .35 || e < -1) { b._path.setAttribute('d', 'M0 50H1000'); vib.delete(b); return; }
        const y = 50 + A * Math.sin(e * Math.PI * 2 * 9.5);
        b._path.setAttribute('d', `M0 50Q500 ${y.toFixed(2)} 1000 50`);
      });
    });
    root.appendChild(wrap);
  }

  // ------------------------------------------------------------ 건반: 두 옥타브 (작은 화면은 한 옥타브씩)
  function keyboard(root, big) {
    const wrap = h('div', 'keys');
    let sw = null;
    const setOct = i => {
      wrap.classList.toggle('o4', i === 1);
      sw && [...sw.children].forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    };
    if (big) {
      sw = h('div', 'oswitch');
      sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Octave');
      ['C3', 'C4'].forEach((l, i) => {
        const b = h('button', '', l);
        b.type = 'button'; b.setAttribute('aria-pressed', String(!i));
        KIT.press(b, () => setOct(i));
        sw.appendChild(b);
      });
      wrap.appendChild(sw);
    }
    const kb = h('div', 'kb');
    [3, 4].forEach(o => {
      const oc = h('div', 'oct');
      let wi = 0;
      D.keys.filter(k => k.id.endsWith(String(o))).forEach(k => {
        const b = h('button', 'key ' + (k.black ? 'blk' : 'wht'));
        b.type = 'button'; b.dataset.id = k.id;
        b.setAttribute('aria-label', `${k.id} (${k.key.toUpperCase()})`);

        if (k.black) b.style.setProperty('--p', wi); else wi++;
        b._hit = () => {
          b.classList.add('down');
          clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('down'), 150);
          if (big && mobile.matches && wrap.classList.contains('o4') !== (o === 4)) setOct(o === 4 ? 1 : 0);
        };
        b.addEventListener('click', e => { if (e.detail === 0) playKey(k); });
        addReg('keyboard:' + k.id, b);
        oc.appendChild(b);
      });
      kb.appendChild(oc);
    });
    wrap.appendChild(kb);
    kb.addEventListener('pointerdown', e => e.preventDefault());
    FG.strum(kb, '.key', el => playKey(D.keys.find(k => k.id === el.dataset.id)));
    root.appendChild(wrap);
  }

  const instrument = (s, root, big) =>
    s.kind === 'pads' ? drum(s, root, big) : s.kind === 'strings' ? strings(s, root, big) : keyboard(root, big);

  // ------------------------------------------------------------ MY FAV
  const favReg = [];
  function favs(s, root, big) {
    s.favs.forEach((f, i) => {
      const b = h('button', big ? 'tile' : 'fav');
      b.type = 'button'; b.dataset.src = f.src;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${s.favTitle} ${f.label}`);
      b.innerHTML = '<span class="fav-p"></span>' + (big ? '<span class="ic" aria-hidden="true"></span>' : '') + `<span class="fav-t">${f.label}</span>`;
      KIT.press(b, () => {
        if (!b.classList.contains('on')) favReg.forEach(x => x.dataset.src === f.src && x.classList.add('wait'));
        FG.phrase(f.src, { id: s.id + i }).catch(() => favReg.forEach(x => x.classList.remove('wait')));
        setActive(s.id);
      });
      favReg.push(b);
      root.appendChild(b);
      hook('fav', b, f, s, i, big);
    });
    hook('favs', root, s, big);
  }
  FG.on('phrase', e => favReg.forEach(b => {
    if (b.dataset.src !== e.src) return;
    b.classList.remove('wait');
    b.classList.toggle('on', e.on);
    b.setAttribute('aria-pressed', String(e.on));
    if (e.on) {
      b.style.setProperty('--dur', (e.duration || 2).toFixed(2) + 's');
      const p = b.querySelector('.fav-p'); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
    }
  }));

  // ------------------------------------------------------------ 위젯 만들기
  const bento = $('#bento');
  $('#in-key').innerHTML = nbh(D.intro.key);
  $('#in-h').innerHTML = D.intro.title;
  $('#in-b').innerHTML = D.intro.body;

  $('#cred').textContent = '© 2025 HAEEUN KO';

  const sessionWs = S.map((s, i) => {
    const w = h('section', `w w-s w-${s.id}`);
    w.style.setProperty('--i', 4 + i);
    w.dataset.w = s.id;
    w.setAttribute('aria-labelledby', 'wt-' + s.id);
    w.innerHTML =
      `<div class="ws-head">
        <img class="ws-card" src="k/img/${s.id}-thumb.jpg" alt="" width="34" height="40">
        <div class="ws-name"><span class="ws-no">${s.no}</span><span class="ws-tt"><h2 class="ws-title" id="wt-${s.id}">${nbh(s.name)}</h2><span class="eq" aria-hidden="true"><i></i><i></i><i></i></span></span></div>
        <a class="ws-open" href="#${s.id}" aria-label="Open ${s.name}">${ICON_OPEN}</a>
      </div>
      <div class="ws-inst"></div>
      <div class="ws-fav"><p class="lbl">${s.favTitle}</p><div class="pills"></div></div>`;
    instrument(s, $('.ws-inst', w), false);
    favs(s, $('.pills', w), false);
    w.addEventListener('pointerenter', () => preload(s));
    w.addEventListener('focusin', () => preload(s));
    bento.appendChild(w);
    return w;
  });
  $('#mix').classList.add('k-on');
  bento.addEventListener('pointerdown', e => { const w = e.target.closest('.w[data-w]'); if (w) setActive(w.dataset.w); }, true);
  bento.addEventListener('focusin', e => { const w = e.target.closest('.w[data-w]'); if (w) setActive(w.dataset.w); });

  // ------------------------------------------------------------ FINAL MIX
  const mixW = $('#mix');
  const playBtn = $('#play');
  const ringC = $('.play-ring circle', playBtn);
  const m = KIT.mixer(D, p => { ringC.style.strokeDashoffset = (166.5 * (1 - p)).toFixed(1); });
  let pending = false;
  async function mixPress() {
    if (pending) return;
    if (!m.ready) { pending = true; playBtn.classList.add('loading'); ringC.style.strokeDashoffset = 160; }
    try { await m.press(); } catch (e) { /* 소리 파일을 못 받으면 그대로 둠 */ }
    pending = false;
    playBtn.classList.remove('loading');
  }
  KIT.press(playBtn, mixPress);

  // 다이얼 (p69): 위쪽 반원 눈금 = 0:00 → 4:04, 다섯 트랙은 각자 길이만큼 자기 궤도를 지나감
  const VW = 640, VH = 336, CX = 320, CY = 316, R = 290;
  const box = $('.dial-box');
  const svg = KIT.svg('svg', { class: 'dial-svg', viewBox: `0 0 ${VW} ${VH}`, 'aria-hidden': 'true' });
  box.prepend(svg);
  const pt = (p, r) => { const a = Math.PI * (1 - p); return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; };
  const f1 = n => n.toFixed(1);
  const ticks = [], tlabels = [];
  const gT = KIT.svg('g', {}, svg);
  for (let sec = 0; sec <= 244; sec += 4) {
    const p = sec / TOTAL0, mj = sec % 60 === 0;
    const [x1, y1] = pt(p, R - (mj ? 20 : 11)), [x2, y2] = pt(p, R);
    ticks.push({ sec, el: KIT.svg('line', { x1: f1(x1), y1: f1(y1), x2: f1(x2), y2: f1(y2), class: 'tk' + (mj ? ' mj' : '') }, gT) });
    if (mj) {
      const [tx, ty] = pt(p, R + 17);
      const t = KIT.svg('text', { x: f1(tx), y: f1(ty), class: 'tl', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      t.textContent = String(sec / 60);
      tlabels.push(t);
    }
  }
  const ph = KIT.svg('line', { class: 'ph' }, svg);
  const lanes = D.stems.map(st => {
    const g = KIT.svg('g', { class: 'lane' }, svg);
    return { id: st.id, g, trail: KIT.svg('path', { class: 'trail' }, g), dot: KIT.svg('circle', { class: 'dot' }, g), lv: new KIT.Spring(0, 320, 24) };
  });
  let sc = 1, gap = 20;
  const laneR = i => R - 40 - i * gap;
  const stemDur = id => { const s = m.stems.find(x => x.id === id); return (s && s.buf && s.buf.duration) || STEM_DUR[id]; };
  let lastOn = -1;
  function draw(t) {
    const total = m.duration || TOTAL0;
    const p = Math.min(1, t / total);
    let on = 0; while (on < ticks.length && ticks[on].sec <= t) on++;
    if (on !== lastOn) { ticks.forEach((k, i) => k.el.classList.toggle('on', i < on && t > 0.05)); lastOn = on; }
    const [a1, b1] = pt(p, R - 30), [a2, b2] = pt(p, R + 6);
    ph.setAttribute('x1', f1(a1)); ph.setAttribute('y1', f1(b1)); ph.setAttribute('x2', f1(a2)); ph.setAttribute('y2', f1(b2));
    lanes.forEach((L, i) => {
      const q = Math.min(1, t / stemDur(L.id)), r = laneR(i);
      const [x, y] = pt(q, r), [x0, y0] = pt(0, r);
      L.trail.setAttribute('d', q > 0.002 ? `M${f1(x0)} ${f1(y0)}A${r} ${r} 0 0 1 ${f1(x)} ${f1(y)}` : '');
      L.dot.setAttribute('cx', f1(x)); L.dot.setAttribute('cy', f1(y));
      L.dot.setAttribute('r', f1(Math.min(gap * sc * .42, 4.2 + Math.min(1, Math.sqrt(Math.max(0, L.lv.v)) * 1.3) * 5) / sc));
    });
  }
  function layoutDial() {
    const w = box.getBoundingClientRect().width || VW;
    sc = w / VW;
    gap = Math.max(20, 13 / sc);
    const fs = 11.5 / sc;
    tlabels.forEach(t => t.setAttribute('font-size', f1(fs)));
    ph.style.strokeWidth = f1(2.6 / sc);
    ticks.forEach(k => k.el.style.strokeWidth = f1((k.el.classList.contains('mj') ? 2.4 : 1.8) / Math.max(sc, .62)));
    lanes.forEach(L => { L.trail.style.strokeWidth = f1(2 / sc); L.dot.style.strokeWidth = f1(1.6 / sc); });
    draw(m.time());
  }
  new ResizeObserver(layoutDial).observe(box);

  // 굴러가는 숫자 (p60)
  function makeRoll(el) {
    const cols = [];
    const snap = c => { c.strip.style.transition = 'none'; c.strip.style.transform = `translateY(${-c.pos}em)`; void c.strip.offsetHeight; c.strip.style.transition = ''; };
    [10, 10, 0, 6, 10].forEach(b => {
      if (!b) { el.appendChild(h('span', 'rc', ':')); return; }
      const win = h('span', 'rd'), strip = h('span', 'rs');
      for (let r = 0; r < 2; r++) for (let i = 0; i < b; i++) strip.appendChild(h('span', '', String(i)));
      win.appendChild(strip); el.appendChild(win);
      const c = { b, strip, pos: 0 };
      strip.addEventListener('transitionend', () => { if (c.pos >= c.b) { c.pos -= c.b; snap(c); } });
      cols.push(c);
    });
    return str => {
      const ds = str.replace(':', '').split('').map(Number);
      cols.forEach((c, i) => {
        const v = ds[i];
        if (v === c.pos % c.b) return;
        if (c.pos >= c.b) { c.pos -= c.b; snap(c); }
        c.pos = v >= c.pos ? v : v + c.b;
        c.strip.style.transform = `translateY(${-c.pos}em)`;
        if (reduced()) { c.pos = v; snap(c); }
      });
    };
  }
  const roll = makeRoll($('#roll'));
  const timeSr = $('#time-sr');

  // 트랙 켜고 끄기 (초록 = 켜짐)
  const stemBtns = D.stems.map((st, i) => {
    const b = h('button', 'stem');
    b.type = 'button'; b.dataset.id = st.id;
    b.setAttribute('aria-pressed', 'true');
    b.innerHTML = `<i aria-hidden="true"></i>${st.label}`;
    b.setAttribute('aria-label', `${st.label} (${i + 1})`);
    KIT.press(b, () => { m.set(st.id, 'muted'); setActive('final'); });
    const hl = on => lanes[i].g.classList.toggle('hl', on);
    b.addEventListener('pointerenter', () => hl(true));
    b.addEventListener('pointerleave', () => hl(false));
    b.addEventListener('focus', () => hl(true));
    b.addEventListener('blur', () => hl(false));
    $('#stems').appendChild(b);
    return b;
  });

  // 어디서든 보이는 재생 알약 (p35 눈금자 + 분홍 재생선)
  const live = $('#live'), liveI = $('.live-r i', live), liveT = $('.live-t', live);
  const lsvg = $('.live-r svg', live);
  for (let i = 0; i <= 24; i++) {
    const x = (i * 4).toFixed(1), mj = i % 6 === 0;
    KIT.svg('line', { x1: x, x2: x, y1: mj ? 2 : 5, y2: mj ? 14 : 11 }, lsvg);
  }
  KIT.press(live, mixPress);

  let lastSec = -1;
  function tickTime() {
    const t = m.time(), sec = t | 0;
    if (sec !== lastSec) {
      lastSec = sec;
      const c = FG.clock(t);
      roll(c); timeSr.textContent = c; liveT.textContent = c;
    }
    liveI.style.left = (Math.min(1, t / (m.duration || TOTAL0)) * 100).toFixed(2) + '%';
  }
  function mixState() {
    mixW.classList.toggle('playing', m.playing);
    playBtn.classList.toggle('on', m.playing);
    playBtn.setAttribute('aria-label', m.playing ? 'Pause' : 'Play');
    m.stems.forEach((s, i) => {
      const on = !s.muted;
      stemBtns[i].setAttribute('aria-pressed', String(on));
      lanes[i].g.classList.toggle('off', !on);
      lanes[i].dot.classList.toggle('off', !on);
    });
    const started = m.playing || m.time() > 0.05;
    live.hidden = !started;
    document.body.classList.toggle('has-live', started);
    live.classList.toggle('on', m.playing);
    live.setAttribute('aria-label', (m.playing ? 'Pause' : 'Play') + ' FINAL MIX');
    $('#tot').textContent = FG.clock(m.duration || TOTAL0);
    tickTime();
    draw(m.time());
  }
  FG.on('mix', mixState);
  FG.on('mixtime', tickTime);
  KIT.stage(mixW, dt => {
    let moving = m.playing;
    lanes.forEach(L => { L.lv.to(m.playing ? m.levelOf(L.id) : 0).step(dt); if (!L.lv.rest) moving = true; });
    if (moving) draw(m.time());
  });

  // 세션 위젯 머리의 작은 막대: 믹스가 돌 때 그 트랙의 크기
  sessionWs.forEach((w, i) => {
    const id = S[i].id, bars = $$('.eq i', w), sp = new KIT.Spring(0, 300, 22);
    KIT.stage(w, (dt, t) => {
      const st = m.stems.find(x => x.id === id);
      const on = m.playing && st && !st.muted;
      if (w.classList.contains('lv') !== !!on) w.classList.toggle('lv', !!on);
      if (!on && sp.rest) return;
      const v = sp.to(on ? m.levelOf(id) : 0).step(dt);
      const e = Math.min(1, Math.sqrt(Math.max(0, v)) * 1.5);
      bars.forEach((b, j) => { b.style.transform = `scaleY(${(0.3 + 0.7 * e * (0.72 + 0.28 * Math.sin(t * 9 + j * 2.1))).toFixed(3)})`; });
    });
  });

  // ------------------------------------------------------------ 집중 보기: 위젯 상자가 화면 가득 커짐 (clip FLIP)
  const sheet = $('#sheet'), sheetBody = $('#sheet-body');
  const scrim = h('div', 'scrim'); scrim.hidden = true; document.body.insertBefore(scrim, sheet);
  // 세션 화면 오른쪽 아래 입력 안내: 드럼은 누르기, 줄·건반은 누르기 + 쓸기(줄은 위아래, 건반은 옆으로)
  const HINT_I = {
    tap: '<path d="M8 8v9l2.4-2.3 1.7 3.6 1.8-.8-1.7-3.5H15.5z"/><path d="M8 2.5v2.2M3.6 4.4l1.5 1.5M2.5 8.5h2.2M12.4 4.4l-1.5 1.5"/>',
    dragV: '<path d="M2.5 7h4.5M13 7h4.5M2.5 13h4.5M13 13h4.5" stroke-width="1"/><path d="M10 2.5v15M7.5 5 10 2.5 12.5 5M7.5 15l2.5 2.5 2.5-2.5"/>',
    dragH: '<path d="M7 2.5v4.5M13 2.5v4.5M7 13v4.5M13 13v4.5" stroke-width="1"/><path d="M2.5 10h15M5 7.5 2.5 10 5 12.5M15 7.5l2.5 2.5-2.5 2.5"/>'
  };
  function hint(kind) {
    const tap = matchMedia('(hover: none)').matches ? 'Tap' : 'Click';
    const list = kind === 'pads' ? [['tap', `${tap} a pad`]]
      : kind === 'strings' ? [['tap', `${tap} a string`], ['dragV', 'Drag across the strings']]
      : [['tap', `${tap} a key`], ['dragH', 'Drag across the keys']];
    return list.map(([i, t]) => `<span><svg viewBox="0 0 20 20" aria-hidden="true">${HINT_I[i]}</svg>${t}</span>`).join('');
  }
  const fxCache = {};
  let openId = null, anim = null;
  function buildFocus(s) {
    const f = h('div', `fx fx-${s.id}`);
    f.innerHTML =
      `<div class="fx-side">
        <div class="fx-art"><img class="fx-card" src="${D.base + s.card}" alt="${s.name}" width="995" height="1166" decoding="async"></div>
        <div class="fx-fav"><p class="lbl">${s.favTitle}</p><div class="tiles"></div></div>
      </div>
      <div class="fx-main">
        <div class="fx-text">
          <h2 class="fx-h" id="fx-h-${s.id}">${nbh(s.name)} : Click to activate</h2>
          <p class="fx-copy"><b>${s.lead}</b> ${s.body} <b>${s.tail}</b></p>
        </div>
        <div class="fx-inst"></div>
        <p class="fx-hint">${hint(s.kind)}</p>
      </div>`;
    instrument(s, $('.fx-inst', f), true);
    favs(s, $('.tiles', f), true);
    // 포스터 썸네일: 마우스는 올리면 커짐(CSS), 터치 화면은 눌러서 커지고 다른 곳을 누르면 작아짐, 자판은 Tab으로
    const card = $('.fx-card', f);
    card.tabIndex = 0;
    card.addEventListener('click', () => { if (matchMedia('(hover: none) and (min-width: 768px)').matches) card.classList.toggle('big'); });
    document.addEventListener('pointerdown', e => { if (e.target !== card) card.classList.remove('big'); });
    hook('focus', f, s);
    return f;
  }
  const cssNum = (el, prop) => parseFloat(getComputedStyle(el).getPropertyValue(prop)) || 0;
  function morph(opening, id, done) {
    if (anim) { anim.forEach(a => a.cancel()); anim = null; }
    if (reduced()) { done && done(); return; }
    const sr = sheet.getBoundingClientRect(), wr = $(`.w-${id}`).getBoundingClientRect();
    const rw = cssNum(document.documentElement, '--rw') || 28;
    const rs = parseFloat(getComputedStyle(sheet).borderTopLeftRadius) || 0;
    const seen = wr.bottom > 40 && wr.top < innerHeight - 40;
    const from = seen
      ? `inset(${f1(wr.top - sr.top)}px ${f1(sr.right - wr.right)}px ${f1(sr.bottom - wr.bottom)}px ${f1(wr.left - sr.left)}px round ${rw}px)`
      : `inset(${f1(sr.height * .92)}px 0px 0px 0px round ${rw}px)`;
    const to = `inset(0px 0px 0px 0px round ${rs}px)`;
    const a1 = sheet.animate({ clipPath: opening ? [from, to] : [to, from] },
      { duration: opening ? 580 : 460, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' });
    const a2 = opening
      ? sheetBody.animate([{ opacity: 0, transform: 'translateY(10px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' })
      : sheetBody.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: 'forwards' });
    const x = $('#sheet-x');
    const a3 = x.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }],
      opening ? { duration: 360, delay: 240, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' } : { duration: 140, direction: 'reverse', fill: 'forwards' });
    const a4 = scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: opening ? 420 : 380, easing: 'ease', fill: 'both', direction: opening ? 'normal' : 'reverse' });
    anim = [a1, a2, a3, a4];
    a1.finished.then(() => { done && done(); anim && anim.forEach(a => a.cancel()); anim = null; }).catch(() => {});
  }
  function openSheet(id, instant) {
    const s = S.find(x => x.id === id);
    const fx = fxCache[id] || (fxCache[id] = buildFocus(s));
    const was = openId;
    openId = id;
    setActive(id);
    preload(s);
    sheet.setAttribute('aria-labelledby', 'fx-h-' + id);
    if (was === id) return;
    sheetBody.replaceChildren(fx);
    sheetBody.scrollTop = 0;
    if (was) {
      if (!reduced()) fx.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' });
      return;
    }
    sheet.hidden = false;
    scrim.hidden = false;
    sheetBody.scrollTop = 0;
    bento.inert = true;
    document.body.classList.add('locked');
    if (!instant) morph(true, id);
    sheet.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (!openId) return;
    const id = openId;
    openId = null;
    const fin = () => {
      sheet.hidden = true;
      scrim.hidden = true;
      sheetBody.replaceChildren();
      bento.inert = false;
      document.body.classList.remove('locked');
      const o = $(`.w-${id} .ws-open`);
      if (o) o.focus({ preventScroll: true });
    };
    morph(false, id, fin);
  }
  const goHome = () => { history.pushState(null, '', location.pathname + location.search); route(); };
  $('#sheet-x').addEventListener('click', goHome);

  // 상단 내비: p11 식 분할 버튼, 고른 칸은 초록
  const seg = $('#seg'), thumb = $('.seg-thumb', seg);
  function navUpdate() {
    const cur = openId || (location.hash === '#final' ? 'final' : null);
    const a = cur && $(`a[data-go="${cur}"]`, seg);
    $$('a', seg).forEach(x => x === a ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
    const first = !seg.classList.contains('has');
    seg.classList.toggle('has', !!a);
    if (!a) return;
    if (first) thumb.style.transition = 'none';
    thumb.style.width = a.offsetWidth + 'px';
    thumb.style.transform = `translateX(${a.offsetLeft}px)`;
    if (first) { void thumb.offsetWidth; thumb.style.transition = ''; }
  }
  function toMix() {
    setActive('final');
    const r = mixW.getBoundingClientRect();
    const bar = mobile.matches ? 0 : $('#bar').offsetHeight;
    if (r.top < bar || r.bottom > innerHeight) mixW.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    if (!reduced()) { mixW.classList.remove('flash'); void mixW.offsetWidth; mixW.classList.add('flash'); }
    playBtn.focus({ preventScroll: true });
  }
  function route(instant) {
    const id = location.hash.slice(1);
    if (S.some(s => s.id === id)) openSheet(id, instant === true);
    else {
      closeSheet();
      if (id === 'final') requestAnimationFrame(toMix);
    }
    navUpdate();
  }
  addEventListener('hashchange', route);
  addEventListener('popstate', () => route());
  addEventListener('resize', navUpdate);
  document.fonts && document.fonts.ready.then(navUpdate);

  // ------------------------------------------------------------ 자판
  FG.keys(k => {
    const ae = document.activeElement;
    const onCtl = ae && /^(BUTTON|A)$/.test(ae.tagName);
    if (k === 'escape') { if (openId) { goHome(); return true; } return false; }
    if ((k === ' ' || k === 'enter') && onCtl) return false;
    if (k === ' ') { mixPress(); return true; }
    if (k.length !== 1) return false;
    const id = openId || active;
    if (id === 'final') {
      const i = '12345'.indexOf(k);
      if (i < 0) return false;
      m.set(D.stems[i].id, 'muted');
      return true;
    }
    const s = S.find(x => x.id === id);
    const hit = s && KIT.keysFor(s, D).find(x => x.key === k);
    if (!hit) return false;
    if (s.kind === 'keys') playKey(D.keys.find(x => x.id === hit.id));
    else playPad(s, s.pads.find(x => x.id === hit.id));
    return true;
  });

  // ------------------------------------------------------------ 원반 영상: 보일 때만 돌기
  const vid = $('#disk');
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !reduced()) quiet(vid.play()); else vid.pause();
  })).observe(vid);

  // ------------------------------------------------------------ 첫 화면: 위젯이 차례로 놓이고 눈금이 그려짐 (한 번)
  mixState();
  if (!reduced()) {
    $$('.w').forEach(w => {
      w.classList.add('in');
      w.addEventListener('animationend', e => { if (e.animationName === 'wIn') w.classList.remove('in'); }, { once: false });
    });
    ticks.forEach((k, i) => k.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 380 + i * 9, fill: 'backwards' }));
  }
  hook('ready', { D, S, m, mixW, playBtn, seg, thumb, reg, flash, setActive, playPad, playKey, mixPress, navUpdate, get openId() { return openId; } });
  route(true);
})();
