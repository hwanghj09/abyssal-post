# 심해 우편국 · ABYSSAL POST

> 내일 도착할 우편이 하루 일찍 왔다. 사망 신고서였다. 수취인도, 사망자도 나였다.

![타이틀 화면](docs/title.png)

키보드와 마우스로 플레이하는 한국어 싱글 플레이 액션 게임입니다. 잠수사의 왼손은 물살을 가르고 오른손은 작살을 겨눕니다. 날아오는 탄을 받아 편지로 바꾸고, 커서로 다음 수신인을 정하세요.

**[PC 브라우저로 바로 플레이](https://hwanghj09.github.io/abyssal-post/)** · **[실행 파일 받기](https://github.com/hwanghj09/abyssal-post/releases/latest)** · **[기획서와 전투 설계 (스포일러)](docs/design.md)** · **[Windows 빌드](desktop/README.md)**

## 시작하기

- **Windows 10/11 x64**에서는 `AbyssalPost.exe`를 실행합니다. Microsoft Edge WebView2 Runtime을 사용하며 실행 파일은 코드 서명이 되어 있지 않습니다.
- **데스크톱 브라우저**에서는 `AbyssalPost.html`을 다운로드한 뒤 Chrome 또는 Edge에서 엽니다. 한 파일 안에 글꼴, 그림, 사운드가 모두 들어 있습니다. HTML 미리보기 창에서는 브라우저의 입력 및 저장이 제한될 수 있습니다.
- **소스 체크아웃**에서는 루트의 `index.html`을 브라우저로 엽니다. 로컬 파일 로딩을 차단하는 환경이라면 프로젝트 폴더에서 `python3 -m http.server 3000 --bind 127.0.0.1`을 실행하고 `http://127.0.0.1:3000`으로 접속합니다.

메뉴는 ↑ ↓와 Enter 또는 마우스로 선택합니다. 게임을 시작한 뒤 소리가 재생됩니다. 전투에는 키보드와 마우스가 모두 필요합니다.

| 입력 | 동작 |
| --- | --- |
| WASD | 8방향 이동 |
| 마우스 이동 | 조준, 수신인 지정, 선택 특송의 서명 |
| 좌클릭 유지 | 작살 연사. 네 번째 작살은 관통합니다. |
| 우클릭 | 적탄이나 돌진이 닿기 직전에 패링합니다. |
| Space | 이동하는 방향으로 회피합니다. 정지한 상태라면 커서 방향으로 돌진합니다. |
| E | 보유한 편지 한 통을 커서 위치로 발송합니다. |
| Esc | 일시정지, 임무 확인, 조작법, 재도전 |
| F / M | 전체 화면 전환 / 음소거 |

## 첫 출근 안내

금빛 봉투는 직접 다가가서 줍니다. 왼손으로 봉투 쪽으로 움직이면서 오른손으로는 계속 조준하세요. 캐릭터를 도는 봉투는 발송할 수 있는 편지입니다. 발밑 막대는 체력이며 바로 아래의 청색과 금색 선이 각각 회피와 패링 준비 상태입니다. 패링이 어려울 때는 **환경 설정 → 항해 보조**를 켜세요. 다음 출항부터 적용됩니다.

한 구역은 운송 임무 5개와 보스전 1개로 이루어집니다. 4개 구역의 일반 운송 20개에는 각각 90초가 걸려 한 번의 완주에 최소 30분의 전투가 포함됩니다. 운송 중에는 목표량을 채우고 남은 시간 동안 살아남아야 합니다. 시간이 끝나도 수량이 부족하면 연장 운송에 들어갑니다. 61초에 나타나는 **선택 특송**은 숫자 순서대로 마우스 커서를 통과시키면 됩니다.

임무 시작과 완료, 우표 선택, 최종 수신인 선택 시점에 자동으로 저장합니다. 재도전은 해당 임무 처음부터입니다. 완료한 임무는 다시 진행하지 않아도 됩니다. 새 게임으로 진행을 덮어써도 읽은 결말은 남습니다. 저장은 기기 내에서 처리합니다. 실행 파일과 HTML, 브라우저 프로필 간에 저장 기록이 자동 공유되지 않습니다. 브라우저에서 HTML의 파일 경로를 바꾸면 기존 저장을 찾지 못할 수 있습니다.

![항구에서 편지 수거](docs/harbor.png)

## 개발과 검증

런타임은 Canvas 2D와 Web Audio를 사용하는 일반 JavaScript입니다. 의존성 설치 없이 Node.js 18 이상으로 HTML 빌드와 전투 검증을 실행할 수 있습니다.

```sh
node tools/pack.mjs
node test/mechanics.cjs
node test/campaign.cjs
node test/campaign.cjs 1337 --assist --slow
```

- `dist/AbyssalPost.html`은 오프라인 단일 파일입니다. EXE 빌드는 [데스크톱 안내](desktop/README.md)를 참고하세요.
- `test/campaign.cjs`는 적과 투사체의 위치를 읽고 이동, 조준, 발사, 패링, 회피, 발송 입력만 보내는 자동 플레이입니다. 실제 경과 시간 1초를 120회로 나눠 계산하고, 각 임무의 성공, 모든 보스의 3단계 진입, 총 플레이 시간, 숨은 결말 조건을 검사합니다. 프레임 렌더링을 생략하므로 테스트는 실제 플레이보다 빠릅니다.
- 브라우저 테스트에는 Playwright가 필요합니다. `npm install --no-save --package-lock=false playwright` 및 `npx playwright install chromium` 후 `node test/smoke.cjs`를 실행합니다. 이미 설치된 Chromium을 쓰려면 `CHROME` 환경 변수에 실행 경로를 지정하세요. 중간 지점과 엔딩에는 별도 저장 데이터를 사용합니다. 테스트용 브라우저에서만 동작합니다.
- 화면은 1280×720을 기준으로 비율을 유지합니다. 전투는 고정 120Hz로 계산하고 실시간 렌더링은 모니터 주사율에 맞춥니다. 실제 프레임률은 하드웨어와 브라우저 설정에 따라 달라집니다.

## GitHub Pages 배포

`main`에 푸시하면 [배포 워크플로](.github/workflows/pages.yml)가 전투와 캠페인 테스트를 실행하고 게임에 필요한 파일만 `dist/pages/`에 모아 게시합니다. GitHub Actions에서 **Deploy Abyssal Post to GitHub Pages**를 선택해 `main`에서 수동으로 다시 실행할 수도 있습니다. 다운로드 브랜치와 기존 릴리스는 변경하지 않습니다.

Playwright와 Chromium이 설치된 환경에서 아래 명령으로 로컬 사이트와 실제 배포 주소를 검증할 수 있습니다. 배포된 파일과 비교할 때는 같은 커밋을 체크아웃하세요.

```sh
node tools/pages.mjs
node test/pages.cjs
node test/pages.cjs https://hwanghj09.github.io/abyssal-post/
```

## 제작 자료

- 타이틀 일러스트는 OpenAI 이미지 생성 도구로 제작했습니다. 한글 로고, 게임 속 건물과 해양 생물, 네 구역의 풍경과 캐릭터는 코드로 그립니다.
- 배경 음악은 Sound로 제작한 3악장 기악곡을 각 48초로 나누고 페이드를 적용했습니다. 환경음과 효과음은 Web Audio로 실시간 합성합니다.
- [Galmuri](https://github.com/quiple/galmuri) 11 및 11 Bold, Lee Minseo. [SIL Open Font License 1.1](assets/LICENSE.txt). Windows 런처의 제삼자 고지는 [NOTICES.txt](desktop/NOTICES.txt)에 있습니다.
