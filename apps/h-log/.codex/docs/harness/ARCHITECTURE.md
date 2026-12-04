# Architecture: H-Log

기준 문서:

- `apps/h-log/AGENTS.md`
- `apps/h-log/.codex/docs/harness/PRD.md`
- `apps/h-log/.codex/docs/harness/ADR.md`

## 현재 구현 상태

`apps/h-log`는 Next.js App Router 기반 개인 사이트다. 현재 확인된 구조는 Home, Resume, Portfolio, DB-contract 기반 Blog 목록/상세/Markdown endpoint, 프로젝트 상세, 공통 UI 컴포넌트, 프로젝트/이력 데이터 loader, DB 기반 blog content model contract, published-only public route selector, Markdown-to-sanitized-HTML version/hash boundary, Markdown 기반 안전 렌더링 블록, publish state transition contract, required/retryable publish job failure contract, PostgreSQL-backed retract와 admin audit contract, 검색 API 비용 방어 contract, PostgreSQL usage event cost ledger와 일/월 budget guard contract, LLM 입력·writer 출력·PostgreSQL public read 경계의 공통 privacy scanner contract, fresh `post_chunks` 기반 관련 글 similarity contract, `/blog` published-only 검색 UI, post-publish public/Markdown content hash verification job contract, crawler output manifest contract, `sitemap.xml`/`feed.xml`/`llms.txt`/`llms-full.txt` route, persistent worker retryable job contract, topic source collector/ranking contract, research pack boundary contract, apply-to-me context ledger contract, claim verification source policy contract, article output schema contract, persona and article mode selection contract, quality gate publish decision contract, daily cron draft-to-publish pipeline contract, 검증된 diagram의 public figure 삽입 gate를 포함한다. Public SEO baseline은 request-time root metadata, page-family canonical, 안전한 Person/WebSite/BlogPosting JSON-LD, favicon, 1200x630 OG image, robots와 정적·Portfolio·published Blog를 합친 sitemap으로 구성하며 feed/llms의 Blog-only published boundary는 유지한다. 파일 기반 blog loader와 전용 테스트는 live import/transition consumer가 없어 `runtime-contract-pruning / Step 0`에서 제거했다. caller가 없던 post-publish verification facade와 전용 테스트는 Step 1에서 제거하고 crawler manifest와 live required adapter/worker는 유지했다. caller가 없던 diagram 계획·저장·실패·감사 helper와 전용 테스트는 Step 2에서 제거하고 public renderer가 사용하는 render-time integrity predicate는 유지했다. caller가 없던 admin preview/draft/publish/correction/unpublish/generic operational action contract와 전용 테스트는 Step 3에서 제거하고 repository-backed retract와 audit 경계만 유지했다.

실제 migration과 어긋난 table/field registry와 live caller/persistence가 없던 generation-run factory는 `runtime-contract-pruning / Step 4`에서 제거했다. DB schema의 source of truth는 migration과 repository query이며 live domain type, article validation, content hash, 상태 전이, persistence는 유지한다. runtime caller가 없고 단위 테스트 하나만 import하던 `lib/blog-public-data.ts` fixture는 Step 5에서 제거했으며, 해당 테스트는 기존 local store/version builder를 사용한다.

integration-test setup만 호출하던 repository의 `savePublishJob`과 `savePublishVerification`은 `runtime-contract-pruning / Step 6`에서 public interface와 구현을 제거했다. Publish-job 중복 수렴과 invalid-key 거부는 기존 `savePost` aggregate 경로로 검증하고, rollback 8종의 verification record 준비는 test-local SQL만 사용한다. Internal `insertPublishJob`, aggregate validation, migrations와 worker 상태 전이는 유지한다.

Blog detail 앞에서 published slug를 중복 조회하던 `proxy.ts`와 전용 helper/assertion은 `runtime-contract-pruning / Step 7`에서 제거했다. `/blog` 목록 page와 loading UI는 URL 없는 `(index)` route group에 함께 두어 목록 loading contract를 유지하고, `/blog/[slug]` 상세 page의 기존 PostgreSQL 조회와 `notFound()`가 missing/private HTTP 404를 직접 소유한다. `/blog/:slug.md` rewrite, canonical metadata, crawler output과 privacy scan은 유지한다.

미사용 worker mode와 manual worker egress는 `runtime-contract-pruning / Step 8`에서 제거했다. Step 9에서는 worker/auto-publish image가 소유하는 CMD와 `HERMES_HOME`을 단일 runtime default로 남기고 동일한 Compose/systemd override를 제거했다. Systemd OAuth preflight, optional `HLOG_HERMES_COMMAND`, topology-specific `HLOG_WORKER_PUBLIC_BASE_URL`, scheduler egress와 timer 정책은 유지한다.

Legacy `/projects`와 `/projects/:slug`는 `public-surface-refactor-pruning / Step 0`에서 redirect-only App Router page 대신 `next.config.ts`의 native permanent redirect가 소유한다. 두 경로는 각각 같은 `/portfolio` destination으로 HTTP 308을 반환하며 canonical URL과 sitemap은 계속 `/portfolio`만 공개한다.

`public-surface-refactor-pruning / Step 1`에서 Blog 목록·상세·검색의 날짜 표시를 `lib/blog-public-presentation.ts`의 단일 native `Intl.DateTimeFormat`으로 합쳤다. 목록·상세의 article mode는 상세 화면의 한국어 label을 공유한다. 검색의 invalid-date 원문 fallback과 목록·상세의 `<time dateTime>` 원본 값은 유지한다.

위 자동화 항목은 contract/test baseline, local runtime, 제한된 production canary 검증으로 나뉜다. PostgreSQL `pg` driver, `001_blog_core`, `002_publish_job_leases`, `003_publish_rollback_audit` SQL migration, migration runner, 최소 blog repository, DB-backed public/crawler/search read path, lease 기반 manual `--once` persistent worker, local Compose 통합 테스트, Hermes Codex OAuth article provider, 검증된 생성 결과를 비공개 `publishing` aggregate와 queued required jobs로 넘기는 persistence handoff, 이를 실제 PostgreSQL repository와 Hermes 실행에 연결하는 one-shot runner, required publish job adapter와 bounded scheduler package가 구현됐다. OCI에서는 credential/env/input, live migration, canary, rollback까지 검증했으며 실제 HTTPS public origin이 없어서 반복 timer만 비활성 상태다. 공개 surface에는 정적 fixture fallback이 없다.

현재 `package.json` 기준 검증 명령은 아래와 같다.

```bash
npm run lint
npm run test
npm run test:integration # DATABASE_URL required
npm run typecheck
npm run build
```

## 관리자 통합 현황과 목표

`app/admin/posts/page.tsx`와 `lib/blog-admin-review-server.ts`는 page/DAL 양쪽에서 owner를 확인한다. `lib/blog-admin-review.ts`는 read-only repeatable-read transaction으로 20개 상태 필터 목록과 선택 버전, 글 단위 출처·버전별 검사/작업을 읽는다. 풀은 최대 2개, 읽기 statement 3초/쓰기 5초/query 6초, 본문/HTML 각 256 KiB, 출처/검사/작업 각 50개로 제한한다. 원시 오류와 검사 result는 조회하지 않는다. `components/blog/BlogContent.tsx`를 공개 상세/관리자 미리보기에서 공유하며 저장 원문/hash와 공개 current 포인터를 변경하지 않는다. 수정본 저장은 공개 current를 유지하며 명시적인 발행 요청만 후보 버전을 선택한다.

2026-11-02 기준 A1/A4/A2 전체, A3 Steps 0–3와 모니터링 로컬 Steps 0–6을 완료했다. 현재 Linux artifact의 통합 관리자 검수와 이전 이미지/schema 호환성을 확인했다. 기본 Compose는 바꾸지 않았고 선택형 ingress 예시·재현 검수·차단/복구는 [릴리스 인계](../../../deploy/admin/README.md)에 둔다. 다음 운영 모니터링 Step 7과 관리자 host 적용 Step 4는 승인 전 blocked다.

`app/admin/monitoring/page.tsx`는 owner 확인 후 `admin-monitoring-server.ts`를 통해 기존 Prometheus를 읽는다. `admin-monitoring.ts`는 서버의 선택적 `HLOG_ADMIN_PROMETHEUS_ORIGIN`만 사용하고 고정 query·전체 3초/128 KiB/512행으로 제한한다. 현재 series와 180초 range의 교집합을 안전한 서비스/원본/작업/비용 DTO로 투영한다. 수집기 중단·source 오류/누락/stale에는 과거 업무 값을 감추며 예정 스케줄·최근 시도·검증 성공·미확인 비용을 따로 표시한다. 수동 GET 재조회와 기존 관측 시각 안내를 재사용하고 공개 API·새 collector·DB/정책 변경은 없다. Grafana는 사용자 PC의 고정 localhost 터널 링크와 별도 로그인이다. 서버 연결/운영 경계는 [관리자 모니터링 runbook](../../../deploy/observability/admin-monitoring.md)을 따른다.

`app/admin/jobs/page.tsx`와 `app/admin/audit/page.tsx`는 `blog-admin-operations-server.ts`의 owner 확인 후 기존 풀과 `blog-admin-operations.ts`의 read-only repeatable-read를 사용한다. 최대 21행/20건 반환, 10,000 페이지 상한, 3초 statement timeout이며 원문/원시 오류/원시 식별자를 DTO에 넣지 않는다. 감사 receipt는 정책 revision/boolean만 표시한다. UTC 일/월 사용량은 기존 guard와 동일한 범위로 집계하며 NULL 금액과 현재 schema의 비용 근거 부재를 별도로 표시한다. 집계 상한은 DB transaction_timestamp()를 직접 비교해 JavaScript 날짜의 밀리초 변환으로 같은 순간의 사용량을 빠뜨리지 않는다. `AdminObservation`은 조회 시각부터 180초가 지나면 stale 안내만 바꾸며 데이터 재조회나 워커 heartbeat를 만들지 않는다. 새 migration·collector·쓰기 경로는 없다.

`lib/admin-owner.ts`는 설정·Host·Basic·Origin 검사와 비공개 헤더를 소유한다. `proxy.ts`는 전체 `/admin/:path*`, `lib/admin-server.ts`는 page/layout의 데이터 조회 전 검사를 담당한다. `brain-owner.ts`는 공통 인증 후 Brain DB flag를 검사하는 얇은 경계로 남는다. 기존 Nginx는 여전히 모든 관리자 경로를 차단하고 Host를 `hlog-web`로 전달한다. 두 loopback ingress의 정확한 Host 전달/공개 차단은 격리 구성으로 검증했으며 운영 설정은 변경하지 않았다.

`app/admin/layout.tsx`·`admin.css`·`components/admin/AdminNavigation.tsx`가 전용 탐색을 제공하고 `app/admin/page.tsx`는 설정 여부와 준비 상태만 표시한다. 공개 Header/Footer는 경로에 따라 렌더링을 생략한다. Brain page는 기능 OFF 안내, DB 오류, 기존 편집기를 구분하고 공개 보기 URL은 `HLOG_PUBLIC_BASE_URL`을 사용한다. BrainCapture는 요청 UUID/명령 revision·응답 유실 재시도·최근 변경 이력과 코드 관리 카탈로그 안내를 제공한다. 원문 버전과 public snapshot은 그대로다.

`006_brain_admin_commands.sql`은 `brain_notes.command_revision`과 `admin_actions`의 Brain target/고유 명령 ID/fingerprint/receipt를 추가한다. `brain-capture-http.ts`가 필수 명령 메타데이터를 검사하고 `brain-postgres-repository.ts`가 고유 키 예약·row lock·두 revision 검사·변경·감사를 한 transaction으로 commit한다. 키 충돌 시 이전 입력과 비교해 원래 receipt를 돌려주며 감사 실패는 버전/공개 상태까지 rollback한다. 기존 원문/공개 snapshot/감사 row의 보존을 upgrade fixture로 검증했다. 공개 그래프 조회는 기존 published snapshot만 사용한다.

Blog 검토/수정본/발행/철회·draft-only 지속 요청과 공통 자동화 정책을 구현했다. 수동 요청은 drafted, 일일 생성은 현재 정책에 따라 drafted 또는 publishing으로 저장한다. 웹 요청은 기존 실행자에게 지속 요청을 전달하며 shell/worker 프로세스를 직접 띄우지 않는다. 기존 `publish_jobs`/lease·usage·audit를 재사용하고 모든 새 실행/공개 전이에 정책을 적용한다. 수집 신호는 observability phase가 생산하고 A3 관리자 화면이 읽는다. 세부 schema/새 파일은 실제 step에서 필요한 만큼 정한다.

`blog-editorial-command.ts`는 제한된 JSON 계약, `blog-editorial-http.ts`는 인증 후 bounded body/안전한 오류, `blog-editorial-actions.ts`는 row lock·명령 receipt·검증·새 버전/작업/감사를 소유한다. migration 008은 command revision과 버전별 claims/evidencePaths만 추가한다. `/admin/posts/commands`는 DAL 인증을 다시 거치고 HLOG_BLOG_MANUAL_PUBLISH_ENABLED가 1일 때만 publish를 수락한다. 발행은 publishing과 required 6종을 등록하며 API에서 published를 쓰지 않는다. worker claim은 current 버전만 받고 완료는 예상 상태/current에 조건부 갱신한다. `BlogEditorialActions.tsx`는 저장/검토/철회를 분리하고 미저장 안내·동일 요청 재확인·같은 URL의 상태 재조회와 화면 안 철회 확인을 제공한다. 새 외부 호출이나 프로세스 실행은 없다.

## SEO 개발용 Codex 지침

