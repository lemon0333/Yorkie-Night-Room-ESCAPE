# 마지막 동기화

Yorkie night에서 하는 웹 방탈출 게임입니다. 직접 풀어 볼 생각이라면 소스는 나중에 읽으세요.

## 내 컴퓨터에서 열기

```sh
npm start
```

http://localhost:5180 에서 열립니다. `src`를 고친 뒤 다른 터미널에서 `npm run build`를 하면 브라우저가 저절로 새로고침됩니다.

## 테스트와 배포

`npm ci && npm run build && npm test`는 Chrome으로 게임을 처음부터 끝까지 풀어 봅니다. `main`에 push하면 GitHub Actions가 같은 테스트를 하고, 통과한 버전만 GitHub Pages에 배포합니다.

## 고칠 때

- 이야기, 단계, 단서, 힌트: `src/story.js`
- 화면과 동작: `src/game.js`, `src/style.css`
- 정답은 해시로만 둡니다. 바꿀 때는 `npm run hash -- <잠금> <정답>`으로 새 값을 만듭니다.

## 사용한 것

- 방 배경은 [pixelcore](https://github.com/xikhar/pixelcore)로 그렸습니다.
- 효과는 [pixelfx](https://github.com/patch-gg/pixelfx)입니다. MIT 라이선스이며 `src/vendor/LICENSE-pixelfx.txt`에 있습니다.
- 글꼴은 [Galmuri](https://github.com/quiple/galmuri)입니다. OFL 라이선스이며 `src/fonts/OFL-Galmuri.md`에 있습니다.
