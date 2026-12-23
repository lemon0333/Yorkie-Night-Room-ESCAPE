{
const $ = (i) => document.getElementById(i);
const LIMIT = 120 * 60;
const KEY = 'last-sync-v2';
const HOT = { room: { monitor: [172, 105, 71, 43], photo: [105, 78, 60, 38], drawer: [224, 164, 51, 22], log: [129, 125, 36, 30], safe: [301, 154, 54, 45], tin: [299, 98, 29, 30], sheet: [247, 134, 42, 21], iron: [332, 108, 33, 20], bin: [231, 195, 36, 37], rack: [17, 38, 71, 155], door: [381, 45, 75, 149] }, hall: { reg: [160, 150, 124, 49], crate: [62, 150, 58, 46], scr: [146, 28, 132, 78], last: [146, 28, 132, 78], post: [64, 46, 64, 72], con: [292, 150, 58, 56], exit: [356, 58, 62, 128] } };
const DOGS = { o: '#fc8539', g: '#3fcf8a', p: '#a98bff', b: '#4ba6ff' };
const PHOTO = ['g', 'o', 'p', 'b'];
const RACK = [['o', '몽이'], ['g', '보리'], ['p', '초코'], ['b', '단추']];
const ACTORS = [['0a', '몽이'], ['5e', '보리'], ['c3', '초코'], ['f1', '단추']];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const hash = (s) => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return (x >>> 0).toString(36); };
const plain = (s) => (/^[A-Za-z0-9+/=]{24,}$/.test(s) ? new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))) : s);
const norm = (s) => s.trim().toUpperCase().replace(/[\s,]/g, '');

/* ---------- 상태 ---------- */
const fresh = () => ({ team: 0, t0: 0, end: 0, step: 0, twist: false, seen: {}, hints: {} });
let S = fresh();
const load = (d) => { if (d && typeof d.step === 'number') S = { ...fresh(), ...d }; };
try { load(JSON.parse(localStorage.getItem(KEY))); } catch { /* 저장소를 못 쓰면 새로 시작한다 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* 저장 없이 계속한다 */ } };
const step = () => STEPS[Math.min(S.step, STEPS.length - 1)];
const nHints = () => Object.values(S.hints).reduce((a, b) => a + b, 0);
const teamName = () => (S.team ? `${S.team}팀` : '혼자 연습');
let toys = new Set(), rk = null, un = null;

/* ---------- 도트 그림 ---------- */
const cv = $('cv'), g = cv.getContext('2d', { willReadFrequently: true });
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const E = (c, cx, cy, rx, ry, col) => { for (let y = -Math.floor(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .3)) ** 2))); R(c, cx - w, cy + y, w * 2 + 1, 1, col); } };
const px = (c, x, y, map, pal) => map.forEach((row, j) => [...row].forEach((k, i) => { if (pal[k]) R(c, x + i, y + j, 1, 1, pal[k]); }));
// 요키 초상화 48 × 48
const drawYorkie = (c) => {
  R(c, 0, 0, 48, 48, '#5b3350'); R(c, 0, 34, 48, 14, '#472640');
  for (const s of [0, 1]) { const X = (x, w) => (s ? 48 - x - w : x); for (let i = 0; i < 13; i++) R(c, X(8 + Math.floor(i / 5), 1), 4 + i, Math.min(10, 2 + i), 1, '#8a4b22') || (s && 0); for (let i = 0; i < 13; i++) { const w = Math.min(10, 2 + i), x = 8 + Math.floor(i / 5); R(c, X(x, w), 4 + i, w, 1, '#a65d2a'); if (i > 4) R(c, X(x + 2, w - 5), 4 + i, w - 5, 1, '#e8a08a'); } }
  E(c, 24, 42, 17, 9, '#55506a'); E(c, 24, 25, 17, 15, '#c9783a'); E(c, 24, 15, 13, 7, '#6a6480'); R(c, 11, 15, 26, 4, '#6a6480');
  for (const x of [11, 15, 20, 26, 31, 35]) R(c, x, 19, 2, 3, '#6a6480');
  E(c, 24, 34, 10, 9, '#f0b878'); R(c, 13, 32, 4, 9, '#e0a060'); R(c, 32, 32, 4, 9, '#e0a060');
  for (const x of [16, 19, 27, 30]) R(c, x, 41, 2, 3, '#e0a060');
  for (const x of [15, 29]) { R(c, x, 24, 5, 6, '#2a1420'); R(c, x + 1, 25, 2, 2, '#fff6e6'); }
  R(c, 21, 31, 7, 4, '#2a1420'); R(c, 22, 31, 2, 1, '#7a5a68'); R(c, 24, 35, 1, 3, '#2a1420'); R(c, 20, 38, 9, 1, '#2a1420'); R(c, 19, 37, 1, 1, '#2a1420'); R(c, 29, 37, 1, 1, '#2a1420'); R(c, 23, 39, 3, 3, '#e8637a');
  R(c, 18, 5, 5, 6, '#fc8539'); R(c, 26, 5, 5, 6, '#fc8539'); R(c, 23, 6, 3, 4, '#ffc08a');
};
// 되찾은 기억만큼 4 × 4 조각이 드러난다
const portrait = (id, n) => {
  const c = $(id).getContext('2d'); drawYorkie(c);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (((x * 7 + y * 5 + ((x * y) % 5) * 3) % 12) >= n) { R(c, x * 4, y * 4, 4, 4, (x + y) % 2 ? '#1a0f1d' : '#22142a'); if ((x * 3 + y * 7) % 5 === 0) R(c, x * 4 + 1, y * 4 + 1, 2, 1, '#5b3350'); }
};
const puppy = (c, x, y, collar) => px(c, x, y, ['b.......b', 'bb.ggg.bb', '.bgggggb.', '.bkgggkb.', '.bbtntbb.', '..ttttt..', '..ccccc..'], { b: '#a65d2a', g: '#6a6480', k: '#201018', t: '#f0b878', n: '#201018', c: collar });
const cursor = (c, x, y, col) => px(c, x, y, ['w....', 'cw...', 'ccw..', 'cccw.', 'ccw..', 'w.w..'], { w: '#fff6e6', c: col });

