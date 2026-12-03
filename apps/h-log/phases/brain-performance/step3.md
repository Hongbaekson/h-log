# Step 3 bounded-brain-payload

## 상태와 선행 조건

completed — 2026-12-04 그래프 초기 전송과 검색·본문 조회를 분리하고 이전 빌드와 대조했다.

F5 Step 2와 F3 Step 0 완료.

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
- `apps/h-log/app/brain/page.tsx`
- `apps/h-log/app/brain/[slug]/page.tsx`
- `apps/h-log/lib/brain-server.ts`
- `apps/h-log/lib/brain.ts`
- `apps/h-log/lib/brain-curation.ts`
- `apps/h-log/components/brain/BrainExplorer.tsx`
- `apps/h-log/components/brain/BrainNote.tsx`
- `apps/h-log/scripts/brain-discovery.browser-check.mjs`
- `apps/h-log/scripts/brain-capture.http.test.mjs`

## 범위와 산출물

그래프 요약과 본문 지연 조회를 한 작업 단위로 수행한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. 그래프/목록/hover에 필요한 공개 요약과 본문 읽기 데이터를 구분한다. 공개 본문 검색 범위는 기존 title/summary/tags/questions/sections 조건으로 재현한다.
2. 선택한 기록의 현재 공개 사본을 읽고 로딩·요청 취소·빠른 선택 변경·철회/버전 교체·뒤로가기를 처리한다. full-text 검색을 옮길 경우 비용 상한과 공개 selector를 갖춘 최소 읽기 경로를 설계한다.
3. 독립 상세와 no-JS 발견용 anchor/요약을 서버에서 제공한다. 이전/새 snapshot의 연결과 독립 상세를 교차 검사한다.

## 인수 기준

- 초기 payload에 모든 본문의 중복 직렬화가 줄고 전체본문 검색 결과·그래프/목록·reader·키보드·history가 기준선과 일치한다.
- 미선택 초안·과거 비공개 버전·철회 sentinel의 HTML/RSC/API 미노출과 404/no-store가 검증된다. 300/1,000개 전송량·파싱/메모리 예산을 비교한다.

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

## 구현과 검증 결과

- `/brain`의 초기 HTML과 RSC에는 제목·요약·분류·태그·날짜 및 연결의 양 끝과 유형을 싣는다. no-JS 목록은 개별 상세로 연결한다. 11월 F1 측정기의 Brain 결과에도 HTML과 실제 RSC 응답의 디코딩 바이트를 각각 남긴다.
- 본문 API와 독립 상세는 같은 reader 조회를 쓴다. DB 모드에서는 선택 노드와 들어오거나 나가는 연결 후보를 한 읽기 스냅샷에서 구하고, 검수된 공개 사본에 현재 개인정보 정책을 적용해 연결과 블로그 출처를 조립한다. 그래프 전체 요약은 공개 여부를 판정하기 위해 서버에서 각 공개 사본을 검사한다.
- 제목·요약·태그는 즉시 검색한다. 첫 본문 검색은 화면의 공개 ID를 최대 64개씩 요청한다. 검색 API는 현재 공개 노드의 정규화된 단어를 중복 제거해 반환한다. 모든 검색어가 부분 문자열로 일치해야 하는 조건과 결과 순서를 유지한다. 색인을 완성하면 같은 그래프에서는 다음 검색어에 재사용한다. 최초 본문 검색에는 색인을 받는 시간이 든다.
- 이전 `3635f51`에서 실제 초기 응답에 문단이 포함되어 실패한 테스트가 변경 후 HTML·RSC에서 통과했다. 격리 DB에서 저장만 한 초안, 공개 버전 교체, 차단된 후보, 철회를 거쳐 그래프·독립 상세·reader·검색 단어와 양방향 연결을 대조했다. 철회한 reader는 404와 `no-store`를 반환했다.
- 개발·운영 빌드에서 1440/390/320px, JS ON/OFF 목록과 독립 상세, 다섯 배치, Home 레이더, 본문 검색, 키보드 선택과 뒤로 가기를 검수했다. 이전 응답 지연 중 두 번째 기록을 열고, 뒤로 가서 503을 재시도한 후 Escape로 닫았다. 검색 색인 실패 후 검색어 지우기·재시도도 검수했다.
- 단위 테스트 312개 통과, DB 전용 29개 생략. 격리 DB로 `npm run test:brain` 3개와 소유자 쓰기·공개 읽기를 연결한 `npm run test:brain:http` 1개를 별도로 통과했다. 성능 측정기 테스트 5개, 추적 소스 lint·typecheck·production build 통과. 작업 폴더 전체 lint에는 Git 제외 `private/` 도구의 기존 오류 10개·경고 27개가 남았다.

### 초기 전송량과 브라우저 비용

동일한 합성 자료로 이전 커밋 `3635f51`(이미지 `869c804aa3de`)과 최종 이미지 `5e89f51f3f13`를 비교했다. PostgreSQL 16(1 CPU·1 GiB)과 Next.js 16.4.6 standalone(2 CPU·2 GiB)을 루프백으로 실행했다. Headless Edge 158.0.4370.45·Playwright 1.60.0, 1440×900, 동작 줄이기, CPU 감속 없음 조건이다. 300노드·450연결과 1,000노드·1,500연결은 F1 fixture를 사용했다.

| 노드 | 초기 HTML (B) | RSC 응답 (B) | 브라우저 초기 HTML 압축 전송 (B) |
| ---: | ---: | ---: | ---: |
| 300 | 458,461 → 320,920 | 359,450 → 228,417 | 40,040 → 29,989 |
| 1000 | 1,420,608 → 999,567 | 1,142,475 → 741,942 | 72,708 → 56,888 |

HTML과 RSC는 디코딩 후 크기다. RSC는 요청 헤더 `RSC: 1`을 사용했고, 실제 압축 전송 크기는 브라우저의 `encodedBodySize`로 측정했다. 두 빌드의 측정 순서를 번갈아 가며 빌드·규모마다 새 컨텍스트 3개에서 첫 방문과 재방문을 측정했다.

| 노드 | 방문 | HTML 파싱 누적 시간 (ms) | GC 후 heap (B) | F1 heap 예산 (B) |
| ---: | --- | ---: | ---: | ---: |
| 300 | cold | 5.24 → 3.95 | 5,193,452 → 4,948,604 | 7,549,489 |
| 300 | warm | 3.55 → 2.94 | 5,241,512 → 5,006,408 | 7,538,964 |
| 1000 | cold | 9.35 → 8.53 | 7,167,960 → 6,312,508 | 9,041,991 |
| 1000 | warm | 9.03 → 8.51 | 7,267,736 → 6,377,664 | 9,151,931 |

파싱은 탐색 시작부터 첫 배치 완료까지 CDP 타임라인의 `ParseHTML` 구간 합이며, heap은 기본 배치 → 주제별 → 기본 배치 왕복 후 GC한 V8 사용량이다. 값은 조건별 3회 중앙값이다. F1에 별도 파싱 시간 예산은 없어 같은 브라우저의 이전 빌드와 비교했다. Heap 기준선은 11월 Edge 157·Playwright 1.62.1로 측정했다.

1,000노드 전체를 64개 이하씩 16회 조회해 본문·질문·제목·태그 및 유니코드 검색 결과가 원래 공개 그래프와 일치함을 확인했다. DB 노드의 본문과 양방향 연결도 원본 공개 선택 결과와 일치했다.

## 다음 단계

[F6 Step 0 관리자 목록과 수정 이력의 제한 조회](../owner-asset-performance/step0.md).
