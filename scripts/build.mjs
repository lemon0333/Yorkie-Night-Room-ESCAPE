// src/index.html의 {{file:경로}} 자리에 그림, 글꼴, 스크립트를 넣어 파일 하나(dist/index.html)로 만든다.
import fs from 'node:fs';
import path from 'node:path';

const src = 'src';
const mime = { '.png': 'image/png', '.woff2': 'font/woff2' };
const html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace(/\{\{file:([\w./-]+)\}\}/g, (_, name) => {
  const file = path.join(src, name);
  const type = mime[path.extname(name)];
  return type ? `data:${type};base64,${fs.readFileSync(file).toString('base64')}` : fs.readFileSync(file, 'utf8');
});
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
