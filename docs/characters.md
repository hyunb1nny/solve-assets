# Solve 캐릭터 제작과 등록

처음 추가하는 경우 아래 1~5단계를 따르세요. 이미 애니메이션 영상이 있다면 3단계에서 렌더링을 건너뛰고 파일 규격을 맞추면 됩니다. Agent 이벤트 계약은 [agent.md](agent.md)에 있습니다.

## 구현 원리

원본 마법사는 제작 단계에서 3D 모델과 본 애니메이션을 렌더링했습니다. 안경·지팡이·브로치의 프레임별 좌표를 tracks.json에 보관하고 src/paint.js에서 색상 보정과 소품 합성을 수행합니다.

추가한 9종은 제공받은 투명 PNG 속 정면 캐릭터를 사용했습니다. tools/rig.cpp가 이미지를 124×124칸의 격자에 매핑합니다. 머리와 코에 가상의 깊이를 주고, 고개를 돌릴 때 회전한 좌표를 정사영합니다. 손과 꼬리는 기준점까지의 거리에 따라 움직임을 줄입니다. 눈을 감을 때는 주변 털 색으로 눈꺼풀을 그리고, 말할 때는 입 주변을 움직입니다. tools/render.py가 이 결과를 FFmpeg에 전달해 각 동작을 두 가지 포맷으로 인코딩합니다.

의상과 손에 든 소품은 원본 그림에 포함됩니다. 이 방식은 정면과 작은 움직임에 적합합니다. 등 뒤 모습, 실제 관절 구조, 물건을 잡았다 놓는 모션, 음성에 맞춘 입 모양은 생성하지 않습니다. 큰 움직임이 필요하면 해당 클립을 별도로 제작하세요.

브라우저에서는 src/state.js가 Agent 상태를 동작 이름으로 바꾸고 src/player.js가 영상을 재생합니다. 새 영상이 준비될 때까지 기존 화면을 유지한 뒤 약 145ms 동안 교차 전환합니다. 투명 WebM을 표시할 수 없으면 배경이 있는 MP4를 시도하고, 실패하면 정지 이미지를 표시합니다. 새 9종의 반짝임·하트·비눗방울은 src/effects.js가 Canvas에 그립니다.

## 1. 원본 준비

- 고유한 영문 소문자 ID를 정하세요. 예시는 librarian입니다. solve는 기존 마법사 전용입니다.
- 제공된 Solve-Presets.zip을 작업 폴더 밖에서 풉니다. collection_a.png, collection_b.png, collection_c.png는 각각 2172×724 RGBA입니다. 왼쪽부터 724px 정사각형 3칸이며 열 번호는 0, 1, 2입니다.
- 새 시트 collection_d.png도 같은 크기의 투명 PNG로 만듭니다. 한 명만 추가할 때는 첫 칸에 두고 나머지는 비워 둡니다. 얼굴은 정면, 머리는 중앙, 꼬리는 화면 오른쪽, 발은 아래쪽에 둡니다. 소품과 귀가 칸을 벗어나지 않게 합니다.
- 원본을 이미 단일 724×724 PNG로 준비했다면 collection_d.png로 저장하고 열 0을 사용할 수도 있습니다. 원본과 프롬프트는 공개 저장소에 포함하지 않았습니다. 직접 재생성할 때만 필요합니다.

| 원본 | 왼쪽 | 중앙 | 오른쪽 |
|---|---|---|---|
| collection_a | detective 탐정 | artist 화가 | scholar 학자 |
| collection_b | dreamer 잠꾸러기 | chef 파티시에 | gardener 정원사 |
| collection_c | astronaut 우주비행사 | explorer 탐험가 | musician 뮤지션 |

## 2. 캐릭터와 좌표 등록

src/characters.js의 characters 객체에 한 줄을 추가합니다. 세 값은 표시 이름, 의상 설명, 기본 장식 색상입니다.

```js
librarian: ['사서', '밤색 조끼와 작은 책', '#966348'],
```

tools/poses.json에도 같은 키를 등록합니다. 아래 숫자는 기존 학자의 예시 좌표이므로 새 그림을 측정해서 바꾸세요.

```json
"librarian": ["d", 0, 152, 113, 29, 150, 139, 217, 37, 42]
```

