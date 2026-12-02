# Step 1 worker-layout-computation

## 상태와 선행 조건

completed — 2026-12-02 그래프 배치 계산을 Web Worker로 옮기고 입력 응답, 좌표 동등성과 장면 종료를 검증했다.

F5 Step 0 완료.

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
- `apps/h-log/lib/brain-layout.ts`
- `apps/h-log/components/brain/BrainScene.tsx`
- `apps/h-log/components/brain/BrainExplorer.tsx`
- `apps/h-log/lib/brain-layout.test.ts`
- `apps/h-log/scripts/brain-discovery.browser-check.mjs`
- `apps/h-log/next.config.ts`

## 범위와 산출물

캐시에 없는 그래프 배치를 Web Worker에서 계산한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. 최소 공개 좌표 입력을 Web Worker로 전달하고 layout 결과를 받는다. 브라우저 entrypoint와 번들 구성을 현재 Next 문서로 검증한다.
2. request sequence와 graph/layout fingerprint로 늦은 결과를 제외한다. 연속 검색·배치 변경·unmount에서 작업 합치기/취소/종료를 구현한다.
3. Worker 로딩 실패·지원 제한 시 입력을 막지 않는 bounded fallback과 오류 상태를 정의한다. 공개 본문/원문 전달 범위를 검사한다.

## 인수 기준

- 작업 중 검색·키보드·pan/zoom이 응답하고 최신 배치만 적용된다. 다섯 배치와 reset의 결과가 기준선과 일치한다.
- 300/1,000개 및 CPU 4배 감속의 interaction/long task 예산을 확인하고 반복 진입/종료 후 Worker·메모리 잔류를 검수한다.

## 검증

Production 동작을 수정할 때는 focused RED의 예상 실패를 확인한 뒤 GREEN으로 진행한다. 실행 디렉터리는 `apps/h-log`이며 DB/HTTP 명령은 각 test의 opt-in·fixture 계약을 읽고 격리 loopback 환경에서 실행한다. 새 회귀의 파일/명령과 F1 benchmark 결과를 완료 기록에 남긴다.

가까운 검증 명령은 다음과 같다.

```bash
node --no-warnings --experimental-strip-types --test lib/brain-layout.test.ts lib/brain-layout-worker.test.ts
```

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

화면은 캐시 적중 시 저장된 좌표를 즉시 복원한다. 미적중 시 `new Worker(new URL(..., import.meta.url))`로 장면당 하나의 작업을 시작한다. 검색어 입력은 기존의 80ms 대기 시간에 합치며 검색 결과와 Enter 선택은 즉시 갱신한다. 빈 그래프에는 Worker를 시작하지 않는다.

요청에는 노드 ID·유형·주제·정리일, 연결의 양 끝·관계, 배치·간격·요청 번호만 들어간다. Worker는 기존 배치 함수를 실행하고 Float64 좌표 버퍼의 소유권을 넘긴다. 장면은 작업 번호·좌표 키와 현재 필터를 확인한다. 완료·교체·화면 종료 시 Worker를 종료한다. 생성 또는 통신에 실패하면 검색 가능한 목록을 표시하고 ‘그래프 보기’로 재시도한다.

### 입력 지연과 좌표 반영 시간

F1 합성 그래프 300노드·450연결, 1,000노드·1,500연결을 사용했다. 루프백 PostgreSQL 16(1 CPU·1 GiB)과 Next.js 16.4.6 standalone(2 CPU·2 GiB), Edge 158·Playwright 1.60, 1440×900, DPR 1, reduced motion, CDP CPU 4배 감속 조건이다. 이전 커밋 `d84841c`와 변경 빌드를 하나씩 실행했다. 빌드와 크기별로 새 브라우저 컨텍스트 3개에서 첫 방문(cold)과 같은 컨텍스트 재방문(warm)을 짝지어 측정했다. 표는 각 조건의 3회 중앙값이다.

