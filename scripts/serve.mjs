// 게임을 localhost에서 열고, 파일이 바뀌면 브라우저를 새로고침한다.
// 실행: node serve.mjs [포트]. 같은 폴더의 index.html을 먼저 찾고, 없으면 ../dist/index.html을 연다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const page = [path.join(here, 'index.html'), path.join(here, '..', 'dist', 'index.html')].find((f) => fs.existsSync(f));
if (!page) throw new Error('index.html이 없습니다. 먼저 npm run build를 실행하세요.');
const port = Number(process.argv[2] || 5180);
const clients = new Set();
const reload = `<script>new EventSource('/__reload').onmessage=()=>location.reload()</script>`;

// 자기 컴퓨터에서만 열리도록 127.0.0.1에 묶고, index.html 말고는 내보내지 않는다.
http.createServer((req, res) => {
  if (req.url === '/__reload') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
    res.write(':ok\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (!['/', '/index.html'].includes(req.url.split('?')[0])) { res.writeHead(404).end(); return; }
  fs.readFile(page, 'utf8', (err, html) => {
    if (err) { res.writeHead(500).end('index.html을 읽지 못했습니다.'); return; }
    const at = html.lastIndexOf('</body>');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(html.slice(0, at) + reload + html.slice(at));
  });
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port} 에서 열려 있습니다. 끄려면 Ctrl+C.`));

fs.watchFile(page, { interval: 700 }, (now, was) => {
  if (now.mtimeMs !== was.mtimeMs && now.size) for (const c of clients) c.write('data: 1\n\n');
});