좌표는 **잘라낸 한 칸의 왼쪽 위를 원점으로 한 310×310 단위**입니다. 오른쪽과 아래로 갈수록 커집니다. 724px 칸에서 측정한 값에 310/724를 곱합니다. 전체 시트에서 x를 측정한 경우 열 번호 × 724를 먼저 뺍니다.

| 순서 | 값 | 측정 방법 |
|---|---|---|
| 1~2 | 시트, 열 | 파일명 끝 문자와 0부터 시작하는 위치 |
| 3~4 | cx, cy | 양 눈동자 중심의 중점 |
| 5 | dx | 양 눈동자 사이 거리의 절반 |
| 6 | lip | 입이 열리는 선의 y 좌표 |
| 7~8 | px, py | 제스처를 줄 손 또는 소품의 중심 |
| 9~10 | rx, ry | 손 움직임이 영향을 주는 가로·세로 반경 |

안경테가 있는 캐릭터는 tools/render.py에서 scholar에 적용하는 눈꺼풀 폭 옵션을 함께 적용하세요. 비대칭 얼굴이나 왼쪽 꼬리는 tools/rig.cpp에서 영역을 조정해야 합니다.

### 볼과 소품의 움직임 분리

돋보기를 든 탐정의 경우 얼굴과 돋보기가 같은 좌표 (83, 150)에 겹칩니다. 같은 정점에 손과 머리의 이동을 더하면 돋보기를 들 때 볼도 함께 당겨집니다. 이 위치는 아래와 같이 두 번 그립니다.

1. 얼굴을 먼저 그립니다. 얼굴 격자에서 y가 166 이하인 영역은 손의 가중치가 항상 0입니다. 고개 회전, 호흡, 입 움직임은 유지합니다.
2. 앞발과 얼굴을 가리는 소품은 별도 격자로 합성합니다. 소품이 가렸던 부분은 원본의 반대쪽 볼이나 주변 털을 이용해 채웁니다. 도구가 얼굴을 가리는 모양은 캐릭터마다 다르므로 원본 이미지가 바뀌면 경계도 다시 맞춰야 합니다.
3. y가 180 이상인 소매 부분에서는 두 격자의 손 가중치를 일치시킵니다. 점프와 호흡은 전신에 공통으로 적용합니다.

새 캐릭터의 소품이 볼에 닿으면 tools/foreground.h의 frontEdge에 ID별 경계를 추가합니다. 310 단위에서 x가 증가하는 순서로 소품의 위쪽 윤곽을 지정합니다. 빈 공간이 있는 경우 그 안으로 경계를 지납니다. 같은 열에 여러 물체가 있는 경우에는 foregroundPixel에서 전경에 속하지 않는 부분을 제외합니다. 등록하지 않은 캐릭터는 소품을 별도 합성하지 않습니다. 양손으로 안은 소품은 grip에서 중앙부의 이동량을 작게 설정합니다.

검수할 때는 greeting의 0·20·28번 프레임과 working의 0·12·36번 프레임을 비교하세요. 손을 흔들 때 볼 윤곽이 같이 당겨지는지, 도구를 내릴 때 뒤에 빈틈이나 잔상이 드러나는지 확인합니다. 테스트는 좌표의 독립성을 검사하며 실제 털과 도구의 경계 품질은 원본별로 확인해야 합니다.

## 3. 영상 만들기

저장소 루트에서 Python 3, C++17을 지원하는 g++, FFmpeg와 FFprobe를 사용합니다. FFmpeg에 libvpx-vp9 및 libx264 인코더가 필요합니다. 브라우저에서 재생만 할 때는 이 도구들이 필요하지 않습니다.

```bash
# 새 캐릭터 하나만 렌더링
python3 tools/render.py /path/to/sheets librarian

# 기존 시트로 탐정만 재현
python3 tools/render.py /path/to/Solve-Presets detective
```

ID를 생략하면 poses.json에 등록된 모든 캐릭터를 다시 만들며 기존 출력 파일을 덮어씁니다. 마법사의 assets/solve/tracks.json에서 동작 이름과 길이를 가져옵니다. 새 캐릭터는 별도의 소품 트랙을 사용하지 않습니다.

assets/librarian/에는 정면 poster.png와 아래 이름의 .webm 및 .mp4가 각각 하나씩 있어야 합니다. 총 25개입니다. 512×512, 24fps, 오디오 없음, WebM은 VP9 알파, MP4는 H.264와 #EAF1FC 배경을 사용합니다.