const bg = {};
const paint = (t) => {
  const done = (k) => STEPS.findIndex((s) => s.k === k) < S.step, blink = Math.floor(t * 2);
  const room = step().act === 1 || !S.t0;
  if (!bg.room) return;
  g.drawImage(room ? bg.room : bg.hall, 0, 0);
  if (room) {
    // 창밖
    for (const [x, y] of [[113, 31], [124, 28], [133, 36], [119, 41], [142, 46]]) R(g, x, y, 1, 1, '#ffe9b0'); E(g, 141, 34, 4, 4, '#ffe9b0'); R(g, 128, 27, 2, 37, '#4a2112');
    // 서버 랙
    for (let i = 0; i < 9; i++) { const y = 45 + i * 16; R(g, 23, y, 59, 12, '#4a3940'); R(g, 23, y, 59, 1, '#6d5660'); R(g, 23, y + 11, 59, 1, '#1d1418'); for (let k = 0; k < 4; k++) R(g, 27 + k * 6, y + 4, 3, 3, done('rack') ? '#3fcf8a' : (i * 3 + k + blink) % 5 ? '#6b4b45' : Object.values(DOGS)[k]); R(g, 56, y + 3, 22, 1, '#1d1418'); R(g, 56, y + 6, 22, 1, '#1d1418'); }
    // 사진, 칠판
    R(g, 108, 81, 54, 32, '#79bcc0'); R(g, 108, 104, 54, 9, '#5b9a72'); PHOTO.forEach((k, i) => puppy(g, 111 + i * 13, 96, DOGS[k]));
    R(g, 262, 34, 87, 53, '#efe3cc'); R(g, 268, 41, 34, 3, '#c94a19'); [58, 70, 48, 64].forEach((w, i) => R(g, 268, 51 + i * 8, w, 2, '#85736a')); R(g, 330, 74, 12, 2, '#3c9af1');
    // 책상 위
    R(g, 177, 110, 61, 33, '#2f2038'); [['o', 0], ['g', 1.6], ['p', 3.1], ['b', 4.7]].forEach(([k, o], i) => cursor(g, 184 + i * 13 + (calm ? 0 : Math.round(Math.sin(t + o) * 4)), 122 + (calm ? 0 : Math.round(Math.cos(t * 1.3 + o) * 6)), DOGS[k]));
    R(g, 129, 139, 36, 16, '#d8c6b2'); R(g, 129, 147, 36, 8, '#a8937e'); R(g, 134, 127, 26, 14, '#fff6e6'); for (let i = 0; i < 3; i++) R(g, 137, 130 + i * 3, 19 - i * 3, 1, '#a8937e'); R(g, 158, 142, 3, 2, '#3fcf8a');
    R(g, 252, 135, 32, 18, '#efe3cc'); R(g, 254, 137, 28, 14, '#fffaf0'); for (let i = 0; i < 4; i++) { R(g, 254 + i * 7, 137, 1, 14, '#b8651a'); R(g, 254, 137 + i * 4, 28, 1, '#b8651a'); } R(g, 248, 153, 40, 2, '#a8937e');
    // 서랍, 간식통, 와플 기계, 금고
    R(g, 243, 173, 14, 3, done('drawer') ? '#3fcf8a' : '#fdc433');
    px(g, 306, 111, ['ww......ww', 'wwwwwwwwww', '.wwwwwwww.', 'wwwwwwwwww', 'ww......ww'], { w: done('tin') ? '#8ee6b8' : '#ffe9c9' });
    R(g, 359, 118, 8, 3, '#fc8539'); R(g, 346, 123, 2, 2, done('iron') ? '#3fcf8a' : '#ff6b6f');
    E(g, 322, 177, 8, 8, '#dfe5da'); R(g, 321, 170, 2, 15, '#38514f'); R(g, 315, 176, 15, 2, '#38514f'); R(g, 338, 170, 4, 15, done('safe') ? '#3fcf8a' : '#dfe5da');
    // 휴지통, 빈 방석과 목걸이
    E(g, 249, 199, 17, 4, '#1d3f63'); if (!done('bin')) { E(g, 243, 196, 4, 4, '#c9e04b'); R(g, 252, 192, 7, 6, '#fff3e6'); }
    E(g, 175, 219, 32, 5, '#b2506c'); E(g, 175, 220, 9, 3, '#fc8539'); E(g, 175, 220, 6, 1, '#b2506c'); R(g, 174, 223, 4, 4, '#fdc433');
    if (blink % 2) for (const [x, y] of [[163, 209], [188, 207]]) R(g, x, y, 2, 2, '#ffe9b0');
    // 문
    R(g, 402, 64, 33, 22, '#33170e'); g.fillStyle = '#ffe2a8'; g.font = '8px Galmuri14'; R(g, 408, 70, 14, 3, '#ffe2a8'); px(g, 421, 67, ['w...', 'ww..', 'www.', 'wwww', 'www.', 'ww..', 'w...'], { w: '#ffe2a8' });
    R(g, 435, 130, 12, 20, '#2a1a17'); R(g, 439, 133, 4, 4, done('rack') ? '#3fcf8a' : '#ff6b6f'); for (let i = 0; i < 9; i++) R(g, 437 + (i % 3) * 3, 140 + Math.floor(i / 3) * 3, 2, 2, '#c5b09c');
  } else {
    // 커튼 주름
    for (const x0 of [0, 428]) for (let x = 0; x < 52; x += 9) { R(g, x0 + x, 17, 3, 168, '#741c30'); R(g, x0 + x + 5, 17, 2, 168, '#c04a58'); }
    for (let x = 0; x < 480; x += 16) { R(g, x, 0, 16, 14, '#8c2638'); E(g, x + 7, 14, 7, 4, '#a33446'); R(g, x + 15, 0, 1, 15, '#5e1626'); }
    // 무대 조명
    const lit = un ? un.v : done('con') ? ['꺼짐', '꺼짐', '꺼짐'] : UNDO.start;
    [178, 212, 246].forEach((x, i) => { R(g, x - 8, 17, 16, 8, '#2b2028'); R(g, x - 7, 25, 14, 2, lit[i] === '꺼짐' ? '#4a3844' : COLORS[lit[i]]); if (lit[i] !== '꺼짐') { g.globalAlpha = .16; for (let y = 27; y < 185; y += 2) R(g, x - 7 - (y - 27) * .12, y, 14 + (y - 27) * .24, 2, COLORS[lit[i]]); g.globalAlpha = 1; } });
    // 스크린
    R(g, 150, 32, 124, 70, done('con') || S.step >= 12 ? '#23182c' : '#e6dfcd');
    if (S.step >= 12) { g.font = '15px Galmuri14'; g.textAlign = 'center'; g.fillStyle = S.twist ? '#ff8f86' : '#8ee6b8'; g.fillText(FAKE, 212, 72); }
    else if (done('crate')) [78, 96, 60, 88, 40].forEach((w, i) => R(g, 160, 44 + i * 10, w, 3, i === 2 ? '#e8505b' : '#85736a'));
    else px(g, 199, 58, ['w......w', 'ww....ww', 'wwwwwwww', 'wkwwwwkw', 'wwwkkwww', '.wwwwww.'], { w: '#c9b79c', k: '#85736a' });
    // 포스터 여덟 장
    for (let i = 0; i < 8; i++) { const x = 69 + (i % 2) * 28, y = 51 + Math.floor(i / 2) * 16; R(g, x, y, 25, 13, done('scr') ? '#fff3d8' : '#d8bf96'); R(g, x + 3, y + 3, 17 - (i % 3) * 3, 2, '#a83246'); R(g, x + 3, y + 7, 11 + (i % 4) * 2, 2, '#85736a'); }
    // 접수대, 상자, 콘솔, 문
    R(g, 172, 140, 26, 11, '#fff6e6'); R(g, 174, 143, 18, 1, '#a8937e'); R(g, 174, 146, 14, 1, '#a8937e'); for (let i = 0; i < 4; i++) R(g, 212 + i * 14, 143, 10, 8, Object.values(DOGS)[i]) || R(g, 214 + i * 14, 146, 6, 3, '#fff6e6');
    px(g, 206, 170, ['w......w', 'ww....ww', 'wwwwwwww', 'wkwwwwkw', 'wwwkkwww', '.wwwwww.'], { w: '#fc8539', k: '#fff6e6' }); R(g, 222, 171, 24, 4, '#fc8539');
    R(g, 76, 164, 30, 16, '#1d1220'); for (let i = 0; i < 3; i++) R(g, 79, 167 + i * 4, done('reg') ? 20 - i * 4 : 8, 2, done('reg') ? '#3fcf8a' : '#55405a');
    for (let i = 0; i < 4; i++) R(g, 304 + i * 9, 155, 6, 4, Object.values(DOGS)[i]); E(g, 319, 121, 10, 10, '#1a1218'); E(g, 319, 121, 5, 5, '#5a4a56');
    R(g, 382, 118, 4, 10, '#ffe2a8'); R(g, 388, 118, 4, 10, '#ffe2a8'); R(g, 361, 48, 52, 9, '#2a1420'); R(g, 366, 51, 42, 3, S.end ? '#3fcf8a' : '#fc8539');
  }
};