[SEO 계획](SEO_OPTIMIZATION_PLAN.md)과 ADR-040은 claude-seo의 고정 자료를 Codex의 저장소 스킬로 선별 이식하는 개발 작업이다. 2026-11-03 루트 `.agents/skills/hlog-seo/`에 SKILL.md·선별 검사 기준·출처/hash·원본 MIT를 추가하고 실제 Codex의 루트/앱 검색과 source 수동 적용을 확인했다. 저장소 스킬에는 실행 launcher가 없다. S1 Step 1에서 별도 합성 DB·production image·공개 Nginx와 인증 없는 브라우저로 [감사 기준선](SEO_AUDIT_BASELINE.md)을 수집했다. 일회성 helper와 원자료는 Git 제외 `private/seo-audit/`에 보관하며 앱 런타임에 포함하지 않는다. Brain 기본 발견은 S2 Step 5에서 승인 UI를 유지한 채 개선했다. 참고 지침·출처/라이선스와 실제 감사 표본을 관리하며 Claude 전용 installer/hook이 Codex에서 자동 동작한다고 가정하지 않는다. 별도 SEO 서버·DB·worker나 production Python 의존성을 추가하지 않는다.

감사는 공개 selector/route의 source 확인 → 합성 DB/loopback public ingress의 HTTP·DOM·no-JS → 승인된 공개 origin/검색 계정 순서다. 원자료는 실행별 Git 제외 폴더(S1 기준선은 `private/seo-audit/`), 검토된 요약은 Harness 문서에 둔다. S2 Step 0에서 Blog index의 `generateMetadata`가 기존 parser·공개 index의 표시 페이지를 사용하도록 바꿨다. 검색/태그는 noindex이고 일반 목록은 정규 canonical을 제공한다. 선행 loading 경계를 제거해 DB 오류 전에 200이 확정되지 않게 했다. 실제 HTTP 회귀는 `scripts/blog-index-seo.http.test.mjs`에 남겼으며 crawler/DB selector는 그대로다. 성능 lab/field와 실제 검색 노출을 분리한다. S2 Step 1에서 기존 이미지의 일반 no-JS 상세/페이지 링크와 JS 오류 재시도를 확인해 앱 구현은 추가하지 않았다. Next DB 오류 응답은 no-JS에서 빈 본문인 한계가 있어 S3 Step 0에서 재검토한다. 검수 원자료는 `private/seo-discovery/`에 둔다. S2 Step 2에서 `lib/page-social-metadata.ts`의 공통 함수로 7개 route의 OG/Twitter 정보를 페이지 내용에 맞췄다. 기존 root·canonical/noindex·JSON-LD는 유지하며 실제 출력 검증은 기존 HTTP script에 추가했다. 원자료는 `private/seo-metadata/`에 둔다. S2 Step 3은 같은 production 이미지·새 browser context·합성 DB로 Lighthouse 24회를 측정해 앱 변경 없이 완료했다. 원자료는 `private/seo-performance/`, 중앙값·편차·캐시 조건과 미측정 범위는 [Step 3](../../../phases/seo-public-surface-optimization/step3.md)에 둔다. 도구는 앱 의존성에 포함하지 않았다. S2 Step 4는 기존 공개 selector·프로젝트/시리즈 연결·crawler를 그대로 사용해 원고 후보와 철회 경계를 검수했다. 앱 코드는 변경하지 않았고 후보·원자료는 `private/seo-content/`, 요약은 [원고·링크 검수](SEO_CONTENT_LINK_REVIEW.md)에 둔다. S2 Step 5는 같은 `loadPublicBrain` 결과로 서버 Suspense fallback에 기본 목록을 제공하고 기존 JS 목록을 상세 anchor로 바꿨다. 일반 클릭은 기존 선택/히스토리를 유지한다. 공개 selector와 그래프 renderer는 그대로이며 회귀 helper는 `scripts/brain-discovery.browser-check.mjs`, 원자료는 `private/seo-brain/`에 둔다. 다음 로컬 작업은 SEO S3 Step 0이며 운영 보류는 유지한다.

## Runtime 구성

### 이력서 PDF 보관·공개·복구 — A4 Steps 1–3 구현

ADR-039와 [PDF 계약](RESUME_PDF_CONTRACT.md)에 따라 `/admin/resume` page·records/files/preview handler는 공통 owner 인증 뒤 PDF flag를 검사한다. `ResumeManager`는 업로드·버전 목록·페이지 이동/확대·검사 보고서·메모·같은 명령 재확인을 제공한다. `resume-pdf-http.ts`가 수신량·시간·형식을 제한하고 `resume-pdf-processor.ts`가 같은 Linux image의 qpdf/Poppler를 고정 인자·자원 제한·seccomp 네트워크 차단으로 실행한다. PNG만 인증된 no-store 응답으로 전송하며 영구 저장하지 않는다. `resume-pdf-repository.ts`와 migration 007은 불변 bytea 버전/보고서, singleton revision, 기존 감사 receipt를 원자적으로 저장한다. PG session advisory lock 710493708로 처리 한 건만 허용하고 저장 transaction은 검사 후에 연다. 전용 pool은 최대 3개 연결이며 연결 오류는 원시 설정 없이 고정 문구만 기록한다. 새 파일/메모는 기존 공개 포인터를 보존한다. `ResumeManager`는 전체 페이지/보고서와 네 가지 확인을 거쳐 파일 hash에 묶인 공개 명령을 보낸다. 공개 handler는 현재 정책으로 재검사한 뒤 서버 epoch·검토·포인터·감사를 같은 transaction으로 저장한다. `resume-pdf-download.ts`와 `/api/resume/pdf`는 한 SQL snapshot으로 현재 버전의 epoch/검토/정책/bytes/hash를 확인하고 no-store attachment·GET/HEAD/ETag를 반환한다. Range는 전체 응답이며 네 스트림/30초 상한을 적용한다. DB statement 5초/query 6초 제한도 사용한다. `ResumeDownload`는 bytea 없는 metadata를 Suspense 안에서 읽어 공개된 경우만 링크를 표시한다. DB 장애는 다운로드 안내에만 반영된다. 정적 PDF는 없다. Step 3에서 web UID/GID 1001과 0700 전용 32 MiB tmpfs를 Compose에 고정했으며 processor가 tmpfs 종류/총량을 확인한다. 별도 서비스 없이 기존 repository의 원자적 해제를 재사용하는 `scripts/resume-pdf-recovery.mjs`를 추가했다. 오프라인 reset은 revision과 `resume_recovery_reset` 감사를 남기고 과거 receipt는 공개 상태를 되살리지 않는다. 최대 용량·별도 DB 복구·장애와 feature-OFF rollback을 합성 자료로 검증했다. 상세 실측은 A4 Step 3에 기록했다.

### Queue 재생 실험

`app/admin/lab/queue/page.tsx`는 `requireAdminOwner()` 이후 가상 실험을 렌더링하며 공통 `/admin` Proxy도 적용한다(ADR-037/038). 공개 canonical 없이 noindex 메타데이터를 사용한다. 기존 `app/lab/queue/page.tsx`는 제거해 404로 종료했다. `lib/queue-lab.ts`의 순수 함수는 기존과 같은 6개 작업의 Queue/처리 중/완료/DLQ 배열과 단계별 설명을 생성한다. 최대 2회 시도 후 DLQ에 보관하며 원인 해결을 가정한 재처리에서 해당 작업만 Queue로 이동한다.

`components/lab/QueueReplay.tsx`는 현재 frame 위치·재생·설정·재처리 상태만 보관한다. 1초 간격은 읽기 속도이며 실제 처리 시간을 뜻하지 않는다. 일시정지·초기화·설정 변경·화면 이탈 시 타이머를 정리하고 마지막 단계에서 멈춘다. DB/repository/API/실제 Worker와 연결하지 않아 Brain DB가 꺼져도 동작한다. 실험의 동시성·네트워크·영속성 설명과 `getProjectBySlug`로 읽은 공개 사례는 유지한다. 사례 링크는 `HLOG_PUBLIC_BASE_URL`의 공개 origin으로 나가는 일반 링크이며 credential/Referer를 전달하지 않는다. 공개 Portfolio의 실험 진입 영역과 sitemap 항목은 제거했고, 관련 글의 기존 공개 판정·Blog-only feed/llms는 유지한다.

### 순서가 있는 시리즈

`lib/blog-series.ts`는 검수된 시리즈의 소개와 slug 순서를 서버에서 관리한다(ADR-036). 기존 public loader의 repository/privacy 결과에 `selectPublicBlogRouteEntries`를 적용한 뒤 현재 공개 제목·기존 URL·원래 편 번호만 반환한다. 비공개 후보 slug 목록이나 과거 버전은 UI 모델에 포함하지 않는다. `getPublicBlogPostSeries`는 남은 공개 글 사이의 이전/다음을 계산하며 대상 글이 없으면 결과를 반환하지 않는다.

`components/blog/BlogSeries.tsx`를 기본 목록 첫 페이지와 글 상세에서 재사용한다. 목록은 펼친 상태, 상세는 접힌 상태의 native details이며 상세의 현재 글은 `aria-current=page`로 표시한다. 검색·태그 목록에는 시리즈를 추가하지 않는다. 상세의 기존 관련 글은 유지하고, 하단 이동만 시리즈 소속이면 편집 순서로, 그 외에는 기존 날짜순으로 처리한다. 공개 글이 하나면 이웃 링크를, 0개면 시리즈 영역을 생략한다. 기존 DB 조회·원문/hash·canonical을 재사용하며 persistence와 client 상태는 추가하지 않는다.

### 공개 검증 범위와 수정 기록

`005_blog_public_editorial.sql`은 현재 버전에 선택적인 `public_editorial` JSONB를 저장한다. `BlogPostAggregate.version.publicEditorial`은 작성자가 선별한 공개 스냅샷이며, 기존 `savePost`가 트랜잭션 전에 `parseBlogEditorialNote`로 검증한다. 수정 기록 최대 20개, 텍스트 항목 최대 2,000자, 실제 달력 날짜와 세 가지 확인 방법을 허용한다. 모르는 필드·불완전한 범위/한계·privacy 위반·내부 경로는 거부한다.

공개 repository의 두 조회 경로는 현재 published 버전만 읽는 기존 SQL을 유지한다. DB에서 읽은 note에도 환경별 privacy 정책을 적용하며 부적합한 note는 생략하고 원래 글은 유지한다. `lib/blog-public.ts`가 안전한 note만 public model에 넣고 상세 page는 본문 다음에 확인 범위와 native details 수정 기록을 렌더링한다. 과거 버전, 내부 검증 로그와 evidence path를 읽거나 공개하지 않는다.

작성 시 검증 기록이 없으면 필드 자체를 생략한다. 기록이 있으면 `verification`에 `{ method: "source_review" | "local_test" | "production_observation", checkedOn: "YYYY-MM-DD", scope, limitations }` 또는 null, `revisions`에 `{ revisedOn: "YYYY-MM-DD", summary }` 목록을 명시한다. 새 버전의 기록을 과거 비공개 버전에서 자동 생성하지 않는다. 원문/HTML/content hash 계약과 writer·worker는 유지한다.

상세의 발행 표시는 DB의 실제 `published_at`만 사용하며 없으면 날짜를 추정하지 않는다. JSON-LD의 수정일은 명시적 최신 공개 수정 기록만 사용한다. 수집일·버전 생성일·운영 updatedAt은 검증일이 아니다. 기존 목록/탐색 정렬 fallback은 이번 단계에서 변경하지 않았다. 운영 적용에는 migration 005가 선행돼야 하며 현재 검증은 격리 로컬 범위다(ADR-035).

### Blog 목록의 선택적 썸네일

`blog-list-presentation / Step 1`은 기존 `post_assets`의 `type=image`와 `/blog-assets/thumbnails/<SHA-256>.png|webp` 경로를 목록용 명시적 지정으로 사용한다(ADR-033). `lib/blog-thumbnails.ts`는 기존 verified asset predicate를 공유하고 published-current/version/content hash, ready/verifiedAt/alt, 허용 경로와 파일명의 hash를 검사한다. 여러 후보는 생성일 내림차순·ID 순으로 1개를 고른다. 본문 첫 이미지와 원격 URL을 추론하지 않는다.

`blog-public-source.ts`는 repository의 privacy 검사 뒤 선택된 파일을 `public/`에서 읽어 실제 SHA-256을 확인한다. 누락·읽기 실패·불일치 자산은 제외하고 글은 유지한다. 목록과 검색은 같은 selector의 `{ src, alt }`만 전달한다. 검색 cache hit도 기존 loader를 다시 호출하므로 현재 버전 교체·철회와 파일 불일치를 반영한다. SQL/schema/worker와 저장 Markdown/HTML/hash는 변경하지 않는다.

`BlogPostRow`와 작은 client component `BlogPostThumbnail`이 일반 목록·검색 결과를 함께 렌더링한다. `next/image`의 `unoptimized`로 이미 검증한 로컬 원본을 사용하고 width/height와 8:5 비율로 공간을 예약한다. 로딩 오류는 이미지 요소만 제거한다. 디스크 검증은 요청 시 수행하며 별도 cache/업로드/생성 파이프라인은 없다. 공개 정적 파일의 직접 URL 폐기 기능을 제공하는 것은 아니므로 `public/`에는 독립적으로 공개 가능한 자산만 둔다. 현재 확인한 이미지는 격리된 synthetic UI fixture뿐이며 실물 자산 배포는 수행하지 않았다.

### 기술 글 작성 지침

`lib/blog-hermes-article-provider.ts#createHermesArticlePrompt`는 [한국어 작성 가이드](BLOG_WRITING_GUIDE.md)에서 추린 문체·다섯 article mode의 전개·사실 보존 규칙을 정적 문자열로 전달한다. 마지막 `INPUT`에는 기존 verified generation input과 sources를 그대로 직렬화한다. 일반화 예문은 문체 참고용이며 사실 근거로 쓰지 않도록 지시한다. runtime 파일/스킬 로딩, 별도 교정 호출이나 persona learning은 추가하지 않는다.