| 클립 | 프레임 | 초 | 재생 |
|---|---:|---:|---|
| idle, sleeping | 96 | 4 | 반복 |
| thinking | 72 | 3 | 반복 |
| idle_look, idle_yawn | 72 | 3 | 한 번 |
| listening, working, speaking | 48 | 2 | 반복 |
| greeting, waking | 48 | 2 | 한 번 |
| success, error | 36 | 1.5 | 한 번 |

## 4. 화면에 연결

```js
import {createAvatar} from './src/player.js'
const avatar = await createAvatar({
  canvas: document.querySelector('canvas'),
  base: '/assets/solve/',
  userId: 'user-42',
  agentId: 'soldot',
  sessionId: 'thread-7',
  characterId: 'detective'
})
avatar.update({view:'bust',effect:'stars',accent:'#b46a27'})
avatar.dispatch({v:1,agentId:'soldot',sessionId:'thread-7',
  taskId:'job-1',seq:1,type:'tool_started'})
await avatar.setCharacter('artist')
console.log(avatar.getState()) // artist, working, lastSeq 1
// 화면을 닫을 때 avatar.dispose() 호출
```

- base는 항상 마법사 폴더를 가리키며 다른 ID는 같은 상위 경로에 둡니다. 경로 끝에 슬래시를 넣습니다.
- 초기 characterId를 생략하면 마지막으로 선택한 캐릭터를 복원합니다. setCharacter는 동일 인스턴스에서 영상을 바꾸며 진행 중인 동작을 처음부터 재생합니다. 작업과 이벤트 순번은 유지합니다.
- 잘못된 ID나 포스터 로드 오류는 예외를 반환합니다. 기존 캐릭터는 유지됩니다. 빠르게 연속 선택하면 마지막 요청만 반영합니다.
- 사용자와 캐릭터별 외형은 localStorage에 저장합니다. 서버에 저장할 때는 getState().characterId와 profile() 결과를 함께 보관합니다. 다른 기기에서 복원하려면 호스트가 로그인한 사용자별로 값을 읽고 setCharacter 이후 update를 호출합니다.
- 새 프리셋은 effect의 none, stars, hearts, bubbles와 장식 색상 accent를 지원합니다. 마법사 전용 로브 색상이나 지팡이 설정은 적용하지 않습니다.

## 5. 검수와 배포

```bash
npm test
python3 tests/rig.py
python3 tests/media.py
python3 -m http.server 8080 --bind 127.0.0.1
```

[탐정 바로 보기](http://127.0.0.1:8080/#detective)처럼 URL 마지막에 ID를 붙이면 해당 캐릭터로 시작합니다.

- 전신과 상체에서 귀, 모자, 얼굴, 소품의 잘림을 확인합니다. sleeping에서 눈꺼풀, working에서 손, speaking에서 입, success에서 점프의 최고점을 확인합니다.
- WebM의 투명 배경과 format 옵션을 mp4 또는 static으로 지정한 경우를 각각 검사합니다. 반복 동작의 시작·끝과 단발 동작 이후 복귀를 확인합니다.
- 작업 중 다른 캐릭터로 전환하고 새로고침 후 선택과 설정이 유지되는지 확인합니다. 원본 소스와 렌더 결과를 배포하기 전에 공개 가능한 자료인지 검토합니다.
- 정적 배포에는 index.html, src/, assets/가 필요합니다. 갤러리는 캐릭터 목록을 자동 생성합니다. CDN은 CORS와 Range 요청을 허용해야 합니다.

오프라인 빌드는 npm install 이후 선택합니다. 생성한 파일은 이미 영상 데이터를 포함합니다.

```bash
node build.mjs detective   # 탐정 전용 Solve-detective.html
node build.mjs --all       # 모든 캐릭터를 포함한 Solve-All.html
node build.mjs --online    # GitHub main에서 영상을 받는 Solve-Collection.html
```

온라인판은 공개 저장소의 main 경로를 참조합니다. 다른 저장소로 옮기면 build.mjs의 solveBase를 변경하고 다시 빌드하세요. 대용량 전체 오프라인 빌드는 Git에 추가하지 않습니다.
