// FLUID GROOVE 공통 데이터 — 원본 사이트(original/)의 문구·소리를 옮겨 둔 것 (FINAL MIX의 개인 사진·이야기는 쓰지 않음)
window.FG_DATA = {
  base: 'assets/',
  intro: {
    key: 'FLUID GROOVE',
    title: 'More than a card :<br>Click to activate',
    body: '나의 밴드 경험이 만들어낸 <b>네 가지 핵심 사운드 모듈</b>을 소개합니다. 기록을 확인하고, <b>하나의 트랙으로 합쳐진</b> 음악을 감상하세요. 가장 개인적이면서도 기술적인 사운드 여정입니다.'
  },
  sessions: [
    {
      id: 'drum', no: '01', name: 'DRUM', card: 'drum.jpg',
      color: { bg: '#ececec', ink: '#050505', accent: '#ff007f' },
      lead: 'The pattern that made my heart pound.',
      body: 'Directly experience the fills and grooves I cherished and used most often in the sequencing UI.',
      tail: 'Find the core of the rhythm.',
      kind: 'pads',
      pads: [
        { id: 'crash', label: 'CRASH CYMBAL', src: 'drum/crash.m4a', key: 'q', x: .16, y: .2, r: 1.1 },
        { id: 'ride', label: 'RIDE CYMBAL', src: 'drum/ride.m4a', key: 'w', x: .84, y: .2, r: 1.1 },
        { id: 'htom', label: 'HIGH TOM', src: 'drum/hightom.m4a', key: 'e', x: .37, y: .36, r: .9 },
        { id: 'mtom', label: 'MIDDLE TOM', src: 'drum/midtom.m4a', key: 'r', x: .63, y: .36, r: .9 },
        { id: 'snare', label: 'SNARE', src: 'drum/snare.m4a', key: 'a', x: .26, y: .6, r: 1.2 },
        { id: 'hihat', label: 'HI-HAT', src: 'drum/hihat.m4a', key: 's', x: .5, y: .62, r: .9 },
        { id: 'ltom', label: 'LOW TOM', src: 'drum/lowtom.m4a', key: 'd', x: .74, y: .6, r: 1.2 },
        { id: 'hctrl', label: 'HI-HAT CTRL', src: 'drum/hihatctrl.m4a', key: 'z', x: .42, y: .86, r: .75, shape: 'pedal' },
        { id: 'kick', label: 'BASS DRUM', src: 'drum/bassdrum.m4a', key: 'x', x: .58, y: .86, r: .75, shape: 'pedal' }
      ],
      favs: [
        { label: 'Beat', src: 'beat.mp3' }, { label: 'Hi-Hat', src: 'hihat.mp3' },
        { label: 'Reset', src: 'snare.mp3' }, { label: 'Fill-in', src: 'fillin.mp3' }
      ],
      favTitle: 'MY BEAT', stem: 'drum-inst.m4a'
    },
    {
      id: 'guitar', no: '02', name: 'E. GUITAR', card: 'e.guitar.jpg',
      color: { bg: '#00ff00', ink: '#0b3d0b', accent: '#ff007f' },
      lead: 'The secret to my amp gain settings.',
      body: 'The signature riffs and special effect tones I enjoyed playing since high school band days are',
      tail: 'recreated on this page.',
      kind: 'strings',
      pads: [
        { id: 'E', label: 'E', src: 'Eguitar/E6.m4a', key: '1', w: 1 },
        { id: 'A', label: 'A', src: 'Eguitar/A5.m4a', key: '2', w: .86 },
        { id: 'D', label: 'D', src: 'Eguitar/D4.m4a', key: '3', w: .74 },
        { id: 'G', label: 'G', src: 'Eguitar/G3.m4a', key: '4', w: .62 },
        { id: 'B', label: 'B', src: 'Eguitar/B2.m4a', key: '5', w: .48 },
        { id: 'e', label: 'e', src: 'Eguitar/E1.m4a', key: '6', w: .38 }
      ],
      favs: [
        { label: 'G#m7', src: 'chords/G.mp3' }, { label: 'Asus2', src: 'chords/DF.mp3' },
        { label: 'Bsus4', src: 'chords/Em7.mp3' }, { label: 'C#m7', src: 'chords/Cadd9.mp3' }
      ],
      favTitle: 'MY RIFF', stem: 'guitar-inst.m4a'
    },
    {
      id: 'bass', no: '03', name: 'BASS', card: 'bass.jpg',
      color: { bg: '#050505', ink: '#ff007f', accent: '#ff007f' },
      lead: "The line that held the song's center.",
      body: 'Directly play and tune the essential basslines that were simple yet crucial in',
      tail: "defining the track's atmosphere.",
      kind: 'strings',
      pads: [
        { id: 'E', label: 'E', src: 'bass/E.m4a', key: '1', w: 1 },
        { id: 'A', label: 'A', src: 'bass/A.m4a', key: '2', w: .86 },
        { id: 'D', label: 'D', src: 'bass/D.m4a', key: '3', w: .72 },
        { id: 'G', label: 'G', src: 'bass/G.m4a', key: '4', w: .6 }
      ],
      favs: [
        { label: 'G#m7', src: 'bass/G.mp3' }, { label: 'C#m', src: 'bass/Walking.mp3' },
        { label: 'P.S.', src: 'bass/ChordTone.mp3' }, { label: 'C#m7', src: 'bass/FsharpPassing.mp3' }
      ],
      favTitle: 'MY BASSLINE', stem: 'bass-inst.m4a'
    },
    {
      id: 'keyboard', no: '04', name: 'KEYBOARD', card: 'keyboard.jpg',
      color: { bg: '#050505', ink: '#f5f5f5', accent: '#ff007f' },
      lead: 'The progressions that brought me comfort and inspiration.',
      body: 'Analyze my favorite chord progressions that underpinned countless band songs and',
      tail: 'try laying your own melody over them.',
      kind: 'keys',
      favs: [
        { label: 'G#m7', src: 'keyboard/Gmaj7.mp3' }, { label: 'A', src: 'keyboard/A7sus4.mp3' },
        { label: 'Am7', src: 'keyboard/Bm7.mp3' }, { label: 'F', src: 'keyboard/Cadd9.mp3' }
      ],
      favTitle: 'MY CHORDS', stem: 'keyboard-inst.m4a'
    }
  ],
  // 건반: C3~B3 한 옥타브 샘플 + 위 옥타브는 재생 속도 2배(한 옥타브 위)
  keys: (() => {
    const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const file = n => 'keyboard/' + n.replace('#', 's') + '3.m4a';
    const low = ['z', 's', 'x', 'd', 'c', 'v', 'g', 'b', 'h', 'n', 'j', 'm'];
    const high = ['q', '2', 'w', '3', 'e', 'r', '5', 't', '6', 'y', '7', 'u'];
    const out = [];
    [0, 1].forEach(o => names.forEach((n, i) => out.push({
      id: n + (3 + o), note: n, black: n.includes('#'), src: file(n), rate: o ? 2 : 1, key: (o ? high : low)[i]
    })));
    return out;
  })(),
  stems: [
    { id: 'drum', label: 'DRUM', src: 'drum-inst.m4a' },
    { id: 'guitar', label: 'GUITAR', src: 'guitar-inst.m4a' },
    { id: 'bass', label: 'BASS', src: 'bass-inst.m4a' },
    { id: 'keyboard', label: 'KEYBOARD', src: 'keyboard-inst.m4a' },
    { id: 'vocal', label: 'VOCAL', src: 'vocal.m4a' }
  ],
  footer: {
    copy: '© 2025. HAEEUN KO. All Rights Reserved.',
    course: ['웹퍼블리싱 기초 기말고사', 'FLUID GROOVE'],
    term: ['2025학년도 2학기', '디지털미디어디자인과 | 22561005 | 고해은']
  }
};