기존 no-tool 단일 writer 호출, JSON 출력과 usage 검증을 유지한다. 생성 뒤에는 기존 schema/privacy/claim gate를 통과해야 한다. provider test double은 지침·입력 전달과 출력 처리를 확인하며 실제 모델 문체 품질을 증명하지 않는다.

### 포트폴리오 목록

`portfolio-evidence-experience / Step 0`의 `app/portfolio/page.tsx`는 기존 `lib/projects.ts`의 공개 프로젝트를 Server Component에서 렌더링한다. Step 2에서 H-Log 자체 사례를 추가해 현재 10개다. 대표 목록의 첫 사례를 크게 배치하고 보조 2개, 경력 5개, 개인 프로젝트 2개를 기존 분류와 순서대로 표시한다. `createPortfolioCardModel`은 제목·첫 역할·첫 성과만 선택하며 원본 프로젝트와 상세 데이터는 수정하지 않는다. 별도 조회 계층이나 의존성은 추가하지 않았다.

### 포트폴리오 상세

`app/portfolio/[slug]/page.tsx`는 기존 Server Component와 정적 프로젝트 데이터로 상세를 구성한다. AI 워크플로우 사례에만 기존 명세·작업 맥락·구현·검증 관계를 HTML figure로 표시하며, 선택적인 `detail.evidence`의 근거·적용 범위·한계를 결과 뒤에서 읽는다. 기록이 없는 사례에는 근거 영역을 만들지 않는다. 기존 개인 프로젝트 SVG와 나머지 시스템 설명, URL·metadata를 유지했다. Step 1에서는 새 조회를 추가하지 않았으며 Step 2의 관련 글 조회는 아래처럼 분리한다. 2026-10-20 Step 1의 PC·모바일·JavaScript 없는 읽기와 기본 gate 검증을 완료했다.

### 프로젝트와 공개 글 연결

`lib/portfolio-posts.ts`의 명시적 slug 쌍과 이유를 기존 `selectPublicBlogRouteEntries` 및 프로젝트 조회로 걸러 양쪽에 동일한 연결을 제공한다(ADR-034). 글 상세는 기존 store를 재사용하고 `ProjectPostLinks`에서 현재 제목·이유·canonical 링크를 렌더링한다. 태그 추론이나 DB schema 변경은 없다.

프로젝트 상세는 `force-dynamic`이며 `ProjectRelatedPosts`를 Suspense로 분리한다. mapping 후보가 없으면 loader를 호출하지 않는다. 성공한 0건은 생략하고 실패는 해당 영역의 안내·GET 재시도와 고정 로그 식별자로 처리한다. JavaScript 비활성 시에는 본문과 블로그 목록 대체 링크를 제공한다. H-Log 자체 사례의 evidence는 로컬 구현·검증 범위와 미측정 운영 성과를 구분한다. mapping은 발행을 수행하지 않는다.

### 홈의 최근 공개 글

`blog-discovery-and-home / Step 2`의 `components/blog/HomeRecentPosts.tsx`는 기존 `loadPublicBlogContentStore`와 `getPublicBlogIndex({ pageSize: 3 })`, 날짜/글 유형 formatter를 재사용하는 async Server Component다. 요청마다 published-current/privacy 경계를 통과한 글을 읽고 최대 3개의 현재 제목·요약·발행일과 상세 링크를 렌더링한다. 새 SQL이나 별도 요약 cache는 없다.

`app/page.tsx`는 `force-dynamic`을 명시하고 기존 마지막 section 뒤에 `Suspense`로 이 컴포넌트를 둔다. 홈의 소개·CTA·레이더·대표 사례·일하는 방식은 DB 조회를 기다리지 않고 먼저 전송된다. 성공한 0건은 `null`, 조회/모델 처리 실패는 해당 section에만 일반 안내와 native GET 재시도 form으로 처리하고 서버에는 원문 없는 `home_recent_posts_unavailable`만 기록한다(ADR-032). 오래된 글이나 fixture로 오류를 덮지 않는다.

### RSS와 공개 사례 진입점

`blog-discovery-and-home / Step 3`에서 공통 `Footer`와 Blog 목록 소개에 기존 `/feed.xml`의 native 링크를 추가했다. feed route와 published-current/privacy·content hash 검증은 그대로다. 홈의 `strengthItems`는 설명별 공개 프로젝트 slug와 링크 문구를 갖고 기존 `/portfolio/[slug]`로 연결한다. 별도 조회·구독 저장·외부 서비스는 없으며 DB 오류 시에도 공통 푸터와 정적 홈 사례 링크를 사용할 수 있다.

### Second Brain 읽기 경계

`/brain`과 `/brain/[slug]`는 ADR-019의 편집형 카탈로그를 읽는 독립 공개 화면이다. `lib/brain-catalog.ts`에는 기존 공개 자료 기반 노드와 2026-10-06 사용자가 공개 승인한 일반화된 추가 18개 노드를 합쳐 28개 노드/42개 관계를 둔다. 원문·Wiki·식별자·근거 경로는 포함하지 않는다. `private/`의 검토본과 근거 대장은 Git·Docker에서 제외하고, 카탈로그가 이 파일들을 import하거나 자동 동기화하지 않는다.

`lib/brain.ts`의 `selectPublicBrain`은 명시적으로 고른 필드만 DTO로 만들고, 공개 노드끼리의 공개 관계만 반환한다. 출처는 기존 public HTTPS URL 검증과 허용한 Resume/Portfolio 경로를 사용한다. 서버 page는 이 DTO에서 노드 요약과 연결의 양 끝·유형만 골라 `BrainExplorer`에 전달한다. 초기 HTML/RSC와 no-JS 목록에는 본문·질문·출처·연결 이유를 싣지 않는다. ADR-031에 따라 `/brain`은 공개 Memory 페이지의 260px 밝은 sidebar, 그래프 상단 검색과 560px 전체 높이 본문을 사용한다. 본문 header와 스크롤 영역을 나누고 모바일에서는 전체 화면 dialog로 연다. `memory.css`와 `body:has(.memory-page)`에만 테마와 공통 header/footer 숨김을 적용해 다른 route와 Home은 바꾸지 않는다.

`BrainScene`은 Next dynamic import(ssr:false)로 native WebGL renderer를 불러온다. `lib/brain-layout.ts`는 `d3-force-3d`의 고정 tick 계산을 공개 노드/관계 복사본에 적용한다. 브레인은 관계 기반 3D 배치와 데이터 크기 기반 원근 카메라를 사용하며 나머지 자유/주제별/유형별 계층/실제 정리일 배치는 z=0 평면이다. 3D의 회전·발광점과 2D의 화면 이동·단색 원·노드 drag를 구분한다. 필터는 일치 기록과 그 사이의 관계만 표시한다. WebGL canvas와 2D label canvas, 키보드용 투영 버튼을 유지하고 라벨 겹침을 피한다. 확대/pinch, 전체 보기, 다시 정렬과 직접 연결 강조를 지원한다. 해제 시 listener/observer/RAF/shader/program/buffer를 정리하며 숨긴 tab에서는 animation을 중지한다. 움직임 줄이기/정지와 WebGL 실패 목록 대체를 유지한다. 그래프 장면은 받은 요약으로 그리며 본문을 조회하지 않는다.

`BrainExplorer`는 요약으로 필터 개수와 제목·요약·태그 검색을 준비한다. 첫 검색에서 `/api/brain/search-index`로 현재 화면의 ID를 64개씩 요청한다. 서버는 현재 공개 사본에서 정규화한 단어를 중복 없이 반환한다. 클라이언트는 이 단어로 질문·소제목·문단까지 기존 부분 문자열 검색을 수행하고, 완성한 색인을 해당 그래프 수명 동안 재사용한다. `BrainScene`은 순서가 있는 노드·연결 입력, 배치, 간격, 알고리즘 버전으로 좌표를 재사용한다. 장면 수명 동안 키와 좌표 배열을 최대 24개·2 MiB까지 보관하고, 표시할 때 현재 공개 노드와 결합한다. [배치 재사용 검증](../../../phases/brain-performance/step0.md)

캐시에 없는 배치는 장면당 한 개의 Web Worker에서 계산한다. Worker에는 순서가 있는 공개 노드의 ID·유형·주제·정리일과 연결 정보, 배치·간격·요청 번호를 전달한다. 응답의 좌표 버퍼는 메인 스레드로 소유권을 넘긴다. 장면은 요청 번호와 입력 키를 확인하고 현재 필터에 맞는 결과를 표시한다. 결과를 받거나 요청이 바뀌거나 장면이 닫히면 Worker를 종료한다. Worker 시작·통신에 실패하면 검색 가능한 기록 목록을 열고 그래프 보기를 다시 시도할 수 있다. [Worker 검증](../../../phases/brain-performance/step1.md)

장면은 배치를 적용할 때 연결의 양 끝과 맥동 속도·위상을 준비한다. WebGL 정점은 재사용하는 typed array에 직접 쓰고, 노드마다 화면 좌표와 라벨 너비를 보관한다. 카메라·뷰포트·노드 위치가 바뀌거나 3D 애니메이션이 진행될 때 투영을 갱신한다. 키보드 버튼과 캔버스의 포인터 판정은 이 좌표를 함께 사용한다. 필터 모달이 포커스를 차지하는 동안 배경 키보드 버튼을 레이아웃에서 제외하고, 닫으면 현재 투영 위치에 다시 표시한다. 빈 그래프는 다음 입력까지 그리기를 멈춘다. [프레임 검증](../../../phases/brain-performance/step2.md)

검색·주제/태그·종류/관계·근거·렌즈·배치·색상·간격·라벨·보기·선택은 URL search params로 복원한다. 검색은 sidebar 안에 있고 hover preview는 graph 하단 중앙, 선택 본문은 우측 하단 520px 패널이다. 모바일도 graph를 기본으로 하며 native dialog로 필터/본문 focus와 Escape 닫기를 제공한다. 필터 밖 연결을 선택하면 필터를 해제한다. `BrainExplorer`의 `MemoryNote`와 개별 페이지의 `BrainNote`는 같은 DTO의 본문·근거 수준·연결 이유·출처를 각 화면의 스타일로 렌더링한다.

`lib/brain-server.ts`의 `loadBrainOverview`는 공개 그래프 요약을, `loadBrainDetail`은 독립 상세와 reader API에 선택한 노드 및 현재 양방향 연결을 제공한다. DB를 사용할 때 상세는 한 읽기 스냅샷에서 해당 노드와 연결 후보의 전체 공개 사본에 현재 개인정보 정책을 적용하고, 선택한 노드의 블로그 출처를 확인한다. reader는 열 때마다 조회하며 새 선택·닫기에 이전 요청을 취소한다. 공개 API는 404·오류를 포함해 no-store를 보낸다. 사이트맵은 기존 crawler 조회를 사용한다. [조회·전송량 검증](../../../phases/brain-performance/step3.md) 기본값은 위 카탈로그이며 `HLOG_BRAIN_DATABASE_ENABLED=1`일 때만 DB의 승인된 공개 사본을 더한다. 카탈로그를 DB로 복사하지 않는다. 없는/비공개 slug는 404다. Brain은 Blog repository나 자동 발행 source를 대체하지 않는다. sitemap은 기존 published Blog 로딩 뒤 Brain 공개 경로를 합치므로 여전히 DB가 필요하다. DB Brain을 켜면 sitemap은 no-store를 사용하고, 공개 page도 요청마다 현재 공개 상태를 읽는다. DB 오류를 과거 공개 데이터로 대체하지 않는다.

### Second Brain 비공개 작성 경계

Foundation Step 4는 `brain-curation.ts`의 날짜 정렬과 공개 graph 병합을 사용한다. `occurredOn`은 명시적으로 공개한 사건 날짜만 DTO에 넣고, snapshot 내부의 `links`는 양쪽이 공개된 `BrainEdge`로만 변환한다. `revises` 관계는 이전 생각과 이후 회고를 구분한다. 소유자 요약은 인증 뒤 제목·태그·날짜·연결만 읽어 검색/정렬/연결 탐색을 지원한다. 공개 목록의 정렬은 `order` URL 값으로 복원한다. JSONB의 선택 필드이므로 기존 원문 이력의 migration은 없다.

ADR-022에 따라 `/admin/brain`의 `BrainCapture`는 비공개 원문, 따로 작성하는 공개 메모, 공개 미리보기, 수정 이력을 제공한다. `proxy.ts`와 page, `/admin/brain/records`의 HTTP handler는 각각 `brain-owner.ts`로 소유자를 확인한다. `owner` 계정과 서버의 256-bit 키, 지정한 Host를 검증하고 POST는 같은 Origin만 허용한다. 외부 환경은 HTTPS, HTTP는 개발 중 loopback만 허용한다. 응답은 private/no-store/noindex이며 설정이 없으면 접근을 닫는다. 키는 클라이언트 props·로그에 넣지 않는다.

`004_brain_capture.sql`은 `brain_notes`의 현재/공개 버전 포인터와 공개 사본, `brain_note_versions`의 비공개 원문·공개 초안 이력을 만든다. `brain-postgres-repository.ts`는 transaction과 row lock, 예상 revision 검사로 동시 수정 유실을 막는다. 버전은 추가만 가능하고 DB trigger가 과거 버전의 수정/삭제를 거부한다. 저장은 공개 사본을 바꾸지 않는다. 명시적으로 공개할 때만 `brain-capture.ts`가 공개 필드를 골라 privacy scanner를 통과시켜 저장하며, 공개 SQL은 이 사본만 조회한다. 읽을 때도 공개 DTO 선택과 privacy 검사를 거친다. 공개 해제는 사본과 공개 포인터를 비우고 원문·이력은 남긴다.

