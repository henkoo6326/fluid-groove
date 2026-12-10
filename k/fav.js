// MY FAV 버튼 시안 (?fav=b…f): window.KX.fav / KX.favs / KX.focus / KX.ready 훅을 씀
//   b  분할 캡슐 (p11·p43): 캡슐 하나에 네 칸, 분홍 손잡이가 칸 사이를 미끄러지고 안에서 진행이 참
//   c  파형 타일 (p27·p35): 버튼마다 자기 프레이즈의 실제 파형, 재생선이 지나간 막대는 분홍
//   d  타이머 원 (p69·p27): 위젯은 진행 고리 + 이름, 집중 보기는 눈금 문자판 + 바늘
//   e  재생 목록 (p52·p35): 위젯은 네 칸 목록(이름·길이·진행선), 집중 보기는 세로 목록 행
//   f  펼쳐지는 알약 (ElevenLabs pill flow): 누른 알약이 줄을 차지하며 진행, 나머지는 점으로
(() => {
  const V = document.documentElement.dataset.fav;
  if (!/^[b-f]$/.test(V || '')) return;
  const KX = window.KX = window.KX || {};
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 훅 자리는 하나뿐이라 다른 시안(goo.js)이 나중에 같은 이름을 넣어도 둘 다 불리게 이어 둠
  const hookOn = (n, fn) => {
    const list = typeof KX[n] === 'function' ? [KX[n], fn] : [fn];
    const call = (...a) => list.forEach(f => { try { f(...a); } catch (e) { console.error(e); } });
    Object.defineProperty(KX, n, { configurable: true, enumerable: true, get: () => call, set: f => { if (typeof f === 'function' && !list.includes(f)) list.push(f); } });
  };

  const groups = [];          // { root, s, big, btns: [] }
  const bySrc = new Map();    // src -> [button]
  const durs = new Map();     // src -> seconds
  let cur = null;             // 지금 울리는 프레이즈 { src, t0, dur }

  // 짧은 프레이즈 길이 읽기: m:ss 대신 FINAL MIX와 같은 00:00
  const clock = t => (window.FG && FG.clock ? FG.clock(t) : '00:0' + (t | 0));
  // 소리 파일은 필요할 때만: 파형(c)·길이(e)가 보여야 하는 시안만 화면이 자리 잡은 뒤 한가할 때 하나씩
  const needBuf = V === 'c' || V === 'e';
  const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 900 }) : setTimeout(fn, 60));
  const waiters = new Map();  // src -> [fn(buf)] 아직 못 받은 것
  const pending = [];
  const settle = (src, buf) => {
    durs.set(src, buf.duration);
    const fns = waiters.get(src) || [];
    waiters.delete(src);
    fns.forEach(fn => { try { fn(buf); } catch (e) { console.error(e); } });
  };
  const whenBuf = (src, fn) => {
    if (durs.has(src)) { FG.load(src).then(fn).catch(() => {}); return; }
    if (!waiters.has(src)) { waiters.set(src, []); pending.push(src); }
    waiters.get(src).push(fn);
  };
  let running = false;
  function pump() {
    if (running) return;
    running = true;
    const next = () => {
      let src;
      while ((src = pending.shift()) && !waiters.has(src)) { /* 이미 받음 */ }
      if (!src) { running = false; return; }
      FG.load(src).then(buf => settle(src, buf)).catch(() => {}).then(() => idle(next));
    };
    next();
  }

  const svgEl = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };
  const stateOf = b => b.classList.contains('on') ? 'on' : b.classList.contains('wait') ? 'wait' : '';

  // ------------------------------------------------------------ 시안별 부품
  const VAR = {};

  // b: 분할 캡슐 ---------------------------------------------------------
  VAR.b = {
    favs(g) {
      g.root.classList.add('fb');
      g.thumb = h('span', 'fb-thumb', '<i></i>');
      g.thumb.setAttribute('aria-hidden', 'true');
      g.root.prepend(g.thumb);
      new ResizeObserver(() => this.sync(g, true)).observe(g.root);
    },
    sync(g, instant) {
      const a = g.btns.find(b => stateOf(b) === 'on') || g.btns.find(b => stateOf(b) === 'wait');
      const t = g.thumb;
      if (!a || !a.offsetWidth) { t.dataset.st = ''; g.last = null; return; }
      const ins = g.big ? 4 : 3;
      const place = () => { t.style.width = (a.offsetWidth - ins * 2) + 'px'; t.style.transform = `translateX(${a.offsetLeft + ins}px)`; };
      if (!t.dataset.st || instant) { t.classList.add('snap'); place(); void t.offsetWidth; t.classList.remove('snap'); }
      else place();
      t.dataset.st = stateOf(a);
      g.last = a;
    },
    tick(g, b, p) { g.root.style.setProperty('--p', p.toFixed(4)); }
  };

  // c: 파형 타일 ---------------------------------------------------------
  VAR.c = {
    fav(b, f, s, i, big) {
      const n = big ? 46 : 18;
      const w = h('span', 'fc-w');
      w.setAttribute('aria-hidden', 'true');
      const mk = cls => { const sv = svgEl('svg', { class: cls, viewBox: `0 0 ${n * 10} 100`, preserveAspectRatio: 'none' }, w); return svgEl('path', { d: flat(n) }, sv); };
      const base = mk('fc-b'), hot = mk('fc-h');
      w.appendChild(h('i', 'fc-ph'));
      if (big) {
        const top = h('span', 'fc-top');
        top.append(b.querySelector('.fav-t'), b.querySelector('.ic'));
        b.append(top, w);
      } else b.appendChild(w);
      whenBuf(f.src, buf => {
        const pk = FG.peaks(buf, n);
        let mx = 0, mn = 1; pk.forEach(v => { if (v > mx) mx = v; if (v < mn) mn = v; });
        const v = i => (pk[Math.max(0, i - 1)] + pk[i] * 2 + pk[Math.min(n - 1, i + 1)]) / 4;
        const d = bars(n, i => Math.pow((v(i) - mn) / ((mx - mn) || 1), 1.1));
        base.setAttribute('d', d); hot.setAttribute('d', d);
        b.classList.add('fc-ready');
      });
    },
    tick(g, b, p) { b.style.setProperty('--p', p.toFixed(4)); }
  };
  const flat = n => bars(n, () => 0);
  // 막대 하나 = 세로선(끝 둥글게), 가운데 기준 위아래 대칭
  const bars = (n, f) => { let d = ''; for (let i = 0; i < n; i++) { const x = i * 10 + 5, a = 3 + 44 * Math.max(0, Math.min(1, f(i))); d += `M${x} ${(50 - a).toFixed(1)}V${(50 + a).toFixed(1)}`; } return d; };

  // d: 타이머 원 ---------------------------------------------------------
  VAR.d = {
    fav(b, f, s, i, big) {
      if (!big) {
        const r = h('span', 'fd-ring', '<svg viewBox="0 0 36 36"><circle class="fd-tr" cx="18" cy="18" r="16.5" pathLength="100"/><circle class="fd-ar" cx="18" cy="18" r="16.5" pathLength="100"/></svg><span class="fd-c"></span>');
        r.setAttribute('aria-hidden', 'true');
        b.prepend(r);
        return;
      }
      const ic = b.querySelector('.ic'); ic && ic.remove();
      const dial = h('span', 'fd-dial');
      dial.setAttribute('aria-hidden', 'true');
      let ticks = '';
      for (let k = 0; k < 60; k++) {
        const a = k / 60 * Math.PI * 2, mj = k % 15 === 0, r1 = mj ? 38.5 : 41.5, r2 = 46;
        ticks += `<line x1="${(50 + r1 * Math.sin(a)).toFixed(2)}" y1="${(50 - r1 * Math.cos(a)).toFixed(2)}" x2="${(50 + r2 * Math.sin(a)).toFixed(2)}" y2="${(50 - r2 * Math.cos(a)).toFixed(2)}"${mj ? ' class="mj"' : ''}/>`;
      }
      dial.innerHTML =
        `<span class="fd-disc"></span>` +
        `<svg class="fd-tb" viewBox="0 0 100 100">${ticks}</svg>` +
        `<svg class="fd-th" viewBox="0 0 100 100">${ticks}</svg>` +
        `<span class="fd-hand"></span><span class="fd-pin"></span>`;
      b.prepend(dial);
    },
    tick(g, b, p) { b.style.setProperty('--p', p.toFixed(4)); }
  };

  // e: 재생 목록 ---------------------------------------------------------
  VAR.e = {
    fav(b, f, s, i, big) {
      const tm = h('span', 'fe-tm');
      tm.setAttribute('aria-hidden', 'true');
      const ln = h('span', 'fe-ln', '<i></i>');
      ln.setAttribute('aria-hidden', 'true');
      b._tm = tm;
      if (big) {
        const n = h('span', 'fe-n', String(i + 1).padStart(2, '0') + '<span class="fe-eq"><i></i><i></i><i></i></span>');
        n.setAttribute('aria-hidden', 'true');
        b.prepend(n);
        const ic = b.querySelector('.ic');
        b.insertBefore(tm, ic);
      } else b.appendChild(tm);
      b.appendChild(ln);
      whenBuf(f.src, buf => { b._dur = clock(buf.duration); if (!b.classList.contains('on')) tm.textContent = b._dur; });
    },
    sync(g) { g.btns.forEach(b => { if (!b.classList.contains('on') && b._dur && b._tm.textContent !== b._dur) b._tm.textContent = b._dur; }); },
    tick(g, b, p, t) {
      b.style.setProperty('--p', p.toFixed(4));
      const c = clock(t);
      if (b._tm.textContent !== c) b._tm.textContent = c;
    }
  };

  // f: 펼쳐지는 알약 -----------------------------------------------------
  VAR.f = {
    fav(b, f, s, i, big) {
      const tm = h('span', 'ff-tm', '00:00');
      tm.setAttribute('aria-hidden', 'true');
      b._tm = tm;
      b.appendChild(tm);
      b.appendChild(Object.assign(h('span', 'ff-dot'), { ariaHidden: 'true' }));
    },
    favs(g) { g.root.classList.add('ff'); },
    sync(g) {
      const a = g.btns.find(b => stateOf(b) === 'on') || g.btns.find(b => stateOf(b) === 'wait');
      g.root.dataset.open = a ? '1' : '';
      g.btns.forEach(b => { if (b === a) b.dataset.x = '1'; else delete b.dataset.x; });
      if (a && stateOf(a) !== 'on') a._tm.textContent = '00:00';
    },
    tick(g, b, p, t) {
      b.style.setProperty('--p', p.toFixed(4));
      const c = clock(t);
      if (b._tm.textContent !== c) b._tm.textContent = c;
    }
  };

  const X = VAR[V];

  // ------------------------------------------------------------ 훅
  hookOn('fav', (b, f, s, i, big) => {
    b.classList.add('fv');
    if (!bySrc.has(f.src)) bySrc.set(f.src, []);
    bySrc.get(f.src).push(b);
    X.fav && X.fav(b, f, s, i, big);
  });
  hookOn('favs', (root, s, big) => {
    const g = { root, s, big, btns: [...root.querySelectorAll('button')] };
    g.btns.forEach(b => (b._g = g));
    groups.push(g);
    root.classList.add('fvg');
    X.favs && X.favs(g);
    if (X.sync) {
      // k.js가 붙이는 .wait / .on 이 바뀌는 순간 같이 맞춤 (마우스·자판 모두)
      new MutationObserver(rs => { if (rs.some(r => r.target.tagName === 'BUTTON')) X.sync(g); }).observe(root, { subtree: true, attributes: true, attributeFilter: ['class'] });
      X.sync(g);
    }
    if (needBuf) {
      // 화면에 처음 보일 때 그 묶음의 소리 파일을 줄 세움
      const io = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io.disconnect();
        idle(pump);
      });
      io.observe(root);
    }
  });

  // 진행: 울리는 동안만 도는 그리기 루프 하나
  let stopLoop = null;
  const frame = () => {
    if (!cur) { stopLoop && stopLoop(); stopLoop = null; return; }
    const t = Math.max(0, (performance.now() - cur.t0) / 1000);
    const p = Math.min(1, t / cur.dur);
    (bySrc.get(cur.src) || []).forEach(b => X.tick && X.tick(b._g, b, p, t));
  };
  const reset = src => (bySrc.get(src) || []).forEach(b => {
    b.style.setProperty('--p', '0');
    if (b._g && b._g.root) b._g.root.style.setProperty('--p', '0');
  });

  hookOn('ready', () => {
    FG.on('phrase', e => {
      if (e.on && waiters.has(e.src)) FG.load(e.src).then(buf => settle(e.src, buf)).catch(() => {});
      if (e.on) {
        if (cur && cur.src !== e.src) reset(cur.src);
        reset(e.src);
        cur = { src: e.src, t0: performance.now(), dur: e.duration || 2 };
        if (!stopLoop) stopLoop = KIT.loop(frame);
      } else if (cur && cur.src === e.src) {
        cur = null;
        reset(e.src);
      }
      groups.forEach(g => X.sync && X.sync(g));
    });
  });
})();