/* ---------- pixelfx 효과 ---------- */
let fx = [];
const frame = PFX.createFrame(480, 248), out = new ImageData(480, 248);
const play = (mod, o) => { if (!calm) fx.push(PFX.createFx(mod, o)); };
let last = 0;
const tick = (ms) => {
  requestAnimationFrame(tick);
  if (ms - last < 32) return;
  const dt = Math.min(.1, (ms - last) / 1000); last = ms;
  paint(ms / 1000);
  if (fx.length) {
    const base = g.getImageData(0, 0, 480, 248);
    PFX.clearFrame(frame);
    for (const f of fx) { f.update(dt); f.draw(frame); }
    PFX.composite(frame, out.data, new Uint32Array(base.data.buffer));
    g.putImageData(out, 0, 0);
    fx = fx.filter((f) => !f.done());
  }
  if (cur === 'monitor') moveCursors(dt);
};
const sparkle = (k) => { const b = HOT[step().act === 1 ? 'room' : 'hall'][k]; if (b) play(PFX.fx.burst, { x: b[0] + b[2] / 2, y: Math.min(200, b[1] + b[3] / 2 + 20), palette: ['#3a1408', '#7a2c10', '#c4541a', '#fc8539', '#fdc433', '#ffe48a', '#fff6d8', '#ffffff'] }); };

