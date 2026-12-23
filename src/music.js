// 배경음악과 효과음. 음원 파일 없이 Web Audio로 그 자리에서 연주한다.
// 곡: bars는 마디마다의 코드, lead는 마디마다의 멜로디다. 멜로디 한 칸은 8분음표, '-'는 끌기, '.'은 쉼표.
const MUSIC = (() => {
  const CHORDS = { Am: 'A3 C4 E4', F: 'F3 A3 C4', C: 'G3 C4 E4', G: 'G3 B3 D4', Dm: 'A3 D4 F4', E: 'G#3 B3 E4', Bb: 'F3 Bb3 D4', Gm: 'G3 Bb3 D4', A: 'A3 C#4 E4', Em: 'G3 B3 E4', B: 'F#3 B3 D#4' };
  const ROOTS = { Am: 'A2', F: 'F2', C: 'C3', G: 'G2', Dm: 'D2', E: 'E2', Bb: 'Bb2', Gm: 'G2', A: 'A2', Em: 'E2', B: 'B2' };
  const SONGS = {
    // 1막: 밤의 서버실. 오래 들어도 거슬리지 않게 느리고 비어 있다
    room: {
      bpm: 88, arp: [0, 1, 2, 1, 0, 1, 2, 1], bass: 'r . . . r . . .', drums: '. . h . . . h .', arpGain: .05,
      bars: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'E', 'Am', 'F', 'C', 'G', 'Dm', 'F', 'E', 'E', 'F', 'G', 'Am', 'Am', 'F', 'G', 'C', 'E'],
      lead: ['', '', '', '', '', '', '', '',
        'E5 - - D5 C5 - A4 -', 'C5 - - - . . A4 C5', 'E5 - - D5 E5 - G5 -', 'D5 - - - . . . .',
        'F5 - - E5 D5 - A4 -', 'C5 - - D5 C5 - A4 -', 'B4 - - - - - G#4 -', 'E4 - - - . . . .',
        'A4 - C5 - A4 - - .', 'B4 - D5 - B4 - - .', 'C5 - - B4 A4 - - -', '. . . . . . . .',
        'A4 - C5 - F5 - - E5', 'D5 - - B4 G4 - - -', 'E5 - - D5 C5 - - -', 'B4 - - - . . . .'],
    },
    // 2막: 무대 뒤. 조금 더 빠르고 장난스럽다
    hall: {
      bpm: 106, arp: [0, 2, 1, 2, 0, 2, 1, 2], bass: 'r . r . o . r .', drums: 'k . h . s . h h', arpGain: .045,
      bars: ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'C', 'Bb', 'A', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'C', 'Bb', 'A', 'F', 'C', 'Gm', 'Dm', 'Bb', 'F', 'Gm', 'A'],
      lead: ['', '', '', '',
        'D5 - F5 - A5 - - F5', 'E5 - C5 - G4 - - .', 'D5 - - F5 D5 - Bb4 -', 'C#5 - - - . . . .',
        'A4 - D5 - F5 - E5 D5', 'D5 - Bb4 - F4 - - .', 'G4 - Bb4 - D5 - - C5', 'C#5 - A4 - E4 - - .',
        'D5 - F5 - A5 - - F5', 'G5 - E5 - C5 - - .', 'F5 - D5 - Bb4 - C5 D5', 'E5 - C#5 - A4 - - .',
        'A5 - - G5 F5 - C5 -', 'G5 - - F5 E5 - - .', 'D5 - G5 - Bb5 - - A5', 'A5 - F5 - D5 - - .',
        'F5 - D5 - F5 - Bb5 -', 'A5 - - G5 F5 - - .', 'G5 - F5 - D5 - Bb4 -', 'A4 - - - . . . .'],
    },
    // 반전: 모두 같은데 틀렸다
    twist: {
      bpm: 118, arp: [0, 0, 1, 0, 0, 2, 1, 0], bass: 'r r . r r . r .', drums: 'k . h k . h s h', arpGain: .05,
      bars: ['Em', 'Em', 'C', 'B', 'Em', 'Em', 'F', 'B', 'Am', 'Em', 'C', 'B', 'Am', 'Em', 'F', 'B'],
      lead: ['', '', '', '',
        'E5 - - . G5 - F#5 -', 'E5 - - . B4 - - .', 'A4 - C5 - F5 - - E5', 'D#5 - - - . . . .',
        'C5 - E5 - A5 - - .', 'G5 - E5 - B4 - - .', 'C5 - E5 - G5 - E5 -', 'F#5 - - - D#5 - - .',
        'E5 - C5 - A4 - - .', 'B4 - E5 - G5 - - .', 'A5 - F5 - C5 - - .', 'B4 - D#5 - F#5 - - .'],
    },
    // 결말: 요키가 돌아왔다
    end: {
      bpm: 138, arp: [0, 1, 2, 1, 0, 1, 2, 1], bass: 'r . o . r . o .', drums: 'k h s h k k s h', arpGain: .05,
      bars: ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'G', 'Am', 'F', 'Dm', 'G', 'C', 'C'],
      lead: ['G4 - C5 - E5 - G5 -', 'D5 - - B4 G4 - - .', 'C5 - E5 - A5 - G5 E5', 'F5 - - E5 C5 - - .',
        'E5 - G5 - C6 - - G5', 'B5 - G5 - D5 - - .', 'A5 - F5 - C5 - F5 A5', 'G5 - - - . . . .',
        'G4 - C5 - E5 - G5 -', 'D5 - - B4 G4 - - .', 'C5 - E5 - A5 - G5 E5', 'F5 - A5 - C6 - - .',
        'D5 - F5 - A5 - - F5', 'G5 - B5 - D6 - B5 -', 'C6 - - - G5 - E5 -', 'C5 - - - . . . .'],
    },
  };

  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = (n) => {
    const [, l, a, o] = n.match(/^([A-G])([#b]?)(\d)$/);
    return 440 * 2 ** ((SEMI[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + (o - 4) * 12 - 9) / 12);
  };
  const waves = new WeakMap();
  const pulse = (ac) => {
    if (!waves.has(ac)) {
      const re = new Float32Array(24), im = new Float32Array(24);
      for (let k = 1; k < 24; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * .25);
      waves.set(ac, ac.createPeriodicWave(re, im));
    }
    return waves.get(ac);
  };
  const tone = (ac, to, f, t, len, vol, type) => {
    const o = ac.createOscillator(), v = ac.createGain();
    if (type === 'pulse') o.setPeriodicWave(pulse(ac)); else o.type = type;
    o.frequency.value = f;
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(vol, t + .008);
    v.gain.setTargetAtTime(vol * .55, t + .03, .12);
    v.gain.setTargetAtTime(0, t + len * .85, .03);
    o.connect(v).connect(to);
    o.start(t); o.stop(t + len + .2);
  };
  const noises = new WeakMap();
  const hit = (ac, to, kind, t) => {
    if (kind === 'k') {
      const o = ac.createOscillator(), v = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .1);
      v.gain.setValueAtTime(.22, t); v.gain.exponentialRampToValueAtTime(.001, t + .14);
      o.connect(v).connect(to); o.start(t); o.stop(t + .15);
      return;
    }
    if (!noises.has(ac)) {
      const b = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate), d = b.getChannelData(0);
      let r = 1; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = r / 1073741823.5 - 1; }
      noises.set(ac, b);
    }
    const n = ac.createBufferSource(), q = ac.createBiquadFilter(), v = ac.createGain(), len = kind === 's' ? .12 : .035;
    n.buffer = noises.get(ac); q.type = kind === 's' ? 'bandpass' : 'highpass'; q.frequency.value = kind === 's' ? 1800 : 6500;
    v.gain.setValueAtTime(kind === 's' ? .1 : .03, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    n.connect(q).connect(v).connect(to); n.start(t); n.stop(t + len);
  };
  // 한 칸(8분음표)을 연주한다
  const playStep = (ac, to, song, i, t) => {
    const s = SONGS[song], bar = Math.floor(i / 8) % s.bars.length, k = i % 8, len = 30 / s.bpm, chord = s.bars[bar];
    tone(ac, to, hz(CHORDS[chord].split(' ')[s.arp[k]]), t, len * .9, s.arpGain, 'square');
    const b = s.bass.split(' ')[k];
    if (b !== '.') tone(ac, to, hz(ROOTS[chord]) * (b === 'o' ? 2 : 1), t, len * 1.7, .16, 'triangle');
    const d = s.drums.split(' ')[k];
    if (d !== '.') hit(ac, to, d, t);
    const l = s.lead[bar] && s.lead[bar].split(' ');
    if (l && l[k] !== '-' && l[k] !== '.') { let n = 1; while (l[k + n] === '-') n++; tone(ac, to, hz(l[k]), t, len * n * .95, .09, 'pulse'); }
  };
  const FX = {
    open: [['C5', 0], ['E5', .07], ['G5', .14], ['C6', .21]],
    wrong: [['E3', 0], ['Eb3', .12]],
    talk: [['A5', 0]],
  };

  let ac = null, out = null, bus = null, now = null, i = 0, at = 0, timer = 0;
  let level = .5, on = true;
  const apply = () => { if (out) out.gain.setTargetAtTime(on ? level : 0, ac.currentTime, .03); };
  const pump = () => {
    if (!now || !bus || ac.state !== 'running') return;
    if (at < ac.currentTime) at = ac.currentTime + .05;
    while (at < ac.currentTime + .3) { playStep(ac, bus, now, i, at); at += 30 / SONGS[now].bpm; i++; }
  };
  return {
    SONGS, CHORDS, playStep,
    // 브라우저는 사용자가 누른 뒤에만 소리를 허용한다
    wake() {
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        ac = new A(); out = ac.createGain(); out.gain.value = on ? level : 0; out.connect(ac.destination); this.route();
      }
      if (ac.state === 'suspended' && !document.hidden) ac.resume();
      if (!timer) timer = setInterval(pump, 80);
    },
    play(song) {
      if (song === now) return;
      now = song; i = 0; at = 0;
      if (!ac) return;
      this.route();
    },
    // 지금 곡의 통로를 새로 만들고 앞 곡은 줄이며 끈다
    route() {
      if (bus) { const old = bus; old.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => old.disconnect(), 1500); }
      bus = null;
      if (now) { bus = ac.createGain(); bus.connect(out); at = ac.currentTime + .4; }
    },
    fx(name) { if (ac && ac.state === 'running') for (const [n, d] of FX[name]) tone(ac, out, hz(n), ac.currentTime + d, name === 'talk' ? .04 : .12, name === 'talk' ? .04 : .12, name === 'wrong' ? 'square' : 'pulse'); },
    set(o) { if ('level' in o) level = o.level; if ('on' in o) on = o.on; apply(); },
    hide(h) { if (ac) { if (h) ac.suspend(); else ac.resume(); } },
    state: () => ({ song: now, running: ac?.state === 'running', step: i }),
  };
})();
