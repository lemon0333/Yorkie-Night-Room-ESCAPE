// 화면에 보이는 단서만으로 답을 계산해 처음부터 끝까지 풀어 본다. 답은 출력하지 않는다.
import assert from 'node:assert/strict';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const browser = await puppeteer.launch({ executablePath: chrome, args: ['--no-sandbox'] });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.setViewport({ width: 1200, height: 900 });
await page.goto('file://' + path.resolve('dist/index.html'), { waitUntil: 'domcontentloaded' });

const text = () => page.$eval('#body', (e) => e.innerText);
const rows = (sel) => page.$$eval(`#body ${sel} tr`, (t) => t.map((r) => [...r.cells].map((c) => c.textContent.trim())));
const open = (k) => page.click(`#nav [data-o=${k}], #inv [data-o=${k}]`);
const close = () => page.click('#x');
const solved = async (k) => {
  assert.ok(await page.$('#body .msg.ok'), `${k}: 단서로 계산한 답이 맞지 않는다`);
  await close();
  console.log('열림', k);
};
const enter = async (k, v) => {
  await open(k);
  await page.type(`#in-${k}`, v);
  await page.keyboard.press('Enter');
  await solved(k);
};
const cmp = (a, b) => {
  const [x, p] = a.split('@');
  const [y, q] = b.split('@');
  return x - y || (p < q ? -1 : p > q ? 1 : 0);
};

await page.type('#tname', '테스트');
await page.click('#start button');

// 서랍: 커서 네 개가 그리는 숫자는 사람이 읽어야 하므로 여기서만 정해진 값을 쓴다.
await enter('drawer', Buffer.from('NzI2Mw==', 'base64').toString());

// 금고: 자리마다 TimeTicket이 가장 큰 값
await open('log');
const log = (await rows('table')).slice(1);
await close();
await enter('safe', ['첫째', '둘째', '셋째', '넷째']
  .map((k) => log.filter((r) => r[2] === k).sort((a, b) => cmp(a[1], b[1])).at(-1)[3]).join(''));

// 간식통: RGA 삽입과 삭제
await open('tape');
const tape = (await page.$$eval('#body .tape div', (d) => d.map((e) => e.textContent.split(' · ')))).sort((a, b) => cmp(a[0], b[0]));
await close();
const list = [{ id: 'HEAD', c: '' }];
for (const [id, op] of tape) {
  const del = op.match(/^(\S+) 삭제/);
  if (del) { list.find((n) => n.id === del[1]).dead = true; continue; }
  const [, c, ref] = op.match(/^'(.)'\S* (\S+) 뒤에/);
  let i = list.findIndex((n) => n.id === ref);
  while (list[i + 1] && cmp(list[i + 1].id, id) > 0) i++;
  list.splice(i + 1, 0, { id, c });
}
await enter('tin', list.filter((n) => !n.dead).map((n) => n.c).join(''));

// 와플 기계: 행과 열이 옮겨 간 뒤에도 칸은 자기 값을 갖는다
await open('memo');
const picks = (await text()).match(/\b[A-E]\d\b/g);
await close();
await open('sheet');
const grid = (await rows('table.sheet')).slice(1).map((r) => r.slice(1));
await close();
let ids = Array.from({ length: 5 }, (_, r) => ['A', 'B', 'C', 'D'].map((c) => c + (r + 1)));
ids.splice(2, 0, ['', '', '', '']);
ids = ids.map((r) => [r[2], r[0], r[1], r[3]]);
ids.push(ids.shift());
ids = ids.map((r) => ['', ...r]);
await enter('iron', picks.map((p) => {
  const r = ids.findIndex((x) => x.includes(p));
  return grid[r][ids[r].indexOf(p)];
}).join(''));

// 휴지통: minVersionVector 이하에서 지워진 것만 버린다
await open('vv');
const seen = (await rows('table')).slice(1).map((r) => r.slice(1).map(Number));
const min = Object.fromEntries(['0a', '5e', 'c3'].map((a, i) => [a, Math.min(...seen.map((r) => r[i]))]));
await close();
await open('bin');
for (const b of await page.$$('#body [data-toy]')) {
  const [n, a] = (await b.$eval('.mono', (e) => e.textContent)).split('@');
  if (+n <= min[a]) await b.click();
}
await page.click('#gc');
await solved('bin');

// 서버 랙: 한 번만 동기화할 수 있는 초코는 모두 보낸 뒤에
await open('rack');
for (const k of ['o', 'g', 'b', 'p', 'o', 'g', 'b']) await page.click(`#body [data-sync=${k}]`);
await solved('rack');

// 출입문: 같은 Change는 한 번만 더한다
await open('door');
const applied = new Set();
let total = Number((await text()).match(/시작값 (\d+)/)[1]);
for (const [id, v] of await page.$$eval('#body .card', (c) => c.map((e) => [e.children[0].textContent, e.children[1].textContent]))) {
  if (!applied.has(id)) total += Number(v.replace('−', '-'));
  applied.add(id);
}
await page.type('#in-door', String(total));
await page.keyboard.press('Enter');
assert.ok(await page.$('#body .score'), 'door: 단서로 계산한 답이 맞지 않는다');
assert.deepEqual(errors, []);
console.log('탈출 성공');
await browser.close();
