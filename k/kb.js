// 건반 누르기 g2 누른 만큼: 누른 자리(손끝·마우스 끝)에 분홍 자국이 부풀고, 누르고 있는 동안 건반을 따라 커짐
// 손을 떼거나 다른 건반으로 옮기는 순간 위아래로 튀며 그 점으로 오므라듦. 자판은 키를 누르고 있는 동안, 재생은 0.14초
// window.KX 훅(ready·focus)으로 건반의 _hit을 감쌈. 움직임 줄이기를 켜면 아무것도 바꾸지 않음
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('kb-g2');

  const K = window.KIT;
  const PINK = '#ff007f';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const f1 = n => (Math.round(n * 10) / 10).toString();
  let uid = 0;

  // 훅 잇기 (goo.js·fav.js 훅을 지우지 않음)
  const KX = window.KX = window.KX || {};
  const chain = (name, fn) => {
    const d = Object.getOwnPropertyDescriptor(KX, name);
    if (d && d.set) { KX[name] = fn; return; }
    const prev = KX[name];
    KX[name] = (...a) => { if (prev) { try { prev(...a); } catch (e) { console.error(e); } } fn(...a); };
  };
  const goo = (svg, blur) => {
    const defs = svg.querySelector('defs') || svg.insertBefore(K.svg('defs'), svg.firstChild);
    const id = 'kb' + (++uid);
    const f = K.svg('filter', { id, filterUnits: 'userSpaceOnUse', x: -300, y: -400, width: 3000, height: 1400, 'color-interpolation-filters': 'sRGB' }, defs);
    K.svg('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'b' }, f);
    K.svg('feColorMatrix', { in: 'b', mode: 'matrix', values: '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9', result: 'g' }, f);
    K.svg('feComposite', { in: 'SourceGraphic', in2: 'g', operator: 'atop' }, f);
    return { id, url: `url(#${id})`, defs };
  };
  const layer = (host, cls) => {
    const svg = K.svg('svg', { class: 'kb-l ' + cls, 'aria-hidden': 'true', focusable: 'false' });
    host.appendChild(svg);
    return svg;
  };
  // host 안에서 el의 자리
  const box = (el, host) => {
    const a = host.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
  };
  const big = el => !!el.closest('.sheet');

  /* ---------------------------------------- b·c 공용: 건반 모양 안에서만 그리는 층 */
  // 흰 건반 층은 검은 건반 밑(z 1), 검은 건반 층은 그 위(z 3). 쫀득 필터는 잘라 내기 안쪽에 걸어 모양이 건반 밖으로 안 넘침
  const octs = new WeakMap();
  function octHost(oct) {
    if (octs.has(oct)) return octs.get(oct);
    const lo = layer(oct, 'kb-lo'), hi = layer(oct, 'kb-hi');
    const sc = big(oct) ? 1 : 0.6;
    const H = { lo, hi, fl: goo(lo, 3 * sc), fh: goo(hi, 2.4 * sc), act: new Map() };
    K.stage(oct, dt => {
      H.act.forEach((o, el) => { if (!o.step(dt)) { o.g.remove(); o.clip.remove(); H.act.delete(el); } });
    });
    octs.set(oct, H);
    return H;
  }
  function keyLayer(el) {
    const oct = el.closest('.oct');
    if (!oct) return null;
    const H = octHost(oct), blk = el.classList.contains('blk');
    let o = H.act.get(el);
    if (!o) {
      const svg = blk ? H.hi : H.lo, fx = blk ? H.fh : H.fl;
      const cid = 'kbc' + (++uid);
      const clip = K.svg('clipPath', { id: cid }, fx.defs);
      const cp = K.svg('path', {}, clip);
      const g = K.svg('g', { 'clip-path': `url(#${cid})` }, svg);
      const gg = K.svg('g', { filter: fx.url, fill: PINK }, g);
      o = { g, gg, clip, cp, blk, t: 0, ph: Math.random() * 6 };
      H.act.set(el, o);
    }
    // 윗변은 곧게, 앞 끝(아래)만 둥글게
    const b = o.b = box(el, oct), r = Math.min(o.blk ? 5 : 7, b.w / 2), X = b.x, Y = b.y, W = b.w, Hh = b.h;
    o.cp.setAttribute('d', `M${f1(X)} ${f1(Y)}H${f1(X + W)}V${f1(Y + Hh - r)}A${r} ${r} 0 0 1 ${f1(X + W - r)} ${f1(Y + Hh)}H${f1(X + r)}A${r} ${r} 0 0 1 ${f1(X)} ${f1(Y + Hh - r)}Z`);
    return o;
  }

  const now = () => performance.now() / 1000;

  /* ---------------------------------------- 손끝 자리 */
  // 손끝 자리(누른 채 움직이면 따라감)와 자판으로 누른 글자
  const P = { x: 0, y: 0, t: -1e9, down: false };
  let kdKey = null, kdT = -1e9;
  {
    addEventListener('pointerdown', e => { P.x = e.clientX; P.y = e.clientY; P.t = performance.now(); P.down = true; }, true);
    addEventListener('pointermove', e => { P.x = e.clientX; P.y = e.clientY; P.t = performance.now(); }, true);
    ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { P.down = false; }, true));
    addEventListener('blur', () => { P.down = false; kdKey = null; });
    addEventListener('keydown', e => { if (e.key && e.key.length === 1 && !e.repeat) { kdKey = e.key.toLowerCase(); kdT = performance.now(); } }, true);
    addEventListener('keyup', e => { if (e.key && e.key.toLowerCase() === kdKey) kdKey = null; }, true);
  }
  const inRect = (r, x, y) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2;
  // host 안에서 누른 자리: 방금 손끝이 이 건반 위였으면 그 점, 아니면(자판·재생) 앞쪽 가운데
  const at = (el, host) => {
    const r = el.getBoundingClientRect(), a = host.getBoundingClientRect(), blk = el.classList.contains('blk');
    if (performance.now() - P.t < 150 && inRect(r, P.x, P.y)) return { x: P.x - a.left, y: P.y - a.top, ptr: true };
    return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height * (blk ? 0.72 : 0.8), ptr: false };
  };
  const ease3 = q => 1 - Math.pow(1 - q, 3), sm = q => q * q * (3 - 2 * q);

  /* ------------------------------------------------------------ g2 누른 만큼 */
  // 건반 안에서만. 누르는 순간엔 작게 부풀고, 누르고 있는 동안 건반을 따라 위아래로 계속 번져 커짐(가장자리가 천천히 돌며 출렁)
  // 손을 떼거나 다른 건반으로 옮기는 순간 위아래로 튀며 그 점으로 오므라듦. 자판은 키를 누르고 있는 동안, 재생은 0.14초
  function soak(el) {
    const o = keyLayer(el);
    if (!o) return;
    const bb = o.b, org = at(el, el.closest('.oct'));
    const r0 = bb.w * (o.blk ? 0.5 : 0.42), rmax = Math.max(r0 * 1.2, Math.min(bb.h * (o.blk ? 0.5 : 0.4), bb.w * 2.6));
    const ptr = org.ptr && P.down, key = !org.ptr && kdKey && performance.now() - kdT < 150 ? kdKey : null;
    if (!o.sk) {
      o.sk = [];
      o.step = dt => {
        for (let i = o.sk.length; i--;) {
          const s = o.sk[i];
          s.age += dt;
          if (s.rel === null) {
            const on = s.ptr ? P.down && inRect(el.getBoundingClientRect(), P.x, P.y) : s.key ? kdKey === s.key : s.age < 0.14;
            if (on) { s.held += dt; s.R.to(s.r0 + (s.rmax - s.r0) * (1 - Math.exp(-s.held / 0.75))); }
            else release(s);
          }
          const R = Math.max(0, s.R.step(dt));
          if (s.rel === null) {
            const rr = R * (1 + 0.035 * Math.sin(s.age * 9));
            s.c.setAttribute('cx', f1(s.x)); s.c.setAttribute('cy', f1(s.y)); s.c.setAttribute('r', f1(rr));
            s.lob.forEach((c, k) => { const a = s.age * 1.3 + k * Math.PI * 2 / 3; c.setAttribute('cx', f1(s.x + Math.cos(a) * rr * 0.78)); c.setAttribute('cy', f1(s.y + Math.sin(a) * rr * 0.78)); c.setAttribute('r', f1(rr * 0.36)); });
            continue;
          }
          s.rel += dt;
          const q = s.rel;
          if (q > 0.56) { s.c.remove(); s.lob.forEach(c => c.remove()); s.sat.forEach(c => c.remove()); o.sk.splice(i, 1); continue; }
          const Rr = s.Rr * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, q / 0.12))) * (1 - sm(clamp((q - 0.08) / 0.42, 0, 1)));
          s.c.setAttribute('r', f1(Rr));
          s.lob.forEach(c => c.setAttribute('r', 0));
          const fly = ease3(Math.min(1, q / 0.18));
          s.sat.forEach((c, k) => {
            const d = s.Rr * 0.92 + s.w * (0.22 + 0.2 * (k % 3)) * fly, rs = q < 0.3 ? s.w * 0.13 * (1 - q / 0.3) : 0;
            c.setAttribute('cx', f1(s.x + Math.cos(s.ang[k]) * d)); c.setAttribute('cy', f1(s.y + Math.sin(s.ang[k]) * d)); c.setAttribute('r', f1(rs));
          });
        }
        return o.sk.length > 0;
      };
    }
    function release(s) {
      s.rel = 0; s.Rr = Math.max(s.r0 * 0.8, s.R.v);
      s.ang = Array.from({ length: 6 }, (_, k) => (k % 2 ? -1 : 1) * Math.PI / 2 + (Math.random() - 0.5) * 0.9);
      s.sat = s.ang.map(() => K.svg('circle', { r: 0 }, o.gg));
    }
    o.sk.forEach(s => { if (s.rel === null) release(s); });   // 같은 건반을 다시 누르면 앞 자국은 튀며 놓음
    const R = new K.Spring(r0 * 0.3, 300, 13);
    R.to(r0); R.kick(r0 * 7);
    o.sk.push({ x: org.x, y: org.y, r0, rmax, w: bb.w, age: 0, held: 0, rel: null, R, ptr, key, c: K.svg('circle', { cx: f1(org.x), cy: f1(org.y), r: 0 }, o.gg), lob: [0, 1, 2].map(() => K.svg('circle', { r: 0 }, o.gg)) });
  }

  const done = new WeakSet();
  let API = null;
  function scan() {
    if (!API) return;
    API.reg.forEach((set, key) => {
      if (!key.startsWith('keyboard:')) return;
      set.forEach(el => {
        if (done.has(el)) return;
        done.add(el);
        const orig = el._hit;
        el._hit = () => { orig(); soak(el); };
      });
    });
  }
  chain('ready', api => { API = api; scan(); });
  chain('focus', () => scan());
})();
