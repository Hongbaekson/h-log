# Step 2 bounded-frame-work

## 상태와 선행 조건

completed — 2026-12-04 그래프 프레임의 반복 계산과 할당을 줄이고 기준 빌드의 화면·조작과 비교했다.

F5 Step 1 완료.

## 읽을 파일

경로는 저장소 루트 기준이다. 선행 step에서 추가한 실제 파일·migration·계약도 수정 전에 확인한다.

- `AGENTS.md`
- `apps/h-log/AGENTS.md`
- `.codex/skills/harness/SKILL.md`
- `.codex/skills/sync-repos/SKILL.md`
- `apps/h-log/.codex/docs/harness/PRD.md`
- `apps/h-log/.codex/docs/harness/ADR.md`
- `apps/h-log/.codex/docs/harness/ARCHITECTURE.md`
- `apps/h-log/.codex/docs/harness/WORKFLOW.md`
- `apps/h-log/.codex/docs/harness/AGENT_LOOP.md`
- `apps/h-log/.codex/docs/harness/IMPLEMENTATION_PLAN.md`
- `apps/h-log/.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md`
- `apps/h-log/.codex/rules/content-seo-privacy.md`
- `.codex/skills/tdd/SKILL.md`
- `apps/h-log/.codex/rules/frontend.md`
- `apps/h-log/.codex/docs/harness/UI_GUIDE.md`
- `apps/h-log/components/brain/BrainScene.tsx`
- `apps/h-log/components/brain/BrainExplorer.tsx`
- `apps/h-log/app/brain/memory.css`
- `apps/h-log/lib/brain-layout.ts`

## 범위와 산출물

프레임별 작업량과 자원 사용 절감을 한 작업 단위로 수행한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. 프레임별 allocation·정렬·문자열 hash·라벨 너비·DOM style 쓰기를 프로파일링하고 graph/선택/viewport가 바뀔 때만 필요한 값을 계산한다.
2. 기존 WebGL batch/buffer 재사용과 visibility·pause·reduced-motion 처리를 기준으로 가시 상태별 작업량을 줄인다. 접근 가능한 노드 버튼과 hit test 정확도를 확인한다.
3. idle/hover/선택/drag/zoom/라벨 ON·OFF와 context loss·resize를 측정한다. GPU 환경과 headless 소프트웨어 렌더 조건을 구분한다.

## 인수 기준

- 승인된 screenshot·투영/상호작용 결과가 일치하고 F1의 프레임 CPU/할당/잔류 메모리 예산을 충족한다.
- tab 숨김·pause·reduced motion에서 예상 scheduling이 확인되고 키보드 노드 선택과 모바일 터치 회귀가 통과한다.

## 검증

Production 동작을 수정할 때는 focused RED의 예상 실패를 확인한 뒤 GREEN으로 진행한다. 실행 디렉터리는 `apps/h-log`이며 DB/HTTP 명령은 각 test의 opt-in·fixture 계약을 읽고 격리 loopback 환경에서 실행한다. 새 회귀의 파일/명령과 F1 benchmark 결과를 완료 기록에 남긴다.

기본 gate를 실행하고 결과를 기록한다.

```bash
npm run test
npm run lint
npm run typecheck
npm run build
git diff --check
```

전체 lint에 기존 Git 제외 private helper 오류가 있으면 실패 내역과 source lint를 따로 기록한다. 실패를 숨기거나 무관한 파일을 수정해 통과시키지 않는다.

개발 서버와 production에서 1440/390/320px, 키보드, JS ON/OFF, history/URL, 로딩/오류/복구를 검수한다. 승인된 Brain 외관·다섯 배치·검색/reader와 Home 레이더를 화면 및 동작 회귀 기준으로 사용한다.

## 경계

- 원본·과거 버전·공개 선택·검수·감사는 기준 데이터로 보존한다. 재생성 권한은 파생 데이터에 한정한다.
- 현재 published/current-version, Brain published revision, privacy 정책, owner 인증·Origin·command revision/idempotency를 모든 새 읽기/쓰기 경로에서 검증한다.
- 성능 결과에는 fixture·환경·표본 수·cold/warm 조건을 함께 기록한다. 준비 실행·최댓값·소수 표본의 중앙값을 운영 p95로 표시하지 않는다.
- 실험 DB·파일·프로세스는 본 작업이 생성한 대상을 확인한 뒤 정리한다. 운영 적용·실제 콘텐츠 발행·OCI/DNS/TLS·provider·timer·외부 알림은 기존의 명시 승인 절차를 따른다.
- 공개 UI는 승인된 화면/상호작용을 인수 기준으로 사용한다. 질문 데이터는 작성자가 기록한 항목의 계약을 따른다.

## 구현과 검증 결과

WebGL 선과 점의 위치·색상을 기존 typed array에 직접 기록한다. 연결의 양 끝과 맥동 속도·위상은 배치가 바뀔 때 준비한다. 각 노드는 화면 좌표, 키보드 버튼, 표시용 제목과 측정한 너비를 보관한다. 카메라·노드·뷰포트가 바뀌거나 3D 애니메이션이 진행될 때 좌표를 갱신한다. 글꼴 로딩이 끝나면 너비를 다시 측정한다. 빈 그래프는 새 입력을 기다린다.

### 프레임 비용

