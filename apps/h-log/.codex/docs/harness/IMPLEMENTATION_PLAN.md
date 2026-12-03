# Implementation Plan: H-Log Harness Baseline

2026-12-04 F5 Step 3 완료. 초기 그래프에는 요약과 연결만 보내고 독립 상세와 그래프 안의 reader는 같은 공개 사본을 조회한다. 다음은 F6 Step 0 관리자 목록과 수정 이력의 제한 조회다. [검증과 전송량](../../../phases/brain-performance/step3.md) · [다음 단계](../../../phases/owner-asset-performance/step0.md)

2026-12-04 F5 Step 2 완료. 그래프를 다시 그릴 때 투영 좌표와 라벨 너비를 재사용하고 WebGL 정점 버퍼에 직접 기록한다. 다음은 F5 Step 3 그래프 요약과 본문 지연 조회다. [프레임 성능과 화면 비교](../../../phases/brain-performance/step2.md) · [다음 단계](../../../phases/brain-performance/step3.md)

2026-12-02 F5 Step 1 완료. Brain의 첫 배치 계산 중에도 검색과 화면 이동을 사용할 수 있다. 연속 요청의 취소와 목록 복구를 개발·프로덕션에서 검증했다. 다음은 F5 Step 2 프레임별 작업량 절감이다. [Worker 검증과 측정값](../../../phases/brain-performance/step1.md) · [다음 단계](../../../phases/brain-performance/step2.md)

2026-12-02 F5 Step 0 완료. Brain에서 같은 그래프 배치로 돌아가면 저장한 좌표를 복원하고 검색어 변경은 목록과 키보드 선택에 즉시 반영한다. 다음은 F5 Step 1의 최초 배치 계산 Worker 분리다. [좌표 동등성·입력 지연 검증](../../../phases/brain-performance/step0.md) · [다음 단계](../../../phases/brain-performance/step1.md)

2026-12-02 F4 Step 1 완료. 검색 화면과 API의 본문 중복 조회를 제거하고 공개 버전 교체·철회 직후의 캐시 동작을 검증했다. 글 1,000개, 동시 요청 8개에서 미적중·적중 모두 F1 예산을 충족했다. 다음은 F5 Step 0 Brain 그래프 배치 재사용이다. [검색 검증과 측정값](../../../phases/indexed-blog-search/step1.md) · [F5 Step 0](../../../phases/brain-performance/step0.md)

2026-12-01 F4 Step 0 완료. 합성 공개 글 1,000개에서 PostgreSQL 검색 후보를 기존 키워드 함수와 대조하고, 두 글자 검색의 순차 검색 비용을 측정했다. 다음은 F4 Step 1의 검색 API·화면 단일 조회와 캐시 검증이다. [Step 0 결과](../../../phases/indexed-blog-search/step0.md) · [Step 1 범위](../../../phases/indexed-blog-search/step1.md)

2026-12-01 C2 완료로 ingress 효율 개선 C0–C2를 마쳤다. 웹 헬스체크가 정적 아이콘에 HEAD 요청을 보내도록 변경했다. 로컬 30회 측정에서 홈 렌더와 업무 SQL이 모두 0회였다. 다음 성능 단계는 F4 Step 0 공개 블로그 검색 문서와 인덱스다. [C2 검증 결과](../../../phases/ingress-request-efficiency/step2.md) · [F4 Step 0](../../../phases/indexed-blog-search/step0.md)

2026-11-30 C1 완료. 공개·관리자 프록시의 접근 로그에 응답 상태와 처리 시간만 남기고 컨테이너별 로그 회전을 설정했다. 로컬 합성 요청으로 접근 로그 12건과 502 오류 로그를 각각 검증했다. 다음은 C2 웹 헬스체크에서 홈 렌더링 제거다. [C1 결과](../../../phases/ingress-request-efficiency/step1.md) · [C2 범위](../../../phases/ingress-request-efficiency/step2.md)

2026-11-30 C0 완료. 공개 프록시가 해시 자산의 캐시 정책을 한 번만 전달하고 정적 오류는 저장하지 않도록 수정했다. 같은 URL의 404→200 복구와 두 프로덕션 빌드 사이의 Chrome 링크 이동·새로고침을 로컬에서 검증했다. 다음은 C1 접근 로그 최소화다. [C0 결과](../../../phases/ingress-request-efficiency/step0.md) · [C1 범위](../../../phases/ingress-request-efficiency/step1.md)

2026-11-27 DB 권한 B1 완료. Compose의 웹·워커·스케줄러는 runtime, 마이그레이션은 migrator로 연결한다. 기존 볼륨 복제본과 별도 dump 복원 DB에서 발행·철회와 권한 재적용을 검증했고 구 로그인 회수 후에도 이전 앱으로 원본을 조회했다. 다음은 C0 정적 캐시와 응답 헤더다. [B1 결과와 복귀 절차](../../../phases/runtime-db-privileges/step1.md) · [C0 범위](../../../phases/ingress-request-efficiency/step0.md)

2026-11-27 DB 권한 B0 완료. 격리 PG16에서 runtime 계정으로 공개 조회·관리자 명령·워커·freshness를 검증하고 migrator로 초기 설치·업그레이드·projection 재생성을 확인했다. 다음은 B1 서비스별 접속 정보 연결, 기존 데이터 소유권 전환과 Hermes 자식 환경 검증이다. [B0 역할별 SQL과 결과](../../../phases/runtime-db-privileges/step0.md) · [B1 범위](../../../phases/runtime-db-privileges/step1.md)

2026-11-20 배포 보안 A2 완료. 직접 빌드와 Docker runner 모두 제외 대상 파일이 0개였고, 두 서버에서 공개 썸네일·정적 자산·이미지 처리와 손상·누락 시 글 표시를 검증했다. A0~A2를 완료했고 다음 보안 단계는 B0 DB 역할과 권한 검증이다. [A2 결과](../../../phases/release-artifact-security/step2.md) · [B0 범위](../../../phases/runtime-db-privileges/step0.md)

2026-11-20 배포 보안 A1 완료. Next.js 16.4.6의 운영 의존성 감사 결과는 0건이며 Node 24 production 빌드에서 공개·관리자·이미지 응답을 검증했다. 다음 보안 단계는 A2 `bound-standalone-file-tracing`이다. [A1 검증 결과](../../../phases/release-artifact-security/step1.md)

2026-11-20 배포 보안 A0 완료. 운영 env·Compose override·DB 백업을 앱의 Docker 빌드 입력에서 제외하고 두 Dockerfile과 Compose 설정을 검증했다. 배포 보안 트랙의 다음 단계는 A1 `patch-next-runtime`이다. [A0 검증](../../../phases/release-artifact-security/step0.md)