| 노드 · 캐시 | 입력 → 두 번째 프레임, 이전 → 변경 (ms) | F1 입력 예산 (ms) | 변경 후 좌표 반영 (ms) | 전환 중 최장 메인 스레드 작업, 이전 → 변경 (ms) | 변경 후 GC heap / F1 예산 (B) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 300 · cold | 1,037.2 → 64.5 | 1,176.8 | 357.6 | 1,001 → 64 | 5,647,612 / 7,538,918 |
| 300 · warm | 1,057.3 → 53.7 | 1,158.3 | 318.8 | 1,024 → 0 | 5,661,948 / 7,548,316 |
| 1,000 · cold | 3,709.1 → 96.9 | 4,288.2 | 1,014.9 | 3,667 → 107 | 7,627,284 / 9,036,724 |
| 1,000 · warm | 3,735.8 → 123.1 | 4,345.6 | 1,038.7 | 3,697 → 99 | 7,810,440 / 9,145,197 |

입력은 키보드로 ‘주제별’을 선택한 시점부터 배치 DOM 변경 후 두 번째 프레임까지다. 좌표 반영은 첫 투영 버튼이 새 좌표로 이동한 프레임까지다. 최장 작업은 전환 중 50ms 이상 메인 스레드 작업 중 가장 긴 값이며, 0은 해당 표본에서 관측된 작업이 없다는 뜻이다. F1의 수치 예산은 입력과 brain → topics → brain 왕복 후 GC heap에 적용했다. 최초 좌표가 도착한 뒤 그리는 프레임의 비용은 Step 2에서 다룬다.

### 회귀와 자원 해제

- 저장소의 `measureBrainBrowser`로 최종 빌드의 1,000노드 그래프를 별도로 검증했다. 1440/390px × CPU 1/4배 × cold/warm에서 조건별 3회, 총 24개 표본을 수집했다. 8개 조건 모두 입력 지연과 GC 후 heap 중앙값이 F1 예산 이내였다. 390px·4배·warm의 입력 지연은 70.6ms(예산 101.0ms), heap은 8,195,448 B(예산 9,392,852 B)였다.
- Worker 계약 모듈이 없는 상태에서 focused 테스트 실패를 확인했다. 구현 후 `lib/brain-layout.test.ts`와 `lib/brain-layout-worker.test.ts` 12개를 통과했다. 다섯 배치의 기존 좌표·초기화, 본문을 제외한 요청 필드, 다른 요청 번호·키, 취소·종료 후 응답, 생성 실패와 통신 오류 후 재시도를 포함한다.
- 설치된 Next.js의 `dist/docs/01-app/03-api-reference/08-turbopack.md`를 확인하고 실제 개발·standalone 번들의 Worker로 다섯 배치를 실행했다. 각 환경에서 1440/390/320px의 JS ON/OFF 공개 목록, 기록 읽기·뒤로 가기, Home 레이더를 확인했다. `scripts/brain-layout.browser-check.mjs`의 `verifyBrainWorkerRecovery`가 Worker 로딩 실패, 목록에서 재시도, 응답을 보류한 동안의 이동·확대·검색·Enter 선택, 계산 중 화면 이탈을 검사한다. F1 로컬 검수 명령과 fixture는 [측정 기준](../../.codex/docs/harness/PERFORMANCE_BASELINE_REVIEW.md)에 있다.
- 1,000노드에서 목록과 그래프를 5회 왕복했다. 계산을 보류한 동안 pan·zoom이 반영됐고 진행 중인 화면을 닫을 때마다 활성 Worker가 0개였다(총 생성 15·종료 15). 목록에서 GC 후 heap은 첫 진입 전 6,663,592 B, 첫 왕복 후 9,914,836 B, 다섯 번째 후 10,278,444 B였다. 처음 그래프를 연 뒤 로드된 코드도 이 수치에 포함된다.
- 격리 컨테이너 단위 테스트 312개 통과, DB 전용 29개 생략. 추적 소스의 lint, typecheck와 production build를 통과했다. 작업 폴더 전체 lint는 Git 제외 `private/` 도구의 기존 오류 10개·경고 27개로 실패했다.

## 다음 단계

F5 Step 2 [프레임별 작업량과 자원 사용 절감](step2.md).
