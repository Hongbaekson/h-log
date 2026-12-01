# Step 1 single-read-search-flow

## 상태와 선행 조건

completed — 2026-12-02. 공개 검색 화면과 API의 중복 전체 조회를 제거하고 F1 fixture로 HTTP 응답과 DB 전송량을 측정했다.

F4 Step 0 완료.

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
- `apps/h-log/app/api/search/route.ts`
- `apps/h-log/app/blog/(index)/page.tsx`
- `apps/h-log/components/blog/BlogSearchPanel.tsx`
- `apps/h-log/lib/blog-search.ts`
- `apps/h-log/lib/blog-search-ui.ts`
- `apps/h-log/lib/blog-discovery-ui.test.ts`
- `apps/h-log/scripts/blog-index-seo.http.test.mjs`

## 범위와 산출물

중복 전체 조회를 줄인 검색 흐름을 한 작업 단위로 수행한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. 검색 상태의 서버 화면에서 일반 목록 본문 가공을 피하고 필요한 필터 집계만 조회한다. API 결과는 검색 projection과 공개 목록 모델을 사용한다.
2. 검색 guard·요청 취소·URL 복원·재시도·페이지/태그 개수는 기존 계약을 따른다. 캐시가 있다면 공개 generation/search schema에 묶고 hit에서도 현재 공개 상태를 검증한다.
3. 입력부터 결과 표시까지 요청 수·DB 전송량·응답 시간과 중복 가공을 측정한다. 비용 guard와 기존 keyword 동작을 회귀 검수한다.

## 인수 기준

- 하나의 검색 흐름에서 전체 본문 store를 두 번 읽는 경로가 제거된다. 검색 취소/역순 응답/브라우저 뒤로가기/철회 후 같은 질의가 올바르다.
- 글 1,000개·동시 요청 8개와 cache miss/hit에서 F1 예산과 결과 일치를 확인한다.
- 같은 조건에서 DB 조회 횟수·전송 본문 행 수·응답 p50/p95를 적중/미적중별로 기록한다. Step 0 질문셋을 HTTP로 실행해 태그·페이지 적용 후에도 정답이 일치하고, 캐시 적중 직전에 철회하거나 공개 버전을 바꾼 글의 이전 결과가 0건인지 확인한다.

## 검증

Production 동작을 수정할 때는 focused RED의 예상 실패를 확인한 뒤 GREEN으로 진행한다. 실행 디렉터리는 `apps/h-log`이며 DB/HTTP 명령은 각 test의 opt-in·fixture 계약을 읽고 격리 loopback 환경에서 실행한다. 새 회귀의 파일/명령과 F1 benchmark 결과를 완료 기록에 남긴다.

가까운 검증 명령은 다음과 같다.

