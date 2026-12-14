# Harryperf Agent 연동 가이드

Agent는 작업 상태만 발행합니다. 프런트엔드에서 인증된 세션의 이벤트를 아래 계약으로 변환하고 플레이어가 영상을 선택합니다. 개발 데모는 window.solve를 노출합니다. 서비스에서는 화면마다 인스턴스를 소유하고 해제하세요.

## 시작

Next.js에서는 클라이언트 컴포넌트가 마운트된 다음 호출합니다. canvas에 CSS로 정사각형 크기를 지정하세요.

```js
import {createAvatar} from './src/player.js'

const scope = {v:1, agentId:'solve', sessionId:'thread-7'}
const avatar = await createAvatar({
  canvas: document.querySelector('canvas'),
  ...scope,
  userId: 'user-42',
  base: '/assets/solve/',
  onChange: state => console.log(state.clip, state.format),
  onGap: lastSeq => console.log('request snapshot after', lastSeq)
})
const send = (seq,type) => avatar.dispatch({...scope,seq,type,taskId:'job-1'})
send(1,'user_message')
// 다음 호출은 실제 Agent 이벤트가 도착할 때 수행
send(2,'reasoning_started')
send(3,'tool_started')
send(4,'response_started')
send(5,'task_completed')
```

React에서 비동기 초기화가 끝나기 전에 화면이 닫히면 생성 직후 dispose()를 호출하세요. 정상 종료 시에도 스트림 구독 해제와 avatar.dispose()가 필요합니다.

## 이벤트 계약

| type | clip | 재생 |
|---|---|---|
| agent_idle | idle | 실행 중인 작업이 없을 때 반복 |
| user_message | listening | 수면 중에는 waking 이후 반복 |
| reasoning_started | thinking | 반복 |
| tool_started | working | 반복 |
| response_started | speaking | 반복 |
| task_completed | success | 실행 중이던 작업을 제거하고 1회 |
| task_failed | error | 실행 중이던 작업을 제거하고 1회 |
| task_cancelled | 남은 작업 또는 idle | 완료 효과 생략 |
| agent_sleep | sleeping | 진행 중인 작업이 없을 때 반복 |
| agent_wake | waking | 수면에서 깨어날 때 1회 |

- agent_ 이외의 이벤트에는 고유한 taskId가 필요합니다. 종료된 ID를 재사용하지 마세요. 최근 4,096개 종료 ID를 기억합니다. 같은 작업에서 단계가 바뀌면 마지막 단계를 따릅니다.
- 동시 작업은 speaking, working, thinking, listening 순으로 표시합니다. 완료 효과 중 error가 success에 우선합니다. 단발 영상이 끝나면 남아 있는 작업으로 돌아갑니다. 대기 18~30초 후 둘러보기 또는 하품을 재생합니다.
- Agent와 세션별 아바타 이벤트만 따로 1부터 연속 번호 seq를 부여하세요. 다른 스트림의 번호를 그대로 섞으면 누락으로 판단합니다. 중복과 역순은 무시합니다. 누락 시 onGap에서 서버 스냅샷을 요청하고, 복구 중 이벤트는 호스트가 버퍼링한 후 스냅샷 이후 번호만 순서대로 다시 전달합니다.
- 재접속 시 마지막 상태를 아래처럼 전달합니다. 현재 진행 중인 작업만 포함하고 종료된 작업에 대한 추가 이벤트는 서버에서 차단하세요.

```js
avatar.sync({...scope,seq:18,sleeping:false,tasks:[
  {taskId:'job-8',phase:'working',updatedSeq:17}
]})
avatar.update({view:'bust',accent:'#356dff',glasses:'gold',wand:'star'})
avatar.play('greeting')
avatar.resume() // 수동 미리보기 종료
```

## 사용자 설정과 운영

- profile() 결과를 계정별로 저장하고 로그인 시 update()로 복원합니다. 허용값과 기본값은 src/profile.js에서 관리합니다. 팀 공용 프로필은 서버에서 권한을 검사하고 개인 표시 설정을 합친 후 전달하세요.
- 수동 재생은 play(clip), 정지와 다시 시작은 toggle(true)와 toggle(false), 현재 정보는 getState(), PNG 데이터 URL은 png()로 얻습니다. 새 이벤트가 오면 수동 미리보기가 종료됩니다. 동작 줄이기 환경에서는 정지 상태로 시작합니다. 항상 정지 이미지만 사용하는 경우 format을 static으로 지정하세요.
- 영상 경로에는 끝 슬래시가 필요합니다. 동일 출처를 권장합니다. CDN은 CORS, Range 요청, video/webm과 video/mp4 MIME을 설정하고 영상과 tracks.json을 동일 버전 경로에 배포하세요. poster.png와 tracks.json은 필수 파일입니다. 초기화 실패 시 호스트는 기본 아이콘을 표시하세요.
- 새 캐릭터 묶음에는 같은 12개 이름의 WebM·MP4, poster.png, tracks.json이 필요합니다. 트랙의 각 프레임은 안경, 지팡이 끝, 브로치 순서의 [x, y, radians] 세 쌍입니다. 좌표는 좌측 상단 기준 0~1입니다. 다른 체형이나 기본 색상에는 src/paint.js의 색 영역과 소품 크기도 조정해야 합니다.
- 검수 시 동시 작업 실패, 중복 이벤트, 재연결, 화면 숨김, 모바일 상체 구도, MP4 강제 모드, 사용자 계정 변경을 확인하세요. 실제 서비스의 SSE 또는 WebSocket 연결과 서버 저장은 호스트가 맡습니다.