/* ---------- 화면 ---------- */
let cur = null, pos = 0, run = true;
const CUR = [['b', 'M12 20C40-8 95 10 80 45 72 62 50 64 40 64 60 64 95 72 90 102 84 142 25 140 10 115', 30, 70], ['p', 'M80 12C30 20 8 70 12 95 16 140 88 140 88 95 88 60 25 60 13 92', 165, 30], ['g', 'M10 10H90L40 130', 300, 85], ['o', 'M12 40C12-5 90-5 88 42 86 75 30 100 10 130H92', 425, 40]].map(([k, d, x, y]) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); return { k, p, x, y }; });
const moveCursors = (dt) => {
  const m = $('mon'); if (!m) return;
  if (run) { pos = (pos + dt / 7) % 1; $('scrub').value = pos * 1000; }
  const c = m.getContext('2d'); R(c, 0, 0, 280, 130, '#1c1026');
  for (let x = 0; x < 280; x += 20) R(c, x, 0, 1, 130, '#261733'); for (let y = 0; y < 130; y += 20) R(c, 0, y, 280, 1, '#261733');
  for (const q of CUR) { const a = q.p.getPointAtLength(q.p.getTotalLength() * Math.min(1, pos / .88)); cursor(c, (q.x + a.x) / 2, (q.y + a.y) / 2, DOGS[q.k]); }
};
const dots = (s) => `<div class="dots" aria-label="변경 ${s.size}개">${RACK.map(([k]) => `<i style="${s.has(k) ? `background:${DOGS[k]};border-color:${DOGS[k]}` : ''}"></i>`).join('')}</div>`;
const newRack = () => ({ srv: new Set(), r: Object.fromEntries(RACK.map(([k]) => [k, new Set([k])])), b: { o: 2, g: 2, p: 1, b: 2 } });
const newUndo = () => ({ v: [...UNDO.start], left: UNDO.limit, at: Object.fromEntries(ACTORS.map(([a]) => [a, UNDO.log.filter((l) => l[0].endsWith(a))])) });
const cards = () => LAST.filter((c) => !S.team || c[4] === S.team);
const VIEW = {
  photo: () => `<canvas id="pcv" width="140" height="56" style="width:100%" role="img" aria-label="왼쪽부터 초록, 주황, 보라, 파랑 목걸이를 한 강아지 네 마리"></canvas><p style="margin-top:12px">왼쪽부터 보리(초록), 몽이(주황), 초코(보라), 단추(파랑).</p>`,
  monitor: () => `<p>커서의 지금 위치만 보이고, 지나간 자취는 남지 않는다.</p><canvas id="mon" width="280" height="130" role="img" aria-label="색이 다른 커서 네 개가 각자 숫자 모양으로 움직인다"></canvas><label style="display:block;margin-top:12px">재생 위치<input type="range" id="scrub" min="0" max="1000" value="0"></label><button id="pp">일시정지</button>`,
  log: () => `<p>금고 비밀번호의 각 자리를 누가 무엇으로 바꿨는지 찍혀 있다.</p>${table(['벽시계', 'TimeTicket', '자리', '값'], LOG)}`,
  tape: () => `<p>기록의 순서는 뒤섞여 있다. HEAD는 글의 맨 앞이다.</p>${tape(TAPE)}`,
  memo: () => '<div class="paper"><p>와플 기계 비밀번호는 이 네 칸의 값이야. 순서대로!</p><p class="big">B2, D4, A1, C5</p><p>- 몽이</p></div>',
  sheet: () => `<p>메모를 쓴 뒤에 시트가 이렇게 바뀌었다.</p><div class="paper"><ol style="margin:0;padding-left:24px"><li>3행 위에 새 행을 넣음</li><li>C열을 A열 앞으로 옮김</li><li>1행을 맨 아래로 옮김</li><li>맨 왼쪽에 새 열을 넣음</li></ol></div><p>지금 시트의 모습이다.</p>${table(['', 'A', 'B', 'C', 'D', 'E'], GRID.map((r, i) => [i + 1, ...r]), 'sheet')}`,
  vv: () => `<p>누가 누구의 소식을 어디까지 받았는지 적혀 있다.</p>${table(['받은 쪽', '0a 소식', '5e 소식', 'c3 소식'], SEEN)}`,
  cards: () => CARDS.map((c) => `<div class="card"><span>Change ${c[0]}</span><span>${c[1]}</span></div>`).join(''),
  last: () => `<p>${S.twist ? '다섯 방에 똑같이 떠 있는, 똑같이 틀린 암호다.' : '다섯 방에 똑같은 암호가 떠 있다.'}</p><div class="paper big">${FAKE}</div>${S.twist ? `<p>${S.team ? `${S.team}팀이 가진 기준점 카드 두 장이다. 다른 네 팀의 카드도 필요하다.` : '기준점 카드 열 장이다.'}</p>${table(['TimeTicket', '숫자', '왼쪽 기준점', '오른쪽 기준점'], cards().map((c) => c.slice(0, 4)))}` : ''}`,
  door: () => '<div class="paper"><p>출입문 Counter</p><p class="big">시작값 2000</p></div>',
  reg: () => `${table(['번호', ...SERVER.map((_, i) => i + 1)], [['올린 쪽', ...SERVER]])}${table(['이름', '체크포인트'], CHECK)}`,
  crate: () => `<div class="paper big">${HEX}</div>`,
  scr: () => `<p>기록은 일어난 순서대로다.</p>${tape(BLOCKS)}`,
  post: () => table(['포스터', '글자 폭', '상자 폭'], POSTERS.map((p) => [p[0], `${p[1]}px`, `${p[2]}pt`])),
  toys: () => `<p>꼬리표에는 삭제된 시각이 적혀 있다. 버려도 되는 것을 모두 고른다.</p><div class="toys">${TOYS.map(([n, t], i) => `<button data-toy="${i}" aria-pressed="${toys.has(i)}">${n}<br><span>${t}</span></button>`).join('')}</div><button class="go" id="gc">고른 것 버리기</button><p class="msg" role="status"></p>`,
  rack: () => { rk ??= newRack(); return `<div class="rep" style="margin-bottom:10px">서버${dots(rk.srv)}</div><div class="reps">${RACK.map(([k, n]) => `<div class="rep">${n}${dots(rk.r[k])}<button data-sync="${k}" ${rk.b[k] ? '' : 'disabled'}>동기화 (${rk.b[k]}번)</button></div>`).join('')}</div><button id="again">배터리 갈고 다시</button><p class="msg bad" role="status">${Object.values(rk.b).some(Boolean) ? '' : '배터리가 모두 떨어졌는데 아직 서로 다르다.'}</p>`; },
  undo: () => { un ??= newUndo(); return `<p>지금까지의 조작 기록이다.</p>${table(['TimeTicket', '조명', '바꾸기 직전', '바꾼 값'], UNDO.log)}<div class="reps">${['왼쪽', '가운데', '오른쪽'].map((n, i) => `<div class="rep">${n}<div class="lamp" style="background:${COLORS[un.v[i]]}"></div>${un.v[i]}</div>`).join('')}</div><p>남은 되돌리기 ${un.left}번</p><div class="row">${ACTORS.map(([a, n]) => `<button data-undo="${a}" ${un.at[a].length && un.left ? '' : 'disabled'}>${n} ${a} 되돌리기</button>`).join('')}<button id="again">처음 상태로</button></div><p class="msg bad" role="status">${un.left ? '' : '다섯 번을 다 썼는데 아직 켜진 조명이 있다.'}</p>`; },
};
const rules = (list = []) => list.map((r) => `<div class="rule"><b>${RULES[r][0]}</b><br>${RULES[r][1]}</div>`).join('');
const lockView = (s) => {
  if (s.k === 'exit') return `${S.twist ? rules(['anchor']) : ''}<p>행사장으로 나가는 마지막 문이다.</p>${form(s)}`;
  return `${rules(s.rules)}${VIEW[s.custom || s.k] ? VIEW[s.custom || s.k]() : ''}${s.custom ? '' : form(s)}`;
};
const form = (s) => `<form class="lock"><label for="in-${s.k}">${s.input}<input id="in-${s.k}" autocomplete="off" autocapitalize="characters" maxlength="12"></label><button class="go">열기</button></form><p class="msg" role="status"></p>`;

