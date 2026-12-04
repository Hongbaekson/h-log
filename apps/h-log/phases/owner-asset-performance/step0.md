# Step 0 paged-owner-history

## 상태와 선행 조건

completed — 2026-12-04 관리자 기록 목록과 원문 수정 이력의 제한 조회를 완료했다.

F1 Step 0와 R1 완료.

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
- `apps/h-log/lib/brain-postgres-repository.ts`
- `apps/h-log/lib/brain-capture-http.ts`
- `apps/h-log/lib/brain-capture.ts`
- `apps/h-log/components/brain/BrainCapture.tsx`
- `apps/h-log/app/admin/brain/page.tsx`
- `apps/h-log/scripts/brain-editor.browser-check.mjs`
- `apps/h-log/lib/brain-capture-http.test.ts`

## 범위와 산출물

관리자 목록과 수정 이력의 제한 조회을 한 작업 단위로 수행한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. 현재 draft와 이력 요약/원문 조회를 나누고 목록·이력에 안정적인 cursor/상한을 둔다. 과거 원문은 선택 시 조회한다.
2. 저장 후 상세·전체 목록 재조회 범위를 줄이면서 저장 순서, 수정 충돌, command receipt, 응답 유실 재확인을 처리한다.
3. 버전 생성일·기록 생성일·현재/공개 revision의 의미를 보존한다. 이전 저장 형식, 수백 버전, 긴 원문, 임의 cursor/다른 기록 ID를 검수한다.

## 인수 기준

- 원문 버전과 감사는 원본에 보존되며 전체 history 본문을 기본 응답에 담지 않는다. 승인된 범위의 과거 원문을 계속 읽을 수 있다.
- 닫힌 이력의 DOM/전송량이 제한되고 편집·검색/정렬·재시도·공개/철회가 통과한다. F1의 긴 기록/이력 조건으로 비교한다.

## 검증

Production 동작을 수정할 때는 focused RED의 예상 실패를 확인한 뒤 GREEN으로 진행한다. 실행 디렉터리는 `apps/h-log`이며 DB/HTTP 명령은 각 test의 opt-in·fixture 계약을 읽고 격리 loopback 환경에서 실행한다. 새 회귀의 파일/명령과 F1 benchmark 결과를 완료 기록에 남긴다.

가까운 검증 명령은 다음과 같다.

```bash
npm run test:brain
npm run test:brain:http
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

## 완료 기록

현재 초안, 수정 이력 요약, 선택한 원문을 소유자 전용 조회로 나눴다. 목록과 이력은 20개씩 읽는다. 목록 커서는 검색어·정렬·회고 대상과 마지막 정렬값에, 이력 커서는 기록 ID와 마지막 revision에 연결한다. 기록을 열 때에는 해당 상세만 갱신하고, 명령 성공 후에는 영수증의 기록을 다시 읽고 서버 목록을 갱신한다. 연결 후보는 요청 시 전체 후보의 요약을 100개씩 비교해 상위 5개를 반환한다.

### 검증 결과

- 잘못된 버전 번호가 저장소까지 전달되어 400 대신 503을 반환하는 실패를 먼저 재현했다. 같은 HTTP 회귀가 수정 후 통과했다. 인증·Origin·no-store, 다른 기록의 이력 커서, 없는 버전, 원문·공개 사본 분리도 검증했다.
- PostgreSQL 16에서 `npm run test:brain` 4개, `npm run test:public-read-path` 2개, 프로덕션 서버에서 `npm run test:brain:http` 1개가 통과했다. DB 회귀는 201회 저장, 과거 v1 공개 유지, 기록·버전 생성일, 같은 시각에 만든 25개 기록의 세 가지 정렬, 유니코드 태그 검색, 다른 페이지의 회고와 연결 후보를 확인한다.
- 개발·프로덕션에서 1440/390/320px, JavaScript ON/OFF로 편집기와 이력 읽기를 확인했다. 저장 응답을 유실시킨 뒤 같은 요청으로 복구하고, 공개·편집·철회와 이전 형식의 초안을 검증했다. 390px에서 키보드로 이력을 열고 다음 페이지의 v220 원문 조회 실패를 재시도한 뒤 닫았다. 현재 v240 초안은 보존됐다. 프로덕션에서 재검토 명령 재시도와 URL 뒤로 가기, 공개 카탈로그의 다섯 배치·검색·reader와 Home 레이더도 확인했다.
- 기본 테스트 313개 통과, DB 등 조건부 테스트 30개 생략. 커밋 대상 소스 전체 lint·typecheck·프로덕션 빌드가 통과했다. 작업 폴더 전체 lint에는 Git 제외 `private/` 도구의 기존 오류 10개·경고 27개가 남았다.

### 기본 응답 크기

루프백 PostgreSQL 16의 같은 합성 데이터로 이전 커밋 `af008a3`과 변경 후 Next.js 16.4.6 프로덕션 서버를 비교했다. 첫 사례는 F1과 같이 v1을 공개한 뒤 v2를 비공개로 저장했다. 두 번째는 버전마다 약 16,000자의 원문을 가진 비공개 기록이다. 빌드별 준비 1회 후 실행 순서를 번갈아 3회 재조회했고, 각 조건에서 응답 크기는 같았다.

| 버전 수 | 현재 초안 JSON (B) | 이력 닫힌 HTML (B) | gzip HTML 본체 (B) | 닫힌 이력 원문 요소 수 |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 1,348 → 806 | 111,399 → 97,825 | 26,680 → 24,809 | 2 → 0 |
| 240 | 3,916,302 → 16,518 | 7,912,770 → 128,947 | 43,382 → 25,099 | 240 → 0 |

JSON과 HTML은 디코딩한 본문 크기다. gzip 수치는 전송한 압축 본체 바이트를 센 값이다. 긴 합성 원문에는 반복 문자를 사용했다.

## 다음 단계

F6 Step 1 `responsive-owner-preview`.
