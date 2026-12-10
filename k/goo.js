// 쫀득한 시안 (?goo=1…): window.KX 훅을 씀
// 1 내비: 초록 칸이 물방울처럼 늘어나 옮겨 가고(글자는 초록 안에서만 검정), 재생 알약은 내비에서 방울로 돋아나 앉음. 재생 중엔 이음매로 이어져 박자마다 꿀렁, 멈추면 떨어짐
// 2 FINAL MIX: 켠 트랙 알약끼리 가는 액체 다리로 붙고, 끄면 초록이 왼쪽 점으로 빨려 들며 다리가 끊김 · 재생 단추 테두리가 트랙 소리만큼 숨 쉬듯 부풂 · 다이얼 점은 구슬 바늘로 이어짐
// 3 연주: 드럼 원이 부풀며 방울을 뱉었다 다시 삼킴 · 줄을 따라 방울이 흐르며 물들임 · 건반에서 방울이 떨어져 번짐
// 4 MY FAV: 분홍 방울이 앞서 누른 칸의 왼쪽 끝으로 흘러가고, 재생 길이만큼 분홍 액체가 출렁이며 참(글자는 분홍에 잠긴 만큼 검정)
// all = 넷 다. 움직임 줄이기를 켜면 아무것도 바꾸지 않음 (html에 gq1~gq4가 안 붙음)
(() => {
  const root = document.documentElement;
  const mode = root.dataset.goo || '';
  // MY RIFF 버튼 시안(?fav=b…f)을 볼 때는 그 시안의 움직임을 그대로 보이게 4(MY RIFF 방울)는 끔
  const favV = /^[b-f]$/.test(root.dataset.fav || '');
  const want = n => (mode === 'all' || mode === String(n)) && !(n === 4 && favV);
  const V = [1, 2, 3, 4].filter(want);
  if (!V.length) return;

  const K = window.KIT;
  const PINK = '#ff007f', GREEN = '#00ff00', INK = '#050505', PAPER = '#f5f5f5';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px)');
  const moving = () => !reduce.matches;
  const mark = () => V.forEach(n => root.classList.toggle('gq' + n, moving()));
  mark();
  reduce.addEventListener('change', mark);
  const now = () => performance.now() / 1000;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const f1 = n => (Math.round(n * 10) / 10).toString();

  // ------------------------------------------------------------ 공통 부품
  let uid = 0;
  // 흐리게 → 알파 문턱: 가까운 모양끼리 목을 만들며 붙음 (영역은 화면 단위로 직접 잡음)
  function goo(svg, blur, mul = 22, off = -9) {
    const defs = svg.querySelector('defs') || svg.insertBefore(K.svg('defs'), svg.firstChild);
    const id = 'gq' + (++uid);
    const f = K.svg('filter', { id, filterUnits: 'userSpaceOnUse', x: -200, y: -200, width: 1400, height: 800, 'color-interpolation-filters': 'sRGB' }, defs);
    const b = K.svg('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'b' }, f);
    K.svg('feColorMatrix', { in: 'b', mode: 'matrix', values: `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${mul} ${off}`, result: 'g' }, f);
    K.svg('feComposite', { in: 'SourceGraphic', in2: 'g', operator: 'atop' }, f);
    return {
      id, url: `url(#${id})`, defs,
      blur: v => b.setAttribute('stdDeviation', f1(v)),
      box: (x, y, w, h) => { f.setAttribute('x', f1(x)); f.setAttribute('y', f1(y)); f.setAttribute('width', f1(w)); f.setAttribute('height', f1(h)); }
    };
  }
  // 겹쳐 그리는 SVG 판 (누르기를 막지 않음, 좌표 = 화면 px)
  function layer(host, cls, first = true) {
    const svg = K.svg('svg', { class: 'gq-l ' + cls, 'aria-hidden': 'true', focusable: 'false' });
    first ? host.prepend(svg) : host.append(svg);
    return svg;
  }
  const ok = (...a) => a.every(Number.isFinite);
  const rect = (el, cx, cy, w, h, rx) => {
    if (!ok(cx, cy, w, h)) { cx = cy = w = h = 0; }
    w = Math.max(0, w); h = Math.max(0, h);
    el.setAttribute('x', f1(cx - w / 2)); el.setAttribute('y', f1(cy - h / 2));
    el.setAttribute('width', f1(w)); el.setAttribute('height', f1(h));
    el.setAttribute('rx', f1(Math.min(rx == null ? h / 2 : rx, w / 2, h / 2)));
  };
  const circ = (el, x, y, r) => {
    if (!ok(x, y, r)) { x = y = r = 0; }
    el.setAttribute('cx', f1(x)); el.setAttribute('cy', f1(y)); el.setAttribute('r', f1(Math.max(0, r)));
  };
  const springs = (...a) => a.every(s => s.rest);

  // 훅 잇기 (fav.js 같은 다른 시안 훅을 지우지 않음)
  const KX = window.KX = window.KX || {};
  const chain = (name, fn) => {
    // fav.js가 이미 목록 훅(설정자)으로 만들어 뒀으면 그 목록에 더하기만 함(되감아 부르면 끝없이 돎)
    const d = Object.getOwnPropertyDescriptor(KX, name);
    if (d && d.set) { KX[name] = fn; return; }
    const prev = KX[name];
    KX[name] = (...a) => {
      if (prev) { try { prev(...a); } catch (e) { console.error(e); } }
      fn(...a);
    };
  };

  /* ============================================================ 1 내비 ============================================================ */
  // 초록 칸: 머리가 먼저 가고 꼬리가 늦게 따라와 목처럼 늘어났다 다시 합쳐짐. 글자는 초록 모양 안에서만 검정
  // 재생 알약: 내비 끝에서 방울로 돋아나 부풀며 나가 앉음. 재생 중엔 이음매로 이어져 박자마다 알약이 살짝 끌려가고 이음매가 꿀렁임, 멈추면 이음매가 끊어져 떨어짐. 숨겨지면 거꾸로 빨려 들어감
  function nav(api) {
    const seg = api.seg, liveEl = document.getElementById('live');
    const svg = layer(seg, 'gq-nav');
    const fb = goo(svg, 5.5, 22, -9), fg = goo(svg, 5, 22, -9);
    // 휴대폰: 내비·이음매·알약이 콘텐츠 위에 떠서 뒤와 색이 겹치므로 둘레에 1px 옅은 선 (액체 모양을 그대로 1px 부풀림)
    const rimF = K.svg('filter', { id: fb.id + 'r', filterUnits: 'userSpaceOnUse', x: -200, y: -300, width: 2400, height: 700 }, fb.defs);
    K.svg('feMorphology', { in: 'SourceAlpha', operator: 'dilate', radius: 1, result: 'd' }, rimF);
    K.svg('feFlood', { 'flood-color': PAPER, 'flood-opacity': 0.16, result: 'c' }, rimF);
    K.svg('feComposite', { in: 'c', in2: 'd', operator: 'in' }, rimF);
    const rimG = K.svg('g', { class: 'gq-nb-r', filter: `url(#${fb.id}r)` }, svg);
    const base = K.svg('g', { class: 'gq-nb-a', fill: INK }, svg);
    const body = K.svg('g', { id: fb.id + 'b', filter: fb.url }, base);
    K.svg('use', { class: 'gq-nb-b', href: '#' + fb.id + 'b', fill: PAPER }, svg);
    K.svg('use', { href: '#' + fb.id + 'b', fill: INK }, rimG);
    const grn = K.svg('g', { filter: fg.url, fill: GREEN }, svg);
    const segR = K.svg('rect', {}, body), neckP = K.svg('path', { d: '' }, body), budR = K.svg('rect', {}, body);
    const headR = K.svg('rect', {}, grn), tailC = K.svg('circle', { r: 0 }, grn);
    const neckL = K.svg('line', { stroke: GREEN, 'stroke-linecap': 'round', 'stroke-width': 0 }, grn);
    const br = [0, 1].map(() => K.svg('circle', { r: 0 }, grn));

    // 초록 위 검정 글자: 글자 사본을 초록 모양(머리·꼬리·목)으로 잘라 얹음 → 초록이 닿은 곳만 검정
    const ink = document.createElement('div');
    ink.className = 'gq-ink'; ink.setAttribute('aria-hidden', 'true');
    seg.appendChild(ink);
    const links = [...seg.querySelectorAll(':scope > a')];
    const inkS = links.map(a => { const sp = document.createElement('span'); sp.textContent = a.textContent; ink.appendChild(sp); return sp; });
    function placeInk() {
      links.forEach((a, i) => {
        const cs = getComputedStyle(a), sp = inkS[i];
        sp.style.cssText = `left:${a.offsetLeft}px;top:${a.offsetTop}px;width:${a.offsetWidth}px;height:${a.offsetHeight}px;font-size:${cs.fontSize};font-weight:${cs.fontWeight};letter-spacing:${cs.letterSpacing};padding:0 ${cs.paddingRight} 0 ${cs.paddingLeft}`;
      });
    }
    const rrP = (cx, cy, w, h, r) => {
      if (!(w > 0.5 && h > 0.5)) return '';
      r = Math.min(r, w / 2, h / 2);
      const x = cx - w / 2, y = cy - h / 2, X = x + w, Y = y + h;
      return `M${f1(x + r)} ${f1(y)}H${f1(X - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(X)} ${f1(y + r)}V${f1(Y - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(X - r)} ${f1(Y)}H${f1(x + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x)} ${f1(Y - r)}V${f1(y + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + r)} ${f1(y)}Z`;
    };
    const cP = (cx, cy, r) => r > 0.5 ? `M${f1(cx - r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(cx + r)} ${f1(cy)}A${f1(r)} ${f1(r)} 0 1 1 ${f1(cx - r)} ${f1(cy)}Z` : '';

    const G = { W: 0, H: 0, lx: 0, ly: 0, lw: 0, lh: 0, mob: false };
    const B = { x: new K.Spring(0, 150, 15), y: new K.Spring(0, 150, 15), w: new K.Spring(0, 85, 11), h: new K.Spring(0, 170, 13) };
    const T = { x: new K.Spring(0, 175, 19), w: new K.Spring(0, 175, 19), tx: new K.Spring(0, 58, 10.5), s: new K.Spring(0, 240, 15), y: 0, h: 0, has: false };
    let first = true, dirty = true, st = 'off';   // 재생 알약: off · out(돋아남) · dock(제자리) · back(빨려 들어감)
    // 재생 중: 내비와 이어진 채 박자마다 알약이 살짝 끌려갔다 돌아오고, 이음매는 늘어나면 가늘게 · 돌아오면 불룩하게 꿀렁임
    // 멈추면: 이음매 가운데가 잘록해지다 끊어져 양쪽으로 빨려 들고, 알약은 살짝 물러나 떨어져 앉음. 다시 틀면 양쪽에서 뻗어 붙음
    const Tg = new K.Spring(0, 160, 6.5);   // 알약이 내비 반대쪽으로 끌려간 거리(px)
    const Cn = new K.Spring(0, 95, 11);     // 이어짐 0(떨어짐) ~ 1(이어짐), 넘치면 이음매가 잠깐 더 불룩
    let fastL = 0, slowL = 0, lastBeat = 0, wasPlaying = false, cutAt = 0;
    const ids = api.D.stems.map(x => x.id);
    // 재생 중 움직임 시안(?hj=): 기본 = 박자마다 알약이 끌려갔다 돌아옴
    //   a 이음매만: 알약은 가만, 박자마다 이음매 가운데만 부풀었다 가라앉음
    //   b 흘러가는 방울: 알약은 가만, 센 박자에만 내비에서 알약 쪽으로 불룩한 방울 하나가 이음매를 타고 흘러감
    //   c 숨: 박자 없이, 소리가 커지면 이음매가 천천히 굵어지고 잦아들면 가늘어짐
    //   d 마디마다: 지금 움직임을 센 박자에만, 작고 느리게(알약이 한 번 기울었다 돌아옴)
    //   e 가만히: 이어져 있기만 하고 재생 중엔 움직이지 않음(틀고 멈출 때만 이어지고 떨어짐)
    const HJ = document.documentElement.dataset.hj || '';
    // 박자 고르기 [빠른/느린 비, 더하는 값, 최소 간격(초), 조용해도 한 번(초, 0이면 없음)]
    const BEAT = { '': [1.2, 0.03, 0.28, 0.9], a: [1.2, 0.03, 0.3, 0], b: [1.35, 0.05, 0.9, 2.4], d: [1.45, 0.05, 1.5, 3.2] }[HJ] || null;
    if (HJ === 'd') { Tg.k = 70; Tg.c = 9; }
    const Pu = new K.Spring(0, 120, 14);    // a: 이음매 부풂
    const Br = new K.Spring(0, 14, 7.5);    // c: 이음매 숨
    let waves = [], envF = 0, envS = 0;
    const onBeat = k => {
      if (HJ === 'a') Pu.vel += 4.2 * k;
      else if (HJ === 'b') waves.push({ t0: now(), k: clamp(k, 0.8, 1.15) });
      else if (HJ === 'd') Tg.vel += G.H * 1.25 * k;
      else Tg.vel += G.H * 2.3 * k;
    };
    setTimeout(() => { first = false; }, 400);

    const anchor = () => G.mob ? [G.W / 2, G.H * 0.5] : [G.W - G.H / 2, G.H / 2];
    const seed = () => G.H * 0.5;
    function placeLive() {
      if (liveEl.hidden) return;
      const a = seg.getBoundingClientRect(), b = liveEl.getBoundingClientRect();
      G.lx = b.left - a.left + b.width / 2; G.ly = b.top - a.top + b.height / 2; G.lw = b.width; G.lh = b.height;
    }
    function thumbTarget() {
      const a = seg.querySelector('a[aria-current]');
      if (!a) { T.has = false; T.s.to(0); dirty = true; return; }
      const x = a.offsetLeft + a.offsetWidth / 2, w = a.offsetWidth;
      T.y = a.offsetTop + a.offsetHeight / 2; T.h = a.offsetHeight;
      if (!T.has && T.s.v < 0.05) {
        T.x.v = x; T.tx.v = x; T.w.v = w;
        T.s.v = first || !moving() ? 1 : 0;
      }
      T.has = true; T.s.to(1); T.x.to(x); T.w.to(w); T.tx.to(x);
      if (first) { T.x.v = x; T.tx.v = x; T.w.v = w; }
      dirty = true;
    }
    function fit() {
      G.W = seg.offsetWidth; G.H = seg.offsetHeight; G.mob = mobile.matches;
      rect(segR, G.W / 2, G.H / 2, G.W, G.H);
      placeLive();
      const right = Math.max(G.W, G.lx + G.lw / 2);
      fb.box(-60, -G.H * 3, right + 120, G.H * 6);
      fg.box(-40, -40, G.W + 80, G.H + 80);
      if (st === 'out' || st === 'dock') { B.x.to(G.lx); B.y.to(G.ly); B.w.to(G.lw); B.h.to(G.lh); }
      if (st === 'dock' || !moving()) snapBud();
      liveEl.classList.toggle('gq-full', st === 'dock' || (st === 'out' && grown() > 0.95));
      placeInk();
      thumbTarget();
      dirty = true;
    }
    const snapBud = () => [B.x, B.y, B.w, B.h].forEach(s => { s.v = s.t; s.vel = 0; });
    const setLive = full => liveEl.classList.toggle('gq-full', full);
    function liveShow() {
      const on = !liveEl.hidden;
      if (on && (st === 'out' || st === 'dock')) return;
      if (!on && (st === 'off' || st === 'back')) return;
      fit();
      if (on) {
        // 내비 끝에서 작은 방울로 시작 (빨려 들어가던 중이면 그 자리에서 다시 나감)
        if (st === 'off') { const [ax, ay] = anchor(); B.x.v = ax; B.y.v = ay; B.w.v = B.h.v = seed(); [B.x, B.y, B.w, B.h].forEach(s => { s.vel = 0; }); }
        st = 'out'; setLive(false); Cn.v = 1; Cn.vel = 0; Cn.to(1); Tg.v = 0; Tg.vel = 0;
        B.x.to(G.lx); B.y.to(G.ly); B.w.to(G.lw); B.h.to(G.lh);
        if (!moving()) { snapBud(); st = 'dock'; setLive(true); }
      } else {
        // 마지막 자리에서 방울로 오므라들며 목을 따라 내비로 돌아감
        st = 'back'; setLive(false); Tg.to(0);
        const [ax, ay] = anchor();
        B.x.to(ax); B.y.to(ay); B.w.to(seed()); B.h.to(seed());
        if (!moving()) { snapBud(); st = 'off'; }
      }
      dirty = true;
    }
    // 알약이 얼마나 다 나왔는지 0~1 (목 두께·글자 보이기에 씀)
    const grown = () => {
      const a = G.mob ? clamp((B.w.v - seed()) / Math.max(1, G.lw - seed()), 0, 1.2) : clamp((B.w.v - seed()) / Math.max(1, G.lw - seed()), 0, 1.2);
      return a;
    };
    function draw() {
      let clip = '';
      // 몸통: 내비 + 이음매 + 재생 알약 (한 덩어리 액체로 그림). 이음매는 돋아날 땐 굵고, 앉으면 알맞게
      const tg = st === 'dock' ? Tg.v : 0;
      if (st !== 'off') {
        const bw = Math.max(B.h.v, B.w.v), bh = Math.max(0, B.h.v);
        const px = G.mob ? B.x.v : B.x.v + tg, py = G.mob ? B.y.v - tg : B.y.v;
        rect(budR, px, py, bw, bh);
        const g = clamp(grown(), 0, 1);
        const nb = lerp(G.H * 0.46, G.H * (G.mob ? 0.5 : 0.38), Math.pow(g, 0.8));
        // 내비 가장자리 안쪽 10px에서 알약 가장자리 안쪽 10px까지
        const a = G.mob ? 10 : G.W - 10;
        const b = G.mob ? py + bh / 2 - 10 : px - bw / 2 + 10;
        const len = G.mob ? a - b : b - a;
        const conn = st === 'dock' ? Cn.v : 1;
        const pin = clamp(1 - conn, -0.35, 1);              // 0 이어짐 · 1 끊김 · 음수면 다시 붙으며 잠깐 불룩
        const sN = clamp(tg / (G.H * 0.14), -1.3, 1.3);      // 끌려가면 +(가늘게), 되돌아오며 넘치면 -(불룩)
        // 액체는 움직임보다 늦게 따라와서, 알약이 멀어질 땐 내비 쪽으로 · 돌아올 땐 알약 쪽으로 쏠림
        const c = 0.5 + 0.2 * clamp(-Tg.vel / (G.H * 3), -1, 1);
        if (len > 2 && nb > 1) {
          const N = 36, top = [], bot = [], r = nb / 2, pc = Math.max(0, pin), tNow = now();
          const stub = (1 - pc) * len / 2;
          const cap = d => d <= 0 ? 0 : d < r ? 2 * Math.sqrt(r * r - (r - d) * (r - d)) : nb;
          for (let i = 0; i <= N; i++) {
            const u = i / N, t = len * u;
            const bump = Math.exp(-Math.pow((u - c) / 0.3, 2));
            let hh = pc > 0.004 ? Math.max(cap(stub - t), cap(t - (len - stub))) : nb * (1 - Math.min(0, pin) * bump);
            hh *= 1 - 0.85 * sN * bump;
            if (conn > 0.98) {
              const wide = Math.exp(-Math.pow((u - 0.5) / 0.42, 2));
              if (HJ === 'a') hh *= 1 + 1.5 * Pu.v * wide;
              else if (HJ === 'c') hh *= 1 + Br.v * wide;
              else if (HJ === 'b') waves.forEach(w => { const q = (tNow - w.t0) / 0.8; if (q > 0 && q < 1) hh *= 1 + 0.6 * w.k * Math.sin(Math.PI * q) * Math.exp(-Math.pow((u - q) / 0.16, 2)); });
            }
            if (pc < 0.02) hh = Math.max(hh, 10);
            hh = Math.max(0, hh);
            if (G.mob) { const y = a - t; top.push([G.W / 2 - hh / 2, y]); bot.push([G.W / 2 + hh / 2, y]); }
            else { const x = a + t; top.push([x, G.H / 2 - hh / 2]); bot.push([x, G.H / 2 + hh / 2]); }
          }
          const pts = top.concat(bot.reverse());
          neckP.setAttribute('d', 'M' + pts.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'Z');
        } else neckP.setAttribute('d', '');
      } else { rect(budR, 0, 0, 0, 0); neckP.setAttribute('d', ''); }
      // 끌려간 만큼 재생 알약 안의 단추·글자도 같이 움직임
      liveEl.style.translate = st === 'dock' && Math.abs(tg) > 0.05 ? (G.mob ? `0px ${f1(-tg)}px` : `${f1(tg)}px 0px`) : '';
      // 초록 칸: 머리는 빨리, 꼬리는 늦게 → 사이가 목처럼 가늘어지다 끊기고 다시 합쳐짐
      const s = Math.max(0, T.s.v), h = T.h;
      if (s < 0.01) {
        rect(headR, 0, 0, 0, 0); circ(tailC, 0, 0, 0); br.forEach(c => circ(c, 0, 0, 0)); neckL.setAttribute('stroke-width', 0);
      } else {
        const sq = clamp(Math.abs(T.x.vel) / 2600, 0, 0.22);
        const hh = h * Math.min(s, 1.12) * (1 - sq);
        const hw = Math.max(hh, T.w.v * s + sq * h * 1.1);
        rect(headR, T.x.v, T.y, hw, hh);
        clip += rrP(T.x.v, T.y, hw, hh, hh / 2);
        const d = T.x.v - T.tx.v, ad = Math.abs(d);
        const tr = h * 0.4 * Math.min(1, s);
        circ(tailC, T.tx.v, T.y, tr);
        clip += cP(T.tx.v, T.y, tr);
        // 목: 머리와 꼬리 사이 선이 멀어질수록 가늘어지다 끊김
        const nf = Math.pow(clamp(1 - ad / (h * 4.4), 0, 1), 0.8);
        const nw = h * 0.42 * Math.min(1, s) * nf;
        neckL.setAttribute('x1', f1(T.tx.v)); neckL.setAttribute('x2', f1(T.x.v));
        neckL.setAttribute('y1', f1(T.y)); neckL.setAttribute('y2', f1(T.y));
        neckL.setAttribute('stroke-width', f1(nw > 2 ? nw : 0));
        if (nw > 2) clip += rrP((T.x.v + T.tx.v) / 2, T.y, ad + nw, nw, nw / 2);
        br.forEach((c, i) => {
          const u = i ? 0.8 : 0.2, r = h * 0.3 * Math.min(1, s) * nf;
          circ(c, T.tx.v + d * u, T.y, r);
          clip += cP(T.tx.v + d * u, T.y, r);
        });
      }
      ink.style.clipPath = clip ? `path('${clip}')` : 'inset(50%)';
    }

    new ResizeObserver(fit).observe(seg);
    new ResizeObserver(() => { if (!liveEl.hidden) fit(); }).observe(liveEl);
    addEventListener('resize', fit);
    mobile.addEventListener('change', fit);
    new MutationObserver(thumbTarget).observe(seg, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    new MutationObserver(liveShow).observe(liveEl, { attributes: true, attributeFilter: ['hidden'] });
    document.fonts && document.fonts.ready.then(fit);
    fit(); liveShow();

    K.stage(seg, dt => {
      if (!moving()) { if (dirty) { snapBud(); [T.x, T.w, T.tx, T.s].forEach(s => { s.v = s.t; }); draw(); dirty = false; } return; }
      const playing = api.m.playing, live = playing && st === 'dock';
      // 틀고 멈출 때: 이어 붙이기 · 떼어 내기 (떼어질 땐 알약이 살짝 물러남)
      if (playing !== wasPlaying) {
        if (st === 'dock') { if (playing) { cutAt = 0; Cn.to(1); Tg.vel -= G.H * 1.2; } else { cutAt = now() + 0.09; Tg.vel += G.H * 2.4; } }
        if (!playing) { waves = []; Pu.to(0); Br.to(0); }
        wasPlaying = playing;
      }
      if (cutAt && now() >= cutAt) { cutAt = 0; if (!api.m.playing && st === 'dock') Cn.to(0); }
      if (st !== 'dock' && Cn.t !== 1) { Cn.to(1); }
      // 박자: 다섯 트랙 소리를 합친 크기가 갑자기 커지는 순간 (끈 트랙도 재므로 트랙을 꺼도 박자는 이어짐.
      // 드럼은 노래 7초쯤부터 나와서 드럼만 재면 앞부분이 비어 있음). 조용한 곳에서도 0.9초마다 한 번은 꿀렁
      if (live) {
        let sum = 0; ids.forEach(id => { sum += api.m.levelOf(id); });
        const t = now();
        fastL = lerp(fastL, sum, 0.55); slowL = lerp(slowL, sum, 0.05);
        if (BEAT) {
          const hit = fastL > slowL * BEAT[0] + BEAT[1];
          if ((hit && t - lastBeat > BEAT[2]) || (BEAT[3] && t - lastBeat > BEAT[3])) {
            lastBeat = t;
            onBeat(hit ? clamp((fastL - slowL) / (slowL + 0.08), 0.7, 1.25) : 0.6);
          }
        }
        if (HJ === 'c') {
          // 0.4초로 고른 소리 크기가 3초 평균보다 크면 굵게, 작으면 가늘게
          envF += (sum - envF) * (1 - Math.exp(-dt / 0.4)); envS += (sum - envS) * (1 - Math.exp(-dt / 3));
          Br.to(clamp((envF - envS) / (envS + 0.12), -0.25, 0.4) * 0.9);
        }
        if (waves.length) waves = waves.filter(w => t - w.t0 < 0.8);
      }
      const all = [B.x, B.y, B.w, B.h, T.x, T.w, T.tx, T.s, Tg, Cn, Pu, Br];
      if (!dirty && !live && !cutAt && springs(...all)) return;
      all.forEach(s => s.step(dt));
      if (st === 'out') {
        if (grown() > 0.95) liveEl.classList.add('gq-full');
        if (springs(B.x, B.y, B.w, B.h) || (Math.abs(B.w.v - G.lw) < 0.6 && Math.abs(B.h.v - G.lh) < 0.6 && Math.abs(B.x.v - G.lx) < 0.6 && Math.abs(B.y.v - G.ly) < 0.6 && Math.abs(B.w.vel) < 8)) {
          st = 'dock'; snapBud(); setLive(true); lastBeat = now();
          if (!api.m.playing) Cn.to(0);
        }
      } else if (st === 'back' && B.w.v <= seed() * 1.08 && Math.hypot(B.x.v - B.x.t, B.y.v - B.y.t) < 2) {
        st = 'off';
      }
      draw();
      dirty = false;
    });
  }

  /* ============================================================ 2 FINAL MIX ============================================================ */
  function mix(api) {
    const { m, mixW, playBtn, D } = api;
    const ctl = mixW.querySelector('.mx-ctl'), stemsEl = mixW.querySelector('#stems');
    const btns = [...stemsEl.querySelectorAll('.stem')];
    const svg = layer(ctl, 'gq-mix');
    const vg = K.svg('g', { fill: INK, 'fill-opacity': 0.07 }, svg);
    const fG = goo(svg, 5.5), fP = goo(svg, 5);
    const gG = K.svg('g', { filter: fG.url, fill: GREEN }, svg);
    const gP = K.svg('g', { filter: fP.url, fill: INK }, svg);
    const st = btns.map((b, i) => ({
      b, i, on: true, offAt: 0, x: 0, y: 0, w: 0, h: 0, dir: 1, ix: 0, cx: 0, lv: 0,
      vs: K.svg('rect', {}, vg), el: K.svg('rect', {}, gG),
      s: new K.Spring(1, 230, 14), dy: new K.Spring(0, 150, 10), g: new K.Spring(1, 210, 16)
    }));
    let pairs = [];
    const P = { x: 0, y: 0, r0: 28, ang: 0, playing: false, r: new K.Spring(28, 260, 11), body: K.svg('circle', { r: 0 }, gP) };
    const lobes = D.stems.map(() => ({ el: K.svg('circle', { r: 0 }, gP), d: new K.Spring(0, 170, 15), r: new K.Spring(0, 220, 17), lv: 0 }));

    function fit() {
      const ox = stemsEl.offsetLeft, oy = stemsEl.offsetTop;
      const cr = ctl.getBoundingClientRect();
      st.forEach(o => {
        o.w = o.b.offsetWidth; o.h = o.b.offsetHeight;
        o.x = ox + o.b.offsetLeft + o.w / 2; o.y = oy + o.b.offsetTop + o.h / 2;
        // 알약 왼쪽 점(i) 자리: 끄면 초록이 이 점으로 빨려 들어감
        const ir = o.b.querySelector('i').getBoundingClientRect();
        o.ix = ir.width ? ir.left - cr.left + ir.width / 2 : o.x - o.w / 2 + o.h / 2;
        rect(o.vs, o.x, o.y, o.w, o.h);
      });
      // 아래에 다른 알약 줄이 있으면 위로, 없으면 아래로 끌려 나감
      st.forEach(o => { o.dir = st.some(q => q !== o && q.y > o.y + 4 && Math.abs(q.x - o.x) < (q.w + o.w) / 2) ? -1 : 1; });
      pairs.forEach(p => p.el.remove());
      pairs = [];
      for (let i = 0; i < st.length; i++) for (let j = i + 1; j < st.length; j++) {
        const a = st[i], b = st[j];
        const gx = Math.max(b.x - b.w / 2 - (a.x + a.w / 2), a.x - a.w / 2 - (b.x + b.w / 2));
        const gy = Math.max(b.y - b.h / 2 - (a.y + a.h / 2), a.y - a.h / 2 - (b.y + b.h / 2));
        let kind = null, xm = 0;
        // 같은 줄 이웃끼리만 (휴대폰에서 두 줄이 위아래로 엉겨 덩어리가 되지 않게)
        if (gy < 0 && gx <= 12) kind = 'h';
        if (kind) pairs.push({ a, b, kind, xm, el: K.svg('line', { stroke: GREEN, 'stroke-linecap': 'round', 'stroke-width': 0 }, gG) });
      }
      P.x = playBtn.offsetLeft + playBtn.offsetWidth / 2; P.y = playBtn.offsetTop + playBtn.offsetHeight / 2; P.r0 = playBtn.offsetWidth / 2;
      if (P.r.rest) P.r.v = P.r.t = P.r0; else P.r.to(P.r0);
      const W = ctl.offsetWidth, H = ctl.offsetHeight;
      fG.box(-40, -60, W + 80, H + 120); fP.box(-40, -60, W + 80, H + 120);
      draw();
    }

    function sync() {
      const t = now();
      st.forEach((o, i) => {
        const on = !m.stems[i].muted;
        if (on === o.on) return;
        o.on = on;
        if (!on) {
          // 끄면: 초록이 왼쪽 점으로 오므라들며 이웃과 이은 다리가 가늘어지다 끊기고, 점 속으로 사라짐
          o.s.to(0); o.offAt = t;
        } else {
          // 켜면: 왼쪽 점에서 초록 방울이 돋아 알약 끝까지 퍼지고 이웃에 다시 붙음
          if (o.g.v < 0.15) { o.g.v = 0.2; o.s.v = 0; o.s.vel = 0; }
          o.g.to(1); o.s.to(1);
        }
        if (!moving()) [o.s, o.dy, o.g].forEach(s => { s.v = s.t; s.vel = 0; });
      });
      if (m.playing !== P.playing) {
        P.playing = m.playing;
        gP.setAttribute('fill', m.playing ? PINK : INK);
        if (moving()) P.r.kick(P.r0 * 5);
      }
    }
    FG.on('mix', sync);
    KIT.press(playBtn, () => { if (moving()) P.r.kick(-P.r0 * 4); });

    function draw() {
      st.forEach(o => {
        if (!o.on && o.s.v < 0.22) o.g.to(0);
        const g = clamp(o.g.v, 0, 1.1), s = clamp(o.s.v, -0.1, 1.12);
        const d0 = o.h * 0.5;
        o.cx = lerp(o.ix, o.x, s);
        const bh = lerp(d0, o.h, clamp(s, 0, 1.04)) * g;
        const bw = lerp(d0, o.w, s) * g;
        rect(o.el, o.cx, o.y, Math.max(bw, bh), bh);
      });
      pairs.forEach(p => {
        // 다리: 두 알약이 다 켜져 있을 때만, 한쪽이 오므라들면 일찍 가늘어져 끊김 · 재생 중엔 두 트랙 소리만큼 살짝 굵어짐
        const fa = clamp(p.a.g.v, 0, 1) * clamp((p.a.s.v - 0.4) / 0.6, 0, 1);
        const fb = clamp(p.b.g.v, 0, 1) * clamp((p.b.s.v - 0.4) / 0.6, 0, 1);
        const f = Math.min(fa, fb);
        const w = p.a.h * 0.34 * Math.pow(f, 0.8) * (1 + 0.22 * Math.min(1, (p.a.lv + p.b.lv) / 2));
        if (w < 1.5) { p.el.setAttribute('stroke-width', 0); return; }
        const ax = p.kind === 'h' ? p.a.cx : p.xm, bx = p.kind === 'h' ? p.b.cx : p.xm;
        p.el.setAttribute('x1', f1(ax)); p.el.setAttribute('y1', f1(p.a.y));
        p.el.setAttribute('x2', f1(bx)); p.el.setAttribute('y2', f1(p.b.y));
        p.el.setAttribute('stroke-width', f1(w));
      });
      circ(P.body, P.x, P.y, P.r.v);
      lobes.forEach((L, i) => {
        const a = (-90 + i * 72) * Math.PI / 180 + P.ang;
        circ(L.el, P.x + Math.cos(a) * L.d.v, P.y + Math.sin(a) * L.d.v, L.r.v);
      });
    }

    // 다이얼 점: 트랙 점끼리 가까우면 목을 만들며 붙음
    const dsvg = mixW.querySelector('.dial-svg'), dbox = mixW.querySelector('.dial-box');
    const fD = goo(dsvg, 3.4);
    fD.box(-60, -60, 760, 460);
    const gD = K.svg('g', { class: 'gq-dots', filter: fD.url, fill: INK }, dsvg);
    const dd = [...dsvg.querySelectorAll('.lane .dot')].map(d => ({ d, el: K.svg('circle', { r: 0 }, gD), r: new K.Spring(0, 200, 15) }));
    const fitDial = () => {
      const sc = (dbox.getBoundingClientRect().width || 640) / 640;
      fD.blur(Math.max(20, 13 / sc) * 0.18);
    };
    new ResizeObserver(fitDial).observe(dbox);
    // 다섯 점이 같은 크기라 이웃끼리 늘 목으로 이어진 구슬 바늘이 되고, 끈 트랙 자리만 끊김
    // 트랙 길이가 달라 시간이 갈수록 점이 어긋나면 목이 늘어나다 끊김
    function dots(dt) {
      gD.setAttribute('fill', m.playing ? PINK : INK);
      const sc = (dbox.getBoundingClientRect().width || 640) / 640, gap = Math.max(20, 13 / sc);
      dd.forEach((o, i) => {
        const on = !o.d.classList.contains('off');
        const lv = m.playing && on ? Math.sqrt(Math.max(0, m.levelOf(D.stems[i].id))) : 0;
        o.r.to(on ? gap * (0.4 + 0.06 * Math.min(1, lv)) : 0).step(dt);
        circ(o.el, parseFloat(o.d.getAttribute('cx')) || 0, parseFloat(o.d.getAttribute('cy')) || 0, o.r.v);
      });
    }

    new ResizeObserver(fit).observe(stemsEl);
    new ResizeObserver(fit).observe(ctl);
    sync(); fit();
    setTimeout(fit, 1200);

    let dirty = true;
    FG.on('mix', () => { dirty = true; });
    new ResizeObserver(() => { dirty = true; }).observe(dbox);
    K.stage(mixW, (dt, t) => {
      if (!moving()) { if (dirty) { st.forEach(o => [o.s, o.dy, o.g].forEach(s => { s.v = s.t; })); P.r.v = P.r0; lobes.forEach(L => { L.d.v = L.r.v = 0; }); draw(); dots(1); dirty = false; } return; }
      const playing = m.playing;
      const body = [P.r, ...lobes.flatMap(L => [L.d, L.r]), ...st.flatMap(o => [o.s, o.dy, o.g])];
      if (!playing && !dirty && body.every(s => s.rest) && dd.every(o => o.r.rest) && st.every(o => o.on || o.g.t === 0)) return;
      dirty = false;
      if (playing) P.ang += dt * 0.4;
      // 재생 단추: 켠 트랙마다 안쪽 방울이 소리만큼 살짝 밀고 나와 동그라미 테두리가 숨 쉬듯 부풂 (별 모양이 되지 않게 작게)
      lobes.forEach((L, i) => {
        const on = !m.stems[i].muted;
        L.lv = lerp(L.lv, playing ? Math.min(1, m.levelOf(D.stems[i].id)) : 0, 0.25);
        const live = playing && on;
        L.d.to(live ? P.r0 * (0.6 + L.lv * 0.16) : P.r0 * 0.3);
        L.r.to(live ? P.r0 * (0.42 + L.lv * 0.05) : P.r0 * 0.3);
      });
      st.forEach((o, i) => { o.lv = lerp(o.lv, playing && o.on ? Math.min(1, m.levelOf(D.stems[i].id)) : 0, 0.2); });
      P.r.to(P.r0 * (playing ? 1 + FG.level() * 0.05 : 1));
      body.forEach(s => s.step(dt));
      draw();
      dots(dt);
    });
  }

  /* ============================================================ 3 연주 ============================================================ */
  function play(api) {
    const done = new WeakSet();
    const ctrls = new WeakMap();
    const ctrl = (host, make) => ctrls.get(host) || (ctrls.set(host, make(host)), ctrls.get(host));
    function scan() {
      api.reg.forEach(set => set.forEach(el => {
        if (done.has(el)) return;
        done.add(el);
        let fx = null;
        if (el.classList.contains('pad')) { const c = ctrl(el.closest('.drum'), drumFx); fx = c.add(el); }
        else if (el.classList.contains('str')) { const c = ctrl(el.closest('.strs'), strFx); fx = c.add(el); }
        else if (el.classList.contains('key') && !/^([a-h]|g[1-4])$/.test(root.dataset.kb || '')) { const c = ctrl(el.closest('.ws-inst, .fx-inst'), keyFx); fx = () => c.hit(el); }   // 건반 시안(?kb=)을 볼 땐 끔
        if (!fx) return;
        const orig = el._hit;
        el._hit = () => { orig(); if (moving()) fx(); };
      }));
    }
    scan();
    chain('focus', () => scan());

    // 드럼: 원이 분홍으로 부풀고 방울을 뱉었다가, 방울은 되돌아와 다시 합쳐짐 (페달은 위로 튀었다 떨어짐)
    function drumFx(host) {
      const act = new Set();
      K.stage(host, dt => {
        act.forEach(o => { if (!o.step(dt)) act.delete(o); });
      });
      return {
        add(el) {
          const pedal = el.classList.contains('pedal');
          const svg = layer(el, 'gq-pad');
          const fx = goo(svg, 4);
          // 안쪽(차오르는 판 + 판에 붙은 방울)은 패드 모양으로 잘라 넘치지 않게, 튀어 나간 방울은 자르지 않은 판에 따로
          const clipR = pedal ? K.svg('rect', {}, K.svg('clipPath', { id: fx.id + 'c' }, fx.defs)) : null;
          const g = pedal ? K.svg('g', { filter: fx.url, fill: PINK }, K.svg('g', { 'clip-path': `url(#${fx.id}c)` }, svg)) : K.svg('g', { filter: fx.url, fill: PINK }, svg);
          const gOut = pedal ? K.svg('g', { filter: fx.url, fill: PINK }, svg) : null;
          const o = { w: 0, h: 0, R: 0, hold: 0, drops: [] };
          let ball = null, fill = null, bar = null;
          if (pedal) { bar = K.svg('rect', { height: 0, width: 0 }, g); fill = new K.Spring(0, 260, 15); }
          else ball = { el: K.svg('circle', { r: 0 }, g), r: new K.Spring(0, 260, 10) };
          const fit = () => {
            o.w = el.offsetWidth; o.h = el.offsetHeight; o.R = Math.min(o.w, o.h) / 2;
            fx.blur(clamp(o.R * 0.12, 2.1, 7));
            fx.box(-o.w * 1.2, -o.h * 1.4, o.w * 3.4, o.h * 3.8);
            o.rx = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
            if (clipR) { clipR.setAttribute('width', f1(o.w)); clipR.setAttribute('height', f1(o.h)); clipR.setAttribute('rx', f1(o.rx)); }
          };
          o.step = dt => {
            const cx = o.w / 2, cy = o.h / 2;
            if (o.hold > 0) { o.hold -= dt; if (o.hold <= 0) { const sp = pedal ? fill : ball.r; sp.k = 110; sp.c = 21; sp.to(0); } }
            let alive = o.hold > 0;
            if (ball) {
              ball.r.step(dt);
              circ(ball.el, cx, cy, ball.r.v);
              if (ball.r.v > 0.4 || !ball.r.rest) alive = true;
            } else {
              const f = Math.max(0, fill.step(dt)), hh = o.h * Math.min(1.06, f) + (f > 0.02 ? 2 : 0);
              bar.setAttribute('x', f1(-1)); bar.setAttribute('width', f1(o.w + 2));
              bar.setAttribute('y', f1(o.h + 1 - hh)); bar.setAttribute('height', f1(Math.max(0, hh)));
              bar.setAttribute('rx', f1(Math.min(o.rx + 1, hh / 2)));
              if (f > 0.01 || !fill.rest) alive = true;
            }
            for (let i = o.drops.length; i--;) {
              const d = o.drops[i];
              d.age += dt;
              const life = d.age / d.life;
              if (life >= 1) { d.el.remove(); if (d.el2) d.el2.remove(); o.drops.splice(i, 1); continue; }
              if (pedal) { d.vy += o.R * 34 * dt; d.vx *= Math.exp(-2 * dt); }
              else { d.vx += (-34 * (d.x - cx) - 2.6 * d.vx) * dt; d.vy += (-34 * (d.y - cy) - 2.6 * d.vy) * dt; }
              d.x += d.vx * dt; d.y += d.vy * dt;
              circ(d.el, d.x, d.y, d.r0 * Math.pow(1 - life, 0.45));
              if (d.el2) circ(d.el2, d.x, d.y, d.r0 * Math.pow(1 - life, 0.45));
              alive = true;
            }
            return alive;
          };
          return () => {
            fit();
            const R = o.R, cx = o.w / 2, cy = o.h / 2;
            o.hold = 0.16;
            if (pedal) { fill.k = 260; fill.c = 15; fill.v = Math.max(fill.v, 0.3); fill.to(1); fill.kick(5); }
            else { const b = ball.r; b.k = 300; b.c = 15; b.v = Math.max(b.v, R * 0.62); b.to(R + 1); b.kick(R * 3.2); }
            const n = 4 + (Math.random() * 2 | 0), a0 = Math.random() * Math.PI * 2;
            for (let k = 0; k < n; k++) {
              const a = pedal ? -Math.PI / 2 + (k / (n - 1) - 0.5) * 1.5 + (Math.random() - 0.5) * 0.25 : a0 + k * Math.PI * 2 / n + (Math.random() - 0.5) * 0.7;
              const sp = R * (pedal ? 6.4 : 10.5) * (0.85 + Math.random() * 0.3);
              const r = R * (pedal ? 0.24 : 0.22) * (0.85 + Math.random() * 0.35);
              const sx = pedal ? cx + (k / (n - 1) - 0.5) * o.w * 0.5 : cx + Math.cos(a) * R * 0.55;
              const sy = pedal ? o.h * 0.25 : cy + Math.sin(a) * R * 0.55;
              o.drops.push({ el: K.svg('circle', { r: 0 }, g), el2: gOut && K.svg('circle', { r: 0 }, gOut), x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r0: r, age: 0, life: (pedal ? 0.6 : 0.78) + Math.random() * 0.14 });
            }
            act.add(o);
          };
        }
      };
    }

    // 줄: 분홍 방울이 줄을 따라 흐르고, 지나간 자리가 물들었다 빠짐 (떨리는 줄 모양을 그대로 따라감)
    function strFx(wrap) {
      const svg = layer(wrap, 'gq-strs', false);
      const fx = goo(svg, 3.6);
      const plain = K.svg('g', { fill: 'none', stroke: PINK, 'stroke-linecap': 'round' }, svg);
      const g = K.svg('g', { filter: fx.url, fill: PINK }, svg);
      const list = [];
      const geo = o => {
        o.y = o.b.offsetTop + o.b.offsetHeight / 2; o.bh = o.b.offsetHeight; o.L = o.b.offsetWidth; o.x0 = o.b.offsetLeft;
        o.th = parseFloat(getComputedStyle(o.b._path).strokeWidth) || 2;
        o.stain.setAttribute('stroke-width', f1(o.th + 1));
      };
      const fit = () => {
        fx.box(-80, -80, wrap.offsetWidth + 160, wrap.offsetHeight + 160);
        fx.blur(clamp(wrap.offsetHeight / list.length * 0.13, 2.6, 4.6));
        list.forEach(geo);
      };
      new ResizeObserver(fit).observe(wrap);
      const bend = o => { const q = /Q[\d.]+ (-?[\d.]+)/.exec(o.b._path.getAttribute('d') || ''); return q ? (parseFloat(q[1]) - 50) / 100 * o.bh : 0; };
      const yAt = (o, x, c) => { const u = clamp((x - o.x0) / o.L, 0, 1); return o.y + 2 * u * (1 - u) * c; };
      K.stage(wrap, dt => {
        list.forEach(o => {
          const b = o.bead;
          if (!b && o.fade <= 0) return;
          const c = bend(o);
          o.stain.setAttribute('d', `M${f1(o.x0)} ${f1(o.y)}Q${f1(o.x0 + o.L / 2)} ${f1(o.y + c)} ${f1(o.x0 + o.L)} ${f1(o.y)}`);
          if (b) {
            b.v *= Math.exp(-1.25 * dt); b.x += b.v * dt;
            o.ink = Math.max(o.ink, Math.min(o.L, b.x));
            const left = Math.max(0, 1 - b.x / o.L), r = b.r0 * Math.pow(left, 0.38);
            if (b.x > o.L || r < 0.8 || b.v < 40) { b.parts.forEach(p => p.remove()); o.bead = null; o.ink = o.L; }
            else b.parts.forEach((p, k) => {
              const x = o.x0 + b.x - k * r * 1.25 * Math.min(1, b.v / 900);
              circ(p, x, yAt(o, x, c), r * [1, 0.7, 0.46][k]);
            });
          } else o.fade = Math.max(0, o.fade - dt * 1.9);
          o.stain.setAttribute('stroke-dasharray', `${f1(o.ink)} ${f1(o.L * 2)}`);
          o.stain.setAttribute('opacity', (o.bead ? 1 : o.fade).toFixed(2));
        });
      });
      return {
        add(b) {
          const o = { b, bead: null, ink: 0, fade: 0, stain: K.svg('path', { opacity: 0 }, plain) };
          list.push(o);
          return () => {
            geo(o);
            if (o.bead) o.bead.parts.forEach(p => p.remove());
            const r0 = clamp(o.bh * 0.2 + o.th * 1.1, 6.5, 17);
            o.bead = { x: -r0, v: Math.max(1500, o.L * 2.3), r0, parts: [0, 1, 2].map(() => K.svg('circle', { r: 0 }, g)) };
            o.ink = 0; o.fade = 1;
          };
        }
      };
    }

    // 건반: 누른 건반 아래로 방울이 맺혔다 떨어져 바닥에 번짐
    function keyFx(host) {
      const svg = layer(host, 'gq-keys', false);
      const fx = goo(svg, 3.4);
      const g = K.svg('g', { filter: fx.url, fill: PINK }, svg);
      const drops = [], splats = [];
      new ResizeObserver(() => fx.box(-60, -60, host.offsetWidth + 120, host.offsetHeight + 160)).observe(host);
      let floor = 0, grav = 2200;
      K.stage(host, dt => {
        for (let i = drops.length; i--;) {
          const q = drops[i], d = q.d;
          if (q.stub) { q.stub.r.step(dt); circ(q.stub.el, q.sx, q.sy, q.stub.r.v); q.life -= dt; if (q.life <= 0) { q.stub.el.remove(); q.stub = null; } }
          d.vy += grav * dt;
          if (d.y + d.vy * dt >= q.floor) {
            const rd = d.r;
            d.el.remove(); drops.splice(i, 1);
            if (q.stub) q.stub.el.remove();
            // 바닥에 닿으면 납작하게 번짐: 가운데 방울 + 양옆으로 미끄러지는 방울
            splats.push(new K.Drop(g, d.x, q.floor, rd * 0.92, 0, 0, PINK, rd * 0.9, 0));
            [-1, 1].forEach(s => {
              splats.push(new K.Drop(g, d.x + s * rd * 0.5, q.floor, rd * 0.66, s * (170 + Math.random() * 60) * q.sc, 0, PINK, rd * 0.55, 4.6));
              splats.push(new K.Drop(g, d.x + s * rd * 0.3, q.floor, rd * 0.5, s * (90 + Math.random() * 40) * q.sc, 0, PINK, rd * 0.5, 4));
            });
            continue;
          }
          d.step(dt);
        }
        for (let i = splats.length; i--;) if (!splats[i].step(dt)) splats.splice(i, 1);
      });
      return {
        hit(el) {
          const hr = host.getBoundingClientRect(), r = el.getBoundingClientRect(), kbEl = el.closest('.kb');
          const kb = kbEl.getBoundingClientRect();
          const big = !!host.closest('.sheet');
          const x = r.left - hr.left + r.width / 2, y0 = r.bottom - hr.top;
          const kbB = kb.bottom - hr.top;
          floor = big ? kbB + clamp(kb.height * 0.2, 22, 54) : kbB + 5;
          const sc = clamp(kb.width / 14 / 50, 0.35, 1);
          const rd = clamp(r.width * (el.classList.contains('blk') ? 0.42 : 0.3), big ? 6 : 4, big ? 13 : 6);
          fx.blur(clamp(rd * 0.45, 2.2, 5.4));
          grav = big ? 2200 : 1300;
          const stub = { el: K.svg('circle', { r: 0 }, g), r: new K.Spring(rd * 1.15, 55, 15) };
          stub.r.to(0);
          const d = new K.Drop(g, x, y0 + rd * 0.2, rd, 0, 60, PINK, 0, 0);
          drops.push({ d, stub, sx: x, sy: y0 - rd * 0.1, life: 0.45, floor, sc });
        }
      };
    }
  }

  /* ============================================================ 4 MY FAV ============================================================ */
  function favGroup(groupEl, s, big) {
    const btns = [...groupEl.querySelectorAll(':scope > button')];
    if (!btns.length) return;
    const svg = layer(groupEl, 'gq-fav');
    const vg = K.svg('g', { fill: PAPER }, svg);
    const fL = goo(svg, big ? 7 : 4.6);
    const gL = K.svg('g', { filter: fL.url, fill: PINK }, svg);
    // 칸에 앉은 뒤엔 액체를 칸 모양 안으로 잘라 넣음 (앞머리 출렁임이 칸 밖으로 삐져나오지 않게)
    const clipId = 'gq' + (++uid) + 'f';
    const clipR = K.svg('rect', {}, K.svg('clipPath', { id: clipId }, fL.defs));
    const bodyR = K.svg('rect', {}, gL), tailC = K.svg('circle', { r: 0 }, gL), satC = K.svg('circle', { r: 0 }, gL);
    const bridge = [0, 1, 2, 3].map(() => K.svg('circle', { r: 0 }, gL));
    const wave = [0, 1, 2].map(() => K.svg('circle', { r: 0 }, gL));
    const P = btns.map(b => ({ b, x: 0, y: 0, w: 0, h: 0, rx: 0, t: b.querySelector('.fav-t'), ic: b.querySelector('.ic'), vs: K.svg('rect', { 'fill-opacity': 0.1 }, vg) }));
    btns.forEach((b, i) => {
      b.addEventListener('pointerenter', () => P[i].vs.setAttribute('fill-opacity', 0.16));
      b.addEventListener('pointerleave', () => P[i].vs.setAttribute('fill-opacity', 0.1));
    });
    // 방울은 칸 왼쪽 끝에 떨어진 뒤, 소리 길이만큼 분홍 액체가 오른쪽으로 차오름 (어두운 칸 위, 검정 액체 없음)
    const home = p => p.x - p.w / 2 + p.h * 0.5;
    const Hx = new K.Spring(0, 300, 24), Hy = new K.Spring(0, 300, 24), vis = new K.Spring(0, 240, 16), wob = new K.Spring(0, 190, 7);
    const Tx = new K.Spring(0, 72, 12), Ty = new K.Spring(0, 72, 12), Sx = new K.Spring(0, 38, 8.4), Sy = new K.Spring(0, 38, 8.4);
    const FW = new K.Spring(0, 260, 30);   // 칸 왼쪽에서 액체 앞머리까지 거리
    const QS = new K.Spring(0, 300, 24);   // 앉은 방울이 칸 높이로 퍼진 정도 0~1
    const all = [Hx, Hy, vis, wob, Tx, Ty, Sx, Sy, FW, QS];
    let cur = -1, last = -1, wasOn = false, onAt = 0, dur = 2, stopAt = 0, arrived = false, idle = false, painted = -1;
    const fit = () => {
      P.forEach(p => {
        p.w = p.b.offsetWidth; p.h = p.b.offsetHeight;
        p.x = p.b.offsetLeft + p.w / 2; p.y = p.b.offsetTop + p.h / 2;
        p.rx = big ? Math.min(18, p.h / 2) : p.h / 2;
        rect(p.vs, p.x, p.y, p.w, p.h, p.rx);
      });
      const W = groupEl.offsetWidth, H = groupEl.offsetHeight;
      fL.box(-60, -60, W + 120, H + 120);
      const t = P[cur >= 0 ? cur : Math.max(0, last)];
      if (t && cur >= 0) { Hx.to(home(t)); Hy.to(t.y); Tx.to(home(t)); Ty.to(t.y); Sx.to(home(t)); Sy.to(t.y); }
      draw();
    };
    new ResizeObserver(fit).observe(groupEl);

    const place = (x0, y0, ...sp) => sp.forEach(([x, y]) => { x.v = x.t = x0; y.v = y.t = y0; x.vel = y.vel = 0; });
    const unpaint = i => {
      if (i < 0) return;
      const p = P[i];
      p.b.classList.remove('gq-fill');
      if (p.t) p.t.style.removeProperty('--gq-f');
      if (p.ic) p.ic.classList.remove('gq-ic');
    };
    function target() {
      const w = btns.findIndex(b => b.classList.contains('wait'));
      const i = w >= 0 ? w : btns.findIndex(b => b.classList.contains('on'));
      if (i === cur) return;
      if (i >= 0) {
        const p = P[i];
        if (vis.v < 0.25) {
          // 보이지 않을 때: 앞서 누른 칸에서 방울이 돋아나 흘러옴 (처음이면 그 자리에서 부풂)
          const from = P[last >= 0 ? last : i];
          place(home(from), from.y, [Hx, Hy], [Tx, Ty], [Sx, Sy]);
          vis.v = 0;
        }
        vis.to(1); Hx.to(home(p)); Hy.to(p.y); Tx.to(home(p)); Ty.to(p.y); Sx.to(home(p)); Sy.to(p.y);
        FW.to(p.h * 0.9); QS.v = 0; QS.vel = 0; QS.to(0);
        last = i; arrived = false;
        if (!moving()) { all.forEach(s => { s.v = s.t; s.vel = 0; }); }
      } else stopAt = now();
      if (cur >= 0 && cur !== i) { unpaint(cur); P[cur].vs.setAttribute('fill-opacity', 0.1); }
      cur = i;
    }
    function draw() {
      const p = P[cur >= 0 ? cur : Math.max(0, last)];
      if (!p || vis.v < 0.01) {
        rect(bodyR, 0, 0, 0, 0); [tailC, satC, ...bridge, ...wave].forEach(c => circ(c, 0, 0, 0));
        if (painted >= 0) { unpaint(painted); painted = -1; }
        return;
      }
      const v = clamp(vis.v, 0, 1.12);
      const ball = p.h * 0.8, l = p.x - p.w / 2;
      if (arrived && QS.v > 0.5) { rect(clipR, p.x, p.y, p.w, p.h, p.rx); gL.setAttribute('clip-path', `url(#${clipId})`); }
      else gL.removeAttribute('clip-path');
      const wb = wob.v * 0.07;
      // 칸에 앉은 뒤엔 왼쪽 방울이 칸 높이로 퍼지며 오른쪽으로 차오름
      const q = arrived ? clamp(QS.v, 0, 1) : 0;
      const left = lerp(Hx.v - ball / 2, l - 1.5, q);
      const right = arrived ? Math.max(Hx.v + ball / 2, l + FW.v) : Hx.v + ball / 2;
      const hgt = lerp(ball, p.h + 3, q);
      const cx = (left + right) / 2;
      const bw = (right - left) * v * (1 + wb), bh = hgt * v * (1 - wb);
      rect(bodyR, cx, Hy.v, Math.max(bw, bh), bh, Math.min(bh / 2, lerp(ball / 2, p.rx + 1.5, q)));
      const tv = Math.min(1, v);
      circ(tailC, Tx.v, Ty.v, p.h * 0.34 * tv);
      circ(satC, Sx.v, Sy.v, p.h * 0.2 * tv);
      const dx = Hx.v - Tx.v, dy = Hy.v - Ty.v, d = Math.hypot(dx, dy);
      const nf = Math.pow(clamp(1 - d / (p.h * 3.4), 0, 1), 0.7);
      bridge.forEach((c, i) => {
        const u = (i + 1) / (bridge.length + 1);
        circ(c, Tx.v + dx * u, Ty.v + dy * u, p.h * 0.3 * tv * nf * (1 - 0.35 * Math.sin(Math.PI * u)));
      });
      // 앞머리: 방울 셋이 출렁임 (다 차면 가라앉음)
      const on = cur >= 0 && btns[cur].classList.contains('on');
      const full = l + FW.v >= l + p.w - 1;
      const t = now();
      wave.forEach((c, k) => circ(c, right + Math.sin(t * 7.5 + k * 2.2) * p.h * 0.08, p.y - p.h / 2 + p.h * (0.18 + k * 0.32), on && !full ? p.h * 0.22 * q * tv : 0));
      // 글자: 분홍에 잠긴 부분만 검정 (앞머리보다 조금 뒤에서 자름 → 어두운 칸 위 검정 글자가 생기지 않음)
      if (cur >= 0 && on && arrived) {
        const fx = q > 0.98 && v > 0.9 ? right - l - p.h * 0.12 : -1;
        p.b.classList.add('gq-fill'); painted = cur;
        if (p.t) p.t.style.setProperty('--gq-f', f1(fx - p.t.offsetLeft) + 'px');
        if (p.ic) p.ic.classList.toggle('gq-ic', fx > p.ic.offsetLeft + p.ic.offsetWidth * 0.6);
      } else if (painted >= 0) { unpaint(painted); painted = -1; }
    }
    K.stage(groupEl, dt => {
      if (!moving()) { if (!idle) { vis.v = vis.t = 0; draw(); idle = true; } return; }
      if (!P[0].w) return;
      target();
      if (cur >= 0) {
        const b = btns[cur], on = b.classList.contains('on');
        if (on && !wasOn) { onAt = now(); dur = parseFloat(b.style.getPropertyValue('--dur')) || 2; }
        wasOn = on;
      } else wasOn = false;
      const p = P[cur >= 0 ? cur : Math.max(0, last)];
      if (p && p.w > 0) {
        const D = Math.hypot(Hx.v - home(p), Hy.v - p.y);
        if (cur >= 0) {
          if (!arrived && D < 2 && vis.v > 0.9) { arrived = true; wob.kick(9); QS.to(1); }
          const on = btns[cur].classList.contains('on');
          if (arrived && on) FW.to(lerp(p.h * 0.9, p.w + 1.5, clamp((now() - onAt) / dur, 0, 1)));
        } else if (now() - stopAt > 0.12) vis.to(0);
      }
      const on = cur >= 0 && btns[cur].classList.contains('on');
      if (!on && springs(...all) && vis.v < 0.01) { if (!idle) { draw(); idle = true; } return; }
      idle = false;
      all.forEach(s => s.step(dt));
      draw();
    });
  }

  // ------------------------------------------------------------ 연결
  if (want(4)) chain('favs', (groupEl, s, big) => favGroup(groupEl, s, big));
  chain('ready', api => {
    if (want(1)) nav(api);
    if (want(2)) mix(api);
    if (want(3)) play(api);
  });
})();