const open = (k) => {
  const s = step(); cur = k; S.seen[k] = 1; save();
  $('dt').textContent = NAMES[k] || '힌트';
  $('body').innerHTML = k === 'hint' ? hintView(s) : k === s.lock ? lockView(s) : `${k === 'sheet' || k === 'photo' || k === 'monitor' || k === 'memo' ? '' : rules(k === 'last' && S.twist ? ['anchor'] : s.rules)}${VIEW[k]()}`;
  if (!$('dlg').open) $('dlg').showModal();
  if (k === 'monitor') { pos = 0; run = !calm; $('pp').textContent = run ? '일시정지' : '재생'; moveCursors(0); }
  if (k === 'photo') { const c = $('pcv').getContext('2d'); R(c, 0, 0, 140, 56, '#79bcc0'); R(c, 0, 38, 140, 18, '#5b9a72'); c.setTransform(3, 0, 0, 3, 0, 0); PHOTO.forEach((d, i) => puppy(c, 3 + i * 11, 8, DOGS[d])); }
  $('body').querySelector('input[id^=in-]')?.focus();
  drawObjs();
};
const hintView = (s) => { if (s.k === 'exit' && !S.twist) return '<p>스크린에 뜬 암호를 그대로 행사장 문에 입력해 보자. 이 힌트에는 시간이 더해지지 않는다.</p>'; const n = S.hints[s.k] || 0; return `<p>힌트를 하나 볼 때마다 기록에 1분이 더해진다. 세 번째 힌트는 정답이다.</p>${s.hint.slice(0, n).map((t) => `<div class="rule">${plain(t)}</div>`).join('')}${n < 3 ? `<button data-hint class="go">${n === 2 ? '정답 보기' : `${n + 1}번째 힌트 보기`}</button>` : ''}`; };

