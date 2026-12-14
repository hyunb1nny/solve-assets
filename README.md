# solve-assets

## Solve Wardrobe · Harryperf

[코딩 에이전트용 애니메이션 구현 가이드](docs/solve-animation-implementation.md)에서 현재 클립, 이벤트 처리 규칙, 구현 순서와 테스트 기준을 확인할 수 있다.

[오프라인 옷장](studio/Solve-Wardrobe.html)을 다운로드한 뒤 WebGL 2 브라우저에서 연다. 외부 CDN이나 서버 없이 동작한다. 독립적인 클라이언트 모듈이며 GitHub Pages 배포 또는 기존 Agent 앱 변경은 포함하지 않는다.

![Solve](studio/preview.png)

## 사용

- 포인트, 눈동자, 의상 색을 따로 선택하거나 네 가지 테마를 적용한다. 원화의 털과 옷에 구워진 명암을 보존하므로 결과 색은 조명에 따라 달라진다.
- 지팡이 장식 6종, 안경 4종, 브로치 4종을 조합한다. 각 수에는 기본 또는 미착용 상태가 포함된다. 장비는 각각 오른손, 머리, 가슴 관절을 따라간다.
- 상체 및 전신, 8종 애니메이션, PNG 저장, 설정 JSON 가져오기와 내보내기를 지원한다. 정면 텍스처 특성상 좌우 회전을 5도로 제한했다. 눈을 감을 때 눈꺼풀 경계가 보일 수 있다.
- 설정은 브라우저 로컬 저장소에 자동 저장된다. 앱에서 모듈을 로드하기 전에 window.solveUserId에 안정적인 비식별 사용자 ID를 전달하면 사용자별로 분리된다. 기본 프로필은 local이다. 계정 간 접근 통제나 서버 동기화는 제공하지 않는다. 다른 기기로 이전할 때는 설정 JSON을 사용한다.

## 개발

studio 디렉터리에서 Node.js 22 이상으로 npm install, npm test, npm run build 순서로 실행한다. 정적 서버는 python3 -m http.server 8080으로 띄울 수 있다. 빌드는 app.js와 단일 HTML을 생성한다. 실행에 필요한 Three.js 라이선스는 studio/THREE-LICENSE.txt에 있다.

~~~js
window.solve.play('reasoning_started')
window.solve.update({accent:'#2367ff',eyes:'#619dfc',coat:'#16264a',wand:'star',glasses:'gold',clasp:'crystal',view:'bust'})
const preferences = window.solve.profile()
~~~

장비 ID는 studio/profile.js의 choices에 정의되어 있다. 색상과 추가 소품은 런타임에서 적용되며 기본 GLB는 변경되지 않는다. 원본 의상 전체를 교체하려면 2, 3번 옷장을 사용한다. 버전 간 리그와 장비 파일은 서로 호환되지 않는다.

## 이전 버전

| 버전 | 파일 | 구성 |
|---|---|---|
| 1 | archive/Soldot.glb, Soldot.blend, Soldot-preview.png | 최초 보라색 마법사 |
| 2 | archive/Soldot-Blue-Kit.zip, Soldot-Studio.html | 파란색 마법사, 모듈형 옷장 |
| 3 | archive/Soldot-Solve-Kit.zip, Soldot-Solve-Studio.zip | 여우형 Solve, 모자·의상·지팡이 교체 |
| 4 | archive/Solve-Master.zip, Solve-Studio.html | 청록색 고해상도 정면 모델 |
| 5 | archive/Solve-Cobalt.zip, Solve-Cobalt-Studio.html | 코발트블루 고해상도 정면 모델 |

3번의 [오프라인 옷장](archive/Soldot-Solve-Studio.zip)은 압축을 풀고 HTML 파일을 연다. 각 모델 패키지에는 해당 버전의 Blender 원본과 모델이 들어 있다. 컨셉 이미지와 아이콘은 concepts 및 archive에 있다. SHA256SUMS는 이 디렉터리를 기준으로 sha256sum -c SHA256SUMS로 검증한다.