```bash
node --no-warnings --experimental-strip-types --test lib/blog-search.test.ts lib/blog-search-ui.test.ts lib/blog-discovery-ui.test.ts
npm run test:seo:http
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

## 다음 단계

F5 Step 0 [Brain 그래프 배치 재사용](../brain-performance/step0.md).

## 구현과 검증 결과

`projected`에서 검색 화면은 태그 개수만 조회한다. API는 같은 읽기 트랜잭션에서 공개 선택·소유자·검색 문서를 확인하고, 점수순 한 페이지에 필요한 공개 카드만 읽는다. 캐시에는 최대 6개 후보의 ID·점수와 페이지 정보가 들어간다. 검색어별 최근 한 페이지를 최대 5분 보관하며, 태그·페이지·generation·원본 revision·정책·manifest가 일치할 때 사용한다. 현재 버전과 다른 검색 문서는 기존 복구 한도 안에서 다시 만든다.

기본 `source` 모드에서는 서버가 읽은 공개 원본으로 태그와 첫 검색 응답을 함께 만들어 보낸다. 브라우저에서 처음 표시할 때 추가 API 요청은 0건이었다. `shadow`는 같은 DB snapshot에서 원본과 파생 결과를 대조하고 원본 결과를 반환한다.

### HTTP 결과와 응답 비용

Step 0 한국어 질문 12개 각각에 기본 페이지, PostgreSQL 별칭과 범위 밖 페이지, 웹 태그를 적용했다. HTTP 결과의 카드·순위·점수·페이지가 기존 검색 함수와 일치했다. 별도 9개 결과에서 두 번째 페이지를 적중시킨 뒤 한 글을 철회하고 다른 글의 버전을 교체했다. 각 변경 직후 이전 결과는 0건이었고 재생성 전에도 새 본문 검색이 가능했다.

F1의 합성 공개 글 1,000개와 비공개 대조 글 2개, 글당 버전 2개를 사용했다. loopback production standalone과 PG16의 자원 상한은 각각 2 CPU/2 GiB, 1 CPU/1 GiB다. 준비 요청 후 조건별 32건을 동시성 8로 실행했다. 미적중에는 동일한 결과·점수를 내는 서로 다른 검색어를, 적중에는 F1의 `Redis`를 사용했다. DB·OS 캐시는 비우지 않았다.

| 검색 API 조건 | p50 | p95 | 요청당 SELECT | 원본 본문 행 | DB 응답 바이트 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 미적중 | 108.37 ms | 191.19 ms | 5 | 0 | 78,422 |
| 적중 | 47.34 ms | 86.07 ms | 4 | 0 | 3,280 |

F1 두 기준 실행으로 계산한 예산은 p50 2,791.34 ms, p95 3,682.69 ms다. SELECT 횟수와 원본 행 수는 앱 전용 DB 역할의 `pg_stat_statements` 차이다. 바이트는 동일한 `Redis` 질의를 별도 연결로 실행해 트랜잭션 시작부터 종료까지 받은 PostgreSQL 프로토콜 바이트다. 미적중에는 일치하는 1,000개 글의 순위 후보가 포함된다. 같은 fixture에서 검색 화면 HTML은 SELECT 3회, 본문 0행이었다. 이어진 적중 API를 합친 첫 표시 비용은 HTTP 2건, SELECT 7회, 본문 0행이다.

### 회귀 검증과 재현

- 검색·목록 경로 집중 테스트 33개, 전체 단위 테스트 305개 통과. DB 환경이 필요한 29개는 단위 실행에서 건너뛰었다. 일반 DB 통합 33개, projection DB 35개, SEO HTTP 21개가 통과했다. projection의 별도 Step 0 인덱스 성능 실험은 기본 실행에서 제외했다. 커밋 대상 소스의 lint·typecheck·production build를 통과했다.
- 개발·프로덕션에서 1440/390/320px, 키보드 검색, 뒤로/앞으로 가기, 검색 중 이동과 늦은 응답, 503 후 같은 검색 재시도를 확인했다. JS를 끈 상태에서 GET 제출·태그·목록 이동을 확인했다. 프로덕션에서 Home 레이더와 Brain의 다섯 배치·검색·reader·뒤로 가기도 확인했다.
- 아래 두 테스트는 각각 **별도의 비어 있는** loopback `hlog_projection_*` DB와 해당 DB에 연결한 `projected` 서버를 사용한다. migration과 기존 로컬 소유 표식이 필요하다. 환경 변수 `DATABASE_URL`은 fixture 작성 계정, `HLOG_SEARCH_HTTP_ORIGIN`은 서버 주소다. 성능 검증에는 DB의 `pg_stat_statements`와 읽기 전용 앱 역할 이름 `HLOG_SEARCH_APP_ROLE`을 설정한다. fixture는 브라우저 검증까지 유지한 뒤 소유한 환경과 함께 정리한다.

```sh
HLOG_SEARCH_HTTP_TEST=1 node --no-warnings --experimental-strip-types --test scripts/blog-search-flow.http.test.mjs
HLOG_SEARCH_BENCHMARK=1 node --no-warnings --experimental-strip-types --test scripts/blog-search-flow.benchmark.mjs
```
