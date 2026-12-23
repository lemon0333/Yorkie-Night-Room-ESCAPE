// 잠금의 새 정답 해시를 만든다. 예: npm run hash -- safe 1234
const [, , lock, answer] = process.argv;
if (!lock || !answer) throw new Error('사용법: npm run hash -- <잠금> <정답>');
let x = 2166136261;
for (const c of `${lock}:${answer.toUpperCase()}`) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
console.log((x >>> 0).toString(36));