F1 합성 그래프 1,000노드·1,500연결에서 `c56cbe4`(이미지 `17fab52ba05f`)와 변경 빌드(`dea13c6d90be`)를 번갈아 측정했다. 루프백 PG16(1 CPU·1 GiB), Next.js 16.4.6 standalone(2 CPU·2 GiB), Edge 158·Playwright 1.60, 1440×900, CPU 감속 없음, 3D 애니메이션과 라벨 켜짐 조건이다. headless Edge에서 ANGLE SwiftShader 소프트웨어 렌더러를 지정했다. 물리 GPU·실기기 수치는 별도 측정 대상이다.

| 지표 | 변경 전 | 변경 후 |
| --- | ---: | ---: |
| 장면 RAF 콜백 경과 시간 (ms/프레임) | 18.00 | 8.10 |
| 렌더러 메인 스레드 CPU (ms/프레임) | 19.57 | 9.63 |
| V8 표본 할당 추정치 (B/프레임) | 10,590,082 | 1,058,723 |

각 빌드에서 새 브라우저 컨텍스트 3개를 사용했다. 30프레임 준비 후 30프레임의 RAF 콜백 경과 시간 중앙값과 같은 구간의 CDP `ThreadTime` 증가량을 측정했다. 할당량은 다음 30프레임 구간에서 16 KiB 간격으로 표본 추출한 V8 heap 크기를 실제 프레임 수로 나눈 추정치다. 표는 실행 3회의 중앙값이다. F1이 정의한 그래프 예산은 입력 지연과 GC 후 heap이며, 프레임 CPU와 할당량은 위 전후 측정으로 비교했다.

저장소의 `scripts/brain-frame.browser-check.mjs`에 있는 `measureBrainFrames`가 이 측정을 수행한다. F1 격리 실행기는 1,000노드에서 세 번 호출해 결과 파일의 `frames`에 저장한다. 재현 명령과 준비 사항은 [F1 로컬 측정 기준](../../.codex/docs/harness/PERFORMANCE_BASELINE_REVIEW.md)에 있다.

### 모바일 입력과 메모리

모바일 필터에서 배치를 바꾸는 입력이 지연됐다. 중간 빌드의 390px·CPU 4배·재방문 중앙값은 SwiftShader에서 153.8ms였다. 정지 장면의 추가 그리기를 제거한 뒤에도 F1 기본 브라우저 옵션에서는 116.9ms로 예산 101.0ms를 넘었다. 브라우저 타임라인에서 모달 뒤 노드 버튼 1,000개의 스타일 재계산을 확인했다. 필터 모달이 열려 있는 동안 이 버튼을 레이아웃에서 제외하고, 닫으면 키보드로 다시 접근할 수 있게 했다. 최종 빌드에서 필터 열기에 따른 그래프 그리기는 0회였고, 같은 SwiftShader 조건의 입력 지연 중앙값은 57.7ms였다.

F1 기본 브라우저 실행 옵션으로 1,000노드 × 1440/390px × CPU 1/4배 × cold/warm을 조건별 3회, 총 24회 측정했다. 8개 조건의 입력 지연과 GC 후 heap 중앙값이 각각의 예산 이내였다. 390px·4배·warm 입력 지연은 58.4ms(예산 101.0ms), heap은 8,066,568 B(예산 9,392,852 B)였다. 11월 기준선의 Edge 157·Playwright 1.62.1과 이번 Edge 158·Playwright 1.60.0 사이에는 도구 버전 차이가 있다.

### 화면과 입력

- 변경 전 카탈로그에서 같은 평면 배치의 라벨을 껐다 켜면 너비를 28번 다시 측정해 회귀 테스트가 실패했다. 변경 후 같은 동작의 재측정과 키보드 타깃 속성 변경은 각각 0회였다. 28노드와 1,000노드에서 라벨을 끄면 텍스트 픽셀이 사라지고, 다시 켜면 복원됐다. 키보드와 포인터로 노드를 선택할 수 있었다.
- reduced motion에서 기본 카탈로그 28노드의 다섯 배치를 1440/390/320px에서 비교했다. 이전 빌드와 최종 빌드의 그래프 영역 PNG 픽셀과 각 노드의 가시 여부·가시 버튼 좌표가 15개 조합에서 일치했다.
- 개발·production에서 JS ON/OFF 공개 링크, Home 레이더, 검색·기록 열기·브라우저 뒤로 가기, Worker 실패·재시도를 검수했다. 평면 노드를 (18, 14)px 끌었을 때 키보드 버튼도 같은 거리만큼 이동했다. 키보드 확대·선택, 모바일 터치 핀치 후 노드 탭, resize, WebGL context 손실 후 목록 전환과 그래프 재진입이 통과했다.
- 3D 애니메이션은 일시정지, reduced motion, 숨김 이벤트, 빈 결과에서 브라우저 프레임 5회 동안 장면을 0회 그렸다. 탭 숨김 검사는 visibility 이벤트를 모의했고, 표시·검색 복원 후 연속 그리기가 재개됐다.
- reduced motion에서 1,000노드 평면 배치의 동작을 각 1회 관찰했다. 각 입력 후 두 번째 브라우저 프레임까지 관찰한 그리기 횟수는 대기 0회, 호버 1회, 드래그 4회, 확대 1회, 선택 2회, 라벨 끄기 2회, 라벨 켜기 0회, 화면 크기 변경 2회였다. WebGL context 손실 후 목록으로 전환했다.
- 단위 테스트 312개와 성능 측정기 테스트 5개 통과, DB 전용 29개 생략. 추적 소스 lint·typecheck·production build를 통과했다. 작업 폴더 전체 lint에는 Git 제외 `private/` 도구의 기존 오류 10개·경고 27개가 남았다.

## 다음 단계

F5 Step 3 [그래프 요약과 본문 지연 조회](step3.md).
