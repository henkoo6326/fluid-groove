// FLUID GROOVE 공통 소리 엔진 — Web Audio 한 개의 시계로 재생
// · 원샷(패드·줄·건반)은 겹쳐 울림(폴리포니), 누를 때마다 처음부터
// · MY FAV 프레이즈는 한 번에 하나, 다시 누르면 멈춤
// · FINAL MIX 다섯 트랙은 같은 시각에 시작하고, 가장 긴 트랙이 끝나면 다 같이 처음으로
(() => {
  const D = window.FG_DATA || {};
  const FG = (window.FG = {});
  const listeners = {};
  FG.on = (t, f) => ((listeners[t] = listeners[t] || []).push(f), f);
  FG.emit = (t, d) => (listeners[t] || []).forEach(f => f(d));

  let ctx = null, master = null, analyser = null;
  const decoder = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
  const cache = new Map();

  FG.url = src => (/^(https?:|\.{1,2}\/|\/)/.test(src) ? src : (D.base || '') + src);
  FG.ctx = () => {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8; comp.knee.value = 6; comp.ratio.value = 5;
      master = ctx.createGain(); master.gain.value = 0.9;
      analyser = ctx.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.72;
      master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  FG.master = () => (FG.ctx(), master);
  FG.analyser = () => (FG.ctx(), analyser);

  FG.load = src => {
    const u = FG.url(src);
    if (!cache.has(u)) {
      cache.set(u, fetch(u)
        .then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.arrayBuffer(); })
        .then(ab => new Promise((ok, no) => decoder.decodeAudioData(ab, ok, no))));
    }
    return cache.get(u);
  };
  FG.preload = list => Promise.all(list.map(s => FG.load(s).catch(() => null)));

  // 원샷
  FG.hit = async (src, o = {}) => {
    const c = FG.ctx();
    const buf = await FG.load(src);
    const s = c.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = o.rate || 1;
    const g = c.createGain();
    g.gain.value = o.gain == null ? 1 : o.gain;
    s.connect(g); g.connect(o.out || master);
    s.start();
    const voice = {
      src: s, gain: g, duration: buf.duration / (o.rate || 1),
      stop(t = 0.05) { const n = c.currentTime; g.gain.setTargetAtTime(0, n, t / 3); try { s.stop(n + t); } catch (e) {} }
    };
    FG.emit('hit', { src, id: o.id, group: o.group, voice });
    return voice;
  };

  // MY FAV 프레이즈
  let phrase = null;
  FG.phrase = async (src, o = {}) => {
    if (phrase && phrase.src === src) {
      phrase.voice.stop(0.12); const was = phrase; phrase = null;
      FG.emit('phrase', { src, on: false, id: was.id });
      return false;
    }
    if (phrase) { phrase.voice.stop(0.12); FG.emit('phrase', { src: phrase.src, on: false, id: phrase.id }); }
    const voice = await FG.hit(src, { gain: 0.95, id: o.id, group: 'phrase' });
    const me = (phrase = { src, voice, id: o.id });
    voice.src.onended = () => { if (phrase === me) { phrase = null; FG.emit('phrase', { src, on: false, id: o.id }); } };
    FG.emit('phrase', { src, on: true, id: o.id, duration: voice.duration });
    return true;
  };
  FG.stopPhrase = () => { if (phrase) { phrase.voice.stop(0.1); FG.emit('phrase', { src: phrase.src, on: false, id: phrase.id }); phrase = null; } };

  // 소리 크기(0~1)와 주파수
  const td = new Float32Array(2048), fd = new Uint8Array(1024);
  FG.level = () => {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(td);
    let s = 0; for (let i = 0; i < td.length; i++) s += td[i] * td[i];
    return Math.min(1, Math.sqrt(s / td.length) * 3.2);
  };
  FG.spectrum = () => { if (analyser) analyser.getByteFrequencyData(fd); return fd; };

  // 파형 봉우리(그리기용)
  FG.peaks = (buf, n) => {
    const ch = buf.getChannelData(0), step = Math.floor(ch.length / n), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step, e = j + step; j < e; j += 8) { const v = Math.abs(ch[j]); if (v > m) m = v; } out[i] = m; }
    return out;
  };

  // FINAL MIX
  FG.Mixer = class {
    constructor(stems) {
      this.stems = stems.map(s => ({ ...s, muted: false, solo: false, node: null, gain: null, buf: null }));
      this.playing = false; this.offset = 0; this.duration = 0; this.ready = false;
    }
    async load(onProgress) {
      let n = 0;
      await Promise.all(this.stems.map(async s => { s.buf = await FG.load(s.src); onProgress && onProgress(++n / this.stems.length); }));
      this.duration = Math.max(...this.stems.map(s => s.buf.duration));
      this.ready = true; FG.emit('mix', this); return this;
    }
    audible(s) { return this.stems.some(x => x.solo) ? s.solo : !s.muted; }
    play() {
      if (!this.ready || this.playing) return;
      FG.stopPhrase();
      const c = FG.ctx(), t0 = c.currentTime + 0.06;
      this.startAt = t0 - this.offset;
      this.stems.forEach(s => {
        if (!s.gain) {
          s.gain = c.createGain(); s.gain.connect(master);
          s.an = c.createAnalyser(); s.an.fftSize = 512; s.an.smoothingTimeConstant = 0.6; s.an.connect(s.gain);
          s.td = new Float32Array(512);
        }
        s.gain.gain.value = this.audible(s) ? 1 : 0;
        if (this.offset < s.buf.duration) {
          const n = c.createBufferSource(); n.buffer = s.buf; n.connect(s.an); n.start(t0, this.offset); s.node = n;
        }
      });
      this.playing = true; FG.emit('mix', this); this.tick();
    }
    pause() {
      if (!this.playing) return;
      this.offset = this.time();
      this.stems.forEach(s => { try { s.node && s.node.stop(); } catch (e) {} s.node = null; });
      this.playing = false; FG.emit('mix', this);
    }
    toggle() { this.playing ? this.pause() : this.play(); }
    // 트랙 하나의 소리 크기(0~1) — 꺼 둔 트랙도 재는 값(소리는 안 나도 움직임은 보여 줄 수 있게)
    levelOf(id) {
      const s = this.stems.find(x => x.id === id);
      if (!s || !s.an || !this.playing) return 0;
      s.an.getFloatTimeDomainData(s.td);
      let m = 0; for (let i = 0; i < s.td.length; i++) m += s.td[i] * s.td[i];
      return Math.min(1, Math.sqrt(m / s.td.length) * 4);
    }
    seek(t) { const was = this.playing; if (was) this.pause(); this.offset = Math.max(0, Math.min(t, this.duration - 0.05)); was ? this.play() : FG.emit('mix', this); }
    time() { return this.playing ? Math.max(0, Math.min(FG.ctx().currentTime - this.startAt, this.duration)) : this.offset; }
    set(id, key, val) {
      const s = this.stems.find(x => x.id === id); if (!s) return;
      s[key] = val == null ? !s[key] : val;
      const c = FG.ctx();
      this.stems.forEach(x => x.gain && x.gain.gain.setTargetAtTime(this.audible(x) ? 1 : 0, c.currentTime, 0.012));
      FG.emit('mix', this);
    }
    tick() {
      if (!this.playing) return;
      if (this.time() >= this.duration - 0.03) { this.pause(); this.offset = 0; this.play(); return; }
      FG.emit('mixtime', this);
      requestAnimationFrame(() => this.tick());
    }
  };
  FG.clock = t => { t = Math.max(0, t | 0); return String((t / 60) | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

  // 줄 긁기: 누른 채로 지나가는 줄마다 한 번씩 (마우스·터치 모두)
  // anywhere: 원본처럼 화면 어디서든 마우스를 누른 채 줄 위로 들어오면 울림 (줄 밖에서 눌러 쓸어내려도 됨)
  // 쓸어 치는 동안엔 화면 글자가 같이 선택되거나 그림이 끌려가지 않게 (누르고 있는 동안만)
  const strumLock = on => {
    if (on && !document.getElementById('fg-strum-css')) {
      const st = document.createElement('style'); st.id = 'fg-strum-css';
      st.textContent = 'html.fg-strum, html.fg-strum * { -webkit-user-select: none !important; user-select: none !important; -webkit-user-drag: none !important; }';
      document.head.appendChild(st);
    }
    document.documentElement.classList.toggle('fg-strum', on);
    if (on) { const sel = getSelection && getSelection(); if (sel && !sel.isCollapsed) sel.removeAllRanges(); }
  };
  FG.strum = (root, selector, onString, opts = {}) => {
    let down = false, last = null;
    const pick = e => { const el = document.elementFromPoint(e.clientX, e.clientY); const s = el && el.closest(selector); return s && root.contains(s) ? s : null; };
    root.style.touchAction = 'none';
    root.addEventListener('pointerdown', e => { if (e.button > 0) return; down = true; strumLock(true); last = pick(e); if (last) onString(last, e); try { root.setPointerCapture(e.pointerId); } catch (x) {} });
    const move = e => { if (!down) return; const s = pick(e); if (s && s !== last) { last = s; onString(s, e); } else if (!s) last = null; };
    root.addEventListener('pointermove', move);
    const end = () => { if (down) strumLock(false); down = false; last = null; };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end); window.addEventListener('blur', end);
    if (opts.anywhere) {
      document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !root.contains(e.target) && !(e.target.closest && e.target.closest('input, textarea, select, [contenteditable]'))) { down = true; last = null; strumLock(true); } });
      document.addEventListener('dragstart', e => { if (down) e.preventDefault(); });
      document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !root.contains(e.target)) { if (down && !(e.buttons & 1)) end(); else move(e); } });
      document.addEventListener('pointerup', end);
      document.addEventListener('mouseleave', end);
    }
  };

  // 컴퓨터 자판 (누르고 있는 동안 반복 없음, 입력창에선 무시)
  FG.keys = map => {
    window.addEventListener('keydown', e => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName)) return;
      const f = map(e.key.toLowerCase(), e); if (f) e.preventDefault();
    });
  };

  // 첫 터치에서 소리 장치를 깨움(iOS 대응)
  const wake = () => { FG.ctx(); window.removeEventListener('pointerdown', wake, true); window.removeEventListener('keydown', wake, true); };
  window.addEventListener('pointerdown', wake, true);
  window.addEventListener('keydown', wake, true);
})();
