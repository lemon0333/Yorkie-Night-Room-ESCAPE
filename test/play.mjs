// 화면에 보이는 단서만으로 답을 계산해 13단계를 차례로 풀어 본다. 답은 출력하지 않는다.
// SHOTS=폴더 를 주면 단계마다 화면을 저장한다.
import assert from 'node:assert/strict';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.setViewport({ width: 1100, height: 900 });
await page.goto('file://' + path.resolve('dist/index.html'));

const shot = async (n) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${n}.jpg`, type: 'jpeg', quality: 75 }); };
const wait = (sel) => page.waitForSelector(sel, { timeout: 5000 });
const text = () => page.$eval('#body', (e) => e.innerText);
const rows = (n = 0) => page.$$eval('#body table', (t, i) => [...t[i].rows].map((r) => [...r.cells].map((c) => c.textContent.trim())), n);
const tapeLines = () => page.$$eval('#body .tape div', (d) => d.map((e) => e.textContent.split(' · ')));
const open = (k) => page.click(`#objs [data-o=${k}]`);
const close = () => page.click('#x');
const talk = async () => {
  await wait('#talk[open]');
  while (await page.$('#talk[open]')) await page.click('#next');
};
let solved = 0;
const count = () => page.$$eval('#steps .done', (l) => l.length);
const next = async (k) => {
  await wait('#talk[open]');
  solved += 1;
  assert.equal(await count(), solved, `${k}: 단서로 계산한 답이 맞지 않는다`);
  await talk();
  console.log('해결', solved, k);
  await shot(`step${solved + 1}`);
};
const enter = async (k, v) => {
  if (!(await page.$(`#in-${k}`))) await open(k);
  await page.type(`#in-${k}`, String(v));
  await page.keyboard.press('Enter');
};
const cmp = (a, b) => {
  const [x, p] = a.split('@');
  const [y, q] = b.split('@');
  return x - y || (p < q ? -1 : p > q ? 1 : 0);
};
// 삽입: 기준 글자 뒤에서, 자기보다 TimeTicket이 큰 형제를 지나 놓는다
const insert = (list, id, c, ref) => {
  let i = list.findIndex((n) => n.id === ref);
  while (list[i + 1] && cmp(list[i + 1].id, id) > 0) i += 1;
  list.splice(i + 1, 0, { id, c });
};

await shot('start');
await page.click('#pick label:last-child');
await page.click('#start button');
await shot('prologue');
await talk();
await shot('step1');

// 1 서랍: 커서가 그리는 숫자는 사람이 읽어야 하므로 여기서만 정해진 값을 쓴다
await open('monitor');
await shot('monitor');
await close();
await enter('drawer', Buffer.from('NzI2Mw==', 'base64'));
await next('drawer');

// 2 금고: 자리마다 TimeTicket이 가장 큰 값
await open('log');
const log = (await rows()).slice(1);
await close();
await enter('safe', ['첫째', '둘째', '셋째', '넷째'].map((k) => log.filter((r) => r[2] === k).sort((a, b) => cmp(a[1], b[1])).at(-1)[3]).join(''));
await next('safe');

// 3 간식통: 삽입과 삭제
await open('tape');
const ops = (await tapeLines()).sort((a, b) => cmp(a[0], b[0]));
await close();
const list = [{ id: 'HEAD', c: '' }];
for (const [id, op] of ops) {
  const gone = op.match(/^(\S+) 삭제/);
  if (gone) { list.find((n) => n.id === gone[1]).dead = true; continue; }
  const [, c, ref] = op.match(/^'(.)'\S* (\S+) 뒤에/);
  insert(list, id, c, ref);
}
await enter('tin', list.filter((n) => !n.dead).map((n) => n.c).join(''));
await next('tin');

