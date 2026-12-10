// 2차 시안 공통 부품 — 스프링·쫀득한(구이) 필터·그리기 루프·자판 배치
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const K = (window.KIT = {});

  K.svg = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  // 흐리게 → 알파 문턱 → 원본을 위에 얹기: 가까운 원끼리 쫀득하게 붙음
  K.goo = (svg, id, blur = 10, mul = 24, off = -11) => {
    const defs = svg.querySelector('defs') || K.svg('defs', {}, svg);
    const f = K.svg('filter', { id, x: '-30%', y: '-30%', width: '160%', height: '160%', 'color-interpolation-filters': 'sRGB' }, defs);
    K.svg('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'b' }, f);
    K.svg('feColorMatrix', { in: 'b', mode: 'matrix', values: `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${mul} ${off}`, result: 'g' }, f);
    K.svg('feComposite', { in: 'SourceGraphic', in2: 'g', operator: 'atop' }, f);
    return f;
  };

  // 스프링 하나: v가 t를 따라감 (k 강성, c 감쇠)
  K.Spring = class {
    constructor(v = 0, k = 180, c = 13) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.c = c; }
    to(t) { this.t = t; return this; }
    kick(dv) { this.vel += dv; return this; }
    step(dt) {
      if (reduce.matches) { this.v = this.t; this.vel = 0; return this.v; }
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) { const f = -this.k * (this.v - this.t) - this.c * this.vel; this.vel += f * h; this.v += this.vel * h; }
      return this.v;
    }
    get rest() { return Math.abs(this.v - this.t) < 1e-3 && Math.abs(this.vel) < 1e-3; }
  };

  // 한 개의 그리기 루프 (탭이 가려지면 쉼)
  const jobs = new Set();
  let last = 0, raf = 0;
  const frame = now => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    jobs.forEach(f => f(dt, now / 1000));
    raf = jobs.size ? requestAnimationFrame(frame) : 0;
  };
  K.loop = f => { jobs.add(f); if (!raf) { last = 0; raf = requestAnimationFrame(frame); } return () => jobs.delete(f); };
  K.reduced = () => reduce.matches;

  // 세션 하나에서 자판으로 칠 수 있는 소리 목록
  K.keysFor = (s, D) => {
    if (s.kind === 'keys') return D.keys.map(k => ({ key: k.key, id: k.id, src: k.src, rate: k.rate }));
    return (s.pads || []).map(p => ({ key: p.key, id: p.id, src: p.src, rate: 1 }));
  };

  // 지금 화면 가운데를 지나는 구역
  K.watch = (els, cb, margin = '-45% 0px -45% 0px') => {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && cb(e.target)), { rootMargin: margin });
    els.forEach(e => io.observe(e));
    return io;
  };


  // 공 하나: 위치·크기 모두 스프링 (SVG 원)
  K.Ball = class {
    constructor(g, x, y, r, fill, k = 170, c = 12) {
      this.x = new K.Spring(x, k, c); this.y = new K.Spring(y, k, c); this.r = new K.Spring(r, 260, 10);
      this.el = K.svg('circle', { cx: x, cy: y, r, fill }, g);
    }
    step(dt) {
      this.el.setAttribute('cx', this.x.step(dt).toFixed(1));
      this.el.setAttribute('cy', this.y.step(dt).toFixed(1));
      this.el.setAttribute('r', Math.max(0, this.r.step(dt)).toFixed(1));
    }
  };
  // 튀어 나갔다 작아지며 사라지는 방울
  K.Drop = class {
    constructor(g, x, y, r, vx, vy, fill, shrink = 30, drag = 3.2) {
      Object.assign(this, { x, y, r, vx, vy, shrink, drag }); this.el = K.svg('circle', { cx: x, cy: y, r, fill }, g);
    }
    step(dt) {
      const f = Math.exp(-this.drag * dt); this.vx *= f; this.vy *= f;
      this.x += this.vx * dt; this.y += this.vy * dt; this.r -= this.shrink * dt;
      if (this.r <= .4) { this.el.remove(); return false; }
      this.el.setAttribute('cx', this.x.toFixed(1)); this.el.setAttribute('cy', this.y.toFixed(1)); this.el.setAttribute('r', this.r.toFixed(1));
      return true;
    }
  };
  // 보이는 판만 움직이기
  const stages = [];
  const seen = new IntersectionObserver(es => es.forEach(e => stages.forEach(s => { if (s.el === e.target) s.on = e.isIntersecting; })), { rootMargin: '15% 0px' });
  K.stage = (el, step) => { const s = { el, step, on: false }; stages.push(s); seen.observe(el); return s; };
  K.loop((dt, t) => stages.forEach(s => s.on && s.step(dt, t)));

  K.h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  K.pct = (v, of) => (v / of * 100) + '%';

  // 짧은 꾹 누름: 마우스는 누르는 순간, 자판(Enter·Space)은 click으로
  K.press = (el, fn) => {
    el.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); fn(e); });
    el.addEventListener('click', e => { if (e.detail === 0) fn(e); });
  };

  // FINAL MIX 공통: 불러오기·재생·시간
  K.mixer = (D, onProgress) => {
    const m = new FG.Mixer(D.stems.map(x => ({ ...x })));
    let loading = null;
    m.ensure = () => loading || (loading = m.load(onProgress));
    m.press = async () => { FG.ctx(); await m.ensure(); m.toggle(); };
    return m;
  };

  K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
})();