const objs = () => { const s = step(); return [...s.look, ...(s.lock && !s.look.includes(s.lock) ? [s.lock] : [])]; };
const drawObjs = () => {
  const s = step(), hot = HOT[s.act === 1 ? 'room' : 'hall'];
  const on = S.t0 && !S.end;
  $('objs').innerHTML = on ? objs().map((k) => `<button data-o="${k}" class="${k === s.lock ? 'go' : S.seen[k] ? 'done' : ''}">${k === s.lock ? `${NAMES[k]} ${s.custom ? '살펴보기' : '열기'}` : NAMES[k]}</button>`).join('') : '';
  $('spots').innerHTML = on ? objs().filter((k) => hot[k]).map((k) => { const [x, y, w, h] = hot[k]; return `<button data-o="${k}" class="${[k !== s.lock && S.seen[k] ? 'done' : '', x > 330 ? 'right' : '', y < 30 ? 'in' : ''].join(' ')}" style="left:${x / 4.8}%;top:${y / 2.48}%;width:${w / 4.8}%;height:${h / 2.48}%"><span>${NAMES[k]}</span></button>`; }).join('') : '';
};
const fmt = (s) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h}:${String(m).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`; };
const music = () => MUSIC.play(!S.t0 ? null : S.end ? 'end' : S.twist ? 'twist' : step().act === 1 ? 'room' : 'hall');
const clock = () => { if (!S.t0) return; const r = LIMIT - Math.floor(((S.end || Date.now()) - S.t0) / 1000); $('time').textContent = r >= 0 ? fmt(r) : `+${fmt(-r)}`; $('time').classList.toggle('over', r < 0); };
const draw = () => {
  const on = !!S.t0, s = step();
  $('intro').hidden = $('title').hidden = on;
  $('hud').hidden = $('task').hidden = $('tools').hidden = !on;
  $('act').textContent = s.act === 1 ? '1막 서버실' : '2막 무대 뒤';
  $('count').textContent = `${Math.min(S.step + 1, STEPS.length)} / ${STEPS.length} · ${teamName()}`;
  $('steps').innerHTML = STEPS.map((_, i) => `<li class="${i < S.step ? 'done' : i === S.step ? 'now' : ''}"></li>`).join('');
  $('goal').textContent = S.end ? '모두 탈출했다!' : s.k === 'exit' && S.twist ? GOAL2 : s.goal;
  $('where').textContent = S.end ? '' : `되찾은 기억 ${Math.min(S.step, 12)} / 12`;
  portrait('face', Math.min(12, S.step));
  drawObjs(); clock(); music();
};

/* ---------- 이야기 ---------- */
let lines = [], li = 0, after = null;
const line = () => { MUSIC.fx('talk'); const [w, t] = lines[li]; $('who').textContent = w; $('line').textContent = t; $('tface').style.visibility = w ? '' : 'hidden'; $('next').textContent = li === lines.length - 1 ? '확인' : '다음'; };
const tell = (l, then) => { if ($('dlg').open) $('dlg').close(); lines = l; li = 0; after = then || null; portrait('tface', Math.min(12, S.step)); line(); if (!$('talk').open) $('talk').showModal(); $('next').focus(); };
const endTalk = () => { $('talk').close(); };
$('talk').addEventListener('close', () => { const f = after; after = null; f?.(); });
$('next').addEventListener('click', () => { if (++li < lines.length) line(); else endTalk(); });
$('skip').addEventListener('click', endTalk);
const intro = (s) => [...(s.intro || []), ...s.talk.map((t) => ['요키', t])];
const twistLines = () => (S.team ? TWIST : [...TWIST.slice(0, -1), ['요키', TWIST_SOLO]]);

const solve = () => {
  const s = step(); MUSIC.fx('open'); sparkle(s.lock); $('dlg').close();
  if (s.k === 'exit') { S.end = Date.now(); save(); draw(); play(PFX.fx.confetti, { x: 240, y: 200 }); [130, 240, 350].forEach((x, i) => setTimeout(() => play(PFX.fx.firework, { x, y: 95 - i * 10, seed: i + 3 }), i * 700)); setTimeout(() => tell(ENDING, finish), calm ? 0 : 1500); return; }
  S.step++; S.seen = {}; rk = un = null; toys.clear(); save();
  draw();
  tell([['', s.after], ...intro(step())]);
};
const finish = () => {
  const used = Math.floor((S.end - S.t0) / 1000), n = nHints(), tot = used + n * 60;
  cur = 'end'; $('dt').textContent = '탈출 성공';
  $('body').innerHTML = `<p>${teamName()}의 최종 기록</p><p class="big" id="score">${fmt(tot)}</p><p>실제 시간 ${fmt(used)}, 힌트 ${n}개. ${used <= LIMIT ? '두 시간 안에 요키를 데려왔습니다.' : '두 시간은 넘겼지만 요키는 돌아왔습니다.'}</p><button class="go" id="copy">결과 복사</button><p class="msg" role="status"></p>`;
  if (!$('dlg').open) $('dlg').showModal();
};

/* ---------- 입력 ---------- */
$('pick').innerHTML = [1, 2, 3, 4, 5, 0].map((n) => `<label><input type="radio" name="team" value="${n}" ${n === 1 ? 'checked' : ''}>${n ? `${n}팀` : '혼자 연습'}</label>`).join('');
$('start').addEventListener('submit', (e) => { e.preventDefault(); S = fresh(); S.team = +new FormData(e.target).get('team'); S.t0 = Date.now(); rk = un = null; toys.clear(); save(); draw(); tell([...PROLOGUE, ...intro(step())]); });
document.querySelector('main').addEventListener('click', (e) => { const o = e.target.closest('[data-o]'); if (o) open(o.dataset.o); });
$('story').addEventListener('click', () => (S.end ? finish() : tell([...(S.step ? [] : PROLOGUE), ...(S.twist ? twistLines() : intro(step()))])));
$('hintBtn').addEventListener('click', () => (S.end ? finish() : open('hint')));
let arm = 0;
$('reset').addEventListener('click', () => { const b = $('reset'); if (!arm) { b.textContent = '한 번 더 누르면 모두 지워짐'; arm = setTimeout(() => { arm = 0; b.textContent = '처음부터'; }, 3000); return; } clearTimeout(arm); arm = 0; b.textContent = '처음부터'; S = fresh(); rk = un = null; toys.clear(); save(); draw(); });
$('x').addEventListener('click', () => $('dlg').close());
$('dlg').addEventListener('click', (e) => { if (e.target === $('dlg')) $('dlg').close(); });
$('dlg').addEventListener('close', () => { cur = null; });
const msg = (t, ok) => { const m = $('body').querySelector('.msg'); if (m) { m.textContent = t; m.className = `msg ${ok ? 'ok' : 'bad'}`; if (!ok) MUSIC.fx('wrong'); } };
$('body').addEventListener('submit', (e) => {
  e.preventDefault();
  const s = step(), v = norm($(`in-${s.k}`).value); if (!v) return;
  const x = hash(`${s.k}:${v}`);
  if (x === s.answer && (s.k !== 'exit' || S.twist)) solve();
  else if (x === s.fake && !S.twist) { S.twist = true; S.seen = {}; save(); draw(); tell(twistLines()); }
  else msg(x === s.fake ? '모두 같은데, 틀렸다.' : s.trap?.[x] || '열리지 않는다.');
});
$('body').addEventListener('input', (e) => { if (e.target.id === 'scrub') { pos = e.target.value / 1000; run = false; $('pp').textContent = '재생'; } });
$('body').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.toy) { const i = +d.toy; toys.has(i) ? toys.delete(i) : toys.add(i); b.setAttribute('aria-pressed', toys.has(i)); }
  else if (b.id === 'gc') { if (!toys.size) msg('아무것도 고르지 않았다.'); else if (hash(`bin:${[...toys].sort().join('')}`) === step().answer) solve(); else msg('아직 버리면 안 되는 것이 섞였거나, 버려도 되는 것이 남았다.'); }
  else if (d.sync) { const r = rk.r[d.sync]; for (const c of r) rk.srv.add(c); for (const c of rk.srv) r.add(c); rk.b[d.sync]--; if (Object.values(rk.r).every((s) => s.size === 4)) solve(); else open('rack'); }
  else if (d.undo) { const l = un.at[d.undo].pop(); un.v[['왼쪽', '가운데', '오른쪽'].indexOf(l[1])] = l[2]; un.left--; if (un.v.every((v) => v === '꺼짐')) solve(); else open('con'); }
  else if (b.id === 'again') { if (cur === 'rack') rk = newRack(); else un = newUndo(); open(cur); }
  else if ('hint' in d) { const k = step().k; S.hints[k] = (S.hints[k] || 0) + 1; save(); open('hint'); }
  else if (b.id === 'pp') { run = !run; b.textContent = run ? '일시정지' : '재생'; }
  else if (b.id === 'copy') { const t = `[마지막 동기화] ${teamName()} · ${$('score').textContent} · 힌트 ${nHints()}개`; try { await navigator.clipboard.writeText(t); msg('복사했습니다.', 1); } catch { msg(t, 1); } }
});

// 소리 설정은 진행 상황과 따로 저장해서 처음부터 다시 해도 남는다
let sound = { on: true, level: .5 };
try { sound = { ...sound, ...JSON.parse(localStorage.getItem('last-sync-sound')) }; } catch { /* 기본값을 쓴다 */ }
const setSound = (o) => { sound = { ...sound, ...o }; MUSIC.set(sound); $('mute').textContent = sound.on ? '소리 끄기' : '소리 켜기'; $('vol').value = sound.level * 100; try { localStorage.setItem('last-sync-sound', JSON.stringify(sound)); } catch { /* 저장 없이 계속한다 */ } };
$('mute').addEventListener('click', () => setSound({ on: !sound.on }));
$('vol').addEventListener('input', (e) => setSound({ level: e.target.value / 100, on: true }));
for (const n of ['pointerdown', 'keydown']) document.addEventListener(n, () => MUSIC.wake(), true);
document.addEventListener('visibilitychange', () => MUSIC.hide(document.hidden));
setSound({});

const boot = (d) => { load(d); draw(); if (S.end) finish(); };
for (const k of ['room', 'hall']) { const i = new Image(); i.onload = () => { bg[k] = i; }; i.src = ART[k]; }
setInterval(clock, 500);
requestAnimationFrame(tick);
window.claude?.hot?.snapshot?.(() => S);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
}
