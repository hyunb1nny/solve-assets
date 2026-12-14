# Solve 캐릭터 애니메이션 구현 가이드

대상은 Harryperf의 Solve, Personal Soldot, Team Soldot을 연결하는 코딩 에이전트다. 기준은 [solve-assets 3f5e096](https://github.com/hyunb1nny/solve-assets/tree/3f5e096c7c4440ae5eaab56276edf22173dbf7f1)이다. **1절은 확인된 현황이고, 2절부터는 구현할 설계안이다.** 서버 이벤트 이름과 전송 방식은 실제 Harryperf 코드를 확인한 뒤 어댑터에서 맞춘다.

## 바로 시작할 작업

> 먼저 1~5절을 읽고 M1과 M2를 구현하라. 두 작업이 끝나면 M3의 모의 이벤트 연결까지 검증하라. 기존 옷장·오프라인 HTML·외부 API의 호환성을 유지하라. 각 단계에서 실패하는 테스트를 먼저 추가하고, 테스트 통과 후 다음 단계로 진행하라. 실제 서버 연결은 접근 가능한 계약과 인증 방식이 있을 때 진행한다. 결과 보고에서 모의 이벤트와 실서버 검증을 구분하라. M4의 새 모델 제작과 립싱크는 별도 작업이다.

대화 도중 도구가 실행되고 결과가 스트리밍되는 상황을 첫 시나리오로 삼는다. 기대 순서는 **듣기 → 생각 → 작업 → 말하기 → 성공 1회 → 대기**다. 다른 작업이 남아 있으면 성공 후 그 작업으로 돌아간다.

## 1. 현재 코드와 모델

| 확인할 파일 | 현재 역할 | 주의점 |
|---|---|---|
| [main.js](../studio/main.js) | 모델 로드, AnimationMixer, 렌더 루프, 색상 셰이더, 소품 부착, 전역 API | play 호출마다 reset한다. 완료 콜백과 태스크 구분이 없다. |
| [Solve-Master.glb](../studio/Solve-Master.glb) | 메시 46개, 관절 9개, 클립 8개 | 정면 투영 재질과 KHR_materials_unlit을 쓴다. |
| [profile.js](../studio/profile.js) | 외형 기본값, 허용 목록, 사용자별 저장 키 | normalize가 알 수 없는 필드를 제거한다. 실행 상태를 프로필에 저장하지 않는다. |
| [index.html](../studio/index.html) | 전신·상체, 동작 선택, 재생, 색상, 소품, 내보내기 | 각도 범위는 ±5도다. |
| [build.mjs](../studio/build.mjs) | esbuild로 app.js 및 모델 내장 Solve-Wardrobe.html 생성 | 원본에서 빌드한다. 산출물 직접 편집은 피한다. |
| [package.json](../studio/package.json) | Three.js 0.187.0, esbuild 0.28.2 | 현재 npm test는 profile.test.js만 실행한다. |

현재 공개된 전역 함수는 `window.solve.play(name)`, `update(patch)`, `profile()`이다. play는 아래의 이벤트명과 클립명을 모두 받는다. 전환은 150ms이고 step은 약 30fps를 목표로 한다. 현재 SDK에는 네트워크 구독이 없다.

| 현재 이벤트 | 클립 | GLB 길이 | 핵심 동작 | 목표 재생 |
|---|---|---:|---|---|
| agent_idle | Idle | 4.0초 | 가슴 호흡, 눈 깜빡임, 꼬리 | 반복 |
| user_message | Listening | 2.0초 | 기울인 머리, 왼손 | 반복 |
| reasoning_started | Thinking | 2.8초 | 머리 기울임과 회전 | 반복 |
| tool_started | Working | 1.6초 | 오른손 지팡이 동작 | 반복 |
| response_started | Speaking | 2.0초 | 입 크기 변화와 손짓 | 반복 |
| task_completed | Success | 1.2초 | 루트 점프와 양손 | 1회 |
| task_failed | Error | 1.4초 | 고개 흔들기와 왼손 | 1회 |
| agent_sleep | Sleeping | 4.0초 | 눈 감기와 호흡 | 반복 |

모델 관절은 Root, Chest, Head, Eyes, Mouth, HatTip, Hand.R, Hand.L, Tail이다. 로더가 이름을 정리할 수 있으므로 기존 HandR 및 Hand.R 탐색을 유지한다. 지팡이 장식은 오른손, 안경은 Head, 브로치는 Chest에 붙인다. Speaking은 녹화된 입 동작이다. 음소 정보가 없고 Eyes는 양쪽 눈이 공유하는 관절이다.

## 2. 모듈 경계와 구현 순서

| 단계 | 권장 파일 경로 | 완료 기준 |
|---|---|---|
| M1 상태 계산 | studio/animation/state.js, state.test.js | 브라우저 없이 중복·역순·동시 작업·취소·종료 테스트 통과 |
| M2 재생 및 수명 관리 | studio/animation/player.js, player.test.js, studio/main.js | 실제 8클립 재생, 단발 복귀, 일시정지, 해제, 기존 옷장 유지 |
| M3 이벤트 연결 | studio/animation/events.js, events.test.js, studio/examples/ | 모의 스트림과 스냅샷 복구, 인스턴스 격리, 가능한 경우 실제 호스트 연결 |
| M4 표현 개선 | 별도 모델 버전과 동작 레이어 | 시안 비교, 소품 관통·눈꺼풀·프레임 비용 검증 후 채택 |

기존 ES 모듈에서 시작한다. 상태 모듈은 입력과 이전 상태만으로 다음 상태를 계산한다. Three.js 객체, DOM, 타이머, 네트워크는 상태 모듈 밖에 둔다. 아래 타입은 인터페이스 설명용이다.

~~~ts
type Phase = 'Listening' | 'Thinking' | 'Working' | 'Speaking'
type Clip = Phase | 'Idle' | 'Sleeping' | 'Success' | 'Error'
type AgentEvent = {
  v: 1
  agentId: string
  sessionId: string
  seq: number
  type: 'user_message' | 'reasoning_started' | 'tool_started'
      | 'response_started' | 'task_completed' | 'task_failed'
      | 'task_cancelled' | 'agent_idle' | 'agent_sleep' | 'agent_wake'
  taskId?: string
}
type Snapshot = {
  v: 1
  agentId: string
  sessionId: string
  seq: number
  sleeping: boolean
  tasks: Array<{taskId: string, phase: Phase, updatedSeq: number}>
}
~~~

세션마다 컨트롤러 하나를 생성한다. 생성 시 agentId와 sessionId를 고정한다. 같은 팀 캐릭터를 여러 화면에 표시해도 mixer, 재생 토큰, 사용자 색상은 인스턴스별로 관리한다. 공용 GLB를 캐시한다면 스킨이 있는 장면과 수정하는 재질을 인스턴스별로 복제한다.

## 3. 이벤트 계약과 상태 전환

### 입력 검증

- 이벤트는 에이전트와 세션을 합친 범위에서 1부터 증가하는 연속 정수 seq를 쓴다. 초기 스냅샷은 0을 허용한다. 서버가 다른 순서 체계를 사용하면 호스트 어댑터에서 변환한다. 수신 시각을 재연결 전후의 고유 번호로 사용하지 않는다.
- 네 가지 진행 이벤트와 세 가지 종료 이벤트에는 비어 있지 않은 taskId가 필요하다. 같은 세션에서 종료한 ID를 재사용하지 않는다. agent_idle, agent_sleep, agent_wake는 세션 단위다.
- v, 식별자, Number.isSafeInteger(seq), 이벤트 종류를 검증한다. 다른 세션이나 잘못된 입력은 상태와 커서를 바꾸지 않는다. 누락 번호가 생기면 아래 복구 절차를 따른다.
- 모델 입력, 추론 원문, 채팅 본문, 도구 인자, 인증 정보는 캐릭터에 전달하지 않는다. 서버 입력을 장비 URL, 셰이더, 실행 코드로 해석하지 않는다.

### 전환 규칙

상태는 lastSeq, tasks, 종료한 taskId 집합, sleeping, 현재 단발 동작과 해당 토큰으로 구성한다. 재생이 멈춰 있어도 논리 상태는 갱신한다.

1. seq가 lastSeq 이하면 무시한다. 다음 번호가 건너뛰면 현재 화면을 유지하고 동기화 모드로 전환한다. 연속으로 수락한 이벤트만 lastSeq에 반영한다.
2. 진행 이벤트는 tasks[taskId]의 phase와 updatedSeq를 갱신하고 수면을 해제한다. **같은 작업의 최신 단계가 이전 단계를 대체한다.** Speaking 뒤에 새 도구를 호출하면 Working으로 바뀔 수 있다. 도구 병렬 수와 토큰 단위 스트리밍은 호스트가 한 작업 단계로 집계한다.
3. task_completed, task_failed, task_cancelled는 해당 작업만 제거한다. 이미 종료됐거나 시작한 적 없는 작업의 종료는 단발을 재생하지 않는다. 유효한 연속 번호라면 이런 중복 의미 이벤트도 커서는 전진시킨다. 취소는 표정 없이 남은 작업을 선택한다.
4. 단발은 Error가 Success보다 우선한다. Error가 Success를 중단할 수 있다. 같은 종류가 연속되거나 Error 중에 Success가 오면 현재 단발을 유지하고 추가 재생을 쌓지 않는다. 작업 목록 갱신은 항상 수행한다.
5. 단발 중 진행 이벤트는 작업 목록에 반영한다. 새 user_message는 단발을 즉시 종료하고 다시 선택한다. 단발 완료 시 **그 시점**의 작업 목록에서 다음 동작을 계산한다.
6. 서로 다른 작업은 Speaking > Working > Thinking > Listening 순으로 표시한다. 동률이면 updatedSeq가 큰 작업을 쓴다. 작업이 없으면 sleeping에 따라 Sleeping 또는 Idle을 표시한다.
7. agent_sleep은 활성 작업이 없을 때만 수면 의도를 설정한다. agent_wake와 agent_idle은 수면을 해제한다. agent_idle은 다른 작업을 지우거나 진행 중인 단발을 잘라내지 않는다. 전체 상태를 교체할 때는 snapshot을 사용한다.

### 재연결

초기 접속과 공백 발생 시 구독을 먼저 열고 이벤트를 잠시 보관한다. 같은 세션의 유효한 스냅샷이 도착하면 커서보다 오래된 응답은 버리고, 작업 목록과 수면을 교체하고, 이전 단발 토큰을 폐기한다. 스냅샷에서는 과거 성공·실패를 재생하지 않는다. 스냅샷보다 큰 seq만 정렬·중복 제거해 연속으로 반영한다. 버퍼가 128개를 넘거나 공백이 남으면 이전 버퍼를 폐기하고 재동기화한다. 세션 전환 시 기존 구독과 요청을 취소한다. 늦은 응답은 세션과 요청 세대 번호로 걸러낸다.

서버가 작업 ID, 연속 번호 또는 스냅샷을 제공하지 않는 경우에는 기존 단일 작업 play 모드로 연결하고 복구 제한을 기록한다. 실제 엔드포인트를 추측해 추가하지 않는다.

## 4. Three.js 재생 규칙

- 상태가 선택한 clip과 단발 token을 비교한다. 같은 반복 클립이면 재생 시간을 유지한다. 다른 작업이 같은 동작을 이어받을 때도 reset하지 않는다. 수동 미리보기에서 명시적으로 재시작하는 경로만 예외로 둔다.
- 첫 클립은 바로 표시하고 이후에는 0.15초 교차 전환을 기본값으로 둔다. 이전 action을 즉시 stop하면 전환이 사라진다. 전환 종료 시 현재 사용 중이 아닌 action만 정리하고, 빠른 재진입 시 예약된 정리가 새 action을 중단하지 않도록 한다.
- Success와 Error에만 `setLoop(THREE.LoopOnce, 1)`, `clampWhenFinished = true`를 지정한다. 나머지는 `LoopRepeat`와 무한 반복을 명시한다. 실제 완료 시점은 mixer의 finished 이벤트를 사용한다. 고정 길이 setTimeout은 사용하지 않는다.
- mixer당 리스너 하나를 등록한다. 현재 action과 일치하는 완료만 받고 수신 시점의 token을 캡처한다. 한 프레임의 mixer.update가 끝난 뒤 완료를 처리할 때도 token을 검사한다. 전환, 중단, snapshot, dispose 시 이전 완료를 무효화한다. 단발이 끝나면 마지막 포즈에서 다음 상태로 부드럽게 전환한다.
- 클릭으로 멈춘 상태와 시스템의 모션 감소 설정을 구분한다. 둘 다 자동 프레임 진행을 막는다. 모션 감소 시 반복 동작은 정지 포즈로 표시하고 단발은 텍스트 상태로 알려 즉시 소비한다. 수동 일시정지 중 도착한 이벤트는 최신 상태로 합치고 재개 시 지난 단발을 몰아서 재생하지 않는다.
- 탭이 숨겨졌거나 캔버스가 화면 밖이면 렌더링을 멈추고 복귀 시 시계를 재설정한다. 흘러간 시간만큼 한 번에 mixer를 진행하지 않는다. 현재 약 30fps 제한을 유지하고 canvas별 RAF 중복 등록을 방지한다.
- dispose에서 RAF, 관찰자, DOM·mixer 리스너, 전송 계층 구독을 해제한다. action 정지 후 uncacheRoot를 호출하고 소유한 geometry, material, texture, skeleton, renderer를 정리한다. 공유 캐시는 마지막 소유자가 해제한다. 비동기 로딩 도중 폐기된 인스턴스도 테스트한다.
- 필수 클립 누락 시 Idle을 사용하고, Idle도 없거나 WebGL을 시작할 수 없으면 정적 미리보기와 텍스트를 표시한다. 캐릭터 실패가 채팅 입력과 응답 출력을 막지 않아야 한다. 오프라인 대체 이미지는 빌드에 포함하거나 텍스트만 사용하는 경로를 둔다.

## 5. 호스트 연결과 재현 가능한 테스트

### 현재 API로 기준 동작 확인

아래 코드는 기존 옷장에서 모델이 로드된 뒤 브라우저 콘솔에서 실행할 수 있다. 세 호출은 순서대로 한 줄씩 확인한다. 외형 변경은 해당 브라우저에 저장된다.

~~~js
window.solve.play('tool_started')
window.solve.play('Speaking')
window.solve.profile()
~~~

### 추가할 API

- `createCharacter({canvas, agentId, sessionId, profile})`은 Promise로 독립 인스턴스를 반환한다. UI와 저장소 연결은 호스트가 담당한다. 새 인스턴스가 다른 패널의 window.solve를 덮어쓰지 않는다.
- 인스턴스에 `dispatch(event)`, `sync(snapshot)`, `getState()`, `dispose()`를 추가한다. getState는 외부에서 수정할 수 없는 복사본으로 clip, activeTaskId, lastSeq, syncing, paused를 반환한다. 단발 중에는 activeTaskId에 해당 종료 작업의 ID를 쓴다.
- 기존 window.solve.play, update, profile은 기본 옷장에서 유지한다. play는 명시적 단일 동작 미리보기로 사용하며 라이브 tasks를 수정하지 않는다. 다음 유효한 라이브 입력이나 수동 미리보기 종료 시 실제 상태를 다시 선택한다. 데모 단독으로 단발을 재생한 후에는 Idle로 복귀한다.
- 전송 계층은 `subscribe(onEvent, onSnapshot)`으로 연결하고 해제 함수를 반환한다. SSE와 WebSocket 중 실제 호스트에 있는 한 가지로 시작한다. 연결 종료나 파싱 실패를 업무 실패 동작으로 변환하지 않는다. UI는 업무 상태를 서버에 되쓰지 않는다.

다음 예제는 **구현 후** 사용할 입력이다. 첫 5개 행을 순서대로 호출하고 매번 getState().clip을 확인한다. 마지막 단계 후에는 실제 재생 완료까지 진행한다.

~~~js
const scope = {v: 1, agentId: 'personal-1', sessionId: 's1'}
const steps = [
  ['user_message', 'Listening'],
  ['reasoning_started', 'Thinking'],
  ['tool_started', 'Working'],
  ['response_started', 'Speaking'],
  ['task_completed', 'Success']
]
steps.forEach(([type, expected], i) => {
  character.dispatch({...scope, taskId: 'A', seq: i + 1, type})
  if (character.getState().clip !== expected) throw new Error(type)
})
// Success의 정상 완료를 수신하면 Idle
~~~

### 자동화할 테스트 표

각 행은 초기 상태에서 독립적으로 시작한다. 별도 번호가 없으면 seq는 1부터 1씩 증가한다. A와 B는 taskId다. 단위 테스트에서는 가짜 시계와 완료 신호를 사용한다. 실제 프레임 속도와 무관하게 재현할 수 있어야 한다.

| ID | 입력 | 기대 결과 |
|---|---|---|
| T01 | 위 steps, Success 완료 | 정확히 1회 점프, Idle, 작업 수 0 |
| T02 | A 작업, 같은 seq 재전송, 다음 seq로 A 작업 재통지 | 작업 1개, action 재시작 0회, lastSeq 2 |
| T03 | A 말하기, A 도구 시작 | Working으로 전환 |
| T04 | A 작업, B 말하기, B 성공, 완료 | Working → Speaking → Success → Working |
| T05 | A 작업, B 작업, A 성공, B 실패, 이전 Success 완료, Error 완료 | 이전 완료는 무시, Error 1회 후 Idle |
| T06 | A 작업, A 취소, A의 늦은 성공 및 진행 | Idle 유지, A 부활 없음 |
| T07 | 수면, A 메시지, A 작업, 수면, idle | Sleeping → Listening → Working, 뒤의 수면·idle은 활성 작업을 지우지 않음 |
| T08 | seq 1 A 생각, seq 3 A 말하기, seq 2 스냅샷에 A 작업 | 공백에서 Thinking 유지, sync 이후 Speaking, lastSeq 3 |
| T09 | 다른 세션, 알 수 없는 type, 잘못된 seq, taskId 누락 | 동작·커서 불변, 예외 없음 |
| T10 | A 성공 중 B 메시지, 이전 완료 통지 | Listening 유지 |
| T11 | A 작업 중 장비·색·상체 변경과 PNG 저장 | Working 시간 연속, 안경·지팡이·브로치 부착 유지 |
| T12 | 수동 정지, 탭 숨김, 모션 감소를 각각 적용 | 불필요한 재생 없음, 복귀 시 단발 고착 없음 |
| T13 | 두 인스턴스에 같은 taskId 전송, 하나 폐기 후 늦은 이벤트 | 상대 인스턴스의 상태와 재생에 영향 없음 |
| T14 | 100회 빠른 상태 전환과 반복 마운트·해제 | 완료 리스너 누적 없음, 폐기된 인스턴스의 렌더 호출 0 |
| T15 | 클립 누락, GLB 로드 실패, WebGL 미지원 | 각 단계 대체 표시, 채팅 계속 사용 가능 |

## 6. 검증과 납품

저장소 루트에서 시작한다. 현재 빌드 도구는 studio를 작업 디렉터리로 가정한다.

~~~sh
sha256sum -c SHA256SUMS
cd studio
npm install
npm test
npm run build
python3 -m http.server 8080 --bind 127.0.0.1
~~~

1. M1에서 package.json의 test 스크립트를 `node --test`로 바꾸거나 모든 새 테스트 파일을 명시한다. 기존 프로필 테스트 3개와 신규 애니메이션 테스트가 실제 출력에 나오는지 확인한다.
2. HTTP로 index.html을 열고 단일 Solve-Wardrobe.html도 네트워크를 끈 상태로 연다. 두 경로에서 8개 클립과 전신·상체, 390px 폭, 설정 JSON 복원, PNG 투명 배경을 검사한다. GLB 내장 경로에서는 별도 모델 요청이 없어야 한다.
3. 정면·좌우 5도에서 눈을 감은 순간, 말하는 입, 점프 정점, 지팡이 끝과 안경의 위치를 캡처한다. 150ms 전환 전후에 T 포즈, 순간 확대, 이중 소품이 보이면 수정한다. [기준 이미지](../studio/preview.png)는 정면 상체 비교에 쓴다.
4. 실제 호스트에서 첫 표시 시간과 60초 대기 중 프레임 간격, 탭 비활성 시 렌더 횟수, 반복 마운트 후 자원 수를 기록한다. 기기·브라우저·해상도·DPR을 함께 남긴다. 초기 목표는 로딩 2초 이내, 대기 약 30fps다. 소프트웨어 렌더러 수치로 실기기 통과를 판정하지 않는다.
5. 변경한 소스와 재생성된 app.js, Solve-Wardrobe.html을 함께 검토한다. 루트 SHA256SUMS를 갱신하고 다시 검증한다. node_modules, 인증 정보, 개인 설정 및 실제 업무 이벤트는 체크인하지 않는다.
6. 완료 보고에 변경 파일, 자동 테스트 결과와 미실행 항목, 스크린샷, 실제 연결 범위, 남은 시각적 결함을 포함한다. 런타임 변경만으로 archive 또는 기존 원화 파일을 교체하지 않는다.

## 7. 다음 모델 버전에서 다룰 표현

| 기능 | 현 모델에서 가능한 범위 | 추가 준비 |
|---|---|---|
| 시선 추적 | 기존 회전 범위에서 머리로 반응 | 좌우 안구와 눈꺼풀 분리, 시선 타깃과 회전 한계 |
| 감정 표현 | 별도 emotion 값으로 동작 강도 조절 | 눈썹·눈꺼풀·입꼬리 모프와 혼합 규칙 |
| 자연스러운 대기 | 시드 기반으로 재생 속도와 정지 간격 변경 | 전환 가능한 짧은 Idle 변형 클립 |
| 귀와 꼬리 | Tail의 기존 회전에 작은 감쇠 오프셋 적용 | 좌우 귀와 꼬리 체인, 각도 제한, 관통 검사 |
| 음성 동기화 | Speaking 반복 | 음성 시간축과 비짐 모프, 무음 시 중립 복귀 |

감정과 업무 상태는 별개다. 표현 레이어는 기존 mixer가 평가한 기본 포즈 위에 적용한다. 프레임마다 이전 오프셋을 제거하고 새 기준 포즈에서 계산해 누적 회전을 막는다. 현재 원화에 구워진 눈꺼풀과 옷의 경계는 리깅만으로 복원되지 않는다. 새 모델은 독립 버전으로 두고 기존 옷장 호환성을 따로 검증한다.