// 4 와플 기계: 행과 열이 옮겨 가도 칸은 자기 값을 갖는다
await open('memo');
const picks = (await text()).match(/\b[A-E]\d\b/g);
await close();
await open('sheet');
const grid = (await rows()).slice(1).map((r) => r.slice(1));
await shot('sheet');
await close();
let ids = Array.from({ length: 5 }, (_, r) => ['A', 'B', 'C', 'D'].map((c) => c + (r + 1)));
ids.splice(2, 0, ['', '', '', '']);
ids = ids.map((r) => [r[2], r[0], r[1], r[3]]);
ids.push(ids.shift());
ids = ids.map((r) => ['', ...r]);
await enter('iron', picks.map((p) => { const r = ids.findIndex((x) => x.includes(p)); return grid[r][ids[r].indexOf(p)]; }).join(''));
await next('iron');

// 5 휴지통: 모두가 소식을 받은 삭제만 버린다
await open('vv');
const seen = (await rows()).slice(1).map((r) => r.slice(1).map(Number));
const min = Object.fromEntries(['0a', '5e', 'c3'].map((a, i) => [a, Math.min(...seen.map((r) => r[i]))]));
await close();
await open('bin');
for (const b of await page.$$('#body [data-toy]')) {
  const [n, a] = (await b.$eval('span', (e) => e.textContent)).split('@');
  if (+n <= min[a]) await b.click();
}
await page.click('#gc');
await next('bin');

// 6 서버 랙: 한 번만 할 수 있는 초코는 모두 보낸 뒤에
await open('rack');
for (const k of ['p', 'o', 'g', 'b', 'o', 'g', 'b']) await page.click(`#body [data-sync=${k}]`);
assert.equal(await count(), solved, '초코를 먼저 동기화하면 풀리면 안 된다');
await page.click('#again');
for (const k of ['o', 'g', 'b', 'p', 'o', 'g', 'b']) await page.click(`#body [data-sync=${k}]`);
await next('rack');

// 7 서버실 문: 같은 Change는 한 번만
await open('cards');
const change = new Map(await page.$$eval('#body .card', (c) => c.map((e) => [e.children[0].textContent, Number(e.children[1].textContent.replace('−', '-'))])));
await close();
await open('door');
const base = Number((await text()).match(/시작값 (\d+)/)[1]);
await enter('door', [...change.values()].reduce((a, b) => a + b, base));
await next('door');

// 새로고침해도 이어서 할 수 있다
await page.reload();
assert.equal(await count(), solved, '새로고침하면 진행 상황이 사라진다');

// 8 접수대: 체크포인트 뒤의 변경에서 자기 것을 뺀다
await open('reg');
await shot('reg');
const [, by] = await rows(0);
const cps = (await rows(1)).slice(1);
await enter('reg', cps.map(([n, cp]) => by.slice(1).filter((a, i) => i + 1 > +cp && a !== n.split(' ')[1]).length).join(''));
await next('reg');

// 9 상자: protobuf
await open('crate');
await shot('crate');
const bytes = (await page.$eval('#body .paper', (e) => e.textContent)).trim().split(' ').map((b) => parseInt(b, 16));
const field = {};
let at = 0;
const varint = () => {
  let v = 0;
  let s = 0;
  let b;
  do { b = bytes[at]; at += 1; v += (b & 127) << s; s += 7; } while (b & 128);
  return v;
};
while (at < bytes.length) {
  const tag = varint();
  const v = varint();
  if (tag % 8 === 0) field[tag >> 3] = v;
  else at += v;
}
await enter('crate', `${field[1]}${field[2]}${field[3]}`);
await next('crate');