2026-11-19 [RAG 보완 계획](SECURITY_PERFORMANCE_REVIEW_2026-11-19.md#rag-보완-계획)을 등록했다. [근거 기반 글 작성](../../../phases/grounded-article-retrieval/index.json) 4개 step은 모두 pending이다. 작성 개선은 Step 0의 인용 대조부터, 공개 검색은 F4 Step 0의 한국어 질문 평가부터 시작한다. B1·C0의 인수 기준도 보강했다.

2026-11-19 [보안·성능 검토와 실행 순서](SECURITY_PERFORMANCE_REVIEW_2026-11-19.md)에 3개 phase, 8개 pending step을 등록했다. 다음 빌드 전에 A0에서 운영 설정의 Docker 입력 제외를 먼저 검증한다. 성능 트랙의 다음 단계는 기존 F4 Step 0이며, 이번 계획의 구현과 OCI 배포는 대기 중이다.

2026-11-19 F3 Step 5 완료. RSS·사이트맵·LLM 문서는 요청한 형식만 생성하며 철회나 공개 버전 변경을 다음 요청에 반영한다. F 트랙은 9개 완료·13개 대기이며 다음은 F4 Step 0 `search-document-and-index`다. [크롤러 출력 검수](PUBLIC_CRAWLER_OUTPUT_REVIEW.md).

2026-11-19 F3 Step 4 완료. 블로그 상세와 metadata가 본문 모델을 공유하고 이전·다음, 관련 글, 시리즈, Portfolio와 Brain 링크를 현재 공개 선택으로 결정한다. [상세 조회 검수](PUBLIC_BLOG_DETAIL_REVIEW.md)에 검증 결과를 기록했다. **F completed 8·pending 14, 다음은 F3 Step 5 `versioned-crawler-outputs`**다.

2026-11-17 F3 Step 3 `projected-blog-list` 완료. [목록 조회 검수](PUBLIC_BLOG_LIST_REVIEW.md)에 migration 016/schema manifest 2, 같은 snapshot의 목록·태그 개수·시리즈, 원문 없는 warm 조회와 제한된 fallback을 기록했다. `source` 기본값을 유지하고 목록/Home에만 `shadow`·`projected`를 연결했다. **F completed 7·pending 15, 다음은 F3 Step 4 `projected-detail-navigation`**다. R 14 completed와 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-17 F3 Step 2 `transactional-projection-freshness` 완료. [현재성 검수](PUBLIC_READ_FRESHNESS_REVIEW.md)에 migration 015/protocol 1, 모든 원본 writer의 원자적 표식, Blog 공개 snapshot, revision catch-up과 짧은 활성화 CAS·늦은 repair 차단을 기록했다. 공개 projection 전환은 후속 단계다. **F completed 6·pending 16, 다음은 F3 Step 3 `projected-blog-list`**다. R 14 completed와 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-16 F3 Step 1 `projection-storage-and-rebuild` 완료. [저장소·재생성 검수](PUBLIC_READ_STORAGE_REVIEW.md)에 migration 014, 결정적 projector, 소유 확인 로컬 CLI의 batch/checkpoint·검증/활성화·repair/reset과 원본 보존 검증을 기록했다. 현재 writer_protocol=0이며 기존 공개 reader/writer는 연결하지 않았다. **F completed 5·pending 17, 다음은 F3 Step 2 `transactional-projection-freshness`**다. R 14 completed와 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-16 F3 Step 0 `source-and-projection-contract` 완료. [원본·조회용 데이터 계약](PUBLIC_READ_MODEL_CONTRACT.md)에 필드별 소유권, 입력/정책 fingerprint, 현재 공개 snapshot, 변경 표식·generation 검증/활성화, 제한된 fallback, 복구/이전 앱 전환과 후속 검수를 확정했다. 문서 단계이며 runtime/schema/운영 동작은 변경하지 않았다. **F completed 4·pending 18, 다음은 F3 Step 1 `projection-storage-and-rebuild`**다. R 14 completed와 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-16 F2 Step 1 `scoped-markdown-read` 완료. Markdown은 기존 slug loader로 대상 현재 버전만 읽으며 성공·404 응답은 `private, no-store`로 제공한다. 실제 DB의 본문 10/1,000행→1행 RED/GREEN, production/dev의 rewrite·버전 변경·철회·privacy·오류 복구와 F1 HTTP 예산 비교를 검증했다. [검수 기록](BLOG_MARKDOWN_READ_REVIEW.md)에 수치·기존 lint 실패·이전 종료 139의 원인 미확정 한계를 남겼다. **F2 전체 완료, F completed 3·pending 19, 다음은 F3 Step 0 `source-and-projection-contract`**다. R 14 completed와 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-13 F2 Step 0 `lightweight-list-model` 완료. 목록 전용 DTO로 본문/목차 생성을 없애고 metadata/page가 React 요청 cache로 같은 목록 결과를 공유한다. Home 최근 3개와 ID별 관계 인덱스를 연결했다. [검수·성능 비교](BLOG_LIST_EFFICIENCY_REVIEW.md)에 공개 결과 동등성, 로컬 DB·HTTP·브라우저 검수와 F1 비교를 기록했다. **F completed 2·pending 20, 다음은 F2 Step 1 `scoped-markdown-read`**다. R 14 completed와 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-13 F1 Step 0 `reproducible-performance-baseline` 완료. 저장소의 합성 fixture·격리 실행기로 전체 측정을 두 번 수행했다. CPU 160표본·warm HTTP 2,048요청·브라우저 192표본의 조건과 공개 결과가 일치했고 자원을 정리했다. [성능 기준선·예산](PERFORMANCE_BASELINE_REVIEW.md)과 비교용 JSON을 등록했다. 앱 동작·공개 UI·원본 저장 계약은 변경하지 않았다. **F completed 1·pending 21, 다음은 F2 Step 0 `lightweight-list-model`**이다. R 14 completed와 SEO/운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-13 R5 Step 2 `local-knowledge-release-rehearsal` 완료. 현재 production/dev에서 격리 DB 8/8, SEO HTTP 42/42·Brain HTTP 2/2, 브라우저 126표본과 검토 이력 20건·원문 24버전 복원을 검증했다. 제품 코드 변경 없이 [통합 검수 결과](KNOWLEDGE_RELEASE_REVIEW.md)와 현재성·후보·잔여 작업을 인계했다. **R completed 14·pending 0**이다. SEO S3 Step 1/2와 운영 보류는 유지하며, 다음 독립 로컬 작업은 **F1 Step 0 `reproducible-performance-baseline`**다. F 22개는 아직 pending이다. 아래 날짜별 기록은 당시 상태다.

2026-11-12 R5 Step 1 `owner-review-queue` 완료. 기존 관리자 Brain에 이유·상태별 20개 조회와 버전별 확인·재확인 지정, 비공개 메모·최근 확인 이력을 추가했다. 확인 명령은 원문과 공개 사본을 바꾸지 않으며 새 버전은 다시 확인한다. [검수 결과](BRAIN_MANUAL_REVIEW_REVIEW.md)에 단위 300 pass/29 DB skip, 격리 DB 8/8, production/dev HTTP 2/2·브라우저 12표본, 합성 이력 20건·원문 24버전 dump/restore를 기록했다. source lint/typecheck/build는 통과했고 기본 lint의 기존 private 오류 10개·경고 6개와 build 경고 2개는 남아 있다. R2-C01–C05의 유지·추가 확인 사항도 갱신했다. **R completed 13·pending 1, 다음은 R5 Step 2 `local-knowledge-release-rehearsal`**다. F 22개 pending과 운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-12 R5 Step 0 `manual-review-contract` 완료. [수동 재검토 계약](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md#r5-manual-review-contract)과 ADR-044에 DB 현재 revision의 대상·질문/관계/수동 지정·미검토/확인 필요/확인 완료, 날짜 분리, append-only 확인 이력, UUID/감사 원자성·기존 fingerprint 호환과 20개 제한 조회를 확정했다. 문서/JSON과 경로·링크·상태만 검증했으며 앱·UI·migration·DB는 변경하지 않았다. **R completed 12·pending 2, 다음은 R5 Step 1 `owner-review-queue`**다. F 22개 pending, 기존 Brain UI·Home 레이더·운영 보류를 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-11 R4 Step 2 `article-and-section-link-copy` 완료. 글 상단과 기존 H2/H3에 공개 canonical 주소 복사를 추가했다. 검색 query·관리자 주소를 제외하고 기존 한글/중복 heading ID와 # 이동을 보존한다. 복사 성공·실패를 한국어로 알리며 실패 시 일반 링크를 직접 복사할 수 있다. [검수 결과](BLOG_LINK_COPY_REVIEW.md)에 브라우저 RED 12표본→production/dev GREEN 24표본, 가까운 단위 49/49·전체 294 pass/28 DB skip·DB 2/2·source lint/typecheck/build를 기록했다. 기본 lint의 기존 private 오류 10개와 build 경고 2개는 남아 있다. **R4 전체 완료, R completed 11·pending 3, 다음은 R5 Step 0 `manual-review-contract`**다. F 22개 pending·승인된 Brain UI·Home 레이더·운영 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-11 R4 Step 1 `navigable-tag-badges` 완료. 일반 목록·검색 결과·상세의 태그 배지를 기존 필터 URL로 연결했다. 검색 결과는 제출한 검색어를 유지하고 1페이지로 이동하며 상세는 태그 일반 목록으로 이동한다. [검수 결과](BLOG_TAG_NAVIGATION_REVIEW.md)에 실제 브라우저 RED 15표본→production/dev GREEN 30표본, 단위 294 pass/28 DB skip·DB 2/2·source lint/typecheck/build를 기록했다. 기본 lint의 기존 private 오류 10개와 build 경고 2개는 남아 있다. **R completed 10·pending 4, 다음은 R4 Step 2 `article-and-section-link-copy`**다. F 22개 pending·승인된 Brain UI·Home 레이더·운영 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-11 R4 Step 0 `tag-alias-contract-and-projection` 완료. Next.js/nextjs와 PostgreSQL/postgres의 명시 사전을 공개 목록·검색·집계·URL 상태와 새 관리자 초안 저장에 적용했다. 사전 밖 태그와 과거 원문/버전/hash는 보존한다. [검수 결과](BLOG_TAG_ALIAS_REVIEW.md)에 focused RED 5개→GREEN 76/76, 단위 293 pass/28 DB skip·DB 4/4·production/dev HTTP·브라우저 6조합과 source lint/typecheck/build 결과를 기록했다. 기본 lint의 기존 private 오류 10개와 build 경고 2개는 남아 있다. **R completed 9·pending 5, 다음은 R4 Step 1 `navigable-tag-badges`**다. F 22개 pending·승인된 Brain UI·Home 레이더·운영 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-10 R3 Step 1 `curated-reading-paths` 완료. 기존 Portfolio 사례·원고 3편의 시리즈와 Brain 후보 3개를 하나의 읽기 순서로 묶었다. Brain 출처 2곳을 원고에 연결하고 기존 본문·질문·관계 6개·검토일을 보존했다. 등록용 제목/본문 사본은 원본과 분리해 준비했다. [검수 결과](CURATED_READING_PATH_REVIEW.md)에 단위 55/55·공개 조합 64개·격리 DB 4/4·HTML/RSC·1440/390/320px JS ON/OFF 왕복 검증을 기록했다. **R3 전체 완료, R completed 8·pending 6, 다음은 R4 Step 0 `tag-alias-contract-and-projection`**이다. 실제 발행·운영 DB 등록·앱 코드/UI 변경은 없으며 F 22개 pending과 운영 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-10 R3 Step 0 `published-source-connections` 완료. Brain 출처의 Blog 상대 경로와 확정된 공개 origin의 절대 URL을 현재 published-current/privacy 결과로 확인한다. 비공개·철회·누락 대상의 제목/주소는 공개 응답에서 제거하고, Blog 상세에는 현재 공개 Brain으로 가는 ‘연결된 생각’을 제공한다. 조회 실패는 연결 영역에서 안내하며 기존 원문·공개 사본을 바꾸지 않는다. [검수 결과](PUBLISHED_BRAIN_SOURCE_REVIEW.md)에 RED/GREEN, 단위 288 pass/28 DB skip·관련 DB 4/4·production/dev HTML/RSC·1440/390/320px JS ON/OFF 검증과 기존 lint 오류를 기록했다. **R completed 7·pending 7, 다음은 R3 Step 1 `curated-reading-paths`**다. 실제 콘텐츠 발행·배포는 없으며 F 22개 pending과 운영 조건은 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-10 R2 Step 2 `principle-and-revisit-drafts` 완료. 기준 노드 3개와 관련 관계 13개를 점검하고 H-Log 기록 후보 3개·연결 6개를 비공개 검토본으로 준비했다. [검수 결과](BRAIN_PRINCIPLE_DRAFT_REVIEW.md)에 읽기 순서·근거·실제 저장 ID/날짜 인계를 기록했다. 단위 9/9, 후보 파싱/privacy·문체/기존 자료 보존·8개 메모리 공개 부분집합과 문서 검수를 통과했다. **R2 전체 완료, R completed 6·pending 8, 다음은 R3 Step 0 `published-source-connections`**다. 실제 DB 등록·발행·UI 변경은 없다. F 22개 pending과 기존 운영 조건은 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-09 R2 Step 1 `evidence-case-manuscript` 완료. 기존 Home/Suspense 원고에 재현 명령·검증 시점·캐시와 후속 성능 계획의 범위를 보완했다. [검수 결과](EVIDENCE_CASE_MANUSCRIPT_REVIEW.md)에 주장 16개·출처 25개, 공개 읽기/개인정보 47/47, 원고·editorial·privacy·문체/원본 보존과 메모리 공개 경계를 기록했다. **R completed 5·pending 9, 다음은 R2 Step 2 `principle-and-revisit-drafts`**다. 원고는 비공개 후보이며 실제 발행·앱 코드 변경·DB/브라우저 재실행은 없다. F 22개 pending, SEO/A/모니터링과 운영 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-09 R2 Step 0 `current-claims-inventory` 완료. 대표 주장 5건의 Portfolio·Resume·Blog 후보·Brain 연결과 현재성·근거·추가 확인을 [대장](CURRENT_CLAIMS_INVENTORY.md)에 정리했다. 다음 원고는 기존 S2 Home/Suspense 검토본을 재사용하며 원본/hash·근거 11개 파일을 보존했다. **R completed 4·pending 10, 다음은 R2 Step 1 `evidence-case-manuscript`**다. 성능 트랙 F1–F7은 22개 pending이며 F1 Step 0부터 시작한다. 문서/JSON·링크·경로·상태·diff 검수를 통과했다. 실제 원고 발행·앱 코드 변경·운영 작업은 없다. 아래 날짜별 기록은 당시 상태다.

2026-11-06 성능 F1–F7 계획을 등록했다. 7개 phase / 22개 step은 모두 pending이며 전체는 60개 phase / 209개 step이다. 목록/상세 가공 절감, 원본에서 재생성하는 PostgreSQL 조회용 모델, 검색·Brain·관리자/이미지·성능 관측을 단계별로 다룬다. 성능 트랙은 F1 Step 0 `reproducible-performance-baseline`, 기존 콘텐츠 트랙은 R2 Step 0 `current-claims-inventory`부터 이어간다. 일반 다음 단계 요청의 기본 순서는 R이며 성능 작업 지정 시 F 순서를 따른다. [성능 및 재생성 계획](PERFORMANCE_REBUILD_PLAN.md)에 범위·의존성·검증을 정리했다. 아래 날짜별 기록은 당시 상태다.

2026-11-06 R1 Step 2 `owner-provenance-editor` 완료: `/admin/brain`에서 출처·작성자 질문을 추가·수정·삭제하고 공개 사본과 같은 내용으로 미리 볼 수 있다. 오류 뒤 입력 보존·응답 유실 재확인·이전 기록 편집·공개/철회를 production/dev 1440/390/320px와 JS ON/OFF로 검수했다. **R1 3개 step 완료**, R 트랙은 completed 3·pending 11이다. **다음은 R2 Step 0 `current-claims-inventory`**다. 단위 283 pass/27 DB skip, 관련 DB 3/3·HTTP 1/1, source lint/typecheck/build 통과. 전체 lint의 기존 private helper 오류 10건은 남아 있다. 공개 Brain UI·Home 레이더, AI 질문·답변 제외, 운영 보류와 SEO/A/모니터링 상태는 유지한다. 상세: [기록·탐색 개선 계획](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md). 아래 날짜별 기록은 당시 상태다.

2026-11-06 R1 Step 1 `private-provenance-snapshots` 완료: 관리자 저장 API가 공개용 출처·작성자 질문을 비공개 버전에 보존하고, 현재 저장본의 명시 공개 때만 사본에 반영한다. 입력 상한/URL·개인정보 검사, 이전 기록/명령 호환, 미공개 수정 분리·재공개·철회를 검증했다. **다음 로컬 작업은 R1 Step 2 `owner-provenance-editor`**로 관리자 입력·미리보기를 연결한다. R 트랙은 completed 2·pending 12다. AI 질문·답변은 도입하지 않으며 승인된 Brain UI·Home 레이더를 유지한다. 단위 283 pass/27 DB skip, 관련 DB integration 3/3, production HTTP 1/1과 source lint/typecheck/build 통과. 전체 lint의 기존 private helper 오류 10건은 남아 있다. 운영 보류와 SEO/A/모니터링 상태는 그대로다. 상세: [기록·탐색 개선 계획](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md). 아래 날짜별 기록은 당시 상태다.

2026-11-06 R1 Step 0 `provenance-contract` 완료: 공개용 출처·작성자가 남겨 둔 질문의 필드, 상한, URL, 이전 기록 호환과 공개 사본 계약을 확정했다. 현재 저장/API/UI 구현은 그대로이며 **다음 로컬 작업은 R1 Step 1 `private-provenance-snapshots`**다. R 트랙은 5개 phase / 14개 step 중 completed 1·pending 13이다. 사용자 결정에 따라 Second Brain AI 질문·답변은 관리자 시험 운영까지 도입하지 않는다. 작성자가 직접 남기는 질문은 기록으로 유지한다. 승인된 Brain UI·Home 레이더, SEO 9/1/1, 관리자 16/0/1, 모니터링 7/0/1과 운영 보류는 유지한다. 상세 계약: [기록·탐색 개선 계획](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md). 아래 날짜별 기록은 당시 상태다.

2026-11-05 SEO S3 Step 0 완료: 같은 production 이미지의 격리 합성 DB·공개/관리자 ingress에서 SEO HTTP 21/21, 관리자·Brain·PDF HTTP 7/7, 관련 DB integration 4/4를 통과했다. S1의 HTTP 70응답·144화면과 사이트맵 52 URL × 2회, 기본 읽기·검색·철회·오류·이미지 실패를 확인했다. Brain 검색/필터/드래그 trace와 모바일 성능 3회도 기록했다. 앱 코드·승인된 Brain UI·Home 레이더는 변경하지 않았다. 단위 277 pass/26 DB skip, source lint/typecheck/production build 통과, 운영 의존성 취약점 0건이다. 기본 lint의 기존 private helper 오류와 Home no-JS 최근 글 직접 링크·no-JS DB 장애의 빈 500 화면은 남은 한계로 구분했다. SEO completed 9·pending 1·blocked 1이며 **다음 로컬 작업은 R1 Step 0 `provenance-contract`**다. S3 Step 1과 OCI·실제 발행·timer 보류는 유지한다. 상세: [로컬 SEO 릴리스 검수](SEO_RELEASE_REVIEW.md). 아래 날짜별 기록은 당시 상태다.

2026-11-05 사용자 요청으로 [기록·탐색 개선 계획](KNOWLEDGE_CONTENT_IMPROVEMENT_PLAN.md)을 **R1–R5, 5개 phase / 14개 pending step**으로 추가했다. Brain 출처·질문 작성 → 실제 사례/회고 → 공개 연결 → 태그/공유 → admin 재검토 순서다. 승인된 Brain UI와 Home 레이더를 유지하며 이번에는 계획만 등록했다. **다음 전체 작업은 기존 SEO S3 Step 0**, 이후 새 트랙은 **R1 Step 0 `provenance-contract`**부터 시작한다. 기존 운영 보류와 SEO/A/모니터링 상태는 그대로다. 아래 날짜별 기록은 당시 상태다.

2026-11-05 SEO S2 Step 5 완료: 기존 공개 graph로 서버 기본 목록과 독립 상세 링크를 제공한다. JS 목록의 일반 클릭은 기존 기록 선택을 유지하며 새 탭으로 상세를 열 수 있다. 승인된 그래프 UI와 Home 레이더는 유지했다. Production RED 6표본 실패 후 DB/파일 카탈로그·개발 서버의 1440/390/320px JS ON/OFF 검수 18표본, 검색·Enter·뒤로가기·새 탭·배치 전환 9표본을 통과했다. HTML/RSC/sitemap에서 비공개 원문·미선택 수정·철회 기록 제외와 404/no-store를 확인했다. 단위 277 pass/26 DB skip, source lint/typecheck/production build 통과. 기본 lint의 기존 private helper 오류는 별도 기록했다. SEO completed 8·pending 2·blocked 1, **다음은 S3 Step 0: local-seo-release-rehearsal**이다. OCI·실제 발행·timer 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-05 SEO S2 Step 4 완료: 최근 글 조회 원고 1편의 Next.js/Suspense 제목·도입·no-JS 한계와 프로젝트/목록 링크 후보를 준비했다. 원고·diff는 비공개로 보관하고 실제 발행이나 앱 변경은 하지 않았다. 기존 프로젝트·시리즈 연결을 재사용해 현재 제목과 철회 후 제외를 확인했다. Unit 66/66, production HTTP 21/21과 추가 24응답, JS ON/OFF 24화면·6탐색, 원문/hash 보존을 통과했다. SEO-07은 Home 직접 링크의 알려진 제한으로 유지하고 Blog 대체 경로를 확인했다. SEO completed 7·pending 3·blocked 1, **다음은 S2 Step 5: server-rendered-brain-discovery**다. OCI·공개 발행·timer 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-05 SEO S2 Step 3 완료: 같은 production 빌드의 Home·Blog 목록·긴 글·Brain을 모바일/데스크톱 각 3회, 총 24회 측정했다. 모바일 LCP 중앙값은 730–909ms, 전체 CLS 0이며 Brain LCP의 798–2,409ms 편차도 보존했다. 이번 표본에서 단독 수정할 병목을 특정하지 못해 앱 코드는 변경하지 않았다. 이미지/폰트 전송 0B와 그래프 상호작용·field 지표 미측정의 한계를 기록했다. HTTP 21/21과 문서·phase 검증을 통과했고 전용 측정 자원을 정리했다. SEO completed 6·pending 4·blocked 1, **다음은 S2 Step 4: evidence-based-content-and-links**다. OCI·실제 공개 발행·timer 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-05 SEO S2 Step 2 완료: Resume·Portfolio·Blog·Brain이 홈의 공유 정보를 상속하던 문제를 수정했다. 공통 함수가 페이지 제목/설명·OG URL·Twitter 카드를 설정하며 기존 canonical/noindex·대표 이미지·JSON-LD는 유지한다. 실제 HTTP RED→GREEN, production/dev 각 21/21과 JS ON/OFF 120화면에서 특수문자·작성자·공개/수정일·공개 origin을 확인했다. 단위 277 pass/26 DB skip, source lint/typecheck/build 통과. 기본 lint의 기존 private 오류 10건은 남아 있다. SEO completed 5·pending 5·blocked 1, **다음은 S2 Step 3: measured-page-performance**다. OCI·실제 공개 발행·timer 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-04 SEO S2 Step 1 완료: Step 0에서 복구한 일반 Blog의 no-JS 발견 경로를 검수했다. production HTTP 6/6, 공개 읽기·검색·crawler/SEO 테스트 61/61, 1440/390/320px의 JS ON/OFF 42표본과 탐색·검색 재시도를 확인했다. 정상 목록→상세→페이지 이동, 빈 목록/태그, JS 장애 안내·복구는 정상이다. no-JS DB 장애는 500이지만 화면이 비는 한계를 S3 Step 0에 남겼다. 앱 코드는 추가 변경하지 않았다. SEO completed 4·pending 6·blocked 1, **다음은 S2 Step 2: metadata-and-structured-data**다. OCI·공개 발행·timer 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-04 SEO S2 Step 0 완료: 일반 Blog 목록의 표시 페이지에 맞춘 canonical과 검색/태그 noindex 정책을 구현했다. 선행 로딩 경계를 제거해 DB 읽기 오류는 500, 정상 빈 목록은 200으로 구분한다. 일반 no-JS 목록 읽기도 함께 복구됐다. 실제 HTTP RED→GREEN, production/dev 각 6/6과 36화면·검색/태그/뒤로가기, 단위 277 pass/26 DB skip, source lint/typecheck/build·production audit 0을 확인했다. 기본 lint의 기존 private 오류 10건은 별도 기록했다. SEO completed 3·pending 7·blocked 1, **다음은 S2 Step 1: server-rendered-blog-discovery**다. OCI·공개 발행·timer 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-03 SEO S1 Step 1 완료: 현재 production 이미지와 합성 DB에서 HTTP 70응답, JS/no-JS 144화면, 사이트맵 52주소의 반복 검수를 마쳤다. Blog page 2 canonical·no-JS Blog/Brain 발견·공유 metadata 상속·DB 오류 시 Blog 200 등을 확인하고 후속 단계에 연결했다. Brain 발견 문제는 UI를 보존하는 독립 S2 Step 5로 추가했다. SEO 3개 phase / 11개 step 중 completed 2·pending 8·blocked 1이며 **다음 로컬 작업은 seo-public-surface-optimization / S2 Step 0: crawl-and-index-policy**다. 감사 완료이며 앱 수정·운영 적용은 아직이다. 관리자/모니터링·OCI 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-03 SEO S1 Step 0 완료: claude-seo 2.5.0 고정 commit의 지침 7개를 `.agents/skills/hlog-seo`로 선별 이식하고 MIT·출처·원본 hash를 보존했다. Codex의 실제 repo skill 검색(루트/앱), frontmatter/링크·입력별 수동 검수와 기존 SEO 7개 테스트를 통과했다. 전체 HTTP/렌더링 감사·앱 최적화는 아직 진행하지 않았다. SEO completed 1·pending 8·blocked 1, **다음 로컬 작업은 seo-codex-foundation / S1 Step 1: public-audit-baseline**이다. 관리자 로컬 완료와 OCI 운영 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-11-02 A3 Step 3 완료: 현재 Linux 앱 이미지와 합성 자료로 공개/관리 Nginx·직접 upstream, 모든 관리자 경로의 인증/Origin/HTML/RSC·비공개 캐시, Brain·PDF·초안·선택 버전 발행/철회를 검수했다. 정책 OFF·단건 재시도·별도 worker 프로세스, 감사 실패 rollback, 실제 DB 재시작, 키 회전·관리자 OFF, 전체 DB dump/restore와 이전 이미지 호환성도 확인했다. 검수 중 비용 상한의 밀리초 정밀도 손실을 재현해 DB transaction 시각으로 비교하도록 수정했고, Nginx 보안 헤더 중복을 제거했다. 단위 277 pass/26 DB skip, 전체 격리 DB·HTTP·최대 PDF 리허설, 추적 코드 lint/typecheck/빌드·1440/390/320px·키보드/no-JS 검수를 통과했다. 기본 lint의 기존 private CJS 오류 10건은 별도 기록했다. 관리자 completed 16·pending 0·blocked 1이며 로컬 단계는 모두 완료다. 다음은 승인 후 **operations-observability Step 7 → A3 Step 4**다. OCI·DNS/TLS·실제 provider·공개 발행·timer·외부 알림은 실행하지 않았다. 아래 날짜별 기록은 당시 상태다.

2026-11-02 A3 Step 2 완료: `/admin/monitoring`에 기존 Prometheus의 서비스·수집 상태, 예정 스케줄, 최근 시도/검증 성공, UTC 비용을 연결했다. 누락·오류·오래된 값·스케줄 비활성·성공 이력 없음을 구분하고 Grafana는 별도 로컬 터널 로그인으로 안내한다. 고정 조회와 3초/128 KiB 제한, 소유자 인증·HTML/RSC no-store를 적용했다. Focused 7/7, 실제 PromQL 1/1, 수집기/DB 장애·화면 대조 1/1, dev/운영 모드 HTTPS 접근 각 1/1, 단위 277 pass/26 DB skip, typecheck/build와 1440/390/320px·키보드·no-JS 검수를 통과했다. 추적 코드 lint는 통과했으며 기본 lint의 기존 private CJS 오류 10건은 별도 기록했다. 관리자 completed 15·pending 1·blocked 1, 모니터링 7·0·1이며 **다음은 A3 Step 3: local-admin-release-rehearsal**이다. 운영 적용·실제 provider·공개 발행·timer·외부 알림은 실행하지 않았다. 아래 날짜별 기록은 당시 상태다.

2026-11-02 모니터링 Step 6 완료: 10월 30일 10:42:17부터 31일 10:43:17 KST까지 원본 1,442개 표본으로 24시간 1분 연속 관측을 확인했다. 수집 공백·OOM·재시작·예기치 않은 알림은 없었다. 메모리 표본 최대 249.45 MiB, CPU 0.0646 core, 로그/state 여유를 포함한 디스크 247.46 MiB로 예산 안이다. 장애 알림 17건·새 volume 복구·동시 최대 PDF 부하 근거를 대조하고 검수 자료를 보관한 뒤 전용 실험 자원을 정리했다. 판정 테스트 6/6·문서/JSON/링크 검사를 통과했다. 모니터링은 completed 7·pending 0·blocked 1이며 **다음은 admin-operations-control / A3 Step 2: monitoring-overview**다. 관리자 14·2·1과 운영 적용 보류는 유지한다. 아래 날짜별 기록은 당시 상태다.

2026-10-30 Step 6 검수 보완: OOM·컨테이너 교체 여부가 누락되거나 올바른 boolean이 아니어도 통과하던 판정 오류를 RED/GREEN으로 수정했다. status에 최소 관측 시간과 실제 남은 시간을 추가했고 실패/중단 시에는 남은 시간을 null로 표시한다. 2026-10-30T03:47:17.000Z 기준 126개 표본·124분을 재검수했으며 실패 0건, 메모리 표본 최대 228.43 MiB다. 기존 24시간 관측은 재시작하지 않았다. 종료 예정은 2026-10-31 10:43 KST이며 Step 6 pending·다음 작업은 관측 결과 최종 검수다. Focused 6/6·변경 파일 lint·typecheck를 통과했다. A3 Step 2의 선행 조건과 운영 보류는 유지한다.

2026-10-30 모니터링 Step 6 진행: 실제 probe/collector 스택의 장애·복구 알림 10건과 Grafana 재생성, 위험 지표 fixture 7건을 검증했다. 정상 중지한 Prometheus/Grafana archive를 새 volume에 복원해 과거 sample과 43개 rule을 확인했고, 최대 20 × 5 MiB PDF의 업로드·다운로드·dump/restore를 모니터링과 함께 검증했다. 24시간 연속 관측은 2026-10-30T01:42:17.001Z에 시작했으며 아직 완료가 아니다. 기본 관측 종료 예정은 2026-10-31 10:43 KST다. 단위 270 pass/26 DB skip, Linux state·실제 backup/restore·PromQL 4/4·soak 판정 4/4·추적 코드 lint/typecheck·Docker build 통과. 모니터링 completed 6·pending 1·blocked 1을 유지하며 다음은 **Step 6 관측 결과 검수**다. OCI·실제 provider·발행·timer·외부 전송은 실행하지 않았다.

2026-10-29 모니터링 Step 5 완료: 선택형 Grafana 대시보드 4개 영역과 43개 규칙, 기본 전체 음소거·비공개 수신처 예제·안전한 알림 payload를 추가했다. 실제 PromQL 3/3, Grafana mock smoke와 기본 stack 회귀 검증, 1440/390px 정상·미수집·오류·키보드 검수 및 형식/lint 검사를 통과했다. 데이터 소실 중 장애 상태 유지와 정상 증거 이후 복구, KST 자정·정비 경계를 확인했다. 모니터링 completed 6·pending 1·blocked 1이며 다음은 **operations-observability Step 6: isolated-failure-rehearsal**이다. 24시간 soak·자원 peak와 최대 PDF 부하는 Step 6에 남겼다. 관리자 14·2·1과 OCI·실제 provider·발행·timer·외부 알림 보류는 유지한다.

2026-10-29 모니터링 Step 4 완료: custom dump 생성·형식 검사와 격리 복구 검증의 성공을 분리했다. 새 tmpfs DB에서 migration/vector·본문/PDF hash·공개/비공개 HTTP·PDF 새 epoch와 감사 reset을 확인한 뒤에만 복구 성공을 기록한다. 실패 때 이전 성공 시각을 보존하고 disabled/누락/손상/오래된 신호를 구분한다. 단위 270 pass/26 DB skip, 전체 격리 DB integration, Linux state 9개·파일 8개, 실제 backup/restore와 Prometheus smoke, lint/typecheck/build 통과. 모니터링 completed 5·pending 2·blocked 1이며 다음은 **operations-observability Step 5: dashboards-and-alert-routing**다. 관리자 14·2·1과 OCI·실제 provider·발행·timer 보류는 유지한다.

2026-10-28 모니터링 Step 3 완료: migration 012의 최초 대기 시각·비용 근거, 현재 버전의 읽기 전용 집계, DB 밖 atomic 실행 기록과 선택형 systemd hook을 구현했다. 이번 실행의 공개 버전·필수 6종·본문 hash를 확인한 경우만 성공으로 기록한다. 가짜 provider부터 실제 worker·host helper·Prometheus까지 연결하고 중복/재생성/손상/DB 중단을 검증했다. 단위 268 pass/26 DB skip, 전체 DB integration, Linux state 8개·파일 6개, lint/typecheck/build 통과. 모니터링 completed 4·pending 3·blocked 1이며 다음은 **operations-observability Step 4: backup-and-restore-signals**다. 관리자 14·2·1과 OCI·실제 provider·발행·timer 보류는 유지한다.

2026-10-28 모니터링 Step 1 완료: 선택형 Compose에 고정 Prometheus 3.13.5/Grafana 12.4.13, self-scrape·datasource·별도 volume·자원 제한을 추가했다. Docker 29의 internal-only 포트 미생성 문제는 localhost 전용 Nginx 진입점으로 해결하고 Grafana/Prometheus의 egress 차단을 유지했다. 기본 서비스/profile 보존, promtool·실제 인증/수집/ingress·재생성 후 과거 지표/Grafana 저장 자료 보존을 격리 smoke 1/1로 확인했다. 설정·문서 범위이며 앱/DB/worker/UI는 변경하지 않았다. 모니터링은 completed 2·pending 5·blocked 1, 관리자 상태는 14·2·1 그대로다. **다음은 operations-observability Step 2: host-database-http-probes**다. 운영 적용·외부 알림·실제 provider·발행·timer는 실행하지 않았다.

이하 날짜별 기록의 다음 단계는 당시 상태다.

이 문서는 H-Log를 Harness step으로 구현하거나 자동 블로그 플랫폼으로 전환할 때의 기준 계획이다. 실제 phase 파일은 `apps/h-log/phases/` 아래에 생성한다.

2026-10-28 A3 Step 1 완료: `/admin/jobs`에 실패 작업 한 건의 명시적 재시도와 기존 정책의 중지·재개를 연결했다. 명령 UUID·버전/hash·post revision·lease·3회 상한과 감사 transaction을 확인하고, 같은 작업/idempotency key를 보존한다. migration 011은 기존 내부 ID와 분리된 관리자 명령 UUID만 추가한다. 단위 257 pass/25 DB skip, 격리 integration 27/27, dev 재시도 HTTP 1/1, production HTTP 6/6, lint/typecheck/build 및 1440/390/320px 검수를 통과했다. 관리자 completed 14·pending 2·blocked 1이며 다음은 **operations-observability Step 1: private-metrics-stack**이다. 모니터링 Steps 1–6 후 A3 Step 2를 진행한다. 운영 migration·provider·공개 발행·timer·배포는 실행하지 않았다.

실행 정책은 [자동화 정책 계약](AUTOMATION_POLICY.md)을 따른다. 아래 기록은 당시 상태다.

## Dogfood 구조 분석 결과

`D:\dogfood\backend`의 Codex 구조는 아래 흐름을 강제한다.

```text
AGENTS.md
  -> .codex/docs/PRD.md
  -> .codex/docs/ADR.md
  -> .codex/docs/ARCHITECTURE.md
  -> .codex/docs/BACKEND_WORKFLOW.md
  -> .codex/docs/AGENT_LOOP.md
  -> .codex/docs/IMPLEMENTATION_PLAN.md
  -> .codex/skills/harness/SKILL.md
  -> .codex/skills/tdd/SKILL.md
  -> phases/{task}/stepN.md
```

H-Log에는 같은 패턴을 아래처럼 적용한다.

```text
apps/h-log/AGENTS.md
  -> apps/h-log/.codex/docs/harness/PRD.md
  -> apps/h-log/.codex/docs/harness/ADR.md
  -> apps/h-log/.codex/docs/harness/ARCHITECTURE.md
  -> apps/h-log/.codex/docs/harness/WORKFLOW.md
  -> apps/h-log/.codex/docs/harness/AGENT_LOOP.md
  -> apps/h-log/.codex/docs/harness/IMPLEMENTATION_PLAN.md
  -> .codex/skills/harness/SKILL.md
  -> .codex/skills/tdd/SKILL.md
  -> apps/h-log/phases/{task}/stepN.md
```

## 현재 격차

| 항목 | 상태 | 조치 |
| --- | --- | --- |
| h-log PRD/ADR/ARCHITECTURE가 placeholder | 보완 완료 | 실제 MVP와 자동 블로그 전환 기준 작성 |
| AGENT_LOOP/WORKFLOW/IMPLEMENTATION_PLAN 없음 | 보완 완료 | dogfood 구조를 h-log에 맞게 추가 |
| root skill에 harness/tdd/grill-me/sync-repos 없음 | 보완 완료 | `.codex/skills/`에 repo-local skill 추가 |
| phase index 없음 | 보완 완료 | `apps/h-log/phases/index.json` 생성 |
| 자동 블로그 계획과 MVP 방향 충돌 가능 | 정리 완료 | file-based track은 active phase index에서 제거하고, DB-first track을 다음 실행 대상으로 기록 |
| contract 완료와 runtime 완료 혼동 | 보완 완료 | local PostgreSQL migration/repository/public read path/manual worker/fake-provider dry-run을 local runtime 완료로 기록하고 provider/scheduler activation은 별도로 유지 |
| 성과 학습이 운영 안정화보다 먼저 배치됨 | 경계 분리 | 미연결 persona/performance/failure-pattern contract는 pruning하고, 실제 수집/learning은 HTTPS origin과 privacy/consent 설정 뒤 설계 |
| visitor chatbot 오해 가능 | 통제 필요 | 모든 문서에서 chatbot 제외 명시 |
| 자동 글의 허위 경험 표현 위험 | 통제 필요 | evidence 기반 article mode와 claim gate를 강제 |

## 현재 phase 실행 순서

2026-10-27 A2 Step 2 완료: `/admin/automation`의 초안 요청·최근 이력·검토 링크와 migration 009의 지속 요청/입력 snapshot을 연결했다. 명령 UUID·입력 hash 중복 수렴과 감사 transaction, 기존 one-shot의 `--draft-once`, `drafted` 전용 저장을 구현했다. freshness/context/claim/privacy/한국어 규칙/usage를 재사용하며 발행 작업은 만들지 않는다. 불명확한 외부 결과는 새 생성도 보류하고, 보관된 결과의 저장 실패는 provider 재호출 없이 복구한다. Unit 250 pass/19 DB skip, 격리 integration 21/21, dev/prod draft HTTP 각 1/1, production admin HTTP 4/4, lint/typecheck/build와 1440/390/320px 검수를 통과했다. 관리자 completed 11·pending 5·blocked 1이며 다음은 **A2 Step 3: automation-policy-controls**다. 실제 provider·운영 migration·배포·공개 발행·timer는 실행하지 않았다. 아래 다음 단계 표기는 당시 이력이다.

2026-10-27 A2 Step 1 완료: 기존 글의 불변 수정본 저장, 선택 버전/hash 검토 후 발행 요청, 철회와 원자적 감사 receipt를 연결했다. 저장은 공개 current를 유지하고 발행은 기존 required 6종 워커를 거친다. 중복·동시 수정·감사 실패 rollback·철회 후 늦은 작업의 재노출 방지를 검증했다. Unit 248 pass/18 DB skip, 격리 integration 20/20, 로컬 editorial HTTP, lint/typecheck/build와 1440/390/320px 저장·발행·철회·오류 복구를 확인했다. 관리자 completed 10·pending 6·blocked 1이며 다음은 A2 Step 2 draft-generation-requests다. 운영 발행·배포·provider·timer는 실행하지 않았다. 아래 다음 단계 표기는 당시 이력이다.

2026-10-27 **A2 Step 0 completed**: 인증된 `/admin/posts`의 제한된 상태 목록·선택 버전·출처/검증 기록과 안전한 비공개 미리보기를 구현했다. 공개 renderer를 공유하고 원문/hash/current·published-only 조회를 보존했다. Unit 247 pass/17 DB skip, integration 19/19, dev/prod HTTP 각각 1/1, 공통 admin HTTP 4/4, lint/typecheck/build와 1440/390/320px·오류 복구 검증을 통과했다. 관리자 트랙은 completed 9·pending 7·blocked 1이다. **일반 다음은 admin-blog-publishing Step 1: versioned-editorial-actions**다. 모니터링 구현/운영 보류는 유지한다. 아래 다음 단계 표기는 당시 이력이다.

2026-10-26 **operations-observability Step 0 completed**: 실제 schema/caller를 대조해 required 6종 성공·atomic 실행 결과·누락/오류/disabled·비용 unknown·최초 enqueue 시각·최소 권한과 모니터링 메모리 1 GiB/디스크 3 GiB 계약을 확정했다. [단일 계획](OBSERVABILITY_PLAN.md)과 후속 파일/검증 인계를 갱신했다. 문서/JSON·링크·읽을 파일·registry 보존 검사와 git diff --check를 통과했다. 수집기 설치/OCI 적용은 하지 않았다. 모니터링은 completed 1·pending 6·blocked 1, 관리자 트랙은 completed 8·pending 8·blocked 1이다. **일반 다음은 admin-blog-publishing Step 0: private-post-review**이며 모니터링 트랙의 다음은 Step 1: private-metrics-stack이다. 아래 다음 단계 표기는 당시 이력이다.

2026-10-26 **A4 Step 3 completed**: 이력서 PDF phase의 모든 로컬 step을 완료했다. 32 MiB tmpfs 강제·감사 기반 복구 초기화·최대 100 MiB 원본의 dump/restore와 공개 철회·장애/rollback을 검증하고 production 의존성 감사를 0건으로 해소했다. Unit 245 pass/16 DB skip, integration 18/18, native 7/7, HTTP 6/6, 기본 gate와 모바일/데스크톱 검수를 통과했다. 관리자 트랙은 completed 8·pending 8·blocked 1이며 **다음은 `operations-observability / Step 0: monitoring-contract-and-budget`**다. [실측과 한계](../../../phases/admin-resume-pdf/step3.md)를 다음 단계의 예산 입력으로 사용한다. 실제 PDF 공개·운영 적용은 별도다. 아래는 당시 완료 이력이다.

2026-10-26 **A4 Step 2 completed**: 검토한 PDF 공개·교체·해제, 현재 정책 재검사, epoch/revision·원자적 감사, 공개본 전용 GET/HEAD 다운로드와 Resume 링크를 구현했다. 단위 244 pass/16 DB skip, 격리 integration 18/18, PDF HTTP 2/2·admin HTTP 4/4, lint/typecheck/build·1440/390/320px와 캐시/DB 장애 검증을 통과했다. 관리자 트랙은 completed 7개·pending 9개·blocked 1개이며 **다음은 `admin-resume-pdf / Step 3: resume-privacy-and-recovery-rehearsal`**이다. 실제 PDF 공개·운영 적용은 수행하지 않았다. [Step 2 완료 기록](../../../phases/admin-resume-pdf/step2.md)을 따르며 아래 완료 기록은 당시 이력이다.

2026-10-26 **SEO 계획 등록**: [claude-seo의 Codex 도입·SEO 개선](SEO_OPTIMIZATION_PLAN.md)을 S1 도입/기준선 2개·S2 공개 표면 개선 5개·S3 회귀/운영 측정 3개, 총 10개 step(pending 9·blocked 1)으로 추가했다. upstream 2.5.0/고정 commit과 live SEO 코드를 비교했고 기존 SEO/crawler/origin 7/7 기준선을 통과했다. 설치·전체 감사·최적화·GSC 제출은 미실행이다. **일반 다음 작업은 operations-observability Step 0이며, SEO를 지정하면 `seo-codex-foundation / Step 0`부터 진행**한다. 이 트랙은 기존 관리자/모니터링/운영 순서를 바꾸지 않는다.

2026-10-26 **A4 Step 1 completed**: 관리자 PDF 비공개 업로드·전체 PNG 검사/미리보기·불변 버전·메모·중복 receipt와 migration 007을 구현했다. 단위 237 pass/15 DB skip, 격리 integration 17/17, native processor 4/4, 두 ingress HTTP 5/5, lint/typecheck/build·1440/390/320px 검수를 통과했다. 관리자 트랙은 completed 6개·pending 10개·blocked 1개이며 **다음은 `admin-resume-pdf / Step 2: published-resume-download`**다. 기존 Next.js critical audit는 배포 전 별도 패치 gate로 기록했다. 공개 기능·실제 PDF·운영 적용은 포함하지 않았다. 상세는 [Step 1 완료 기록](../../../phases/admin-resume-pdf/step1.md)을 따른다. 아래는 당시 이력이다.

2026-10-26 **A4 Step 0 계약 완료**: [PDF 저장·공개 계약](RESUME_PDF_CONTRACT.md)에 bytea/불변 버전·공개 state·감사 receipt, 5 MiB·10페이지·20버전/100 MiB, qpdf+Poppler의 제한된 검사/PNG 미리보기, GET/HEAD·ETag·Range·no-store와 복구 epoch를 확정했다. Live 파일/schema/ingress 대조와 문서 검증 결과이며 PDF 도구·schema·API는 아직 미구현이다. 관리자 트랙은 completed 5개·pending 11개·blocked 1개, **다음은 `admin-resume-pdf / Step 1: private-upload-preview-and-versions`**다. 실제 파일·운영 상태는 변경하지 않았다. 아래는 당시 이력이다.

2026-10-26 **A1 Step 3 completed, A1 phase 완료**: 기존 Brain 관리자에 UUID/명령 revision·중복 receipt·원자적 감사와 응답 유실 재확인·최근 변경 이력을 적용했다. 기존 원문·공개 snapshot·정적 카탈로그/Memory UI를 보존했다. Unit 234 pass/14 DB skip, 격리 integration 16/16, Brain HTTP 1/1·admin HTTP 4/4, lint/typecheck/build와 1440/390/320px·충돌·오류·기능 OFF 검수를 통과했다. 관리자 트랙은 completed 4개·pending 12개·blocked 1개이며 **다음은 `admin-resume-pdf / Step 0: resume-file-and-visibility-contract`**다. 운영 migration·공개·OCI·timer는 수행하지 않았다. 아래는 당시 이력이다.

2026-10-23 **A1 Step 2 completed**: Queue 실험을 인증된 `/admin/lab/queue`로 이동하고 기존 공개 URL을 redirect 없이 404로 종료했다. Portfolio 진입 영역·sitemap 항목·공개 canonical을 제거하고 가상 계산/재생과 실제 설계 설명을 보존했다. HTTP RED → GREEN 4/4, Queue/SEO 5/5, unit 232 pass/14 DB skip, lint/typecheck/build, 1440/390/320px·설정 9조합·키보드·no-JS·공개 링크 경계를 검증했다. 관리자 트랙은 completed 3개·pending 13개·blocked 1개이며 **다음은 `admin-console-foundation / Step 3: second-brain-admin-integration`**이다. 실제 작업 실행과 운영 상태는 변경하지 않았다. 아래는 당시 이력이다.

2026-10-23 **A1 Step 1 completed**: `/admin` 공통 인증·전용 개요/탐색, Brain flag 분리와 기존 작성 화면의 인증 이전을 완료했다. Focused 11/11, unit 232 pass/14 DB skip, lint/typecheck/build, 격리 Brain integration/HTTP·admin HTTP 각 1/1과 1440/390/320px·키보드·no-JS·DB 오류·재시작 검증을 통과했다. 관리자 트랙은 completed 2개·pending 14개·blocked 1개이며 **다음은 `admin-console-foundation / Step 2: private-queue-lab`**다. `/lab/queue`와 PDF/정책·운영 상태는 아직 그대로다. 아래는 당시 이력이다.

2026-10-23 **A1 Step 0 completed**: [관리자 접근·명령 계약](ADMIN_ACCESS_CONTRACT.md)을 확정했다. 공통 Basic 설정·Brain flag 분리·명시적 환경값 이전/키 복구, Host/Origin·직접 API/RSC 행렬, 명령별 revision/중복/감사와 중지 기준을 실제 caller에 대응했다. 기존 인증/HTTP 6/6과 문서 검증을 통과했다. 관리자 트랙은 completed 1개·pending 15개·blocked 1개이며 **다음은 `admin-console-foundation / Step 1: shared-owner-auth-and-shell`**이다. 코드/DB/운영 상태는 그대로다. 아래는 당시 이력이다.

2026-10-22 관리자 통합 요청: [통합 관리자 계획](ADMIN_CONSOLE_PLAN.md)의 **4개 phase / 17개 step**을 추가했다. 계획 등록 상태는 pending 16개·운영 rollout blocked 1개이며 기본 다음 작업은 **`admin-console-foundation / Step 0: admin-access-and-command-contract`**다. A1 인증/실험실/Brain → A4 이력서 PDF 등록/공개/다운로드 → 모니터링 Step 0 → A2 블로그/초안/자동화 정책 → A3 작업 조회/제어 → 모니터링 Steps 1–6 → A3 모니터링/로컬 검수 순으로 진행한다. 운영 모니터링 Step 7 → 승인된 관리자 rollout → 별도 timer 활성화 순서는 OCI 보류 해제 뒤 적용한다. 기존 공개 경험/Second Brain의 완료 이력은 유지하며 Queue는 A1 Step 2 실행 전까지 공개 상태다. 아래 다음 단계 표기는 당시 이력이다.

2026-10-22 Phase 6 Step 1 완료: Queue 실험의 동시성·네트워크·영속성·재처리 한계를 설명하고 Redisson/DLQ 사례와 양방향으로 연결했다. 사례의 기존 공개 글 판정을 재사용하고 sitemap에 실험 경로를 추가했다. **공개 경험 개선 6개 phase / 19개 step 전체 완료**이며, 다음은 **`operations-observability / Step 0: monitoring-contract-and-budget`**다. 실제 발행·OCI 적용·모니터링 구현 완료를 뜻하지 않는다. [Step 1 기록](../../../phases/backend-operations-lab/step1.md)에 검증 결과와 기존 no-JS Blog 목록의 제약을 남겼다. 다음 모니터링 단계는 로컬 문서 계약이며 설치/운영 적용을 시작하지 않는다. 아래 다음 단계 표기는 당시 이력이다.

2026-10-22 Phase 6 Step 0 완료: `/lab/queue`에서 가상 작업 6개의 Queue → 실패 → DLQ → 원인 해결 후 재처리를 재생한다. Worker 1~3개·실패 조건 3개와 재생/일시정지/한 단계/초기화, 처리 기록을 제공한다. Focused 2/2, unit 227 pass/14 DB skip, lint·typecheck·build와 1440/390/320px·키보드·설정 9조합·reduced motion·JavaScript 없는 초기 표시·DB 연결 실패 상태의 운영 모드 검증을 통과했다. **공개 경험 18/19개 step 완료, 0개 blocked, 1개 pending**이며 다음은 **`backend-operations-lab / Step 1: lab-case-study-connection`**이다. [Step 0 기록](../../../phases/backend-operations-lab/step0.md)에 검증과 가상 모델의 한계를 남겼다. 아래 기록의 다음 단계는 당시 상태다.

2026-10-22 Phase 5 Step 1 완료: 명시적인 시리즈 순서를 기존 공개 글에 연결했다. 기본 목록 첫 페이지와 상세의 접이식 목록·현재 편·시리즈 이전/다음을 제공한다. 비공개/철회 글을 제외하고 원래 편 번호·canonical·원문/hash를 유지한다. Focused 47/47, unit 225 pass/14 DB skip, public-read integration 1/1, lint/typecheck/build와 1440/390/320px·키보드·긴 글·빈 시리즈·JavaScript 없는 이동·DB 오류 검증을 통과했다. 실제 원고는 비공개로 유지했다. **Phase 5 전체 완료, 다음은 `backend-operations-lab / Step 0: deterministic-queue-replay`**다. 공개 경험은 **17/19개 step 완료, 0개 blocked, 2개 pending**이다. 아래 이력의 다음 단계는 당시 상태다.

2026-10-21 Phase 5 Step 1 원고 준비 완료: 공개 현재 버전 조회와 검증·수정 날짜를 다룬 원고 2편을 검수해 관련 글 3편이 준비됐다. [원고 준비 결과](BLOG_SERIES_MANUSCRIPT_REVIEW.md)에 주장 18개·Korean 교정 4곳·단위 61/61·격리 통합 7/7과 시리즈명·소개·순서·구현 대상 slug를 남겼다. 첫 글의 본문/hash와 기존 자료 시각을 보존했고 실제 발행은 하지 않았다. 콘텐츠 부족 사유를 해제해 Step 1을 pending으로 바꿨으며 **다음은 `editorial-trust-and-series / Step 1`의 시리즈 기능 구현**이다. 공개 경험은 16/19개 step 완료, 0개 blocked, 3개 pending이다. 아래 기록의 다음 단계 안내는 당시 상태다.

2026-10-21 Phase 5 Step 2 완료: 기존 H-Log 최근 글 초안을 재사용해 대안·선택 이유·검증 시점을 검토했다. [사례 검수 기록](BLOG_CASE_STUDY_REVIEW.md)에 claim 11개, 사실 보완과 산문 교정, 현재 공개 글 테스트 44/44와 과거 검증의 차이를 남겼다. 원고/자료 원본과 시각을 보존했고 운영 발행·DB·UI는 변경하지 않았다. 다음은 **`editorial-trust-and-series / Step 1`의 나머지 원고 2편 준비**다. 기능 구현은 원고 3편 준비 전까지 blocked이며 공개 경험은 16/19개 step 완료다.

2026-10-21 Phase 5 Step 1 준비 확인: 같은 주제로 공개 가능한 원고 3편이 없어 `ordered-series`는 blocked다. [준비 기록](BLOG_SERIES_READINESS.md)에 초안 2편의 상태, H-Log 시리즈 후보 1편과 미작성 2편, 재개 조건을 남겼다. 다음 실행은 **`editorial-trust-and-series / Step 2: decision-record-case-study`**이며 시리즈 UI와 독립적으로 첫 사례를 검토한 뒤 Step 1로 돌아간다. Step 0 완료와 Step 1 준비 확인을 Step 2의 선행 조건으로 명시했으며 기존 19개 step의 번호·완료 기준은 유지한다. 문서/JSON·링크 검증만 수행하고 운영 DB·공개 발행·앱 코드는 변경하지 않았다.

2026-10-20 Phase 5 Step 0 완료: 현재 공개 버전에 작성자가 선별한 검증 방법·날짜·범위·한계와 수정 기록을 선택적으로 저장·표시한다. 수집일·운영 갱신일·비공개 버전에서 근거를 추정하지 않는다. Migration 005와 전체 격리 통합 테스트 15/15, focused 61/61, unit 222 pass/14 DB skip, lint/typecheck/build와 PC·모바일 검수를 통과했다. **다음은 `editorial-trust-and-series / Step 1: ordered-series`**다. 운영 migration과 실제 발행은 수행하지 않았다.

2026-10-20 Phase 4 Step 2 완료: 프로젝트↔글의 명시적 연결과 공개 판정을 공유하고 H-Log 자체 사례를 추가했다. 현재 공개 버전만 양쪽에서 연결하며 DB 지연·실패는 관련 글 영역에 한정한다. 기존 9개 사례·Home/레이더와 저장 원문/hash를 유지했다. Focused 55/55, unit 219 pass/13 DB skip, public-read integration 1/1, lint/typecheck/build와 1440/390/320px 검수를 통과했다. Phase 4 전체 완료로 **다음은 `editorial-trust-and-series / Step 0: visible-verification-and-revisions`**다. 실제 글 발행은 하지 않았다.

2026-10-20 다음 단계 완료: **`portfolio-evidence-experience / Step 1: decision-and-evidence-detail`**에서 AI 사례의 구현 흐름도와 근거·적용 범위·한계를 결과와 분리했다. 기록에 없는 대안 비교는 생략했으며 기존 9개 프로젝트 원문·성과·URL과 Home/레이더를 유지했다. Focused RED 2개 → GREEN 16/16, unit 215 pass/13 DB skip, lint/typecheck/build, 1440/390/320px·키보드·긴 텍스트·다른 상세·404/308·JavaScript 없는 읽기를 통과했다. 전날 승인 검토 용량 오류는 해소됐으며 [Step 1 기록](../../../phases/portfolio-evidence-experience/step1.md)에 재개 결과를 남겼다. **다음은 `portfolio-evidence-experience / Step 2: project-post-connections`**다.

2026-10-19 다음 단계 완료: **`portfolio-evidence-experience / Step 0: featured-hierarchy-and-discord`**에서 대표 1개·보조 2개와 간결한 경력 목록을 적용했다. 기존 Discord 토큰을 사용하고 목록에는 제목·역할·첫 핵심 결과를 표시한다. 9개 프로젝트 원문·성과 수치·상세 경로와 Home 소개/레이더는 유지했다. Focused RED→GREEN 14/14, 1440/390/320px 키보드·긴 텍스트·목적지, unit 213 pass/13 DB skip, lint/typecheck/build를 확인했다. **다음은 `portfolio-evidence-experience / Step 1: decision-and-evidence-detail`**이며 Step 1–2와 phase 전체는 pending이다. 아래 이력의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-19 다음 단계 완료: **`blog-discovery-and-home / Step 3: rss-and-work-evidence-links`**에서 푸터·블로그의 RSS 진입점과 홈의 일하는 방식→공개 프로젝트 3개 연결을 추가했다. 브라우저 RED→GREEN, 1440/390/320px 키보드·목적지·빈/DB 오류 상태, 정상 RSS와 홈 소개/레이더 전후 일치, crawler 2/2, unit 213 pass/13 DB skip, lint/typecheck/build를 확인했다. Phase 3 Steps 0–3은 완료했으며 **다음은 `portfolio-evidence-experience / Step 0: featured-hierarchy-and-discord`**다. 기존 `.tmp/`는 보존하고 RSS 생성·DB·Second Brain·운영 발행·OCI는 변경하지 않았다. 아래 이력의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-16 토스 개선 마지막 단계 완료: **`blog-reading-polish / Step 1: real-content-reading-review`**에서 최종 교정본 2개와 별도 합성 글의 1440/390/320px 목록→검색/태그→본문→관련 글/뒤로, 읽기 도구·빈/오류 상태를 검토했다. DB 복구 후 서버를 재조회하지 않던 공통 오류 버튼을 현재 URL 새로고침으로 수정하고 RED→GREEN 및 개발/로컬 production mode의 조건·주소 보존을 확인했다. Focused 52/52, unit 213 pass/13 DB skip, public-read integration 1/1, lint/typecheck/build와 원문/hash 보존이 통과했다. [검수 결과와 남은 발행 준비](BLOG_READING_REVIEW.md)를 기록했으며 **T1/T2/T3의 7개 step은 완료**다. 다음 기본 작업은 **`blog-discovery-and-home / Step 3: rss-and-work-evidence-links`**다. 실제 발행·배포·provider·OCI와 Home/레이더·Second Brain 변경은 없으며 아래 이력의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-16 토스 개선 이어가기 완료: **`blog-reading-polish / Step 0: article-reading-rhythm`**에서 상세 제목·도입부·본문을 최대 736px로 맞추고 17px/32px 본문과 제목·코드·표·그림 여백을 조정했다. 검수 초안 2개와 합성 스트레스 글을 격리 DB에서 1440/390/320px로 확인했다. 브라우저 RED→GREEN, 목차/anchor·복사/스크롤·raw Markdown·404·저장 hash 보존, focused 42/42, unit 213 pass/13 DB skip, lint/typecheck/build가 통과했다. **다음은 `blog-reading-polish / Step 1: real-content-reading-review`**의 목록→본문 통합 검토다. Home/레이더·Second Brain·공개/DB 계약과 OCI 보류는 유지한다. 아래 이력의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-16 토스 개선 이어가기 완료: **`blog-list-presentation / Step 1: optional-verified-thumbnails`**에서 기존 자산의 명시적 썸네일 경로와 현재 버전/content hash·파일 SHA-256 검증을 목록·검색에 연결했다. 1440/390/320px의 이미지 혼합·긴 제목·키보드·로딩 실패 fallback, HTTP의 cache hit·버전 교체·철회 경계와 focused 64/64, unit 213 pass/13 DB skip, 공개 조회 integration 1/1, lint/typecheck/build를 통과했다. 검증에는 격리된 합성 이미지만 사용했고 실물 자산·DB/schema·Home/레이더·Second Brain·OCI는 변경하지 않았다. **다음은 `blog-reading-polish / Step 0: article-reading-rhythm`**이다. 아래 이력의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-15 토스 개선 이어가기 완료: **`blog-list-presentation / Step 0: readable-post-rows`**에서 일반 목록과 검색 결과를 공통 행으로 맞췄다. 제목 24px/모바일 20px, 16px 두 줄 요약, 별도 날짜·글 유형/검색 일치 정보와 태그를 적용했다. 브라우저 RED→GREEN, 1440/390/320px·키보드·긴 텍스트·검색 URL/history/pagination/오류 회귀, focused 45/45, unit 210 pass/13 DB skip, lint/typecheck/build를 통과했다. **다음은 `blog-list-presentation / Step 1: optional-verified-thumbnails`**다. Home/레이더·Second Brain·DB/API 계약·운영 발행·OCI에는 변경이 없다. 아래 이력의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-15 토스 개선 이어가기 완료: **`blog-writing-quality / Step 2: local-editorial-pilot`**에서 초안 2개·11개 claim의 수동 검토와 Korean 교정을 마쳤다. Redis `NOACK` 조건 1곳을 사실 검토로 보완하고 산문 3곳을 교정해 보호 항목·의미 보존을 비교했다. 기존 테스트 39/39, 실제 초안을 반환하는 모의 writer의 정상 2건·차단 3건을 확인했다. 전체 초안과 검증 스크립트는 로컬 private에 보관하고 공개 가이드·기존 사례 후보·phase 상태를 동기화했다. **T1은 완료, 다음은 `blog-list-presentation / Step 0: readable-post-rows`**다. 실제 모델 문체 평가는 수행하지 않았으며 runtime·UI·DB·공개 발행·OCI 변경은 없다. 아래 기록의 당시 다음 단계보다 이 기록과 live registry를 우선한다.

2026-10-15 토스 개선 이어가기 완료: **`blog-writing-quality / Step 1: evidence-preserving-writer-style`**에서 기존 단일 writer prompt에 한국어 문체·다섯 글 유형의 전개·근거 보존·자체 점검 규칙을 연결했다. 지침 누락 RED→GREEN과 verified INPUT 보존, focused 39/39, unit 210 pass/13 DB skip, lint/typecheck/build를 확인했다. 빌드는 sandbox의 Node 자식 프로세스 연결 실패 후 같은 명령을 sandbox 밖에서 실행해 통과했다. 정적 지침과 호출 계약을 검증했으며 실제 모델 문체 평가는 수행하지 않았다. 다음은 **`blog-writing-quality / Step 2: local-editorial-pilot`**이다. 아래 기록의 당시 다음 단계보다 이 기록과 live registry를 우선하며 UI·DB·발행·OCI는 변경하지 않았다.

2026-10-15 토스 개선 이어가기 완료: **`blog-writing-quality / Step 0: verified-writing-baseline`**에서 [한국어 작성 가이드](BLOG_WRITING_GUIDE.md)와 구현 기록/공식 문서 분석 초안 2개를 준비했다. 비공개 원본·교정본과 11개 claim 근거를 보관하고 Korean 교정의 사실·보호 항목 보존, 공개 글 테스트 35/35, 문서·경로·제외 규칙 검증을 통과했다. 이번에 선택한 트랙의 다음은 **`blog-writing-quality / Step 1: evidence-preserving-writer-style`**다. 기존 공개 경험 트랙의 `blog-discovery-and-home / Step 3`는 별도로 pending이며, 아래 계획 등록 당시의 일반 다음 단계 안내와 구분한다. 실제 writer prompt·UI·DB·발행과 OCI는 변경하지 않았다.

2026-10-15 토스 분석 후속 **계획 등록**: [기술 글 문체와 읽기 화면 개선 계획](BLOG_EDITORIAL_READING_PLAN.md)을 3개 phase / 7개 step으로 추가했다. `blog-writing-quality` Steps 0–2는 근거 있는 기술 초안 2~3개·한국어 기준 → 기존 writer 지침 연결 → 로컬 교정/검증, `blog-list-presentation` Steps 0–1은 목록·검색 결과 위계 → 선택적 검증 썸네일, `blog-reading-polish` Steps 0–1은 본문 간격 → 실제 초안의 데스크톱/모바일 검토다. 모두 pending이며 코드나 실제 글을 생성·발행한 상태가 아니다. 토스 개선을 지정하면 `blog-writing-quality / Step 0: verified-writing-baseline`부터 진행한다. 일반적인 다음 작업은 기존 `blog-discovery-and-home / Step 3`를 유지하고, 기존 공개 경험 Phase 1~6 및 수정 이력·시리즈 계획은 중복 구현하지 않는다. Discord 스타일·Home/레이더·Second Brain·OCI 보류를 유지한다.

2026-10-15 다음 단계 요청 완료: **`blog-discovery-and-home / Step 2: home-recent-posts`**에서 기존 홈 section 뒤에 최근 공개 글 최대 3개를 추가했다(ADR-032). 공통 공개 조회/정렬·날짜 표시를 재사용하고 0건 생략, DB 지연 시 기존 홈 선표시, 실패 안내와 native 재시도를 분리했다. UI 누락 RED→GREEN, focused 35/35, unit 209 pass/13 DB skip, public-read integration 1/1, lint/typecheck/build와 1440/390/320px·철회·빈/오류·긴 제목·키보드·레이더 전후 일치를 확인했다. 다음은 **`blog-discovery-and-home / Step 3: rss-and-work-evidence-links`**다. 아래 완료 이력의 당시 다음 단계 안내보다 이 기록과 live phase registry를 우선한다. Second Brain 완료 상태와 OCI 보류는 유지한다.

2026-10-15 기준 확정에 따른 UI 수정: **`second-brain-memory-interface / Step 3: career-memory-ui-parity`**에서 실제 공개 Memory 페이지를 REA로 확인하고 화면 구성을 맞췄다(ADR-031). 이전 로컬 HTML 기준을 대체하며 560px 전체 높이 본문, 480px preview, 행 필터, 실제 연결 기반 3D와 밝은 평면 배치로 변경했다. 검증 내역은 해당 step에 남긴다. 개인 기록·작성 기능·Home/레이더·OCI 보류를 유지하며 기본 다음 작업은 **`blog-discovery-and-home / Step 2: home-recent-posts`**이다.

2026-10-14 별도 UI 수정 요청 완료: **`second-brain-memory-interface / Step 2: rea-reference-refresh`**에서 지정한 로컬 HTML을 REA로 재분석하고 260px 크림색 sidebar, 상단 검색, 우측 세로 본문과 화면 크기별 그래프 투영을 반영했다(ADR-030). Geometry/투영 RED→GREEN과 1440/1024/768/390/320px 상호작용 검증을 통과했다. 기존 공개 기록·개인 작성·Home/레이더·OCI 보류는 유지한다. 일반적인 다음 단계는 아래 **`blog-discovery-and-home / Step 2: home-recent-posts`**이며 이번 요청에서 시작하지 않았다.

2026-10-14 다음 단계 요청 완료: **`blog-discovery-and-home / Step 1: compact-topic-filters`를 완료**했다. 짧은 소개 뒤에 검색·주요 태그·글을 배치하고 공개 태그 4개와 선택 태그 외의 항목은 기본 HTML로 접었다(ADR-029). 320px 검색 위치 RED/GREEN, focused 44/44, unit 207 pass/13 DB skip, lint/typecheck/build와 1440/390/320px 키보드·태그 개수·긴 글·빈 상태·URL 검색 회귀 검증을 통과했다. Phase 3 Steps 0–1이 완료됐으며 다음은 **`blog-discovery-and-home / Step 2: home-recent-posts`**이다. Second Brain 완료 상태와 Home/레이더, OCI 보류는 유지한다.

2026-10-08 foundation 완료 이력: `blog-reading-foundation / Step 3: accessible-tables`까지 전체 Steps 0–3이 completed다. 표의 열 제목·정렬·빈 셀·escaped pipe와 안전한 inline 셀, 모바일 내부 스크롤과 키보드 접근을 추가했다(ADR-024). Focused 25/25, unit 196 pass/13 DB skip, lint/typecheck/build와 격리 DB의 1440/390/320px 화면·접근성·비공개 경계를 검증했다.

2026-10-07 Second Brain 전체 마무리 요청 완료: **`second-brain-foundation` Steps 0–5와 `second-brain-memory-interface` Steps 0–1 모두 completed**다. Step 4에서 사건 날짜/공개 동의, 원문과 분리된 회고, `revises` 관계, 소유자 검색과 날짜 정렬 및 공개 목록의 URL 정렬을 완료했다. Step 5는 로컬 관련/중복/태그 후보와 이유를 보여 주고 소유자가 고른 후보만 초안에 반영한다(ADR-023). 최종 unit 192 pass/13 DB skip, DB 변경 시 격리 integration 14/14, HTTP 1/1, typecheck/lint/build와 1440/390/320px 검증을 통과했다. 이번 요청 범위의 남은 Second Brain step은 없다. 운영 적용·영구 DB 구성은 기존 보류이며 다른 phase를 자동으로 시작하지 않는다.

2026-10-07 Step 3 완료 이력: [`second-brain-foundation / Step 3`](../../../phases/second-brain-foundation/step3.md)의 소유자 전용 `/admin/brain`과 PostgreSQL 비공개 저장을 완료했다(ADR-022). 원문·수정 이력을 보존하고, 별도로 쓴 공개 사본만 확인 후 공개한다. 비공개 수정은 이미 공개한 사본을 바꾸지 않으며 공개 해제는 그래프·상세·사이트맵에서 즉시 제외한다. 기능은 기본적으로 꺼져 있고 로컬 설정으로만 검증했다. Unit 187 pass/13 DB skip, PostgreSQL integration 14/14, HTTP 1/1, lint/typecheck/build, 1440/390/320px 작성 흐름을 통과했다. 당시 다음 대상이었던 Steps 4–5도 위 마무리 기록처럼 완료했다. 기존 그래프 UI, Home/레이더, Blog DB source와 OCI 보류는 유지한다.

2026-10-06 최신 UI 수정 요청: 사용자는 카드/격자에 이어 Step 0의 재해석된 Memory 화면도 거절하고 지정한 로컬 UI와 같은 모양을 요청했다. [`second-brain-memory-interface / Step 1`](../../../phases/second-brain-memory-interface/step1.md)에서 [원본 최종 CSS/JS와 실제 화면](LOCAL_BRAIN_UI_REFERENCE.md)을 기준으로 340px 검은 sidebar, 내부 검색, native WebGL constellation, 하단 preview/우측 하단 detail을 이식했다(ADR-021). 기준 좌표와 sidebar 불일치 RED→GREEN, unit 178 pass/12 DB skip, lint/typecheck/build, 1440/1024/768/390/320px와 hover/필터/5종 배치/drag/pinch/URL/dialog/WebGL fallback을 검증했다. 앞선 SVG 및 Three.js 화면은 구현 이력이며 현재 기준이 아니다. 이후 foundation Step 3은 위 기록처럼 완료했다. Home/레이더·승인된 28개/42개·Blog DB·OCI 보류는 유지한다.

2026-10-06 Second Brain 요청: [계획](SECOND_BRAIN_PLAN.md)과 `second-brain-foundation` Steps 0-5를 등록했다. 사용자의 추가 18개 노드 공개 승인으로 Step 1의 보류를 해소하고 Steps 0-2를 완료했다. 전체 28개 노드/42개 연결을 공개 카탈로그·검색·그래프·상세에 반영했다. 커진 그래프의 겹침, 위치 초기화와 필터 밖 연결 탐색을 RED/GREEN으로 수정했다. Unit 174 pass/12 DB skip, lint/typecheck/build, 28개 상세 HTTP 200과 데스크톱/모바일 검증을 통과했다. 당시 미확인한 전체 sitemap HTTP 경계와 개인 작성은 위 Step 3에서 완료했다. 회고·AI 제안은 그 이후다. 기존 Blog 개선/운영 모니터링 계획과 OCI 보류를 변경하지 않는다.

2026-10-06 추가 등록: [운영 모니터링 계획](OBSERVABILITY_PLAN.md)과 `operations-observability`의 8개 step을 등록했다. Steps 0–6은 로컬 지표 계약/자원 예산 → private Prometheus/Grafana → host/DB/HTTP 수집 → 지속 발행/비용 신호 → 백업/복구 신호 → 대시보드/알림 → 장애/soak 검증이며 모두 pending이다. Step 7 운영 적용/외부 감시는 기존 OCI 보류로 blocked다. 모니터링을 지정하면 Step 0부터 진행하고 일반적인 다음 작업은 위 최신 공개 경험 개선 기록을 따른다. `auto-publish-ops-hardening / Step 4`의 반복 timer 활성화 전에 운영 모니터링을 검증한다. 모니터링 phase 자체는 timer를 켜지 않으며 계획 등록을 구현 완료로 간주하지 않는다.

2026-10-01 공개 경험 개선 요청: [상세 계획](PUBLIC_EXPERIENCE_PLAN.md)을 6개 phase/19개 step으로 등록했다. 실행 순서는 `blog-reading-foundation` → `blog-reading-navigation` → `blog-discovery-and-home` → `portfolio-evidence-experience` → `editorial-trust-and-series` → `backend-operations-lab`다. 2026-10-14 기준 foundation Steps 0–3, navigation Steps 0–2와 discovery Steps 0–1까지 완료했다. Markdown 읽기·목차·코드 도구·글 연결에 이어 URL 기반 통합 검색과 간결한 목록 필터를 지원하며 검증 내역은 상세 계획과 각 step에 남겼다. 다음 단계는 `blog-discovery-and-home / Step 2: home-recent-posts`이며 한 cycle에 한 step만 진행한다. 레이더 전체 영역과 Discord 스타일을 보존하고 OCI 보류는 유지한다. 아래 source collection 후보보다 이번 사용자 요청을 로컬 실행 우선순위로 둔다.

별도 후속 조치: Step 1 설치 시 `npm audit`가 기존 의존성에서 7건(moderate 1/high 5/critical 1)을 보고했다. 추가한 Marked는 경고 대상이 아니다. Next.js 16.2.11에 대한 [Windows 서버 RCE](https://github.com/advisories/GHSA-p293-qw3h-jr36), [AVIF 이미지 최적화](https://github.com/advisories/GHSA-2xp9-vwfh-vxw4), [ImageResponse](https://github.com/advisories/GHSA-vcvr-r3jv-pc5j) 경고와 기존 하위 의존성 패치는 배포 재개 전 별도 범위로 검증한다. 이번 step에서 무관한 dependency upgrade나 운영 배포를 실행하지 않았다.

2026-09-30 실행 결정: 사용자가 OCI 작업을 보류했다. 앞선 실행 승인은 재개 근거로 사용하지 않으며 `terraform-infrastructure-adoption / Step 2`는 blocked다. 아래 완료 이력에 남은 Terraform “다음 실행” 안내보다 이 결정과 live phase registry를 우선한다. 독립 로컬 작업인 [`local-blog-design-verification / Step 0`](../../../phases/local-blog-design-verification/step0.md)은 완료했다. 격리 local DB와 fake-provider로 글이 있는 Blog의 목록·검색·상세와 비공개 경계를 검증했고, 긴 제목이 모바일 목록·검색 결과를 잘라내는 문제를 수정했다. OCI와 운영 timer는 계속 보류한다.

2026-10-01 [`generation-input-freshness / Step 0`](../../../phases/generation-input-freshness/step0.md)을 완료했다. 모든 research source의 수집 시각을 실행 전 24시간 범위로 검증하며 만료·미래·잘못된 값은 생성 side effect 전에 차단한다. Focused 21/21, unit 156 pass/12 DB skip, 격리 PostgreSQL integration 13/13 및 lint/typecheck/build가 통과했다. 다음 로컬 작업 후보는 수집/원문 확인 결과를 기존 topic/research/context JSON에 연결하는 단계다. 실제 수집기와 persona/humanize 연결은 별도 범위이며 이번 완료가 OCI나 timer 재개를 의미하지 않는다.

수정된 `plans/automated-blog-publishing-plan.md` 기준으로 블로그 본선은 DB-first다. 기존 file-based loader, caller가 없던 post-publish verification facade, unwired diagram 계획·저장·실패·감사 helper, caller-free admin workflow, stale table/field registry, unwired generation-run factory, test-only public-data fixture/repository write API와 중복 public-slug proxy는 `runtime-contract-pruning / Steps 0-7`에서 제거했다. Step 8은 미사용 worker 모드 설정과 manual worker egress membership을 제거했고, Step 9는 image-owned runtime default와 중복되던 Compose/systemd override를 제거했다. published-current crawler manifest, live required adapter/worker, diagram render predicate, repository-backed retract/audit, DB-backed public source, page-owned detail 404, Markdown rewrite, domain validation과 persistence는 유지한다.

```text
phase-registry-bootstrap: completed
db-manual-publishing-mvp: completed
oci-infra-deployment-foundation: completed
publish-state-and-admin: completed, steps 0-3 completed
oci-server-runtime-setup: completed, steps 0-3 completed
search-and-related-posts: completed, steps 0-3 completed
post-publish-seo-automation: completed, steps 0-3 completed
topic-research-generation: completed, steps 0-3 completed
auto-article-generation: completed, steps 0-3 completed
diagram-assets-automation: completed, steps 0-2 completed
blog-runtime-integration: completed, steps 0-4 completed
public-site-quality-hardening: completed, Steps 0-10 completed
public-read-boundary-hardening: completed, Step 0 published-current SQL boundary
search-runtime-bounds: completed, Step 0 bounded process-local search state
container-least-privilege: completed, Steps 0-1 rootless job images and confirmed-unused Redis removal
release-input-hardening: completed, Steps 0-1 canonical origin validation and reproducible production build inputs completed; live dependency audit remains separately approval-gated
integration-test-gate-hardening: completed, Step 0 aggregate PostgreSQL integration and CI gate completed
auto-publish-flow-simplification: completed, Step 0 production generation handoff only
auto-publish-code-pruning: completed, Steps 1-6 completed
generation-integrity-hardening: completed, Steps 0-2 claim, writer, and failure-reason runtime integrity
search-runtime-alignment: completed, Steps 0-2 completed
runtime-contract-pruning: completed, Steps 0-9 legacy/unwired/test-only contract, redundant slug proxy, unused worker capability, and duplicated runtime override removal completed
public-surface-refactor-pruning: completed, native legacy redirects and shared blog presentation rules completed
discord-design-preview: completed Home/shared-shell design and browser screenshots; user accepted the design and requested commit/push; production deployment verification remains separate
local-blog-design-verification: completed, populated Blog/public boundaries and desktop/mobile interaction verified; long list/search title clipping fixed with browser RED/GREEN and all required gates passed
generation-input-freshness: completed, Step 0 rejects expired/future/invalid research before daily generation side effects; local and isolated DB gates passed
operations-observability: pending, Steps 0-3 completed; private stack, host/DB/HTTP and durable publishing/cost signals verified; Steps 4-6 pending; Step 7 blocked by OCI hold; next general step Step 4; verified production monitoring required before timer activation
terraform-infrastructure-adoption: blocked by user's OCI hold; Steps 0-1 and Step 2 preparation preserved, no cloud apply/import executed
auto-publish-ops-hardening: pending, steps 0-3 completed, Step 4 canary/rollback completed and timer deferred
feedback-and-persona-learning: completed history, Steps 0-2 later pruned
```

`completed`인 DB/검색/자동 글 phase는 현재 contract/test baseline 완료를 뜻한다. Local PostgreSQL persistence, migration, manual worker는 구현됐지만 외부 provider와 scheduler가 동작한다는 뜻은 아니다.

## 완료된 호환 이력

### 파일 기반 loader 호환 이력

- 상태: contract completed, later pruned in `runtime-contract-pruning / Step 0`
- 기존 역할: Markdown/MDX 글 import, fixture, 전환 지원을 위한 loader contract였지만 실제 consumer는 전용 테스트뿐이었다.
- 정리 결과: loader와 전용 테스트 315줄을 삭제했다. 파일 import workflow나 대체 wrapper는 제공하지 않는다.
- 경계: 기존 콘텐츠와 PostgreSQL-backed public route는 변경하지 않았다.

## 현재 DB-first 진행 상태

### db-manual-publishing-mvp / Step 0: db-content-model-contract

- 목표: `posts`, `post_versions`, `post_sources`, `publish_jobs`의 최소 model contract를 정한다.
- 상태: completed
- 결과: `lib/blog-content-model.ts`와 테스트로 version content, `content_hash`, `current_version_id`, publish job 중요도 경계를 고정했다.
- 검증: `npm run test`, `npm run typecheck`

### db-manual-publishing-mvp / Step 1: published-route-boundary

- 상태: completed
- 목표: public blog 조회가 `status=published`이면서 `current_version_id`가 가리키는 version만 반환하도록 route/query 경계를 고정한다.
- 결과: `selectPublicBlogRouteEntries`와 `selectPublicBlogRouteEntryBySlug`로 published-only public lookup 경계를 고정했다.
- 검증: `npm run test`, `npm run typecheck`, `npm run build`

### db-manual-publishing-mvp / Step 2: markdown-html-version-boundary

- 상태: completed
- 목표: Markdown/HTML canonical content와 `content_hash` 검증 경계를 고정한다.
- 결과: `content_markdown`에서 sanitized `content_html`과 `content_hash`를 생성하고, HTML/Markdown drift가 생기면 `.md` 출력과 integrity 검증이 실패하도록 고정했다. 공개 상세 렌더링은 저장 HTML 직접 주입이 아니라 Markdown 기반 안전 렌더링 블록을 사용한다.
- 검증: `npm run test`, `npm run typecheck`
- 주의: 실제 OCI DB 연결은 아직 하지 않는다.

### db-manual-publishing-mvp / Step 3: blog-public-routes-and-md-endpoint

- 상태: completed
- 목표: DB content model과 published-only selector를 `/blog`, `/blog/[slug]`, `/blog/[slug].md` public route에 연결한다.
- 결과: `lib/blog-public.ts`, `lib/blog-public-data.ts`, `/blog`, `/blog/[slug]`, `/blog/:slug.md` route를 추가해 public route가 같은 published-only boundary를 사용하도록 연결했다. 상세 렌더링은 Markdown 기반 typed content block을 React로 출력하고, source link는 public HTTPS URL만 공개한다.
- 검증: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`
- 주의: preview/admin route를 public route와 섞지 않는다.

### db-manual-publishing-mvp / Step 4: public-blog-index-surface

- 상태: completed
- 목표: `/blog` 목록에 날짜, 제목, 요약, 태그, 태그별 카운트, 페이지네이션을 제공한다.
- 결과: published 글만 기준으로 tag count와 pagination을 계산하고, 검색 UI는 다음 `search-and-related-posts` phase로 남겼다.
- 검증: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`

### db-manual-publishing-mvp / Step 5: minimal-admin-preview-save-publish

- 상태: completed
- 목표: 자동 작성 전 수동 발행을 위한 preview/save/publish 최소 admin workflow를 고정한다.
- 결과: `lib/blog-admin.ts`와 테스트로 preview, save, publish, `admin_actions` audit log를 고정했다. source URL은 저장 전 public HTTPS URL로 검증한다. 접근 제어 방식이 미정이므로 `/admin` production route는 공개하지 않았다.
- 검증: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`
- 다음 결정: 실제 관리자 화면을 route로 공개하려면 인증/접근 제어 방식을 먼저 정해야 한다.

## 현재 OCI foundation 진행 상태

### oci-infra-deployment-foundation / Steps 0-4

- 상태: completed
- 결과: Dockerfile, Compose topology, local Nginx reverse proxy, admin/internal route blocking, security headers, fixed upstream proxy, trusted `X-Real-IP` boundary, PostgreSQL logical dump 기반 backup/restore runbook, deploy smoke/rollback runbook을 고정했다.
- 검증: `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm audit --audit-level=moderate`, source-only `gitleaks`, Semgrep `--novcs`, `git diff --check`

## 현재 발행 상태/관리자 진행 상태

### publish-state-and-admin / Step 0: publish-state-machine

- 상태: completed
- 결과: `lib/blog-content-model.ts`와 테스트로 publish state transition contract를 고정했다. 직접 `ready_to_publish -> published` 전환은 막고, publish/retry/unpublish/retract/correct에 필요한 명시 전이만 허용한다.
- 검증: focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`

### publish-state-and-admin / Step 1: required-vs-retryable-jobs

- 상태: completed
- 결과: `lib/blog-content-model.ts`와 테스트로 required publish job 실패는 `failed_publish` 또는 `failed_verification`으로 전환하고, retryable job 실패는 `published` 상태를 유지하면서 `retry_count`와 실패 사유를 기록하도록 고정했다.
- 검증: focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, `npm run test`, `npm run typecheck`

### publish-state-and-admin / Step 2: admin-actions-audit-log

- 상태: completed
- 결과: `lib/blog-admin.ts`와 테스트로 `retry`, `unpublish`, `retract`, `correct`, `block_topic`, `approve_preview` 운영 명령을 `admin_actions`에 남기는 contract를 고정했다. 감사 로그는 `actor_type`, `actor_id`, `target_type`, `target_id`, `reason`, `created_at`을 기록하고, URL/private host/credential-like 값을 포함한 감사 사유는 저장 전에 거부한다. public blog output은 `admin_actions`를 노출하지 않는다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-admin.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-admin.test.ts`, focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, `npm run test`, `npm run typecheck`

### publish-state-and-admin / Step 3: correction-unpublish-retract-flow

- 상태: completed
- 결과: `lib/blog-admin.ts`와 테스트로 `published -> correction_pending -> corrected -> published` 운영 흐름을 고정했다. correction은 기존 version을 덮어쓰지 않고 새 `post_version`과 `post_corrections`의 `previous_content_hash`/`corrected_content_hash` 기록을 남긴다. corrected 상태는 재발행 전까지 public route에서 숨기고, 재발행 시 기존 slug URL을 유지한다. `unpublished`와 `retracted` 글은 public detail/Markdown/list 경계에서 제거하며 generic publish workflow로 다시 공개할 수 없다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-admin.test.ts`, RED focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-admin.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, `npm run test`, `npm run typecheck`
- 다음 실행 대상은 phase registry 기준으로 관리한다.

## 현재 검색/관련 글 진행 상태

### search-and-related-posts / Steps 0-3

- 상태: completed
- 결과: `lib/blog-search.ts`와 테스트로 published-only hybrid search, embedding purpose boundary, `/api/search` cache/rate-limit/abnormal-query cost guard, `usage_events` recording, fresh `post_chunks` 기반 related similarity contract를 고정했다. 관련 글 selector는 현재 published version과 `content_hash`가 맞는 chunk만 embedding similarity에 사용하고, stale chunk, 현재 글 자신, draft/failed target은 결과에서 제외한다. `/blog` 검색 UI는 `/api/search` 결과를 사용해 published 글의 title, description, date, tags, score, match reason을 보여주며 cached/loading/empty/rate-limited/error 상태를 처리한다. tag fallback은 허용하되 embedding match 뒤에 정렬한다.
- 검증: focused `node --no-warnings --test --experimental-strip-types lib/blog-search.test.ts`, focused `node --no-warnings --test --experimental-strip-types lib/blog-search-ui.test.ts`, `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`
- 다음 실행 대상은 phase registry 기준으로 관리한다.

## 현재 발행 후 SEO 자동화 진행 상태

### post-publish-seo-automation / Step 0: post-publish-verification-jobs

- 상태: completed, caller-free facade later pruned in `runtime-contract-pruning / Step 1`
- 결과: 당시 `lib/blog-post-publish-verification.ts`와 전용 테스트로 public surface 검증, job 생성/실패 판정, published-current crawler manifest contract를 고정했다. 이후 live caller가 없던 검증/job/failure facade와 전용 테스트는 제거했고 crawler manifest는 유지했다. 실제 required 검증은 `lib/blog-required-publish-job-adapter.ts`, lease/retry/state 전이는 persistent worker와 content model이 담당한다.
- 당시 검증: RED/GREEN focused `lib/blog-post-publish-verification.test.ts`, focused content model/public/search tests

### post-publish-seo-automation / Step 1: crawler-output-generation

- 상태: completed
- 결과: `lib/blog-crawler-output.ts`와 route handlers로 `sitemap.xml`, `feed.xml`, `llms.txt`, `llms-full.txt`를 생성한다. 출력은 Step 0의 published-only manifest를 재사용하고, current version `content_hash`를 검증하며, preview/failed/unpublished/retracted 글은 제외한다. `llms-full.txt`는 공개된 글의 canonical Markdown만 싣고 source raw snapshot, 내부 evidence path, secret, private URL은 추가로 노출하지 않는다.
- 당시 검증: RED/GREEN focused `lib/blog-crawler-output.test.ts`, focused post-publish verification/public tests, `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`

### post-publish-seo-automation / Step 2: indexnow-discord-retryable-jobs (later pruned)

- 상태: completed
- 결과: 초기 adapter contract는 live caller가 없음을 재확인한 뒤 `auto-publish-code-pruning / Step 3`에서 모듈과 test를 제거했다. persistent worker가 lease, retry stop, operator audit을 계속 소유하며 IndexNow/Discord side effect는 새로 연결하지 않는다.
- 검증: 초기 RED/GREEN 뒤, pruning 단계에서 `docker compose --profile tools run --rm --build hlog-migrate npm run test:worker`로 worker retry/lease 동작을 확인한다.

### post-publish-seo-automation / Step 3: content-hash-reconciliation (later pruned)

- 상태: completed
- 결과: 당시에는 isolated reconciliation contract를 검증했으나, live caller가 없음을 재확인한 뒤 `auto-publish-code-pruning / Step 2`에서 모듈과 test를 제거했다. Required publish adapter의 per-publish Markdown `content_hash` 검증은 유지한다.
- 검증: 초기 RED/GREEN 뒤, pruning 단계에서 `node --no-warnings --test --experimental-strip-types lib/blog-required-publish-job-adapter.test.ts`로 남은 required verification을 확인한다.
- 완료 후 주제 수집 phase로 이동했다.

## 현재 주제 수집 진행 상태

### topic-research-generation / Step 0: source-collector-and-ranking

- 상태: completed
- 결과: `lib/blog-topic-research.ts`와 테스트로 topic source type, source role, ranking score, duplicate URL suppression, source cache TTL, daily source limit, `source_fetch` usage event contract를 고정했다. GeekNews/HN/Reddit 같은 discovery/reaction source는 높은 점수를 받아도 claim source로 승격하지 않는다. 실제 외부 수집, research pack 생성, 글 생성, 발행은 아직 수행하지 않는다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`
- 완료 후 `topic-research-generation / Step 1: research-pack-boundary`로 이동했다.

### topic-research-generation / Step 1: research-pack-boundary

- 상태: completed
- 결과: `lib/blog-topic-research.ts`와 테스트로 topic candidate를 비공개 research pack, post source record, source snapshot으로 묶는 contract를 고정했다. snapshot은 원문 전체 저장을 거부하고 짧은 excerpt, summary, claim metadata, hash만 남긴다. official/original source가 없으면 strong claim support를 통과하지 못한다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`
- 완료 후 `topic-research-generation / Step 2: apply-to-me-context-ledger`로 이동했다.

### topic-research-generation / Step 2: apply-to-me-context-ledger

- 상태: completed
- 결과: `lib/blog-topic-research.ts`와 `lib/blog-content-model.ts` 테스트로 `personal_context_items`와 `apply_to_me_results` contract를 고정했다. `allowed_usage`, `public_safe`, 5개 article mode(`experiment`, `applied_analysis`, `document_analysis`, `project_record`, `ops_incident`)를 기록하고, ledger에 없는 직접 경험 표현, forbidden/private context, evidence 없는 experiment mode는 generation 전 `failed_generation`으로 차단한다. Generation input에는 public-safe context summary만 전달한다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`, RED focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, `npm run typecheck`
- 완료 후 `topic-research-generation / Step 3: claim-verification-source-policy`로 이동했다.

### topic-research-generation / Step 3: claim-verification-source-policy

- 상태: completed
- 결과: `lib/blog-topic-research.ts`와 `lib/blog-content-model.ts` 테스트로 `article_claims`, `quality_gate_results`, factual/opinion claim 분리, source/evidence 필수 정책, discovery/reaction source만 있는 강한 claim 차단, source contradiction failure를 고정했다. 긴 evidence quote는 저장하지 않는다. 실제 외부 source verification, LLM 생성, 발행은 아직 수행하지 않는다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`, RED focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-topic-research.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`
- 완료 후 `auto-article-generation / Step 0: article-output-schema`로 이동했다.

## 현재 자동 글 생성 진행 상태

### auto-article-generation / Step 0: article-output-schema

- 상태: completed
- 결과: `lib/blog-article-generation.ts`와 `lib/blog-content-model.ts` 테스트로 LLM writer output schema, required field gate, public-route compatible slug/tag normalization, source/evidence-backed factual claim check, `publish_decision=block` private failure, `publish` result as `ready_to_publish` draft only를 고정했다. 당시 test-only `post_generation_runs` mirror도 추가했으나 live migration/persistence가 없어 `runtime-contract-pruning / Step 4`에서 제거했다. 실제 LLM 호출, DB 저장, 공개 발행 side effect는 추가하지 않았다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-article-generation.test.ts`, RED focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-article-generation.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`, `npm run typecheck`

### auto-article-generation / Step 1: persona-and-mode-selection

- 상태: completed
- 결과: `lib/blog-article-generation.ts`와 테스트로 `experiment` mode가 concrete experiment evidence path 없이 통과하지 못하도록 고정했다. 당시 caller-free `createArticleGenerationRunRecord`가 `post_generation_runs` 형태를 만들었지만 live persistence가 없어 `runtime-contract-pruning / Step 4`에서 제거했다. Persona는 style/version 경계이며 factual claim verification을 대체하지 않는다. 실제 LLM 호출, DB 저장, 공개 발행 side effect는 추가하지 않았다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-article-generation.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-article-generation.test.ts`, `npm run test`, `npm run typecheck`

### auto-article-generation / Step 2: quality-gate-publish-decision

- 상태: completed
- 결과: `lib/blog-article-generation.ts`와 테스트로 `unsafe_claim`, `privacy_risk`, `no_evidence`, `weak_sources`, `duplicate_topic`, `style_drift`를 publish quality gate failure로 기록하는 contract를 고정했다. Gate failure는 `quality_gate_results`에 남고 `failed_generation`/private 상태를 유지한다. 통과한 output도 `ready_to_publish` draft content까지만 만들며 `ready_to_publish -> published` 직접 전환, LLM 호출, DB 저장, 공개 발행 side effect는 추가하지 않았다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-article-generation.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-article-generation.test.ts`, `npm run test`, `npm run typecheck`, `npm run build`

### auto-article-generation / Step 3: daily-cron-draft-to-publish

- 상태: completed
- 결과: `lib/blog-daily-auto-article.ts`와 테스트로 collect/rank/research/apply/generate/validate/create version/required publish jobs/published 전환을 하나의 bounded daily pipeline contract로 연결했다. 같은 daily cron이 중복 실행돼도 하루 1회만 published 상태가 되고, `no_topic`, `weak_sources`, `budget_exceeded`, required publish job retry limit 초과는 public route에 글을 만들지 않는다. 실제 외부 LLM/API 호출과 공개 발행 side effect는 `generateArticle`, `runRequiredPublishJob` adapter 뒤에 둔다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-daily-auto-article.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-daily-auto-article.test.ts`, `npm run typecheck`

## 다이어그램 asset 자동화 완료 상태

### diagram-assets-automation / Step 0: diagram-trigger-policy

- 상태: completed
- 결과: `lib/blog-diagram-assets.ts`와 테스트로 diagram trigger policy contract를 고정했다. Published current version 글 중 topic이 `architecture`, `workflow`, `infra`, `data-flow`인 경우에만 retryable `diagram` publish job을 예약하고, `diagramGenerationMax` quota 초과 시 job을 만들지 않는다. Diagram 생성 실패는 retryable failure로 기록해서 글의 `published` 상태를 유지하며, required publish 검증과 분리한다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-diagram-assets.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-diagram-assets.test.ts`
- 완료 후 `diagram-assets-automation / Step 1: diagram-asset-storage`로 이동했다.

### diagram-assets-automation / Step 1: diagram-asset-storage

- 상태: completed
- 결과: `lib/blog-content-model.ts`의 `post_assets` contract와 `lib/blog-diagram-assets.ts`의 `storeDiagramAsset`으로 diagram asset 저장 경계를 고정했다. Asset은 current published post version에 묶이고, public-safe `/blog-assets/` path, alt text, `generated_by`를 요구한다. Private workspace path, 내부 host, credential-like text는 거부한다. 삭제/교체는 `recordDiagramAssetAuditAction`으로 감사 가능한 기록을 남긴다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-diagram-assets.test.ts`, GREEN focused `node --no-warnings --test --experimental-strip-types lib/blog-diagram-assets.test.ts`, focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts`
- 완료 후 `diagram-assets-automation / Step 2: article-diagram-insertion-gate`로 이동했다.

### diagram-assets-automation / Step 2: article-diagram-insertion-gate

- 상태: completed
- 결과: `post_assets`에 `status`, `asset_hash`, `verified_at` 경계를 추가하고, 저장 시 기대 SHA-256과 검증 SHA-256이 일치한 asset만 `ready`로 만든다. Public renderer는 current published version의 검증된 최신 diagram 하나만 첫 H2 뒤 또는 첫 paragraph 뒤에 `<figure>`로 출력한다. Missing, failed, invalid hash, 이전 version asset은 생략하며 canonical Markdown/HTML/content hash는 바꾸지 않는다.
- crawler: Markdown/feed/llms output에는 diagram 설명을 추가로 반복하지 않는다.
- 검증: RED focused `node --no-warnings --test --experimental-strip-types lib/blog-content-model.test.ts lib/blog-diagram-assets.test.ts lib/blog-public.test.ts lib/blog-crawler-output.test.ts`, GREEN focused 동일 명령 32/32 통과. 전체 `npm run test` 100/100, `npm run lint`, `npm run typecheck`, `npm run build`도 통과했다.
- runtime integration 후속 기록은 phase registry를 따른다.

## 현재 runtime 통합 phase

### blog-runtime-integration

현재 contract-only 구현을 local Compose의 실제 persistence vertical slice로 연결한다.

#### Step 0: postgres-schema-and-migration-runner

- 상태: completed
- 결과: `pg` driver, `migrations/001_blog_core.sql`, `scripts/blog-migrations.mjs`, profile-gated `hlog-migrate` service를 추가했다. 첫 migration은 `vector` extension과 다음 repository 단계가 사용할 핵심 6개 table만 만든다.
- 검증: schema 없는 격리 DB의 RED, migration 적용 후 extension/table/version 확인, 두 번째 실행 `applied=0`, `npm run test`, `npm run typecheck`, `npm run lint` 통과.
- 운영 경계: local Compose에만 적용했으며 OCI DB, repository, public route는 변경하지 않았다.
- 다음 실행 대상: `blog-runtime-integration / Step 1: postgres-blog-repository`.

#### Step 1: postgres-blog-repository

- 상태: completed
- 결과: `lib/blog-postgres-repository.ts`에 핵심 6개 table의 최소 aggregate 저장과 published-current 공개 조회 adapter를 추가했다. 저장은 post/version/current version과 tag/source/asset/publish job을 한 transaction으로 처리하고, 공개 조회는 기존 domain selector를 재사용한다.
- 검증: 실제 local PostgreSQL에서 missing module RED, published/preview/failed 분리와 연관 데이터 조회 GREEN, related write unique failure 시 current version과 새 version rollback GREEN, `npm run test`, `npm run typecheck`, `npm run lint` 통과.
- 운영 경계: 정적 public route store, OCI DB, worker, provider, scheduler, public publish는 변경하지 않았다.
- 다음 실행 대상: `blog-runtime-integration / Step 2: db-backed-public-read-path`.

#### Step 2: db-backed-public-read-path

- 상태: completed
- 결과: `lib/blog-public-source.ts`의 공통 PostgreSQL loader를 `/blog`, 상세, Markdown, sitemap/feed/llms, search에 연결했다. Production surface는 정적 fixture import를 제거하고 request-time dynamic rendering을 사용하며 DB failure를 fixture fallback으로 숨기지 않는다. Crawler 절대 URL은 Nginx 내부 host 대신 `HLOG_PUBLIC_BASE_URL`을 사용한다.
- 검증: production surface의 static fixture import RED, 공통 loader GREEN, 실제 local PostgreSQL의 DB-only published 글이 public/crawler/search에 반영되는 GREEN, draft/failed/corrected/retracted 제외, local Next/Nginx 목록·상세·Markdown·sitemap·search smoke, `npm run test`, `npm run typecheck`, `npm run lint`, 권한 허용 `npm run build` 통과.
- 운영 경계: worker, OCI runtime, provider, scheduler, 실제 공개 발행은 변경하지 않았다.
- 다음 실행 대상: `blog-runtime-integration / Step 3: persistent-worker-once-runner`.

#### Step 3: persistent-worker-once-runner

- 상태: completed
- 결과: `lib/blog-persistent-worker.ts`와 `scripts/blog-worker.mjs`로 queued/retrying job을 최대 한 건 claim하고 종료하는 PostgreSQL-backed `--once` worker를 추가했다. 성공은 `succeeded`, required 실패는 post의 `failed_publish`/`failed_verification`, retryable 실패는 3회 한도까지 `retrying` 후 terminal `failed`로 transaction 저장한다.
- 검증: missing module RED, required adapter 예외 RED, retry/terminal RED 뒤 실제 local PostgreSQL GREEN 3/3, `npm run typecheck`, `npm run lint`, `docker compose --profile worker config --quiet`, worker image build와 idle `--once` smoke 통과.
- 운영 경계: 외부 API adapter는 비활성화했고 polling, cron, OCI runtime, public publish는 변경하지 않았다.
- 다음 실행 대상: `blog-runtime-integration / Step 4: local-end-to-end-dry-run`.

#### Step 4: local-end-to-end-dry-run

- 상태: completed
- 결과: `lib/blog-local-dry-run.ts`, `scripts/blog-local-dry-run.mjs`, Compose `dry-run` profile을 추가했다. 고정된 fake topic으로 성공/실패 aggregate를 DB에 저장하고 required job을 처리한다. 모든 required job이 성공한 current version만 `published`로 전환하며, required failure는 `failed_publish`로 남긴다.
- public 검증: 성공 글은 Nginx를 통해 HTML, Markdown, sitemap, feed, llms에 같은 slug/version/hash로 노출되고 실패 글은 404이며 crawler output에도 포함되지 않는다.
- 검증: worker publish-transition RED와 dry-run missing-module RED를 각각 확인했다. PostgreSQL 통합 테스트 5/5, `docker compose --profile dry-run run --rm --build hlog-dry-run`, 전체 `npm run test` 103 pass/8 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, 기본/worker/dry-run Compose config가 통과했다.
- 운영 경계: deterministic local fixture와 fake adapter만 사용했다. 외부 provider, scheduler, OCI runtime, production domain, 실제 공개 발행은 변경하지 않았다.
- 다음 실행 대상: `auto-publish-ops-hardening / Step 1: persistent-job-lock-and-retry-stop`.

1. `postgres-schema-and-migration-runner`: completed. PostgreSQL schema, vector extension, migration version과 재실행 안정성을 local DB에서 검증했다.
2. `postgres-blog-repository`: completed. Current domain contract를 재사용하는 최소 DB read/write adapter와 transaction rollback을 local PostgreSQL에서 검증했다.
3. `db-backed-public-read-path`: completed. 정적 production store를 공통 DB-backed published-only route/crawler/search source로 교체했다.
4. `persistent-worker-once-runner`: completed. DB job 최대 한 건을 claim하고 성공/실패/retry 결과를 저장한 뒤 종료하는 manual runner로 교체했다.
5. `local-end-to-end-dry-run`: completed. Fake provider로 DB write부터 Nginx public/crawler surface까지 local vertical slice를 검증했다.

실제 provider, cron, OCI runtime 변경, public publish는 이 phase에 포함하지 않는다. `auto-publish-ops-hardening` 완료 단계에서 사용자 승인 후 canary로 활성화한다.

## 도메인 적용 전 공개 사이트 품질 강화

### 2026-07-27 리뷰 기준선

- `npm run test`: 165개 중 153개 통과, `DATABASE_URL`이 필요한 12개는 skip, 실패 0개.
- `npm run lint`, `npm run typecheck`, `npm run build`: 통과.
- Home, Portfolio, Resume는 데스크톱과 좁은 뷰포트에서 확인했다.
- Blog의 DB-backed 실화면은 현재 로컬 `DATABASE_URL` 부재로 확인하지 못했으므로 최종 품질 게이트에서 실제 DB 연결 smoke가 필요하다.

### 확인된 출시 전 격차

- Home의 `8+`, Portfolio의 실제 프로젝트 6개, 미사용 통계의 `5+` 불일치는 Step 2에서 실제 project data source로 통일하고 미사용 통계를 제거해 해결했다.
- Resume의 불일치하던 이력서/자기소개서 다운로드 표면은 Step 5에서 안전한 일반화 원본이 없음을 확인하고 기존 PDF, CTA, API를 함께 제거해 해결했다.
- Step 0에서 조직 식별자와 내부 흐름은 일반화, 상세 성과 수치는 근거 확인 전 공개 보류, 프로필 사진과 GitHub는 공개, 이메일과 Contact form은 비공개로 확정했다.
- 기존 PDF 2페이지의 금지 정보 검수는 통과했지만 조직 식별자를 일반화할 안전한 교체 원본이 없어 public asset 자체를 제거했다. 새 PDF는 일반화와 `이력서` filename 정렬 후에만 다시 공개한다.
- 중앙 교차 타임라인의 데스크톱 공백과 모바일 폭 문제는 Step 3에서 Featured 2개와 경력 프로젝트 grid로 교체해 해결했다.
- Portfolio 상세의 조직 식별자, 근거 미확인 수치, 중복 architecture, 문제-판단-결과 index fallback은 Step 4에서 공개 안전한 데이터와 단일 architecture surface로 교체해 해결했다.
- Resume의 긴 소개와 기술 목록 뒤에 밀리던 경력은 Step 5에서 두 문단 요약 바로 뒤로 이동하고 기술 목록을 압축해 해결했다.
- 공통 metadata, canonical, JSON-LD, robots, OG/Twitter 자산과 정적 페이지·Portfolio 상세를 포함하는 sitemap은 Step 8에서 완성했다.
- Skip link는 Step 1에서, 검색 focus-visible·활성 필터 의미·Blog loading/error/empty 상태는 Step 6에서 보강했다.
- 회전 문구, `ScrollRevealItem`, PDF 다운로드 타이머는 정보 가치보다 client JavaScript와 유지보수 비용이 커서 해당 단계에서 제거했다.

### Phase: public-site-quality-hardening

목표는 전면 재디자인이 아니라 공개 신뢰도, 채용 담당자의 스캔 속도, 접근성, SEO, 개인정보 안전성을 높이는 것이다. 새 UI/Markdown/theme 의존성을 추가하지 않고 장식성 client code를 제거해 순 코드량 감소를 우선한다.

0. `public-content-approval-and-privacy-audit`: completed. 공개 결정을 기록하고 PDF 2페이지와 profile/public UI data를 검수했다.
1. `shared-shell-accessibility-baseline`: completed. 키보드에 노출되는 skip link와 focus 가능한 main target을 추가하고, 모바일 메뉴 Escape 닫기/포커스 복귀, 공통 container 폭, 승인된 dark-only theme 범위를 고정했다. Focused RED/GREEN, 전체 test/lint/typecheck/build, Chrome 320/390/768/1440px 검증을 통과했다.
2. `home-evidence-first-simplification`: completed. `projects.length`와 공개 collection의 대표 프로젝트를 사용하고, radar/rotator와 미사용 통계·스타일을 제거했다. GitHub와 Blog CTA를 제공하되 이메일과 DB-backed 최신 글 조회는 추가하지 않았다. Focused RED/GREEN, 전체 test/lint/typecheck/build, Chrome 320/390/768/1440px 검증을 통과했다.
3. `portfolio-list-scanability`: completed. 승인된 project collection을 Featured 2개와 경력 프로젝트 4개 grid로 나누고, 모든 card를 기간-역할-핵심 판단-검증된 결과 순서로 통일했다. 조직 식별자와 근거 미확인 수치를 목록에서 제외하고 장식성 `ScrollRevealItem`과 전용 CSS를 제거했다. Focused RED/GREEN, 전체 test/lint/typecheck/build, 6개 상세 route HTTP 200, Chrome 320/390/768/1440px 검증을 통과했다.
4. `portfolio-detail-clarity`: completed. 조직 식별자와 근거 미확인 수치, 내부 흐름을 일반화하고, role과 문제-판단-결과를 architecture보다 먼저 배치했다. index 기반 approach/result fallback을 제거하고 프로젝트마다 하나의 architecture surface만 렌더링하며, workflow diagram은 focus 가능한 contained horizontal scroll로 단순화했다. Focused RED/GREEN 11/11, 전체 175 tests(163 pass, DB 12 skip), lint/typecheck/build, 신규 6개 route HTTP 200와 폐기 6개 route HTTP 404, Chrome 320/390/768/1440px 검증을 통과했다.
5. `resume-scanability-and-download-contract`: completed. 소개를 두 문단·70자 폭으로 줄이고 경력을 기술/학력보다 앞에 배치했으며 조직 식별자와 근거 미확인 수치를 일반화했다. 안전한 교체 원본이 없는 기존 PDF와 CTA/API, timer/cooldown 및 download 전용 코드를 제거했다. Focused RED/GREEN 3/3, 전체 171 tests(159 pass, DB 12 skip), lint/typecheck/build, Chrome 320/390px overflow 검증을 통과했다.
6. `blog-discovery-resilience`: completed. 검색 입력에 focus-visible과 보이는 2자 최소 안내를 연결하고 태그 navigation의 선택 상태를 `aria-current`와 시각 스타일로 표시했다. 전체/태그/검색 0건을 구분하고 `/blog` loading/error 경계를 추가했으며 DB 오류를 fixture로 숨기지 않는다. Focused RED/GREEN 14/14, 전체 175 tests(163 pass, DB 12 skip), lint/typecheck/build, 실제 DB 목록 200·빈 검색 200/0건·rate limit 429와 격리 DB 장애 Chrome 검증을 통과했다.
7. `blog-detail-readability`: completed. 본문을 최대 72ch로 제한하고 모바일 제목 줄바꿈, heading/paragraph/code 간격, 키보드로 접근 가능한 code block overflow를 보강했다. 글 모드·출처 역할·목록/출처/Markdown 문구를 한국어로 정리하고, 저장 HTML 주입 없이 실제 공개 compatibility fixture가 사용하는 inline code만 렌더러에 추가했다. Focused RED/GREEN 10/10, 전체 179 tests(167 pass, DB 12 skip), lint/typecheck/build, 실제 DB 게시글 Chrome 390/1440px 검증을 통과했다.
8. `seo-and-crawler-foundation`: completed. Request-time `metadataBase`, title template과 OG/Twitter 기본값, 모든 공개 page family의 metadata/canonical, 안전한 React data 기반 Person/WebSite/BlogPosting JSON-LD, favicon, 1200x630 PNG OG image, robots를 추가했다. Sitemap route는 정적·Portfolio 전체와 published Blog만 조합하고 feed/llms는 Blog-only로 유지한다. Production origin은 명시적인 public HTTPS `HLOG_PUBLIC_BASE_URL`만 허용하고 `/projects` 두 route는 308로 전환했다. Focused RED/GREEN 8/8, 전체 185 tests(173 pass, DB 12 skip), lint/typecheck/build와 production container의 canonical 6개 family, JSON-LD, sitemap 11개 entry, crawler boundary, asset, redirect HTTP smoke를 통과했다.
9. `public-launch-quality-gate-and-doc-sync`: completed. 전체 gate, DB-backed Blog smoke, 데스크톱/모바일/키보드/Lighthouse/개인정보 검증 후 실제 구현 상태에 맞춰 문서를 동기화했다.
10. `career-content-evidence-alignment`: completed. 근거가 확인된 현재 경력 Featured 3건과 기존 경력 성과를 공개 copy에 반영하고, Go 자동화는 개인 프로젝트로 분리했다. Resume의 도구명과 기술 범위를 정렬했으며 원본 PDF와 조직 식별자는 공개하지 않고 Home 기술 레이더를 유지했다. Focused test 15/15, 전체 181 pass/12 DB skip, lint/typecheck/build, 12개 production HTTP route와 content smoke가 통과했다.

### 확정된 공개 기본안

- 공개 초기 theme은 dark-only로 두고, light theme을 유지하려면 classname 부분 selector 보정이 아닌 별도 token refactor로 분리한다.
- Contact form은 만들지 않는다. GitHub는 공개하고 이메일은 노출하지 않는다.
- canonical route는 `/portfolio`로 두고 `/projects`는 308 영구 redirect로 유지한다.
- 승인되지 않은 조직 식별자와 내부 흐름은 일반화하고 상세 성과 수치는 근거 자료가 확인된 경우에만 공개한다.
- 프로필 사진은 유지한다. PDF는 안전한 일반화 교체본이 준비되고 전 페이지 검수와 `이력서` 명칭 통일을 마치기 전까지 공개하지 않는다.
- Home은 DB-backed 최신 글을 조회하지 않고 Blog 링크만 제공해 DB 장애와 첫 화면을 분리한다.
- Markdown package, 목차, 코드 복사, analytics는 실제 공개 콘텐츠 요구가 생기기 전에는 추가하지 않는다.

### 실행 경계

- Steps 0-10은 완료했다.
- 다음 실행 대상은 `terraform-infrastructure-adoption / Step 2: adopt-existing-resources-with-no-change-plan`이다. Steps 0-1의 inventory와 공유 root 코드화는 완료했으며 backend bootstrap과 import는 별도 승인 후 진행한다.
- Step 8은 public HTTPS origin 하나로 metadata, canonical, JSON-LD, robots, OG/Twitter, 정적·Portfolio·published Blog sitemap을 정렬하고 redirect source와 비공개 Blog가 crawler surface에 섞이지 않게 했다. Production container에서 공개 metadata와 308 redirect를 실제 HTTP로 검증했다.
- 이 phase는 도메인 구매, DNS/TLS, OCI mutation, signal collection, persona activation, 09:00 KST timer 활성화를 수행하지 않는다.
- Production behavior를 바꾸는 Steps 1-8과 Step 10은 각각 TDD RED -> GREEN -> REFACTOR와 가장 가까운 browser/gate 검증을 따른다.

## 현재 운영 안정화 phase

## Production activation 전 refactoring sequence

실제 HTTPS origin과 timer activation은 여전히 `auto-publish-ops-hardening / Step 4`의 승인 경계에 둔다. 다만 해당 외부 설정을 받기 전, 아래 local refactoring phase를 순서대로 완료한다. 각 phase는 다음 phase의 전제일 뿐 OCI, domain, timer를 활성화하지 않는다.

1. `public-read-boundary-hardening / Step 0`: aggregate public read를 SQL에서 published current version으로 제한한다. private draft/version을 public web process가 불필요하게 읽지 않아야 하며 privacy scanner는 유지한다.
2. `search-runtime-bounds / Step 0`: process-local search history/cache/ephemeral usage state를 bounded하게 만든다. durable PostgreSQL usage ledger와 published-only cached result filtering은 유지한다.
3. `container-least-privilege / Step 0-1`: migration/worker/dry-run image를 rootless production dependency runtime으로 만들고, 모든 consumer 부재를 확인해 unused Redis Compose service를 제거했다. Redis volume 삭제나 OCI mutation은 이 phase 범위가 아니다.
4. `release-input-hardening / Steps 0-1`: canonical public origin validation을 metadata/crawler와 required publish verification에 공통화했다. credentialed, private, special-use origin은 production에서 fetch 전에 차단하며 internal worker fetch origin은 분리해 유지한다. Node, Nginx, pgvector, Hermes release base image는 confirmed multi-architecture manifest digest로 pin했고 source artifact/rollback reference를 runbook에 기록했다. lockfile-only production review는 통과했지만 registry audit은 dependency metadata를 전송하므로 별도 사용자 승인 후에만 실행한다.
5. `integration-test-gate-hardening / Step 0`: 기존 PostgreSQL integration suite를 fail-fast aggregate command로 묶고 ephemeral pgvector 기반 GitHub Actions에서 기본 앱 gate와 함께 실행한다. 새 runtime service나 production secret은 추가하지 않는다.
6. `auto-publish-flow-simplification / Step 0`: generation pipeline의 test-only inline publish/retry 분기를 제거하고 production과 동일하게 private `publishing` aggregate 저장까지만 수행한다. 생성 slug는 단일 indexed PostgreSQL 존재 조회로 persistence 전에 중복을 차단하고, required job/retry/public 전이는 persistent worker만 소유한다.
7. `auto-publish-code-pruning / Steps 1-6`: durable persistence 뒤의 test-only mutable mirror와 unused reconciliation, unwired retry executor, persona learning, performance signal, failure pattern을 제거했다. Persistent worker는 retry limit, lease, retry stop, operator audit을 계속 소유하고 quality gate와 privacy scanner도 유지한다.
8. `generation-integrity-hardening / Steps 0-2`: Step 0에서 existing claim verifier를 daily persistence 전에 연결했고, Step 1에서 Hermes writer의 tool capability와 model override를 제거해 `gpt-5.6-sol` 단일 경로를 고정했다. Step 2에서 redacted quality-gate 실패 단계와 사유를 새 persistence 없이 one-shot 결과까지 전달했다.
9. `search-runtime-alignment / Steps 0-2`: Step 0에서 현재 keyword-only route의 fake embedding accounting을 제거했고, Step 1에서 blocked query의 PostgreSQL read를 막으면서 cache-hit published 재검증을 유지했다. Step 2에서 input draft와 submitted query를 분리하고 이전 요청의 늦은 success/error 응답을 무시해 표시 검색어와 결과를 일치시켰다. Future real embedding adapter와 related-post vector contract는 유지한다.
10. `runtime-contract-pruning / Steps 0-9`: live caller가 없는 legacy file loader, post-publish verification facade, diagram 계획·저장·실패·감사 helper, admin action, test-only model mirror, public fixture/repository write API와 중복 slug proxy를 제거했다. Confirmed-unused worker mode/egress와 Compose/systemd의 동일 runtime override도 제거했다. DB-backed public/crawler/retract/audit/rendering, image-owned runtime defaults, scheduler egress, OAuth preflight 경계는 유지한다.
11. `public-surface-refactor-pruning / Steps 0-1`: Step 0에서 legacy `/projects` route component를 Next native permanent redirect로 대체했다. Step 1에서 세 public blog surface의 날짜 표시와 목록·상세의 한국어 article-mode label을 작은 presentation module로 통합했다. 새 date dependency나 generic UI utility는 추가하지 않았다.

1-11은 완료됐다. Terraform Steps 0-1의 inventory와 공유 root 코드화도 완료했고, 다음 실행 대상은 별도 backend/import 승인 후 `terraform-infrastructure-adoption / Step 2`다. 이 sequence의 완료는 production activation 승인이나 domain/TLS/timer 활성화를 뜻하지 않는다. 모든 phase 완료 후에도 `auto-publish-ops-hardening / Step 4`의 real HTTPS origin, privacy 목록, public smoke, 09:00 KST timer 승인 gate를 그대로 따른다.

### generation-integrity-hardening / Step 0: claim-verifier-runtime-wiring

- 상태: completed
- 결과: daily pipeline이 writer validation 뒤 normalized claim을 기존 `verifyArticleClaims`와 같은 run의 verified `postSources`로 검사한다. Unknown/discovery-only/contradicted/unsupported factual claim은 post/version 생성과 private persistence 전에 차단하며 opinion, privacy, article quality 계약은 유지한다.
- 검증: unknown source persistence RED, focused GREEN 27/27, 전체 `npm run test` 174개 중 162 pass/12 DB skip, `npm run typecheck`, `npm run lint`, `npm run build` 통과.
- 운영 경계: 새 verifier/table/external call, OCI/provider/timer/production DB 변경 없음.
- 다음 실행 대상: `generation-integrity-hardening / Step 1: hermes-no-tool-enforcement`.

### generation-integrity-hardening / Step 1: hermes-no-tool-enforcement

- 상태: completed
- 결과: Hermes writer는 `--safe-mode --toolsets context_engine`으로 실행해 tool definition 0개를 강제한다. `HLOG_HERMES_MODEL`과 factory `model` override를 제거하고 provider 내부의 `openai-codex`/`gpt-5.6-sol` 단일값을 invocation과 usage 검증에 사용한다. Child process에서는 `HERMES_KANBAN_TASK` 상속을 제거해 kanban toolset 자동 추가도 차단한다.
- RED: 기존 invocation에 safe mode가 없고 environment/factory override가 각각 `env-override`, `caller-override`를 전달하는 focused 2 failure와 kanban 환경 변수 제거 helper 부재를 확인했다.
- 검증: focused GREEN 6/6, 설치된 Hermes의 network-free tool/plugin/context compressor schema 0개 smoke, 전체 `npm run test` 176개 중 164 pass/12 DB skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: 실제 Hermes/OAuth/model 호출, OCI 설정, timer, production DB를 변경하지 않았다.
- 다음 실행 대상: `generation-integrity-hardening / Step 2: quality-gate-failure-reason-handoff`.

### generation-integrity-hardening / Step 2: quality-gate-failure-reason-handoff

- 상태: completed
- 결과: article validation과 claim verification 실패가 `generation_failed`를 유지하면서 선택적 `failure` field에 단계와 기존 redacted gate name/message만 담아 one-shot operator JSON까지 전달한다. 성공 결과와 exit code, usage ledger, persistence 호출은 바꾸지 않았다.
- RED: duplicate, privacy, unsupported claim이 모두 generic result로 축약되고 operator output helper가 없는 focused 4 failure를 확인했다.
- 검증: focused GREEN 21/21, 전체 `npm run test` 178개 중 166 pass/12 DB skip, `npm run typecheck`, `npm run lint`, `npm run build`, JSON parse, `git diff --check` 통과.
- 운영 경계: raw writer output, claim text, URL, 전체 gate record를 출력하지 않았고 DB table/migration/durable quality history, 실제 provider 호출, OCI/timer/domain 변경을 추가하지 않았다.
- 다음 local 실행 대상: `search-runtime-alignment / Step 0: keyword-search-without-fake-embedding`.

### search-runtime-alignment / Step 0: keyword-search-without-fake-embedding

- 상태: completed
- 결과: public `/api/search` route에서 `keyword-only`/`h-log-local` fake embedding adapter와 그 adapter에만 필요했던 route-level budget/ledger wiring을 제거했다. 실제 provider가 없는 현재 route는 existing keyword fallback만 사용하며 embedding `usage_events` row를 만들지 않는다. Optional real adapter의 budget/ledger contract와 related-post vector 계산은 유지했다.
- RED: route source에 `localKeywordOnlyEmbeddingAdapter`가 남아 있어 fake embedding accounting 회귀 테스트 1건이 기대한 이유로 실패했다.
- 검증: focused GREEN 14/14, 전체 `npm run test` 179개 중 167 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build` 통과.
- 운영 경계: schema, dependency, environment, external provider, OCI, timer를 변경하지 않았다.
- 다음 local 실행 대상: `search-runtime-alignment / Step 1: guard-before-public-store-load`.

### search-runtime-alignment / Step 1: guard-before-public-store-load

- 상태: completed
- 결과: public `/api/search` route가 PostgreSQL store를 미리 읽지 않고 existing handler에 loader를 전달한다. Handler는 short, abnormal, duplicate, rate-limited request를 loader 호출 0회로 차단하고, allowed request에서 한 번 읽는다. Cache hit는 current published store를 다시 읽어 retracted post를 제거한다.
- RED: lazy loader를 전달한 focused test가 handler의 eager `input.store.posts` 접근에서 실패했다.
- 검증: focused GREEN 15/15, 전체 `npm run test` 180개 중 168 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, JSON parse, `git diff --check` 통과.
- 운영 경계: SQL, cache policy, request history 상한, client IP trust, schema, dependency, environment, OCI, timer를 변경하지 않았다.
- 다음 local 실행 대상: `search-runtime-alignment / Step 2: submitted-query-ui-consistency`.

### search-runtime-alignment / Step 2: submitted-query-ui-consistency

- 상태: completed
- 결과: 검색 input draft는 계속 편집할 수 있게 두고 결과 상태에는 제출 당시 query snapshot을 표시했다. 각 요청에 증가하는 request id를 부여해 이전 요청의 늦은 success/error 응답이 최신 제출 결과를 덮어쓰지 않게 했다. 새 state framework, request queue, dependency는 추가하지 않았다.
- 검증: focused RED 6 pass/1 fail과 같은 focused GREEN 7/7, 전체 `npm run test` 181개 중 169 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다. 임시 local PostgreSQL과 개발 서버에서 1440x1100 desktop, 390x844 mobile을 렌더링하고 Enter 제출 후 focus 유지, draft/submitted 분리, 최신 응답 뒤 이전 응답 무시, mobile input/button 경계를 확인했다.
- 운영 경계: schema, dependency, API response, search guard/cache 정책, environment, OCI, timer를 변경하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 0: remove-legacy-file-blog-loader`.

### runtime-contract-pruning / Step 0: remove-legacy-file-blog-loader

- 상태: completed
- 결과: repository-wide import/caller와 script/content migration 경로를 다시 확인했다. 전용 테스트 외 runtime, import command, fixture consumer가 없어 `lib/blog.ts`와 `lib/blog.test.ts` 315줄을 삭제하고 관련 문서의 import/transition 지원 표현을 정리했다.
- 검증: 동작 변경 없는 삭제이므로 기존 characterization 32/32를 삭제 전에 확인했다. 삭제 후 public/crawler/search/SQL selector focused 29/29, 전체 `npm run test` 178개 중 166 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: 기존 콘텐츠, DB/public source, route, dependency, 운영 설정은 변경하지 않았다. 대체 loader나 import CLI도 추가하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 1: shrink-post-publish-verification-contract`.

### runtime-contract-pruning / Step 1: shrink-post-publish-verification-contract

- 상태: completed
- 결과: `lib/blog-post-publish-verification.ts`에서 live caller가 없던 public-surface verification, verification job 생성, failure-decision contract를 전용 테스트와 함께 제거했다. public crawler route가 사용하는 published-current manifest builder와 type은 유지했다.
- 검증: 삭제 전 characterization 13/13, 삭제 후 crawler/required adapter/persistent worker focused 10/10, 전체 `npm run test` 174개 중 162 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, JSON parse, `git diff --check`가 통과했다.
- 운영 경계: required publish adapter의 pre/post-publish 검증, persistent worker의 lease/retry/state 전이, content model, crawler output, schema, dependency, environment, OCI, timer를 변경하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 2: shrink-diagram-asset-contract`.

### runtime-contract-pruning / Step 2: shrink-diagram-asset-contract

- 상태: completed
- 결과: repository-wide caller를 다시 확인해 `lib/blog-diagram-assets.ts`에서 public renderer가 사용하는 `isRenderableDiagramAsset`과 입력 type만 유지했다. 전용 테스트 외 caller가 없던 diagram generation planning, storage, failure, audit helper와 type을 전용 테스트와 함께 제거했다.
- 검증: 삭제 전 characterization 16/16, 삭제 후 public rendering focused 7/7, 전체 `npm run test` 165개 중 153 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, JSON parse, removed-symbol scan, `git diff --check`가 통과했다.
- 운영 경계: 현재 post version, `ready` status, SHA-256 asset hash, verified timestamp, figure insertion 위치를 유지했다. `post_assets` row, 기존 SVG, schema, dependency, environment, OCI, timer는 변경하지 않았고 새 generation/storage pipeline도 추가하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 3: shrink-admin-contract`.

### runtime-contract-pruning / Step 3: shrink-admin-contract

- 상태: completed
- 결과: repository-wide caller를 다시 확인해 `lib/blog-admin.ts`에서 PostgreSQL repository가 사용하는 `retractAdminPost`, `AdminPostVisibilityInput`, 최소 store type만 유지했다. 전용 테스트 외 caller가 없던 preview, draft, publish, correction, unpublish, generic operational action 함수/type/test는 제거했다.
- 검증: 삭제 전 characterization 8/8, 삭제 후 focused 2/2, PostgreSQL integration 13/13, 전체 `npm run test` 159개 중 147 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: post status와 `admin_actions`의 transaction/rollback, audit text 검증, public/crawler/search/related 제거를 유지했다. `/admin`, auth, Discord command, 새 API, schema, dependency, environment, OCI, timer는 변경하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 4: remove-test-only-model-mirrors`.

### runtime-contract-pruning / Step 4: remove-test-only-model-mirrors

- 상태: completed
- 결과: repository-wide caller와 migrations `001`-`003`, repository query를 다시 확인했다. 실제 migration과 어긋난 `BLOG_CONTENT_MODEL_TABLES` table/field registry 및 field-list assertions, live caller와 persistence가 없던 `createArticleGenerationRunRecord` factory/input type/dedicated test를 제거했다.
- 검증: 삭제 전 characterization 35/35, 삭제 후 article/content-model/daily focused 33/33, 전체 `npm run test` 157개 중 145 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, phase JSON parse, removed-symbol scan, `git diff --check`가 통과했다.
- 운영 경계: migrations와 repository query를 DB schema source of truth로 유지했다. live domain record type, article validation, content hash, post 상태 전이, aggregate persistence, usage ledger는 변경하지 않았고 새 migration/table/registry/dependency/environment/OCI/timer도 추가하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 5: remove-test-only-public-data-fixture`.

### runtime-contract-pruning / Step 5: remove-test-only-public-data-fixture

- 상태: completed
- 결과: repository-wide caller를 다시 확인해 `lib/blog-public-data.ts`의 유일한 import가 inline-code 단위 테스트임을 확인했다. 해당 테스트는 같은 파일의 기존 `createStore`와 `createVersion` builder를 사용하도록 바꾸고 runtime caller가 없던 200줄 fixture를 삭제했다.
- 검증: 변경 전후 focused 7/7, 전체 `npm run test` 157개 중 145 pass/12 DB environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, phase JSON parse, removed-import scan, `git diff --check`가 통과했다.
- 운영 경계: PostgreSQL-backed public source, published-current selector, Markdown renderer와 inline-code 출력을 유지했다. 정적 fallback, shared fixture, DB/user content/schema/dependency/environment/OCI/timer 변경은 추가하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 6: remove-test-only-repository-write-apis`.

### runtime-contract-pruning / Step 6: remove-test-only-repository-write-apis

- 상태: completed
- 결과: repository-wide non-test caller가 없는 `savePublishJob`과 `savePublishVerification`을 public interface와 구현에서 제거했다. Publish-job setup은 한 `savePost` aggregate에 같은 logical key의 두 job을 넣는 경로로 바꾸고, rollback 8종의 verification setup은 test-local SQL로 한정했다. 중복된 test job builder도 제거했다.
- 검증: 변경 전 characterization 5/5, API가 남아 있다는 이유로 focused RED 1건, 삭제 후 같은 focused GREEN 5/5를 확인했다. 전체 `npm run test` 157개 중 145 pass/12 DB environment skip, pinned pgvector의 `npm run test:integration` 13/13, `npm run typecheck`, `npm run lint`, `npm run build`, phase JSON parse, removed-caller scan, `git diff --check`가 통과했다.
- 운영 경계: `savePost`, internal `insertPublishJob`, aggregate validation, migrations와 worker lease/retry/public transition은 변경하지 않았다. 새 production API, schema/data/dependency/environment/OCI/timer 변경은 추가하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 7: remove-redundant-blog-slug-proxy`.

### runtime-contract-pruning / Step 7: remove-redundant-blog-slug-proxy

- 상태: completed
- 결과: Blog detail 앞에서 published slug를 중복 조회하던 `proxy.ts`, `isPublicBlogSlug`, proxy 전용 source-shape assertion을 제거했다. `/blog` page와 loading UI를 `(index)` route group으로 묶어 목록 loading contract를 유지하면서 detail page가 기존 PostgreSQL published-current 조회와 `notFound()`로 missing/private HTTP 404를 직접 반환하게 했다.
- 검증: 변경 전 focused characterization 4/4와 production-like HTTP published 200, missing/private 404, Markdown 200/404를 확인했다. proxy 제거 직후 상위 loading boundary 때문에 missing/private가 200으로 스트리밍되는 RED를 확인하고, index-only loading boundary 적용 후 focused public/discovery 8/8, fake-provider public/crawler smoke, 전체 `npm run test` 156개 중 144 pass/12 DB environment skip, pinned pgvector `npm run test:integration` 13/13, `npm run typecheck`, `npm run lint`, `npm run build`, phase JSON parse, removed-symbol scan, `git diff --check`를 통과했다.
- 운영 경계: detail canonical metadata, `/blog/:slug.md` rewrite/route, crawler output, privacy scan, published-current DB query와 index loading/error UI를 유지했다. 대체 middleware/rewrite/fallback, schema/data/dependency/environment/OCI/timer 변경은 추가하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 8: prune-unused-worker-capabilities`.

### runtime-contract-pruning / Step 8: prune-unused-worker-capabilities

- 상태: completed
- 결과: 미사용 worker 모드 설정과 `hlog-worker`의 `egress_net` membership을 제거했다. 기존 adapter 테스트를 확장해 public URL, Markdown, sitemap, content hash 모두 내부 Nginx로 요청하고 canonical public origin은 별도로 검증하는 동작을 고정했다.
- 검증: 변경 전 rendered Compose에서 불필요한 mode 주입과 worker egress가 남는 RED를 각각 확인했다. 삭제 후 Compose JSON의 차이가 두 제거 항목뿐임을 확인하고 focused 8/8, 전체 test 144 pass/12 DB environment skip, pinned pgvector integration 13/13, typecheck/lint/build, phase JSON parse, removed-setting scan, `git diff --check`를 통과했다.
- 운영 경계: worker의 internal `app_net`/`data_net`, profile-gated `--once`, server-local env 주입, privacy/cost 및 required 검증 경계를 유지했다. `hlog-auto-publish`의 Hermes outbound와 OCI env/service/firewall/timer는 변경하지 않았다.
- 다음 local 실행 대상: `runtime-contract-pruning / Step 9: deduplicate-container-runtime-defaults`.

### runtime-contract-pruning / Step 9: deduplicate-container-runtime-defaults

- 상태: completed
- 결과: worker/auto-publish image의 기존 CMD와 `HERMES_HOME`을 단일 runtime default로 남기고 동일한 Compose command/environment 및 systemd cycle command override를 제거했다.
- 검증: focused RED 2건 뒤 GREEN 11/11, rendered Compose config, 두 image build/inspect, 전체 test 145 pass/12 DB environment skip, typecheck, lint, production build, phase JSON parse, `git diff --check`를 통과했다.
- 운영 경계: OAuth preflight와 optional `HLOG_HERMES_COMMAND`, internal worker origin, OAuth volume, dependency, network, restart, timer, OCI 상태를 변경하지 않았다.
- 다음 local 실행 대상: `public-surface-refactor-pruning / Step 0: move-legacy-project-redirects-to-next-config`.

### public-surface-refactor-pruning / Step 0: move-legacy-project-redirects-to-next-config

- 상태: completed
- 결과: `/projects`와 `/projects/:slug`의 redirect-only page를 삭제하고 동일 destination의 `permanent: true` 규칙을 `next.config.ts`로 옮겼다. `/portfolio` canonical과 sitemap 제외 경계는 유지했다.
- 검증: config assertion RED 뒤 focused GREEN 3/3, 전체 test 145 pass/12 DB environment skip, typecheck, lint, production build를 통과했다. Standalone production server에서 두 legacy 경로의 HTTP 308과 정확한 `Location`을 확인했다.
- 운영 경계: middleware, wrapper, dependency, OCI, domain, DNS/TLS, timer를 추가하거나 변경하지 않았다.
- 다음 local 실행 대상: `public-surface-refactor-pruning / Step 1: share-blog-presentation-formatters`.

### public-surface-refactor-pruning / Step 1: share-blog-presentation-formatters

- 상태: completed
- 결과: 목록·상세·검색의 날짜 formatter를 단일 `ko-KR` `Intl.DateTimeFormat`으로 통합하고 목록·상세에서 상세 화면의 한국어 article-mode label을 공유한다. 검색 invalid-date 원문 fallback과 `<time dateTime>` 원본 값은 유지했다.
- 검증: 기존 UI characterization 13/13 뒤 신규 module RED를 확인하고 focused GREEN 16/16, 전체 단위 테스트, typecheck, lint, build, phase JSON parse, `git diff --check`를 실행했다.
- 운영 경계: date dependency, 검색 상태 변경, OCI, 도메인, DNS/TLS, timer 변경은 없다.
- 다음 실행 대상: `terraform-infrastructure-adoption / Step 2: adopt-existing-resources-with-no-change-plan` (Steps 0-1 완료, 별도 backend/import 승인 필요).

### discord-design-preview

- 사용자 요청으로 Discord `DESIGN.md`를 설치하고 홈·공통 shell의 로컬 시안을 완성했다. Deep indigo/Blurple, 주 CTA의 green, 정돈된 AI 아이콘, 분리된 대표 프로젝트와 기술 프로필을 사용한다.
- H1, 공개 데이터, 레이더 값, route/SEO는 유지한다. 36px 모바일 메뉴 RED 후 44px GREEN, 기존 characterization 15/15, 전체 테스트 151 pass/12 DB skip, lint/typecheck/build와 5개 폭 브라우저 검증을 통과했다.
- 로컬 캡처 검토 후 사용자가 디자인 반영과 커밋·푸시를 승인했다. Blog는 DB 미연결 오류 상태만 확인했으며 운영 배포 검증은 별도다. 세부 방향은 `UI_GUIDE.md`와 해당 phase를 따른다.

### terraform-infrastructure-adoption

- 상태: Steps 0-1 completed. 2026-09-28 OCI API 인증과 연결 자원 조회로 공유 Compute, 47 GiB boot volume, reserved public IP와 network/security/DHCP 경계를 [inventory](../../../phases/terraform-infrastructure-adoption/inventory.md)에 기록했다. 2026-09-29 사용자 진행 지시에 따라 `infra/terraform/oci-shared/`의 별도 root에 공유 자원 8개를 코드화하고 boot volume/primary private IP는 참조로 유지했다. Terraform 1.16.4/provider 9.3.0, Windows/Linux lockfile, 비공개 입력/import 매핑과 credential 없는 CI를 준비했다. fmt/init/validate, inventory 대응, JSON/YAML/문서 링크, Git 제외·민감정보와 diff 검증을 통과했다. Backend 연결, import, live plan/apply는 미실행이며 다음은 Step 2의 별도 승인과 no-change plan이다.
- 순서: public surface 정리 뒤 이 phase를 진행한다. 다음 OCI 자원 변경이나 DNS cutover 전에 편입 범위를 확인한다.
- Step 0 `inventory-oci-resources-and-state-boundary`: 승인된 읽기 전용 inventory로 H-Log 소유/공유 자원, import 지원, DB 저장 위치와 remote state 경계를 정한다.
- Step 1 `codify-existing-oci-infrastructure`: 확인한 자원만 최소 Terraform root로 코드화하고 version pin, lockfile, secret 제외, fmt/validate와 import 계획을 준비한다.
- Step 2 `adopt-existing-resources-with-no-change-plan`: blocked (사용자 OCI 보류). 2026-09-30 별도 bucket bootstrap 구성과 private saved plan(1 create/0 update/0 delete), 두 root CI, backend 예시 및 [편입·복구 절차](../../../../../infra/terraform/oci-shared/adoption.md)를 준비·검증하고 `2a49357`로 커밋·푸시했다. 뒤의 보류 지시가 앞선 실행 승인보다 우선한다. Bucket apply, 운영 backup/restore, remote backend 연결/import는 미실행이며 명시적인 재개 전까지 로컬 블로그 검증만 진행한다.
- 상세 정책: [배포 지침](../deployment-ci-cd.md#terraform-전환-계획). Terraform 도입은 Compose 배포, DB migration, provider/자동 발행 timer 활성화 승인을 포함하지 않는다.

### auto-publish-ops-hardening

#### Step 0: idempotency-key-contract

- 상태: completed
- 결과: 모든 publish job 생성 경로가 `job_type:post_version_id:content_hash` 형식의 공통 deterministic key를 사용한다. PostgreSQL repository는 저장 전 version/hash 결합을 검증하고, 같은 논리 요청이 다시 들어오면 새 row 대신 기존 job을 반환한다. Version 또는 content hash가 달라진 요청은 서로 다른 key로 저장된다.
- 검증: missing export RED를 확인한 뒤 focused test 17/17, 관련 비-DB test 38/38, 실제 PostgreSQL repository 통합 test 3/3, 전체 `npm run test` 104 pass/9 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: 새 schema나 dependency를 추가하지 않았고 job lock, retry stop, 비용 집계, privacy scanner, provider/scheduler/OCI/public publish activation은 변경하지 않았다.

#### Step 1: persistent-job-lock-and-retry-stop

- 상태: completed
- 결과: `002_publish_job_leases` migration과 persistent worker에 PostgreSQL lease owner/expiry를 추가했다. Lease timeout 전에는 다른 worker가 같은 job을 claim하지 못하고, timeout 후 재획득한 현재 owner만 성공/실패 상태를 저장할 수 있다. Retryable job은 같은 실패 사유가 2회 반복되면 terminal failure로 중단하며, 같은 transaction에서 `usage_events` retry stop row를 저장하고 operator-alert 결과를 반환한다.
- 검증: 실제 PostgreSQL에서 lease column missing RED, 동일 오류 2회 중단 RED, durable `usage_events` relation missing RED를 확인한 뒤 worker 통합 test 5/5, migration 통합 test 1/1, 전체 `npm run test` 104 pass/10 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: 5분 lease, retry stop, 해당 중단 event의 최소 persistence만 추가했다. 외부 호출 비용 집계와 budget guard, privacy scanner, 실제 provider, scheduler, OCI runtime, public publish activation은 변경하지 않았다.
- 다음 실행 대상: `auto-publish-ops-hardening / Step 2: usage-events-cost-ledger`.

#### Step 2: usage-events-cost-ledger

- 상태: completed
- 결과: `lib/blog-usage-ledger.ts`에 기존 PostgreSQL `usage_events`를 사용하는 공통 멱등 원장과 UTC 일/월 비용 집계를 추가했다. Daily article source fetch/LLM, 검색 API embedding, IndexNow/Discord retryable job은 provider/model/token/estimated cost/status를 같은 형식으로 기록한다. LLM/embedding은 원장 없이는 호출하지 않고, 설정한 일/월 한도에 도달하면 새 비용성 작업을 `budget_exceeded`로 차단한다. 검색 route는 `HLOG_DAILY_ESTIMATED_COST_LIMIT`, `HLOG_MONTHLY_ESTIMATED_COST_LIMIT`을 사용하며 미설정 상태는 이후 activation 전까지 무제한이다.
- 검증: LLM usage 누락, embedding 원장 누락, persisted daily/monthly budget 초과 RED를 확인한 뒤 전체 `npm run test` 113 pass/10 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: 새 schema나 dependency를 추가하지 않았다. 실제 provider, cron/scheduler, OCI runtime, public auto-publish activation은 여전히 비활성화이며 production activation 전에 유한한 예산 값을 정해야 한다.

#### Step 3: privacy-scanner-and-redaction

- 상태: completed
- 결과: `lib/blog-privacy-scanner.ts`의 공통 scanner가 token/API key, 내부 URL/IP, 개인 연락처, 명시적으로 설정한 회사/고객사명과 비공개 저장소명을 탐지한다. Daily pipeline은 generation input을 LLM 호출 전에 검사하고 writer output은 normalization 전에 검사한다. PostgreSQL public read는 published current post/version과 tag/source/asset 전체를 다시 검사해 민감한 aggregate를 모든 public consumer에서 제외한다.
- 감사 경계: 실패 기록은 `article_quality_gate:privacy_risk`와 finding category만 남기고 민감 원문 대신 `[REDACTED]`를 저장한다. 서버 로컬 설정은 `HLOG_PRIVACY_ORGANIZATION_NAMES`, `HLOG_PRIVACY_PRIVATE_REPOSITORIES` JSON 배열을 사용하며 잘못된 JSON은 fail closed 처리한다.
- 검증: 내부 URL/token 공개 실패 RED를 확인한 뒤 focused privacy/generation/daily/public selector test, 전체 `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`가 통과했다.
- 운영 경계: 새 schema나 dependency를 추가하지 않았다. 실제 provider, cron/scheduler, OCI runtime, public auto-publish activation은 여전히 비활성화다.
- 다음 실행 대상: 사용자 승인 후 `auto-publish-ops-hardening / Step 4: production-activation-and-rollback-smoke`.

#### Step 4: production-activation-and-rollback-smoke

- 상태: pending (production canary/rollback completed, scheduled activation awaiting user settings)
- 현재 결과: retracted 글이 기존 검색 TTL cache에 남는 RED를 확인하고, cache hit도 현재 published selector를 통과한 결과만 반환하도록 수정했다. `003_publish_rollback_audit` migration과 PostgreSQL repository에 transaction 기반 retract/admin audit 저장, rollback verification 저장을 추가했다. Provider/model은 Hermes `openai-codex`/`gpt-5.6-sol`로 결정했고, `included`/estimated cost 0이 아닌 실행을 거부하는 article adapter와 실제 local one-shot smoke를 추가했다. PostgreSQL/Hermes one-shot runner는 서울 날짜 advisory lock과 결정적 post ID 중복 확인을 먼저 수행하고, 검증된 결과를 `publishing` aggregate로 저장한 뒤 public 전이 전에 종료한다. Bounded cycle은 같은 daily post의 required job만 처리하며, 공식 Hermes image 기반 Compose service와 09:00 KST systemd timer를 비활성 package로 추가했다.
- local 검증: fake-provider 성공 글을 철회한 뒤 public detail, Markdown, sitemap, feed, llms, search index, related posts에서 제거되고 `admin_actions` 1건과 `publish_verifications` 8건이 저장되는 통합 GREEN을 확인했다. 감사 로그 저장 실패 시 철회 상태도 rollback되는 원자성 검증을 포함해 PostgreSQL 통합 test 12/12, 전체 `npm run test` 120 pass/10 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`, 기본/worker/dry-run Compose config가 통과했다.
- provider 검증: missing provider module RED, generation model audit RED, tool-loop 차단 RED를 확인한 뒤 focused test 10/10, 전체 `npm run test` 124 pass/11 environment skip, `npm run lint`, `npm run typecheck`, `npm run build`, 실제 Hermes one-shot의 `openai-codex`/`gpt-5.6-sol`/estimated cost 0 JSON 응답이 통과했다.
- runner 검증: missing runner RED 후 서울 날짜 중복 DB 확인 전에는 usage/Hermes/persistence가 실행되지 않는 focused test 2/2, daily pipeline 포함 focused test 9/9, `npm run typecheck`, `npm run lint`가 통과했다.
- required adapter 검증: missing module/stage export RED 후 사전 `render`/`privacy_scan`과 공개 후 URL/Markdown/sitemap/content hash adapter focused test 22/22가 통과했다. Worker는 사전 작업만 끝난 canary를 공개하고 public required 실패를 `correction_pending`으로 숨기며, 격리 PostgreSQL 통합 test 6/6이 통과했다.
- scheduler 검증: missing cycle/post scope/systemd package RED와 logged-out exit 0 preflight RED 후 focused test 11/11, `npm run typecheck`, scheduler profile 포함 Compose config와 Node syntax check가 통과했다. Daily cycle은 required job 수 + idle probe 1회로 제한되고 다른 post/retryable job을 claim하지 않으며, OAuth가 logged out이면 timer service가 시작되지 않는다.
- 의존성 보안 검증: 새 PostCSS advisory 원인을 확인하고 `postcss` 8.5.23 override를 적용했다. `npm audit --omit=dev`와 OCI auto-publish image 내부 production audit은 0건이다. Full audit에는 upstream ESLint가 고정한 `minimatch@3`/`brace-expansion@1` dev-only high 9건이 남아 production gate와 분리했다. 전체 test 142 pass/12 environment skip, `npm run lint`, `npm run typecheck`, `npm run build`가 통과했다.
- production 활성화 검증: server-local DB credential 회전, `hlog` DB rename, mode `600` env/input, live migrations `001`-`003`, web/PostgreSQL/Nginx health를 확인했다. Hermes schema RED는 verified source 전달과 enum/URL array prompt 계약으로 수정했고, sitemap RED는 internal worker origin과 canonical public origin 분리로 수정했다.
- live canary/rollback: `post-2026-07-26-live-canary`가 required job 6/6 + idle, HTML/Markdown, sitemap/feed/llms, search, usage를 통과했다. Repository 철회 후 8개 surface 제거, `admin_actions` 1건, `publish_verifications` 8건을 확인했다. 앞선 숨김 canary도 같은 감사 경로로 철회했다.
- 운영 경계: OCI 기준 artifact는 `70fd31cf2756273219b19553a36c1a2e1843b004`이고 이전 artifact와 pre-migration backup을 보존했다. Timer는 `not-found/inactive`다. 실제 HTTPS `HLOG_PUBLIC_BASE_URL`과 privacy 조직/비공개 저장소 목록을 사용자가 정하기 전에는 반복 발행을 활성화하지 않는다.
- activation 실행 대상: `public-site-quality-hardening` Steps 0-9 완료 후, 사용자가 실제 공개 운영을 시작할 때 HTTPS public origin과 privacy 목록을 server-local env에 반영하고 public HTTPS smoke 후 09:00 KST timer를 활성화한다. 도메인 구매 전에는 이 작업을 실행하지 않는다.
- 로컬 완료 결과: 미연결 persona, performance signal, failure registry contract는 `auto-publish-code-pruning` Steps 4-6에서 모두 제거했다. 실제 signal collection, learning contract, HTTPS smoke와 timer는 별도 production cutover로 남긴다.

## 현재 성과 피드백 phase

### feedback-and-persona-learning / Step 0: usage-and-performance-signals (later pruned)

- 상태: contract completed, later pruned
- 결과: 초기 synthetic contract는 검증했지만 live caller와 production persistence가 없어 `auto-publish-code-pruning / Step 5`에서 모듈과 전용 테스트를 제거했다.
- 검증: 삭제 전 focused characterization test 4/4, 삭제 후 전체 test 164 pass/12 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: public analytics, visitor/session tracking, schema, 대체 abstraction은 추가하지 않았다. 실제 signal contract는 HTTPS origin과 privacy/consent 정책이 정해진 뒤 새로 설계한다.
- 후속 결과: `feedback-and-persona-learning / Step 1: persona-example-learning`도 pruning Step 4에서 제거했다.
- 도메인 알림 시점: 실제 signal collection endpoint, public HTTPS smoke, production timer activation을 시작하기 직전.

### feedback-and-persona-learning / Step 1: persona-example-learning (later pruned)

- 상태: contract completed
- 결과: 초기 synthetic contract는 검증했지만 live caller와 production persistence가 없어 `auto-publish-code-pruning / Step 4`에서 모듈과 전용 테스트를 제거했다.
- 검증: 삭제 전 focused characterization test 4/4와 삭제 후 기본 앱 gate로 남은 경계를 확인한다.
- 운영 경계: article validation과 provider prompt는 변경하지 않았고 persona persistence, activation, schema도 추가하지 않았다.
- 후속 결과: `feedback-and-persona-learning / Step 2: failure-pattern-registry` contract completed.
- 도메인 알림 시점: 실제 signal collection과 production persona/timer activation을 시작하기 전에 도메인과 privacy/consent 설정이 필요하다.

### feedback-and-persona-learning / Step 2: failure-pattern-registry (later pruned)

- 상태: contract completed, later pruned
- 결과: 초기 synthetic contract는 검증했지만 live caller와 production persistence가 없어 `auto-publish-code-pruning / Step 6`에서 모듈과 전용 테스트를 제거했다.
- 검증: 삭제 전 focused characterization test 3/3, 삭제 후 focused quality/privacy/worker test 12/12, 전체 test 161 pass/12 environment skip, `npm run typecheck`, `npm run lint`, `npm run build`가 통과했다.
- 운영 경계: quality gate, privacy scanner, persistent worker retry stop은 유지했고 대체 abstraction, schema, provider prompt 연결은 추가하지 않았다.
- 다음 local 실행 대상: `search-runtime-alignment / Step 0: keyword-search-without-fake-embedding`. 운영 전환은 이후에도 별도 승인 상태로 유지한다.
- 사용자 설정: 도메인, `HLOG_PUBLIC_BASE_URL`, privacy 조직명/비공개 저장소 목록이 필요하다.

## 이후 DB-first 단계

1. DB 기반 수동 발행 블로그
2. OCI 인프라 및 배포 foundation
3. 발행 상태와 최소 관리자 운영
4. 하이브리드 검색과 관련 글
5. 발행 후 SEO/AI crawler 자동화 - completed, Steps 0-3 completed
6. 주제 수집과 research pack - completed, Steps 0-3 completed
7. 자동 글 생성 - completed, Steps 0-3 completed
8. 다이어그램 asset 자동화 - completed, Steps 0-2 completed
9. PostgreSQL/worker runtime 통합
10. 도메인 적용 전 공개 사이트 품질 강화
11. production activation 전 public read/search/container/release input refactoring
12. 운영 안정화와 승인된 production canary/timer activation
13. 성과 피드백 contract와, production HTTPS 활성화 후 persona learning

## 완료 기준

- Harness baseline 문서와 phase template이 존재한다.
- root `.codex/skills`에 dogfood에서 확인한 skill 4개가 h-log에 맞게 추가된다.
- `apps/h-log/phases/index.json`이 DB-first 실행 순서를 기록한다.
- 다음 실행 대상은 phase registry의 첫 번째 pending step을 기본으로 하되, production activation처럼 외부 설정을 기다리는 step과 독립적인 local contract는 명시된 운영 경계 안에서 진행할 수 있다.
- 도메인 컷오버 전에 `public-site-quality-hardening` Steps 0-10을 완료하고 공개 콘텐츠, 접근성, 모바일 탐색성, SEO/crawler, DB-backed Blog smoke를 검증한다.
- contract 완료와 production runtime 완료를 구분해 기록한다.
- 문서 검증과 `git diff --check`가 통과한다.