소유자 상세는 현재 버전의 초안과 최근 감사·재검토 내역을 반환한다. 목록은 제목·태그 검색과 날짜 정렬을 적용하고 마지막 행의 정렬값과 ID로 이어 읽는다. 수정 이력은 기록별 revision 역순으로 20개씩 반환한다. 원문은 선택한 기록 ID와 revision으로 조회한다. JavaScript를 끈 경우에도 서버 링크로 이력과 선택한 원문을 열 수 있다.

연결 후보를 요청하면 서버가 카탈로그와 DB 기록의 제목·태그·주제를 100개씩 비교해 상위 5개를 유지한다. `brain-suggestions.ts`가 기존 순위와 태그 추천 규칙을 적용한다. 원문을 읽거나 외부 서비스를 호출하지 않는 순수 함수이며 후보와 이유만 반환한다. `BrainCapture`는 직접 고른 연결/태그를 편집 중인 초안에 넣고, 연결 이유는 작성자가 채우게 한다. 후보 조회·선택은 DB에 기록하지 않으며 기존 저장/공개 확인 절차를 그대로 사용한다. 입력을 바꾸면 후보를 지워 오래된 결과의 적용을 막는다.

서버 설정과 로컬 실행은 [Second Brain 계획](SECOND_BRAIN_PLAN.md#로컬-작성-화면-실행)을 따른다. Foundation Steps 0–5와 Memory Interface Steps 0–1을 완료했고 migration/DB/HTTP와 1440/390/320px 작성·회고·후보 흐름을 격리 환경에서 검증했다. 기존 `/brain` 그래프 UI와 28개/42개 카탈로그는 유지한다. 운영 DB 적용과 관리자 경로 개방은 OCI 보류에 포함한다.

```text
apps/h-log/
├── app/
│   ├── admin/brain/
│   ├── api/
│   ├── blog/
│   ├── brain/
│   ├── portfolio/
│   ├── projects/
│   └── resume/
├── components/
│   ├── layout/
│   ├── brain/
│   ├── portfolio/
│   ├── resume/
│   └── ui/
├── lib/
├── public/
├── .codex/
│   ├── docs/
│   │   └── harness/
│   ├── rules/
│   └── skills/
└── phases/
```

## 책임 경계

### 현재 앱이 소유한다

- 공개 페이지 렌더링
- 포트폴리오/이력 데이터 로딩
- UI 컴포넌트
- SEO metadata
- 공개 전 개인정보/고객사 정보 제거
- Docker/Nginx 배포 준비

### DB 기반 블로그 본선이 소유한다

- `posts`, `post_versions`, `post_sources`, `publish_jobs`
- 글 렌더링 HTML/Markdown 생성
- `status=published` 최신 version만 공개하는 route boundary
- `/blog/:slug.md` crawler-friendly endpoint

### 자동 블로그 플랫폼 전환 후 소유한다

- 청킹/임베딩/검색/관련 글 추천
- sitemap/feed/llms.txt/IndexNow/Discord 알림 job
- 주제 수집, 조사, persona 적용, claim 검증
- 자동 발행 전/후 검증 상태 전이

### OCI 인프라가 소유한다

- OCI Compute host
- OCI network/security list
- Docker Compose runtime
- Nginx reverse proxy와 TLS
- PostgreSQL + pgvector instance
- 백업/복구
- secret injection
- 배포 runner

초기 production 구조는 아직 구현된 상태가 아니라 목표 runtime boundary다.

```text
Internet
  -> OCI network/security list
  -> Nginx 80/443
  -> Next.js web container
  -> PostgreSQL + pgvector

manual blog worker container
  -> PostgreSQL + pgvector
  -> internal Nginx verification

auto-publish container
  -> PostgreSQL + pgvector
  -> internal Nginx verification
  -> Hermes OAuth writer outbound
```

PostgreSQL은 public internet에 노출하지 않는다. 서버 IP, SSH key, DB password, API key는 저장소나 공개 문서에 남기지 않는다.

## Local/OCI Runtime Topology Contract

클라우드 자원 관리 목표는 Terraform이다(ADR-016). `terraform-infrastructure-adoption`에서 기존 OCI 자원을 inventory → 코드화 → 승인된 import/no-change plan 순서로 편입한다. `infra/terraform/oci-shared/`에 공유 Compute/network/IP 8개의 구성과 boot volume/primary private IP 참조를 둔다. `infra/terraform/oci-backend/`는 private/versioned bucket 1개의 bootstrap 구성으로 별도 private local state를 사용하며 shared remote state와 분리한다. 두 root의 CLI/provider/lockfile과 credential 없는 CI 검증, bucket 생성 예정 private saved plan을 준비했다. Cloud apply, shared remote backend 연결/import와 사후 no-change plan은 미실행이다. 아래 Compose runtime 구조는 유지하고 Cloud resource lifecycle과 앱 release/DB migration/systemd timer의 실행 권한을 분리한다.

OCI에 올리기 전 로컬에서 같은 service boundary를 Docker Compose로 먼저 검증한다. 로컬과 OCI의 차이는 host port, domain/TLS, secret 주입 방식, image tag뿐이어야 한다.

```text
Local developer machine
  -> docker compose
     -> hlog-nginx      localhost:8080 ingress only
     -> hlog-web        Next.js standalone runtime, internal 3000
     -> hlog-worker     manual/profile-only --once persistent job runner
     -> hlog-postgres   PostgreSQL + pgvector, data_net only
```

```text
OCI Compute
  -> Docker Compose
     -> hlog-nginx      public 80/443 ingress and TLS termination
     -> hlog-web        internal 3000
     -> hlog-worker     manual or scheduled background jobs after automation phases
     -> hlog-postgres   private network and persistent volume
```

Compose networks:

- `public_net`: host ingress to `hlog-nginx`.
- `app_net`: internal Nginx/web traffic and worker/auto-publish HTTP verification.
- `data_net`: internal PostgreSQL access for web, worker, auto-publish, migration and dry-run services.
- `egress_net`: `hlog-auto-publish` Hermes OAuth writer outbound access, with no published host ports.
- `hlog-worker`: `app_net` and `data_net` only, with no outbound network or published host ports.

Current repo config:

- `Dockerfile`: `node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43` 기반 Next.js standalone production image.
- `Dockerfile.auto-publish`: `nousresearch/hermes-agent:v2026.7.7.2@sha256:9c841866021c54c4596849f6135717e8a4d52ba510b7f52c50aef1de1a283973` 기반 Hermes job image.
- `compose.yaml`: digest-pinned Nginx와 PostgreSQL + pgvector를 사용하는 local-first Compose topology for web, profile-gated manual worker and migration runner. Worker/auto-publish command와 `HERMES_HOME` 기본값은 image가 소유하며 Compose는 topology-specific 값만 주입한다.
- `migrations/001_blog_core.sql`: `vector` extension과 `posts`, `post_versions`, `post_tags`, `post_sources`, `post_assets`, `publish_jobs`의 첫 schema version.
- `migrations/002_publish_job_leases.sql`: `publish_jobs`에 lease owner/expiry와 claim index를 추가해 process-local lock 없이 만료된 작업만 재획득하게 하고, source fetch/LLM/embedding/diagram/IndexNow/Discord와 retry stop을 공통 형식으로 기록하는 `usage_events` ledger를 만든다.
- `migrations/003_publish_rollback_audit.sql`: rollback surface 결과를 저장하는 `publish_verifications`와 운영자 철회 사유를 저장하는 `admin_actions`를 만든다.
- `scripts/blog-migrations.mjs`: 파일명 순서로 SQL을 적용하고 `schema_migrations`의 현재 version을 보고하는 최소 migration runner.
- `lib/blog-postgres-repository.ts`: 핵심 6개 table의 aggregate 저장 transaction과 기존 domain selector를 재사용하는 published-current 공개 조회 adapter. Publish job persistence는 `job_type:post_version_id:content_hash` key를 검증하고 중복 논리 요청에 기존 job을 반환한다. 철회 상태와 `admin_actions`는 한 transaction으로 저장하고 rollback surface 결과는 `publish_verifications`에 남긴다.
- `lib/blog-public-source.ts`: 요청 시 `DATABASE_URL`로 PostgreSQL repository를 읽는 공통 public source. DB failure를 정적 fixture fallback으로 숨기지 않는다.
- `lib/blog-usage-ledger.ts`: `usage_events` 멱등 기록과 UTC 일/월 estimated cost 합계를 제공한다. 비용성 adapter는 호출 전에 이 원장을 요구하고, 일/월 한도 도달 시 `budget_exceeded`로 차단한다. 현재 `/api/search` route는 embedding adapter를 주입하지 않고 native keyword fallback을 사용하므로 embedding usage를 기록하지 않는다. Route는 public store loader를 handler에 넘기고, handler는 request guard 통과 뒤에만 store를 읽는다. Cache hit는 current published store를 다시 읽어 retracted post를 제거한다. Future real adapter를 명시적으로 주입하는 handler contract는 기존 budget/ledger gate를 유지한다.
- `lib/blog-hermes-article-provider.ts`: Hermes one-shot을 코드에 고정한 `openai-codex`/`gpt-5.6-sol`, `--safe-mode`, 도구 정의가 비어 있는 명시적 `context_engine` toolset으로 실행한다. Environment/factory model override와 web/other tool capability는 없고, child process에서 `HERMES_KANBAN_TASK` 상속을 제거해 kanban toolset 자동 추가도 차단한다. Stdout은 JSON object만 허용하고 usage report가 `included`, estimated cost 0, `api_calls=1`, 요청 provider/model 일치일 때만 공통 LLM usage shape로 변환한다. OpenAI Platform API key fallback은 없다.
- `lib/blog-auto-publish-runner.ts`, `scripts/blog-auto-publish.mjs`: 서버 로컬 JSON 입력을 검증하고 서울 날짜별 PostgreSQL advisory lock과 결정적 post ID 존재 여부를 Hermes 호출 전에 확인한다. 생성된 slug는 indexed PostgreSQL 존재 조회로 중복을 차단하고, 통과한 결과는 기존 repository를 통해 `publishing` aggregate와 queued required jobs로만 저장한다. Generation pipeline에는 public 전이나 required job 실행 경로가 없다.
- 같은 one-shot 경계는 실패 시 `article_validation` 또는 `claim_verification` 단계와 redacted `gateName`/`message`만 선택적 `failure` field로 stdout JSON에 포함한다. 성공 JSON shape와 exit code는 바꾸지 않으며 raw writer output, claim text, URL, 전체 gate record는 출력하지 않는다.
- `lib/blog-auto-publish-cycle.ts`, `scripts/blog-auto-publish-cycle.mjs`: generation runner 뒤에 같은 daily post의 required worker만 최대 required job 수 + idle probe 1회까지 실행한다. 실패/retrying 또는 한도 초과는 즉시 non-zero로 중단한다.
- `lib/blog-privacy-scanner.ts`: token/API key, 내부 URL/IP, 개인 연락처와 서버 로컬 JSON 배열로 설정한 회사/고객사명·비공개 저장소명을 탐지한다. LLM 입력 전, writer 출력 후, PostgreSQL public read에 공통 적용하고 실패 기록에는 finding category와 `[REDACTED]`만 남긴다.
- `lib/public-site-origin.ts`: Nginx의 내부 upstream host 대신 `HLOG_PUBLIC_BASE_URL`을 metadata와 crawler 절대 URL origin으로 사용한다. Production에서는 명시적인 public HTTPS URL만 허용하고 missing, HTTP, localhost, private host를 거부한다.
- `lib/blog-persistent-worker.ts`: queued/retrying job을 PostgreSQL five-minute lease로 최대 한 건 claim하고 만료된 작업만 재획득한다. 현재 lease owner만 성공/실패를 저장할 수 있고, retryable job은 3회 한도 또는 동일 실패 2회 반복에서 같은 transaction으로 `usage_events` retry stop과 operator-alert 결과를 남기고 terminal failure로 중단한다.
- `lib/blog-required-publish-job-adapter.ts`, `scripts/blog-worker.mjs`: current version/idempotency를 확인하고 `render`/`privacy_scan`을 private 상태에서 처리한다. 두 사전 작업이 끝나면 worker가 canary를 공개하고 public URL, Markdown, sitemap, content hash를 실제 HTTP surface에서 검증한다. Public required 실패는 `correction_pending`으로 숨기며 CLI는 계속 한 건만 처리하고 종료한다.
- `deploy/nginx/conf.d/hlog.conf`: local Nginx reverse proxy, fixed `hlog-web:3000` upstream, trusted proxy IP headers, admin/internal blocking, static asset cache headers, and baseline security headers.
- `deploy/env.dev`: placeholder-only local development values for web/worker. Real production secrets, server IPs, SSH keys, API keys, and private URLs must not be written there.
- `.codex/docs/backup-restore-runbook.md`: PostgreSQL logical dump, local/test restore rehearsal, pgvector extension, `schema_migrations` version, content hash, and public smoke verification checklist. It does not contain production dump files, server IPs, or credentials.
- `.codex/docs/deploy-smoke-rollback-runbook.md`: local/OCI deploy smoke, registry pull, compose up, health/log checks, phase-gated sitemap/feed/llms checks, private route blocking checks, migration rollback gate, and previous-image approval-only rollback procedure. It does not contain server IPs, SSH key paths, registry tokens, or production secrets.

Container environment is scoped by service. PostgreSQL receives only `POSTGRES_*` values; web/worker receive runtime URLs, privacy lists and cost limits. The unconsumed worker mode setting and manual worker egress membership were removed in `runtime-contract-pruning / Step 8`.

The worker service is intentionally profile-gated and non-automatic. It must not call LLM, embedding, IndexNow, Discord, or publish jobs unless a tested job path explicitly enables side effects. The current IndexNow/Discord retryable job contract keeps delivery behind adapters and disables external side effects by default.

Kubernetes is not required for the initial OCI deployment. If a later ADR adopts Kubernetes, the current service boundary maps directly to `Deployment`/`Service` for web and worker, `StatefulSet` or managed services for PostgreSQL, `Ingress` for Nginx edge behavior, and `Job`/`CronJob` for migration, backup, and worker tasks.

## 운영 모니터링 구조 (로컬 수집 구현, 대시보드·알림은 예정)

2026-10-29 Steps 0–4 완료. `compose.observability.yaml`의 Prometheus/Grafana·datasource·volume·localhost gateway와 `compose.observability-probes.yaml`의 host/DB/HTTP 수집기를 격리 검증했다. 기본 앱 서비스/healthcheck와 공개 UI는 유지한다. 업무·백업/복구 수집까지 구현했으며 알림·외부 감시는 후속 목표다.

```text
Linux host / PostgreSQL / fixed HTTP-TLS targets
  -> Node / PostgreSQL / Blackbox Exporter
bounded job-cost DB aggregates + durable cycle/backup results
  -> private collector
  -> Prometheus -> Grafana dashboards + Grafana Alerting -> private receiver
independent external monitor -> public HTTPS + monitoring heartbeat
```

수집 경로는 read-only 집계와 최소 network/secret 권한을 사용한다. One-shot 결과는 종료 후에도 수집 가능해야 하며 cycle `completed`, worker idle, duplicate skip을 검증된 발행 성공으로 대체하지 않는다. 미수집·오류·never succeeded·stale·disabled를 구분한다. 공개 Nginx 내부 경로 차단, published-current 데이터와 발행/비용 상태 전이는 유지한다.

모니터링 설정과 데이터 volume은 앱과 분리하며 Grafana는 localhost/SSH 터널을 기본안으로 둔다. 구현 파일은 `compose.observability.yaml`, `deploy/observability/`이며 재현 검증은 `scripts/observability-stack.test.mjs`다. Prometheus는 internal monitoring_net, Grafana는 monitoring_net/internal grafana_access_net, 고정 upstream gateway는 grafana_access_net/별도 access bridge를 사용한다. Loopback 포트는 gateway에만 있고 공개 Nginx·앱/DB는 연결하지 않는다. `lib/observability-collector.ts`와 `scripts/observability-collector.mjs`는 별도 private Node/pg 프로세스로 DB 연결·잠금·상한의 집계 view만 읽는다. DB 계정은 `deploy/observability/database-roles.sql`로 별도 준비한다. Host는 통계 파일 3개와 빈 Docker volume의 filesystem만 노출한다. 두 smoke가 권한/장애/비공개 경계를 확인한다. Host atomic JSON summary·업무 집계와 선택형 ExecStartPre/ExecStopPost hook은 Step 3에서, 별도 백업/복구 신호는 Step 4에서 구현했다. 시작/종료 helper는 DB·Docker와 독립된다. DB 계정은 원문/쓰기 권한 없이 필요한 통계·집계만 읽는다. 상세 파일·지표·1 GiB/3 GiB 예산과 검증 명령은 단일 계획을 따른다. Steps 0–6 runtime과 로컬 연속 관측을 격리 검증했다. 선택형 alerts overlay는 생성된 4영역 dashboard·43개 Grafana-managed rule·mute policy·safe webhook template을 읽는다. 원문 datasource 오류 로그는 보관하지 않고 private rule health로 확인한다. 별도 source/query 경보와 KeepLast로 누락을 복구로 처리하지 않으며 외부 전송은 기본 음소거다. Step 6에서 통합 장애·새 volume 복구·최대 PDF 부하와 24시간 1분 관측을 검수했다. 표본 최대 메모리는 249.45 MiB, CPU 0.0646 core이며 수집 공백·OOM·재시작·새 mock 알림은 없었다. 로컬 계약·수집·알림·장애 검증은 Steps 0–6, 운영 적용·외부 감시는 Step 7에서 진행한다. 운영 모니터링을 확인한 뒤 별도 자동 발행 phase에서 timer를 재개하며 현재 OCI 보류는 유지된다.

## Backup/Restore Boundary

H-Log uses PostgreSQL logical dump as the first backup method for the self-hosted DB. Restore is not considered complete until a local/test rehearsal validates the restored database.

Restore checks include:

- `vector` extension exists in the restored PostgreSQL database.
- `schema_migrations`의 현재 version이 app image의 migration과 일치한다.
- `posts.current_version_id` points to a restored `post_versions` row.
- `post_versions.content_hash` values are present and match the app-side content hash contract.
- public blog routes expose only `published` current versions after restore smoke.

Operational backup files and restore logs can contain unpublished content or personal data. They must stay outside the repository and must not include server IPs, DB passwords, Object Storage credentials, signed URLs, or private hostnames in committed files.

## Deploy Smoke/Rollback Boundary

Deploy smoke is the release gate for the OCI Compose runtime. It checks the current public app routes, Nginx proxy/security headers, container health, and DB migration safety before a release is considered operational.

Current public smoke includes:

- `/`, `/resume`, `/portfolio`, `/blog`
- DB에서 선택한 published-current slug의 `/blog/<published-slug>`
- 같은 slug의 `/blog/<published-slug>.md`, served through the `/blog/:slug.md` rewrite
- `/admin` and `/api/internal/*` returning 404 through Nginx until authentication/authorization is explicitly decided

`sitemap.xml`, `feed.xml`, `llms.txt`, and `llms-full.txt` are implemented crawler surfaces. They reuse the published-only crawler manifest, validate current version `content_hash`, and exclude preview, failed, unpublished, and retracted posts from crawler output.

Rollback uses the previous image tag and server-local env/Compose boundary. If a deploy includes DB migration or content hash changes, rollback is blocked until migration rollback or restore rehearsal is confirmed.

## 현재 앱 데이터 흐름

```text
Source content / lib data
  -> Next.js route or Server Component
  -> shared UI component
  -> rendered page
  -> metadata / sitemap / robots
```

현재 `/blog`, `/blog/[slug]`, `/blog/:slug.md`, sitemap/feed/llms, search는 `lib/blog-public-source.ts`의 공통 request-time loader를 통해 PostgreSQL repository의 published-current store를 읽는다. test-only `lib/blog-public-data.ts` fixture는 `runtime-contract-pruning / Step 5`에서 제거했으며 production fallback도 없다. public selector는 published 최신 version만 반환하고, `ready_to_publish` 같은 preview/admin 상태는 목록, 상세, Markdown endpoint에 노출하지 않는다. `/blog` 검색 UI는 `/api/search` 응답만 사용하며, 결과에는 published 글의 제목, 설명, 공개일, 태그와 일치 문맥을 표시한다. 검색 입력 draft와 URL의 제출 query snapshot은 분리하고 AbortController로 이전 success/error 응답을 무시한다(ADR-028). 검색 입력은 보이는 2자 최소 안내와 focus-visible을 제공하고, 태그 navigation은 선택 항목을 `aria-current`로 표시한다. 전체/태그/검색 0건을 구분하며 route loading/error 경계와 loading/empty/rate-limited/error 검색 상태를 제공하되 DB 장애를 정적 fixture로 숨기지 않는다. 자연어 답변, SSE stream, visitor session memory는 만들지 않는다. 상세 페이지는 저장된 `content_html`을 raw HTML로 주입하지 않고 `content_markdown`에서 만든 typed content block을 React 요소로 렌더링한다. source link는 public HTTPS URL만 허용하고 `javascript:`, `data:`, localhost, private/internal host는 저장 또는 공개 단계에서 차단한다.

`blog-discovery-and-home / Step 0`에서 `blog-search-ui.ts`의 URL parser/builder를 목록 page·API·공통 `components/blog/BlogPagination.tsx`가 사용한다. `BlogSearchPanel`은 URL key가 바뀌면 draft/snapshot을 새 조건으로 시작하고 검색 중에는 Server Component의 일반 목록 slot을 표시하지 않는다. `/api/search`는 `q/tag/page`를 받아 기존 guard 뒤에서 최신 공개 결과에 태그 필터와 6개 단위 pagination을 적용한다. `blog-search.ts`의 query cache에는 본문/제목 대신 vectorScores와 만료 시각을 두며 hit에도 최신 공개 store로 결과와 개수를 다시 계산한다. 현재 route는 keyword-only다. HTTP 응답의 기존 `reason` 필드와 추가된 `pagination`을 UI가 읽고, 점수와 캐시 여부는 표시하지 않는다.

`blog-discovery-and-home / Step 1`은 `components/blog/BlogTopicFilters.tsx`를 Server Component로 렌더링해 `BlogSearchPanel`의 filters slot에 전달한다(ADR-029). 검색 form 아래에 앞의 4개/선택 태그와 native details의 나머지 태그를 배치하며 URL key가 바뀌면 기본 접힘 상태로 돌아간다. 접힌 영역에 선택 태그를 중복 출력하지 않는다. 목록은 짧은 소개와 최대 896px 한 열로 정리하고 긴 제목·설명·본문의 태그 badge가 모바일 폭 안에서 줄바꿈하도록 한다. 공개 store/query와 검색 상태 로직에는 변경이 없다.

`blog-list-presentation / Step 0`의 `components/blog/BlogPostRow.tsx`는 일반 목록 page와 `BlogSearchPanel`의 검색 결과가 공유하는 표시 컴포넌트다. 제목·요약·날짜·메타정보·태그만 받아 렌더링하고 자체 상태나 데이터 조회는 없다. 일반 목록 caller는 현재 글 유형 label, 검색 caller는 기존 match reason label을 전달한다. 요약만 두 줄로 제한하고 제목·메타정보·태그는 줄바꿈한다. 날짜의 원본 `dateTime`, URL·검색 응답·published-current/privacy 계약은 유지한다.

## DB 기반 수동 발행 데이터 흐름

`blog-reading-foundation / Step 0`에서 공개 `lib/blog-public.ts`의 block reader는 line/fence 경계를 먼저 구분한다. Top-level backtick/tilde fence 안의 빈 줄·공백·heading/HTML 문자열은 하나의 code block으로 보존하고, 같은 문자/충분한 길이의 종료 조건 또는 문서 끝에서 닫는다. 기존 React text escaping, verified diagram 삽입, published-current selector와 저장 Markdown/HTML/hash 생성은 그대로다.

Step 1은 Marked inline lexer로 문단/제목을 토큰화한 뒤 text/code/strong/link 허용 노드만 만든다. Strong과 link label의 children은 같은 규칙으로 처리하며 raw HTML·미지원 문법은 text로 출력한다. `lib/public-source-url.ts`의 검증을 거친 공개 HTTPS와 안전한 root-relative/fragment만 anchor가 된다. `app/blog/[slug]/page.tsx`는 외부 링크의 새 창 안내·opener 차단·키보드 focus와 긴 label 줄바꿈을 제공한다. Marked HTML 출력, 저장 content 재작성, DB/schema/worker 변경은 없다.

Step 2는 Marked block 토큰을 `buildBlockNodes`에서 heading/paragraph/code/list/blockquote 허용 모델로 변환한다. 기존 fence scanner는 trailing-tab 종료 조건을 보존하는 tokenizer override로 이동했다. 목록의 숫자/null 시작값과 항목별 block 배열, 인용문의 block children을 같은 렌더러로 재귀 출력한다. Native 목록/인용 요소와 Blurple 경계, 긴 텍스트 줄바꿈을 제공하며 중복 제목 숨김은 최상위 H1에만 적용한다. Inline URL/privacy 및 최상위 diagram 삽입 규칙을 유지한다.

Step 3은 요청별 `Lexer`/`Tokenizer`에 table-aware block 규칙만 적용하고 GFM task/inline 해석은 켜지 않는다(ADR-024). Table 모델은 align 배열과 안전한 inline header/rows를 갖는다. Native table/thead/tbody와 열 scope, 셀 정렬, 긴 내용 줄바꿈을 제공한다. 상대 위치의 focus 가능한 region 안에서 가로 스크롤하므로 모바일에서 표와 외부 링크의 숨김 안내가 페이지 폭을 늘리지 않는다. 저장 content와 crawler 원문은 재작성하지 않는다.

`blog-reading-navigation / Step 0`은 같은 block 모델의 모든 heading에 문서 전체에서 고유한 `id`를 부여한다(ADR-025). `PublicBlogPost.tableOfContents`는 최상위 H2/H3의 id/level/plain text만 담는다. 상세 page의 native anchor와 `tabIndex=-1` heading은 키보드 이동과 직접 hash 접근을 지원한다. 목차는 데스크톱 sticky aside와 모바일 details로 렌더링하고 참고 출처/Markdown 링크는 본문 아래 section으로 이동했다. `globals.css`의 `#main-content:has(.blog-reading-layout)` 규칙은 Blog detail의 overflow만 clip으로 바꿔 sticky가 viewport를 기준으로 동작하게 한다. 코드 안의 제목, 중첩 anchor, 새 client 상태는 추가하지 않는다.

Step 1은 code block 모델에 `language: string | null`을 추가한다. Fence info의 첫 토큰을 검증한 언어 label만 전달하고 코드 문자열은 수정하지 않는다. `components/blog/CodeBlock.tsx`가 코드 패널·복사 버튼·polite status·키보드 스크롤을 소유하며 상세 page는 같은 컴포넌트를 목록/인용문 안에서도 사용한다(ADR-026). 대기/성공/실패 상태는 코드 블록별로 분리하고 Clipboard API가 없거나 거부하면 안내 후 재시도할 수 있다. 이전 상세 page의 공통 pre 스타일은 컴포넌트로 옮겼고 inline code 스타일은 유지한다.

Step 2의 `lib/blog-public.ts#getPublicBlogPostNavigation`은 published-current 항목에서 이전·다음의 제목/URL/발행일과 관련 글의 제목/URL/공통 태그만 반환한다(ADR-027). 기존 `blog-search.ts`의 태그 fallback과 limit 3을 재사용하며 chunks 조회·embedding 호출은 없다. 상세 page와 metadata는 기존 request-cached 전체 공개 store loader를 공유하고 현재 글 본문만 파싱한다. 참고 출처 아래에 관련 글 목록과 이전·다음 navigation을 Server Component로 렌더링한다. 빈 관련 영역/없는 방향은 생략하며 조회 오류는 `app/blog/error.tsx`로 전달된다. Repository SQL·privacy scan·Markdown endpoint는 변경하지 않는다.

`blog-reading-polish / Step 0`은 상세 page의 표현만 조정한다. 제목·도입부·본문을 최대 46rem(736px)에 맞추고 본문 17px/32px, 14rem desktop TOC와 일관된 heading/figure/table 여백을 적용한다. 기존 block renderer·CodeBlock·목차와 자산 삽입 위치, 저장 Markdown/HTML/hash·공개 조회 계약은 유지한다. 격리 DB의 검수 초안 2개와 합성 글로 1440/390/320px 읽기·키보드·공개 경계를 확인했다.

같은 phase Step 1에서 최종 교정본의 목록→본문 통합 검수와 DB 오류 복구를 확인했다. `app/blog/error.tsx`의 재시도는 `window.location.reload()`로 현재 URL을 다시 요청한다. Client error state만 초기화하던 `reset()`과 달리 복구된 서버 데이터를 다시 읽으며 검색 query/tag/page와 hash를 보존한다. 목록·상세가 같은 오류 경계를 사용하고 원래 DB 오류는 화면에 노출하지 않는다. [검수 기록](BLOG_READING_REVIEW.md)에 개발/로컬 production mode 결과와 발행 준비 범위를 남겼다.

```text
Manual admin or internal API
  -> posts / post_versions
  -> post_tags / post_sources
  -> markdown to sanitized HTML
  -> markdown to safe React render blocks
  -> content_hash
  -> status=published latest version
  -> /blog, /blog/:slug, /blog/:slug.md
```

public route는 `published` 상태의 최신 `post_version`만 노출한다. `ready_to_publish`, `gate_failed`, `failed_generation`, `failed_publish`, `failed_verification`, `unpublished`, `retracted` 상태는 public URL에서 보이지 않아야 한다.

SQL migration, 최소 blog repository, DB-backed public/crawler/search read path, lease 기반 persistent manual `--once` worker, fake-provider local end-to-end dry-run은 local PostgreSQL과 Nginx public boundary에서 검증됐다. Public surface는 요청 시 공통 loader를 사용하고 fixture fallback을 두지 않는다. 성공 fixture만 같은 current version/hash로 공개하고 required failure fixture는 `failed_publish`와 404로 유지한다. Worker lease는 PostgreSQL에 저장되며 timeout 전 중복 claim과 stale owner의 완료/실패 갱신을 거부한다.

```text
SQL migration - completed
  -> PostgreSQL blog repository - completed
  -> DB-backed public/crawler/search read path - completed
  -> manual --once persistent worker - completed
  -> fake-provider local end-to-end dry-run - completed
```

`auto-publish-ops-hardening` Step 4의 local rollback readiness, Hermes Codex OAuth article provider, private persistence handoff, PostgreSQL/Hermes one-shot runner, required job adapter, bounded Compose/systemd scheduler packaging을 완료했다. OCI artifact와 container-local Hermes OAuth, server-local credential/env/input, pre-migration logical backup과 격리 restore, live migration, 공개 canary 및 audited rollback도 검증했다. 실제 HTTPS public origin과 privacy 목록을 사용하는 timer 활성화만 남아 있어 phase는 pending이다.

현재 admin 구현은 `lib/blog-admin.ts`의 repository-backed retract contract만 유지한다. `lib/blog-postgres-repository.ts`는 post status 변경과 `admin_actions` 기록을 같은 transaction으로 저장하고, 감사 저장 실패 시 retract도 rollback한다. actor/reason의 URL, private host, credential-like 값은 저장 전에 거부하며, retracted post는 public detail, Markdown, crawler, search, related surface에서 제외한다. live caller가 없던 preview, draft, publish, correction, unpublish, generic operational action 함수/type/test는 `runtime-contract-pruning / Step 3`에서 제거했다. 접근 제어 방식이 결정되지 않았으므로 `/admin` route나 새 auth/API는 추가하지 않았다.

## 자동 블로그 데이터 흐름

`lib/blog-daily-auto-article.ts`는 usage나 provider에 접근하기 전에 모든 research source의 `fetchedAt`을 `runAt` 기준 24시간 범위(양 끝 포함)로 검사한다. 만료·미래·잘못된 시각은 값이 노출되지 않는 오류로 전파돼 one-shot runner의 lock 해제 후 cycle을 중단한다. 일일 중복 확인은 기존 runner 순서를 유지한다. 이 검사는 수집 시각의 유효기간만 다루며 JSON을 갱신하는 실제 수집기는 아직 없다. writer의 정적 한국어 규칙은 별도이며 freshness와 근거 검증을 대체하지 않는다.

```text
Daily topic collector
  -> source fetch and dedupe
  -> research pack
  -> personal context mapping
  -> article mode decision
  -> LLM draft
  -> claim and privacy gate
  -> post version saved as ready_to_publish
  -> required publish jobs
  -> public route verification
  -> published
  -> retryable jobs: embedding, search_index, related_posts, llms, feed, IndexNow, Discord, OG, diagram
```

자동 글 생성은 public route가 안정된 뒤 `ready_to_publish` version을 생성하고 required publish jobs를 통과한 경우에만 `published`로 전환한다.

## 자동 블로그 최소 DB 모델

현재 durable table/column의 source of truth는 `migrations/*.sql`과 `lib/blog-postgres-repository.ts` query다. 아래 목록은 장기 target model이며 현재 migration에 모두 구현됐다는 뜻이 아니다.

현재 코드 contract는 `lib/blog-content-model.ts`에 있고 핵심 6개 table schema는 `migrations/001_blog_core.sql`에 반영됐다. `lib/blog-postgres-repository.ts`는 이 6개 table의 aggregate 저장을 한 transaction으로 처리하고 기존 public selector로 published current version과 관련 tag/source/asset만 반환한다. 공개 조회 시 post/version/slug뿐 아니라 tag/source/asset 전체를 privacy scanner로 다시 검사하고 위험한 aggregate는 모든 public consumer에서 제외한다. 같은 read path와 migration은 OCI canary에서도 검증됐다. Public route selector는 `status=published`이고 `current_version_id`가 가리키는 `post_versions` record만 반환한다. `content_markdown`에서 sanitized `content_html`과 `content_hash`를 생성하며, 저장된 HTML/Markdown이 hash와 어긋나면 crawler Markdown 출력 전에 실패한다. 공개 상세 렌더링은 저장 HTML을 직접 주입하지 않고 Markdown에서 생성한 heading, paragraph, strong, inline code, safe inline link, code block, list, blockquote 모델을 React로 렌더링한다. 목록 태그와 tag count는 `post_tags` contract를 기준으로 published 글에서만 계산한다. Search result는 `selectPublicBlogRouteEntries`를 통과한 글만 사용하고 `published_at`, tags, score, keyword/vector match reason을 UI 표시 필드로 노출한다. Publish state transition은 `queued -> researching -> drafted -> ready_to_publish -> publishing -> verifying -> published` 흐름을 기본으로 하며, `failed_publish -> publishing`, `failed_verification -> verifying`, `published -> correction_pending | unpublished | retracted`, `correction_pending -> corrected | retracted`, `corrected -> published`만 허용한다. Article mode는 `experiment`, `applied_analysis`, `document_analysis`, `project_record`, `ops_incident` 중 하나로 기록한다. Required publish job 실패는 `publishing -> failed_publish` 또는 `verifying -> failed_verification`으로 기록하고, retryable job 실패는 `published` 상태를 유지하면서 `retry_count`, `error`, `finished_at`을 갱신한다. `lib/blog-post-publish-verification.ts`는 public output이 사용하는 published-current crawler manifest만 소유한다. 실제 pre/post-publish surface 검증은 `lib/blog-required-publish-job-adapter.ts`, lease/retry/state 전이는 `lib/blog-persistent-worker.ts`와 content model이 소유한다. `lib/blog-crawler-output.ts`와 route handlers는 manifest를 실제 crawler output으로 렌더링하고, source raw snapshot이나 내부 evidence path를 추가로 노출하지 않는다. `lib/blog-persistent-worker.ts`는 generic retryable job을 lease와 retry-stop 정책으로 처리하며 IndexNow/Discord에 직접 연결하지 않는다. `lib/blog-topic-research.ts`는 GeekNews, 요즘IT, 기업 기술 블로그, 공식 release note, HN, GitHub, 보안/운영 feed, Reddit source type과 topic candidate scoring, 중복 URL 제거, source cache TTL, 일일 수집량 제한, `source_fetch` usage event 기록을 고정한다. 또한 topic candidate를 비공개 research pack, post source record, source snapshot으로 묶고, source snapshot에는 원문 전체 대신 짧은 excerpt, summary, claim metadata, hash만 남긴다. GeekNews/HN/Reddit 같은 discovery/reaction source는 높은 점수를 받거나 research pack에 포함돼도 claim source로 승격하지 않고, official/original source가 없는 pack은 strong claim support를 통과하지 못한다. apply-to-me contract는 `personal_context_items.allowed_usage`와 `public_safe`를 기준으로 public-safe context summary만 generation input에 넣고, ledger에 없는 직접 경험 표현, forbidden/private context, evidence 없는 experiment mode를 generation 전 `failed_generation`으로 차단한다. `post_chunks` contract는 `post_version_id`와 `content_hash`를 포함하며, `lib/blog-search.ts`의 관련 글 selector는 현재 published version과 hash가 맞는 chunk만 embedding similarity에 사용한다. stale chunk, 현재 글 자신, draft/failed target은 related 결과에서 제외하고, tag fallback은 embedding match 뒤에만 정렬한다. `post_corrections` contract는 corrected version의 `post_version_id`, `previous_content_hash`, `corrected_content_hash`, `corrected_by`, `corrected_at`, `reason`을 포함한다. `admin_actions` contract는 `actor_type`, `actor_id`, `target_type`, `target_id`, `reason`, `created_at`을 포함하며 public route boundary 밖에 둔다.

Publish job은 `job_type`, `post_version_id`, `content_hash`를 결합한 deterministic idempotency key를 사용한다. Repository 저장 경계는 key의 version/hash 결합을 검증하고 같은 논리 요청에 기존 job을 반환하며, version 또는 content hash가 바뀐 요청은 별도 job으로 저장한다.

Claim verification source policy는 `lib/blog-topic-research.ts`의 `verifyArticleClaims`가 소유한다. `version`, `date`, `price`, `api`, `performance`, `security`, `benchmark`, `support` claim은 official/original source 또는 evidence path가 있어야 한다. 순수 검증 함수는 호출자가 `sourceAssessment: "contradicts"`를 주면 실패를 기록한다. 현재 일일 작성 경로는 출처 ID·역할과 선택적 인용문을 전달한다. 인용문은 240자 한도를 검사하며, `buildResearchPack`이 생성한 발췌 스냅샷은 이 호출에 전달되지 않는다. 작성과 검증이 같은 발췌를 사용하도록 연결하는 일은 [RAG Step 0](../../../phases/grounded-article-retrieval/step0.md)에 등록했다.

Article output schema contract는 `lib/blog-article-generation.ts`의 `validateArticleWriterOutput`이 소유한다. Writer output은 title, slug, description, tags, article_mode, content_markdown, claims, sources, evidence_paths, personal_context_ids, publish_decision, block_reason을 구조화해서 반환해야 한다. Contract는 normalization 전에 writer output 전체를 privacy scanner로 검사하고, 위험한 값은 원문을 남기지 않는 `article_quality_gate:privacy_risk`로 차단한다. 이후 public route compatible slug와 tag 중복 제거를 검증하고, factual claim은 source URL, source id, evidence path 중 하나에 묶어야 한다. `experiment` mode는 command, code, config, API, log, cost evidence가 남는 top-level `evidence_paths` 없이는 통과하지 못한다. Quality gate는 `unsafe_claim`, `privacy_risk`, `no_evidence`, `weak_sources`, `duplicate_topic`, `style_drift`를 `quality_gate_results` failed record로 분류한다. Gate failure와 `publish_decision=block`은 public 노출 없이 `failed_generation`에 머무르고, `publish`가 통과한 경우에도 `ready_to_publish` draft content만 만들며 public route expose, external LLM call, DB write, publish side effect는 수행하지 않는다. live caller와 persistence가 없던 generation-run record factory는 `runtime-contract-pruning / Step 4`에서 제거했다. Persona는 문체 고정 정보일 뿐이며 source/evidence 기반 claim 검증을 대체하지 않는다.

Daily cron generation pipeline contract는 `lib/blog-daily-auto-article.ts`의 `runDailyAutoArticlePipeline`이 소유한다. 이 contract는 topic collection, ranking, research pack, apply-to-me, article generation adapter, writer validation, claim verification, post version과 queued required job 생성을 한 번의 bounded run으로 묶고, 검증된 `publishing` aggregate를 production persistence callback에 한 번 넘긴 뒤 종료한다. Writer validation을 통과한 normalized claim은 같은 run에서 만든 verified `postSources`를 기준으로 `verifyArticleClaims`를 통과해야 하며, 실패하면 post/version 생성과 persistence 전에 `generation_failed`로 종료한다. 저장 뒤 별도 in-memory public store나 generation/job/usage mirror는 유지하지 않는다. 같은 서울 날짜의 중복 실행은 `lib/blog-auto-publish-runner.ts`의 advisory lock과 PostgreSQL post existence query가 차단하고, 생성 slug 중복은 indexed PostgreSQL existence query가 persistence 전에 차단한다. Generation input, research pack, topic candidate는 article generation adapter 호출 전에 privacy scanner를 통과하며, `no_topic`, `weak_sources`, `budget_exceeded`, `privacy_risk` 결과는 post/version 없이 종료한다. Required job/retry/public 전이는 persistent worker만 소유하고 실제 외부 LLM/API 호출과 공개 발행 side effect는 adapter 밖에서 직접 실행하지 않는다.

여기서 `quality_gate_results`는 현재 validation/verification 호출이 반환하는 process-local domain record다. One-shot handoff는 그중 redacted `gateName`/`message`만 사용하며 DB table, migration, durable failure history는 만들지 않는다.

Generation-level failure-pattern registry는 live caller와 production persistence가 없어 pruning Step 6에서 제거했다. Retry stop은 persistent worker가, privacy/quality failure는 기존 scanner와 gate가 계속 소유한다.

Hermes article provider는 이 `generateArticle` adapter를 구현한다. 실행마다 코드에 고정한 provider/model과 `--safe-mode --toolsets context_engine`을 명시해 AGENTS/rules/memory/plugins/MCP 주입과 도구 capability를 끈 뒤 verified input만 prompt에 넣는다. 반환 JSON은 기존 `validateArticleWriterOutput`과 privacy scanner를 그대로 통과해야 하며, 실제 provider/model/usage는 durable `usage_events`에 기록한다. `post_generation_runs` DB persistence는 아직 연결하지 않는다. Local과 OCI smoke에서 `openai-codex`, `gpt-5.6-sol`, `included`, estimated cost 0을 확인했다. Production package는 `nousresearch/hermes-agent:v2026.7.7.2`를 기반으로 Node runner와 Hermes를 같은 container에 두고 OAuth state는 `hermes_data` volume에만 저장한다. 실제 HTTPS public origin이 정해질 때까지 systemd timer를 켜지 않는다.

초기 diagram 계획·저장·실패·감사 helper는 구현됐지만 live repository, worker, route caller가 없어 `runtime-contract-pruning / Step 2`에서 전용 테스트와 함께 제거했다. `post_assets` table/record와 기존 SVG asset은 그대로 두며 새 generation pipeline이나 storage path는 추가하지 않았다.

본문 삽입 gate는 `lib/blog-diagram-assets.ts`의 `isRenderableDiagramAsset`과 `lib/blog-public.ts`가 current published version에 묶인 `ready` diagram asset 중 유효한 SHA-256과 `verified_at`을 가진 최신 1개만 선택한다. Public renderer는 첫 H2 뒤, H2가 없으면 첫 paragraph 뒤에 `<figure>`를 추가하고, missing/failed/hash mismatch/이전 version asset은 figure 전체를 생략한다. Canonical Markdown/HTML과 `content_hash`는 사후 수정하지 않으며 Markdown/feed/llms crawler output에도 diagram 설명을 반복하지 않는다.

```text
posts
post_versions
post_tags
topic_candidates
research_packs
post_sources
source_snapshots
personal_context_items
apply_to_me_results
article_claims
quality_gate_results
post_chunks
publish_jobs
publish_verifications
post_generation_runs
post_corrections
post_assets
usage_events
admin_actions
```

## 보안/프라이버시 경계

- 전화번호, 생년월일, 주소, 내부 URL, 서버 IP, API key/token, 비공개 저장소명은 공개하지 않는다.
- 승인되지 않은 고객사명·회사명과 현재 회사 내부 워크플로우는 일반화하고, 정량 성과는 근거 자료가 확인된 값만 공개한다.
- 프로필 사진과 GitHub는 공개하지만 이메일과 Contact form은 공개하지 않는다. 일반화된 안전한 교체본이 없는 현재는 PDF asset, CTA, API도 공개하지 않으며, 새 PDF는 전 페이지 재검수와 조직 식별자 일반화, `이력서` 명칭 정렬 후에만 공개한다.
- 자동 글 생성 시 source raw text 전체를 기본 저장하지 않는다.
- GeekNews/HN/Reddit 같은 반응성 소스는 discovery 또는 reaction 역할로만 저장한다.
- LLM이 생성한 claim은 official/original source 또는 직접 실험 증거가 없으면 강한 표현으로 발행하지 않는다.
- 공개 앱 코드에서 raw HTML injection을 쓰지 않는다. `dangerouslySetInnerHTML` 재도입은 정적 보안 테스트로 차단한다.

## 검증 기준

- production behavior 변경은 TDD: RED -> expected failure -> GREEN -> REFACTOR.
- UI 변경은 데스크톱/모바일 overflow, hover/focus, 링크 동작을 확인한다.
- 콘텐츠/SEO 변경은 개인정보 노출 여부와 metadata를 확인한다.
- 자동 블로그 DB/worker 변경은 상태 전이, idempotency, retry, public exposure를 테스트한다.
- 기본 검증은 `apps/h-log`에서 실행한다.

```bash
npm run lint
npm run test
npm run typecheck
npm run build
```

### 관리자 초안 요청 runtime — A2 Step 2

`app/admin/automation` → `blog-draft-http.ts` → owner DAL `blog-draft-server.ts` → `blog-draft-requests.ts`가 설정된 입력 파일의 검증 snapshot/hash·UUID receipt를 저장한다. `009_blog_draft_requests.sql`에 실제 consumer가 사용하는 6개 상태와 시작/응답 시각·결과·post 포인터를 둔다. 기존 `blog-auto-publish.mjs --draft-once`가 단일 요청을 소비하며 기존 generation pipeline의 draft mode를 사용한다. `saveBlogAggregate`는 caller transaction 안에서 초안·완료·감사를 함께 저장한다. 일일 실행과 공통 generation lock을 사용하되 Seoul daily ID/lock은 별개다. 실패/한도/복구 경계는 [실행 계약](DRAFT_GENERATION_REQUESTS.md)에 기록했다.

## 자동화 정책 구현 — 2026-10-28

2026-10-28 A2 Step 3 완료: 초안 생성·자동 공개·새 작업 처리를 기본 OFF의 DB 정책으로 분리했다. 요청한 설정/서버 상한을 반영한 실제 허용·차단 이유·확인 시각과 실행 예약 당시 revision을 표시한다. 정책 변경과 요청/lease admission을 같은 row lock으로 직렬화하고 관리자·CLI·일일 실행·worker에 적용했다. 자동 공개 OFF 또는 생성 중 중지 시 drafted/작업 0개로 저장하며 공개 전이를 재확인한다. 공개 후 필수 검증·실패 시 숨김·철회는 중지/정책 조회 실패에도 보존한다. 단위 252 pass/23 DB skip, 격리 integration 25/25, dev/prod draft·policy HTTP 각 1/1, production admin HTTP 4/4, lint/typecheck/build와 1440/390/320px 검수를 통과했다. A2 전체 완료, 관리자 completed 12·pending 4·blocked 1이며 다음은 **A3 Step 0: job-and-audit-inspection**다. 운영 migration·provider·배포·공개 발행·timer는 실행하지 않았다.

[자동화 정책 계약](AUTOMATION_POLICY.md)에 환경 상한·admission·공개 보호·복구 제한을 기록했다.

## 제한된 재시도·일시정지 구현 — 2026-10-28

`blog-job-retry.ts`는 기존 worker의 3회 상수와 정책을 재사용하며 정책→post→job NOWAIT 잠금, 감사 command receipt와 정확한 버전/hash/retry_count/post revision 검사로 같은 작업만 재대기시킨다. migration 011의 unique admin_id UUID가 명령 대상을 식별하고 legacy ID는 DTO에 넣지 않는다. `blog-job-retry-http.ts`/`app/admin/jobs/retry/route.ts`는 owner/Origin/4 KiB 경계를 소유한다. `JobRetryForm`은 확인·사유와 응답 유실 시 동일 명령 재확인을 제공한다. 기존 정책 폼의 jobsOnly 모드가 새 작업 중지·재개를 담당하며 generation/publication 값과 공개 보호 경로를 보존한다. 새 broker/daemon/shell 제어는 없다.

### 지속 발행 관측 — 모니터링 Step 3

Migration 012는 새 job의 enqueued_at과 nullable cost_basis/usage 시간 index를 추가한다. 이전 값은 소급하지 않는다. 앱 소유자가 설치하는 monitoring.publishing_jobs/queue/usage만 제한된 collector 계정이 읽는다. SQL 결과는 현재 버전·UTC 비용의 고정 집계이며 원문을 반환하지 않는다. Collector는 DB와 autopublish/expectations 파일을 따로 수집하고 60초/180초 freshness 계약을 공유한다.

Cycle 관측 wrapper는 기존 generate/worker의 결과와 오류를 보존한다. 같은 실행의 신규 published/current version·required 6종·본문 hash가 확인될 때만 실제 확인 시각을 evidence에 쓴다. Host Python helper가 flock/fsync/atomic replace로 요약을 갱신한다. 선택형 systemd drop-in은 preflight 전 시작과 ExecStopPost 종료를 기록하며 nonzero hook을 발행 재시도로 연결하지 않는다. Collector는 host state read-only, cycle은 evidence만 writable이다. 공개 route나 관리자 UI는 추가하지 않았다. 백업/복구 신호는 아래 Step 4, dashboard/알림은 Step 5에서 로컬 검증했다.

### 백업·복구 관측 — 모니터링 Step 4

`scripts/observability-backup.mjs`는 외부 새 파일로 custom dump를 stream하고 형식을 검사한다. 별도 restore 명령은 opt-in tmpfs 컨테이너의 새 DB에만 복원하고 schema/vector·모든 본문/PDF 무결성·현재 공개 selector와 실제 Next HTTP를 검사한다. 새 publication epoch는 dump 밖에서 발급하며 복원된 PDF 공개 포인터는 404 확인 후 감사와 함께 reset한다. 검사 중의 웹 프로세스는 loopback에만 열고 생성 DB를 정리한다. 원본 DB는 읽기만 한다.

Host helper가 `backup.json`/`restore.json`과 별도 evidence를 관리한다. Collector는 db/autopublish/backup/restore/expectations를 독립 수집하고 고정 task/result/stage만 내보낸다. 기대 상태와 성공 시각으로 첫 실행·재활성화·정비 후 deadline을 계산한다. 공개 앱/관리자 UI·schema 변경이나 자동 백업 timer는 없다.

## 기록·탐색 후속 구조 — R1 완료

[R1–R5 계획](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md)은 R1 3개 step 완료, 전체 completed 3·pending 11이다. `brain-capture.ts`의 선택형 sources/questions를 기존 owner API와 JSONB 저장 경로가 보존한다. `toPublicBrainNode`는 현재 저장 revision의 명시 공개에서만 출처/질문을 사본으로 복사해 privacy 검사를 적용한다. `brain.ts`의 기존 href 정책을 parser와 public selector가 함께 사용한다. 원문·이력·명령 fingerprint와 기존 공개 사본의 경계는 유지한다.

`brain-curation.ts`는 공개 JSONB에 sources/questions 키가 없는 경우만 읽기 기본값을 적용하며 원래 DB 값은 다시 쓰지 않는다. 기존 공개 두 reader와 Home 레이더는 변경하지 않았다. `BrainCapture.tsx`는 기존 저장 API를 이용해 출처·질문을 추가/수정/삭제하고 동일 parser/public projection으로 미리본다. 오류 시 입력을 유지하며 공개 확인은 저장된 사본에만 적용한다. 스타일은 admin 전용 `capture.css`에 둔다. 다음 로컬 작업은 **R2 Step 0 근거 대장**이다. R3의 내부 Blog 공개 상태/철회 연결, R2 콘텐츠 후보, R4 태그/공유, R5 버전별 수동 검토는 후속이다. 새 서비스·스케줄러·AI 질문 API와 migration은 추가하지 않았다.

## SEO S3 로컬 릴리스 검수 — 2026-11-05

[로컬 SEO 릴리스 검수](SEO_RELEASE_REVIEW.md)를 완료했다. 기존 runtime·schema·공개 selector·승인된 Brain UI·Home 레이더는 변경하지 않았다. 실제 HTML/RSC/crawler·검색·철회·오류/복구와 두 ingress 경계, Brain 검색/필터/드래그 trace·모바일 3회 측정을 확인했다. 원자료는 Git/Docker 제외 `private/seo-release/`에 둔다. no-JS DB 실패의 빈 500 화면과 Home 직접 최근 글 링크, 실제 이미지/field 지표는 남은 제한이다. source lint는 통과했지만 기존 private helper의 전체 lint 오류는 그대로이며 운영 보류를 해제하지 않는다.

## 성능 읽기 모델의 계획 구조

2026-11-06 [F1–F7 계획](PERFORMANCE_REBUILD_PLAN.md)을 등록했고 22개 step은 pending이다. 현재 public loader의 전체 조회·요청별 검증/썸네일 hash·목록 본문 변환과 Brain의 동기 layout이 개선 대상이다. 예정 구조는 원본/공개 선택 → PG projection 생성/검증 → 현재 공개 버전 join을 통한 목록·상세·검색이며, 누락 시 제한된 원본 읽기/재생성과 generation 활성화 계약을 둔다. 본문/목차·검색 문자열·좌표·이미지 variant는 입력 및 도구/정책 버전에 묶는다.

F2는 기존 read path의 불필요 계산을 먼저 줄이고 F3는 재생성 저장·쓰기 일치·표면별 읽기를 나눈다. F4 검색, F5 Worker/전송량, F6 owner 이력/자산, F7 timeout·비공개 성능 신호·cold 복구를 잇는다. 정확한 schema와 실패/rollback 인터페이스는 F3 Step 0에서 정하며 승인된 공개 UI와 원본/사본의 결과 동등성을 인수 기준으로 둔다.

## R3 공개 출처 응답 투영 — 2026-11-10

`brain-blog-sources.ts`는 명시적 공개 Brain DTO의 내부 Blog 출처를 기존 공개 Blog store와 `selectPublicBlogRouteEntries`로 검증한다. `brain-server.ts`의 request-cached `loadPublicBrain`이 파일/DB 공개 graph를 얻은 뒤 이 투영을 적용하므로 상세·graph·RSC에 저장된 비공개 대상 label/href가 전달되지 않는다. 내부 출처가 없으면 Blog 조회를 생략한다. `sourcesUnavailable`은 조회 실패 시의 응답 전용 필드이며 DB에는 저장하지 않는다. `BlogBrainLinks`는 현재 Blog store와 이 공개 graph로 역방향 링크를 만든다. loader 재귀·HTTP 자체 호출·새 SQL·요청 간 캐시는 없다. 기존 reader 출처 영역과 Blog 상세 탐색 영역만 변경했다. 상세: [검수 결과](PUBLISHED_BRAIN_SOURCE_REVIEW.md).

## 블로그 태그 투영 — R4 Step 0

`lib/blog-tags.ts`의 명시 사전/배열 정규화를 `blog-public.ts`, `blog-search.ts`, `blog-search-ui.ts`, `blog-article-generation.ts`가 공유한다(ADR-043). 공개 읽기와 관련 글은 대표 태그를 중복 없이 제공하고 검색 API는 정규화한 태그로 필터링한 뒤 페이지를 계산한다. q는 보존하며 태그에 해당하는 검색 token만 별칭 비교를 추가한다.

새 관리자 초안은 기존 `runDraftRequestOnce` → article validation → `saveBlogAggregate` 경로에서 대표 태그를 저장한다. 기존 본문 편집/검토 repository는 바뀌지 않는다. 과거 DB 태그와 버전은 읽기 투영만 적용하므로 migration이 없다. 태그 배지 링크·별도 편집 CMS·Brain 태그 변경은 포함하지 않는다. [검수 결과](BLOG_TAG_ALIAS_REVIEW.md).

## 블로그 태그 탐색 — R4 Step 1

`components/blog/BlogTagLink.tsx`는 기존 Badge·Next Link·`buildBlogBrowseHref`를 조합한다. `BlogPostRow`와 상세 페이지가 이를 사용하고 검색 결과는 `BlogSearchPanel`의 `snapshot.query`를 전달한다. native href가 태그 인코딩과 페이지 초기화를 담으며 별도 onClick/상태/API는 없다. 공통 Badge, DB/repository, Brain/Home은 변경하지 않는다. 실제 DOM·키보드·새 탭·JS OFF·history 검사는 `scripts/blog-tag-badges.browser-check.mjs`에 둔다. [검수 결과](BLOG_TAG_NAVIGATION_REVIEW.md).

## 블로그 글·소제목 주소 복사 — R4 Step 2

`app/blog/[slug]/page.tsx`의 기존 `postUrl`을 `BlogLinkCopy`와 `BlogContent.articleUrl`로 전달한다. `BlogContent`는 서버 렌더러를 유지하고 중첩 블록에도 URL을 넘긴다. 각 H2/H3는 기존 ID를 encodeURIComponent해 붙이며 # 이동 anchor를 보존한다. `BlogLinkCopy`만 Clipboard API·상태를 가진 client component다. 기존 hydration 패턴으로 JS OFF에는 버튼을 숨기고 오류 시 canonical 링크를 제공한다. 관리자 caller는 articleUrl을 전달하지 않아 공유 UI를 추가하지 않는다. 별도 URL builder·의존성·SDK·API·DB 변경은 없다. `scripts/blog-link-copy.browser-check.mjs`에서 실제 UI와 클립보드·오류·hash 동작을 검사한다. [검수 결과](BLOG_LINK_COPY_REVIEW.md).

## 수동 재검토 예정 구조 — R5 Step 0 계약, 미구현

2026-11-12 [ADR-044](ADR.md#adr-044)와 [R5 계약](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md#r5-manual-review-contract)을 확정했다. 후속 Step 1은 기존 `/admin/brain`·`brain-capture-http`·`createBrainRepository`를 재사용해 `review` 명령과 제한 조회 분기를 넣는다. 기존 PostgreSQL에 버전 FK를 가진 `brain_note_reviews`만 추가하며 commandRevision·admin_actions와 한 transaction으로 쓴다. 조회 상태는 불변 원문과 확인 이력에서 계산한다. 공개 loader/DTO·Blog editorial은 바꾸지 않는다. 새 migration·action label·inventory/upgrade/복구 검증과 UI는 후속 구현 대상이며 현재 runtime에 존재한다고 표시하지 않는다.

## 수동 재검토 구현 — R5 Step 1

2026-11-12 `lib/brain-review.ts`가 메모/필터 검증과 버전별 상태를 정의한다. migration 013의 `brain_note_reviews`는 불변 버전 FK·명령 UUID·서버 시각을 가지며 UPDATE/DELETE를 막는다. `brain-postgres-repository.ts`는 기존 명령 transaction 안에서 이력과 감사·command revision을 기록한다. 기존 `records?view=review`는 read-only repeatable-read·3초 timeout·서버 필터·id cursor로 최대 20개를 반환한다. 과거 확인은 현재 새 버전의 확인 완료가 되지 않는다.

`BrainReviewQueue.tsx`는 서버 GET 필터·native 링크를 제공하고 `BrainCapture.tsx`는 현재 기록의 확인/메모·최근 20개 이력을 기존 편집기에 더한다. 새 명령 뒤 router.refresh로 서버 목록을 갱신하며 기존 pending command·재시도 잠금을 재사용한다. JS OFF에는 목록과 기록 조회만 가능하다. 확인 명령은 current_revision·updated_at·public_node·published_revision을 바꾸지 않는다. 공개 renderer/DTO와 기본 카탈로그는 그대로다. 관리자 목록·원문 이력의 페이지 조회는 [F6 Step 0](../../../phases/owner-asset-performance/step0.md)에 기록했다. [검수 결과](BRAIN_MANUAL_REVIEW_REVIEW.md).

## 로컬 성능 측정 도구 — F1 Step 0

2026-11-13 `scripts/performance-baseline.mjs`가 소유한 Docker DB/production 앱과 loopback 브라우저에서 합성 측정을 수행한다. `performance-fixtures.mjs`는 결정적 자료·통계·예산, `performance-browser.mjs`는 캐시·배치 상호작용·GC 후 heap과 기존 UI 검수를 맡는다. 운영 route/loader/schema와 의존성은 변경하지 않았다. Playwright는 별도 로컬 도구이며 원격 Docker/임의 DB URL을 받지 않는다. [실행·기준선](PERFORMANCE_BASELINE_REVIEW.md)의 원본과 공개 결과 동등성을 후속 F2 검수에 사용한다.

## 목록 모델과 요청 내 공유 — F2 Step 0

2026-11-13 `blog-public.ts`의 `PublicBlogListItem`은 목록 필드만 가진다. `getPublicBlogIndex`는 기존 published/current/privacy/hash 판정을 유지하고 ID별 tags/sources/assets 인덱스로 관계를 읽으며 본문/목차를 생성하지 않는다. 상세 모델도 같은 관계 인덱스를 재사용한다. `blog-public-source.ts`의 `loadPublicBlogIndex(page, tag, pageSize)`는 primitive 인자를 받는 React `cache`로 metadata/page를 공유하고 Home은 pageSize 3을 사용한다. 저장소 읽기 cache와 마찬가지로 render 범위이며 영속/요청 간 cache나 schema 변경은 없다. [검수](BLOG_LIST_EFFICIENCY_REVIEW.md).

## Markdown slug 조회 — F2 Step 1

2026-11-16 `app/blog-markdown/[slug]/route.ts`는 기존 `loadPublicBlogContentStoreBySlug(slug)` → `findPublicBlogContentBySlug` → privacy/썸네일 파일 검증 → `getPublicBlogPostMarkdown`을 사용한다. 전체 store를 읽지 않으며 새 repository/schema/캐시는 추가하지 않는다. `/blog/:slug.md` rewrite와 직접 route는 같은 성공·404 `private, no-store` 응답을 제공한다. DB/hash 실패는 기존 Next 500을 유지한다. [실제 DB 행 수·HTTP·부하 검수](BLOG_MARKDOWN_READ_REVIEW.md).

## 예정 조회용 저장소 계약 — F3 Step 0

2026-11-16 [계약](PUBLIC_READ_MODEL_CONTRACT.md)에 동일 PG의 public_read_state/sources/generations/entries를 정의했다. 별도 revision과 durable 변경 표식, manifest/입력/정책 hash, 후보 생성·검증·활성화, 동일 snapshot의 현재 공개 join을 사용한다. 원본과 공개 승인은 기존 표/코드가 소유한다. Step 1은 저장/rebuild, Step 2는 writer 원자성, Steps 3–5는 reader 전환을 담당한다. 현재 runtime/schema에는 아직 이 구조가 없으며 source/shadow/projected 설정과 CLI도 후속 구현이다.

## 조회용 저장소·로컬 CLI — F3 Step 1

2026-11-16 migration 014의 네 표, `public-read-model.ts`의 결정적 변환, `public-read-source.ts`의 크기 제한 조회, `public-read-rebuild.ts`와 `scripts/public-read-rebuild.mjs`를 구현했다. 기존 Blog row mapper/DTO/privacy/파일 검사와 Brain 공개 사본 변환을 재사용한다. batch와 cursor는 함께 commit하고 run_token·전체 검증으로 늦거나 불완전한 결과의 활성화를 차단한다. writer_protocol=0의 소유 확인 로컬 DB에서만 실행하며 최종 검증은 원본 SHARE lock으로 묶는다. 변경 표식·짧은 CAS·요청 snapshot은 Step 2, public reader 전환은 Steps 3–5다. [구현·검수·명령](PUBLIC_READ_STORAGE_REVIEW.md).

## 원자적 표식과 snapshot/CAS — F3 Step 2

2026-11-17 migration 015의 DB trigger가 여섯 원본 표의 변경·삭제를 public_read_sources에 원자적으로 남긴다. 앱 writer는 `public_read_lock()`을 audit/policy/post/job보다 먼저 호출한다. 단일 state counter로 commit 순서를 직렬화하고 private Brain draft/review는 공개 선택을 바꾸지 않는다. `public-read-transaction.ts`의 repeatable-read/read-only helper를 기존 Blog 목록/slug 조회에 연결했다. 현재 projection hit 검증 helper는 후속 reader용이며 아직 route에서 사용하지 않는다.

`public-read-rebuild.ts`는 고정 watermark의 변경 표식 catch-up, read-only 전체 검증, 별도 짧은 state revision CAS로 활성화한다. repair는 계산 뒤 epoch/source revision을 비교한다. protocol 0의 최종 원본 SHARE lock은 제거했고 로컬 소유 확인·advisory lock·run_token·입력/시간 상한·원본 보존은 유지한다. migration/reset은 writer 정지 후 014/015와 새 epoch로 검수한다. [실제 쓰기 경로·검증·인계](PUBLIC_READ_FRESHNESS_REVIEW.md).

## F3 Step 3 공개 목록 경로 — 2026-11-17

`public-blog-list.ts`는 `withPublicReadSnapshot` 안에서 현재 published/current-version과 revision/epoch/manifest/policy를 확인한다. Migration 016의 `list_payload/list_hash`는 전체 detail/search payload와 분리한다. SQL은 필터·태그 집계·페이지 상한·정렬·시리즈를 계산하며 Node에는 페이지 DTO와 작은 집계만 반환한다. `blog-public-source.ts`가 요청 cache를 유지하고 Blog 첫 페이지의 시리즈도 같은 결과를 쓴다.

`source`는 원본 reader를 같은 client로 호출하고, `shadow`는 같은 snapshot의 원본과 비교 후 원본을 반환한다. `projected`의 miss는 10개/1MiB/합계 8MiB, 동시 계산 2개/대기 결과 64개로 제한한다. 입력별 promise는 겹치는 reader가 모두 끝날 때 해제하며 PG transaction advisory lock으로 다른 프로세스의 중복 계산을 거절한다. 요청은 read-only이고 영속 repair는 명시 CLI로 수행한다. 현재 thumbnail bytes를 응답마다 확인한다. Step 4 상세/복합 탐색과 Step 5 크롤러·HTTP 캐시는 후속 범위다. [검수](PUBLIC_BLOG_LIST_REVIEW.md).

## F3 Step 4 상세와 탐색

`loadPublicBlogDetail(slug)`를 요청 안에서 공유한다. Projected 모드는 같은 PG snapshot에서 대상 한 편의 본문 모델을 검증하고 목록 산출물로 인접 글과 관련 태그 상위 3개를 계산한다. Portfolio와 Brain의 출처는 연결 대상 slug의 현재 제목만 요청한다. 선택된 Brain 사본을 조회할 수 없으면 글 안의 연결 영역에 재시도 안내를 표시한다. [상세 조회 검수](PUBLIC_BLOG_DETAIL_REVIEW.md).

## F3 Step 5 크롤러 출력

네 route는 `lib/public-crawler.ts`에서 같은 읽기 전용 snapshot으로 공개 글과 필요한 사이트맵 경로를 읽는다. `projected`는 현재 공개 목록을 확인하고 `llms-full.txt`에만 선택된 Markdown을 읽는다. `lib/blog-crawler-artifact.ts`는 요청한 문서가 1 MiB를 넘으면 임시 파일에 이어 쓰고 DB 연결을 반환한 뒤 응답을 전송한다. [캐시 조건과 검수](PUBLIC_CRAWLER_OUTPUT_REVIEW.md).