// 10 스크린: 묶음 분할. 글자 하나하나를 (묶음, 위치)로 추적한다
await open('scr');
const nth = { 다섯: 5, 여덟: 8, 세: 3 };
const chars = [];
for (const [id, op] of await tapeLines()) {
  const gone = op.match(/^(\S+)의 \[(\d+), (\d+)\) 삭제/);
  if (gone) { for (const c of chars) if (c.id === gone[1] && c.n >= +gone[2] && c.n < +gone[3]) c.dead = true; continue; }
  const [, word] = op.match(/'(\w+)'/);
  const ref = op.match(/^(\S+)의 (?:앞 )?(\S+) 글자 뒤에/);
  const i = ref ? chars.findIndex((c) => c.id === ref[1] && c.n === nth[ref[2]] - 1) + 1 : 0;
  chars.splice(i, 0, ...[...word].map((c, n) => ({ id, n, c })));
}
await enter('scr', chars.filter((c) => !c.dead).map((c) => c.c).join(''));
await next('scr');

// 11 포스터: 단위 변환
await open('post');
const bits = (await rows()).slice(1).map((r) => (parseInt(r[1], 10) > (parseInt(r[2], 10) * 4) / 3 ? 1 : 0)).join('');
await enter('post', parseInt(bits, 2));
await next('post');

// 12 조명: 다섯 번으로 모두 끄기
await open('con');
await shot('con');
for (const a of ['0a', '0a', 'c3', '5e', 'c3']) await page.click(`#body [data-undo="${a}"]`);
await next('con');

// 13 마지막 문: 화면의 암호는 틀리고, 양쪽 기준점으로 되돌려야 열린다
await open('last');
const fake = await page.$eval('#body .paper', (e) => e.textContent.trim());
await close();
await enter('exit', fake);
await talk();
await shot('twist');
await open('last');
await shot('last');
const letters = (await rows()).slice(1);
await close();
const left = [{ id: '시작', c: '' }];
for (const [id, c, ref] of [...letters].sort((a, b) => cmp(a[0], b[0]))) insert(left, id, c, ref);
assert.equal(left.map((n) => n.c).join(''), fake, '왼쪽 기준점만 쓰면 화면의 틀린 암호가 나와야 한다');
const roots = letters.filter((l) => l[2] === '시작' && l[3] === '끝').sort((a, b) => cmp(b[0], a[0]));
const order = roots.map((r) => [r]);
for (const l of letters.filter((x) => !roots.includes(x)).sort((a, b) => cmp(a[0], b[0]))) {
  for (const run of order) {
    const before = run.findIndex((x) => x[0] === l[3]);
    const behind = run.findIndex((x) => x[0] === l[2]);
    if (before >= 0) run.splice(before, 0, l);
    else if (behind >= 0) run.splice(behind + 1, 0, l);
  }
}
await enter('exit', order.flat().map((l) => l[1]).join(''));
await new Promise((r) => setTimeout(r, 1200));
await shot('fireworks');
await talk();
await wait('#score');
await shot('end');

// 팀마다 카드가 두 장씩, 겹치지 않게 나뉜다
const jump = (state) => page.evaluate((s) => localStorage.setItem('last-sync-v2', JSON.stringify({ t0: Date.now(), ...s })), state);
const got = [];
for (const team of [1, 2, 3, 4, 5]) {
  await jump({ team, step: 12, twist: true });
  await page.reload();
  await open('last');
  const mine = (await rows()).slice(1).map((r) => r[0]);
  assert.equal(mine.length, 2);
  got.push(...mine);
}
assert.equal(new Set(got).size, 10);

// 휴대폰 너비에서 옆으로 넘치지 않는다
await page.setViewport({ width: 380, height: 780 });
for (let i = 0; i < 13; i += 1) {
  await jump({ team: 0, step: i });
  await page.reload();
  for (const k of await page.$$eval('#objs button', (b) => b.map((e) => e.dataset.o))) {
    await open(k);
    const [w, d] = await page.evaluate(() => {
      const box = document.getElementById('dlg');
      return [document.documentElement.scrollWidth, box.scrollWidth - box.clientWidth];
    });
    assert.ok(w <= 380 && d <= 0, `${k}: 휴대폰에서 옆으로 넘친다 (${w}, ${d})`);
    await close();
  }
  if (i === 0) await shot('phone');
}
assert.deepEqual(errors, []);
console.log('탈출 성공');
await browser.close();
