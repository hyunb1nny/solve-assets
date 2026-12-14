# Solve · Video Avatar

Harryperf의 Solve와 Soldot에 사용할 수 있는 영상 기반 아바타입니다. 정지 화면을 먼저 그리고 Agent 상태에 맞는 짧은 영상을 재생합니다. 브라우저에서는 Canvas 2D와 HTMLVideoElement만 사용합니다.

[단일 HTML 내려받기](https://github.com/hyunb1nny/solve-assets/raw/refs/heads/main/Solve-Video.html) · [Agent 연동 가이드](docs/agent.md)

<img src="assets/solve/poster.png" width="320" alt="코발트색 모자와 로브를 입은 Solve">

## 실행

- **바로 사용** — Solve-Video.html을 다운로드해 브라우저에서 엽니다. 640×640 영상과 설정 화면을 포함하고 인터넷 없이 동작합니다. GitHub 미리보기에서는 실행되지 않습니다.
- **개발** — 저장소 루트에서 `python3 -m http.server 8080 --bind 127.0.0.1`을 실행하고 [로컬 데모](http://127.0.0.1:8080/)를 엽니다. index.html은 HTTP로 제공하세요.
- **서비스 연동** — src/player.js를 가져오고 assets/solve/를 정적 경로에 배포합니다. 768×768, 24 fps, 무음 영상입니다. 단일 HTML은 배포 페이지에 넣지 않아도 됩니다.

## 동작과 외형

대기, 둘러보기, 하품, 인사, 듣기, 생각, 작업, 말하기, 성공, 오류, 수면, 기상까지 12개 동작을 제공합니다. 투명 WebM을 우선 사용하고 지원되지 않으면 배경색이 고정된 MP4, 마지막으로 PNG를 표시합니다. MP4 재생 중 저장한 PNG에도 배경색이 들어갑니다.

전신과 상체 구도, 네 가지 색상 조합, 포인트·로브·눈동자 색상, 지팡이 장식 6종, 안경과 브로치 각각 4종을 선택합니다. 기본 모양과 미착용 옵션을 포함한 수입니다. 색상은 영상 픽셀을 보정하고 소품은 프레임별 좌표에 그립니다. 조명과 자세에 따라 색상 경계가 달라질 수 있습니다. 옷의 형태나 캐릭터 자체를 바꾸려면 새 영상 묶음이 필요합니다.

설정은 브라우저에 자동 저장됩니다. 공용 데모에서는 같은 로컬 프로필을 공유하므로 Harryperf에서 연동할 때는 사용자별 ID를 전달하세요. 설정 JSON을 내보내거나 불러올 수 있습니다. 이 저장소에는 AI 이미지 생성 서비스, 로그인, MongoDB 서버가 포함되지 않습니다.

## 검증과 빌드

- Node.js 22 이상에서 `npm test`로 이벤트와 설정 검사를 실행합니다.
- FFmpeg와 FFprobe가 설치된 환경에서 `python3 tests/media.py`로 24개 영상의 형식, 프레임 수, WebM 첫 프레임의 알파를 검사합니다.
- `npm install` 후 `npm run build`로 기본 768px 영상이 내장된 HTML을 만듭니다. 배포된 소형판과 파일 크기가 달라집니다. 같은 파일 구성의 별도 경량 영상 폴더가 있다면 `node build.mjs 경로`로 선택할 수 있습니다.
