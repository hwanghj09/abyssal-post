# 심해 우편국 · Windows x64

Windows 10/11 x64에서 `AbyssalPost.exe`를 실행하세요. Microsoft Edge WebView2 Runtime이 설치되어 있어야 합니다. 누락된 경우 [Microsoft의 Evergreen 독립 실행형 설치 관리자](https://developer.microsoft.com/microsoft-edge/webview2/)를 사용할 수 있습니다. 런처는 설치 파일을 내려받지 않습니다.

- **F11** 또는 **Alt + Enter**로 전체 화면을 전환합니다.
- 게임은 로컬 HTML 파일로 열립니다. 서버나 인터넷 연결이 필요 없습니다.
- 저장 데이터는 `%LOCALAPPDATA%\AbyssalPost\Profile`에 있습니다. 게임을 종료하고 EXE만 교체하면 저장 상태가 유지됩니다. 이 폴더를 삭제하면 진행 기록도 사라집니다. 브라우저에서 직접 연 HTML 버전은 별도로 저장합니다.
- 런처는 같은 상위 폴더에 게임 본문, WebView2 로더와 제삼자 고지문을 풉니다. 사용한 라이브러리의 라이선스는 [NOTICES.txt](NOTICES.txt)에 있습니다.

## 빌드

Node.js 18 이상과 Go 1.23 이상을 준비한 뒤 프로젝트 루트에서 실행합니다. 첫 빌드에는 Go 모듈을 받아올 인터넷 연결이 필요합니다. Linux와 macOS에서도 Windows용 실행 파일을 만들 수 있습니다.

```sh
node tools/pack.mjs
node desktop/build.mjs
```

결과물은 `dist/AbyssalPost.exe`입니다. 빌드 스크립트가 `dist/AbyssalPost.html`을 실행 파일에 포함한 뒤 임시 복사본을 지웁니다. 자체 서명이나 설치 프로그램 생성은 하지 않습니다.
