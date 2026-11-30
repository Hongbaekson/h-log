# Step 0 search-document-and-index

## 상태와 선행 조건

completed — 2026-12-01. migration 017, 검색 문서 재생성, PostgreSQL 키워드 후보와 한국어 질문 기준선을 검증했다. 공개 HTTP 연결은 Step 1에서 진행한다.

F3 Step 3 완료. R4 태그 별칭이 구현됐다면 그 계약을 함께 적용한다.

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
- `apps/h-log/lib/blog-search.ts`
- `apps/h-log/lib/blog-search-ui.ts`
- `apps/h-log/lib/blog-public.ts`
- `apps/h-log/lib/blog-content-model.ts`
- `apps/h-log/lib/blog-search.test.ts`
- `apps/h-log/lib/blog-search-ui.test.ts`
- `apps/h-log/phases/blog-tag-and-link-polish/step0.md`

## 범위와 산출물

검색 문서와 인덱스을 한 작업 단위로 수행한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. 현재 NFKC·대소문자·공백/토큰·부분 일치·태그·점수/동점 정렬 규칙을 characterization으로 고정한다. 원본 변경 때 정규화 search_text를 재생성한다.
2. PostgreSQL 후보 검색과 pg_trgm 등 index를 한국어/영문/2자 fixture로 비교한다. wildcard 문자·다중 토큰·공백과 zero-result도 포함한다.
3. 검색기/정규화/태그 사전 버전을 fingerprint에 넣고 rebuild 명령을 연결한다. 비용 대비 이득이 확인된 최소 index를 채택한다.
4. 한국어 약어·두 글자·한영 기술명·의역·정답 없는 질의를 포함한 고정 질문셋을 만든다. 각 질문에 정답인 공개 글 ID 목록(0개 이상), 글 버전과 정답 검토일을 기록하고 조정용과 최종 평가용 질문을 먼저 나눈다. 공개/합성 글로 만든 이 기준선을 [RAG 비교 단계](../grounded-article-retrieval/step3.md)에서도 사용한다.

## 인수 기준

- 기존 함수와 후보 ID·점수·정렬·태그 결과를 비교해 동등성을 입증한다. 짧은 패턴의 full scan도 실행 계획과 시간으로 기록한다.
- 상위 3개 중 유효한 글이 하나라도 있는 질문의 수와 분모(Hit@3), 정답 없는 질문에 결과를 낸 건수를 남긴다. 무관한 결과와 새 글 때문에 정답표가 낡은 경우를 구분하고, 변경 전 평가표와 점수도 보존한다.
- search projection 삭제·버전 변경 후 같은 원본에서 복구된다. 현재 공개 version join과 쿼리 입력 경계가 검증된다.

## 검증

Production 동작을 수정할 때는 focused RED의 예상 실패를 확인한 뒤 GREEN으로 진행한다. 실행 디렉터리는 `apps/h-log`이며 DB/HTTP 명령은 각 test의 opt-in·fixture 계약을 읽고 격리 loopback 환경에서 실행한다. 새 회귀의 파일/명령과 F1 benchmark 결과를 완료 기록에 남긴다.

가까운 검증 명령은 다음과 같다.

```bash
node --no-warnings --experimental-strip-types --test lib/blog-search.test.ts lib/blog-search-ui.test.ts
npm run test:migrations
npm run test:public-read-path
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

## 경계

- 원본·과거 버전·공개 선택·검수·감사는 기준 데이터로 보존한다. 재생성 권한은 파생 데이터에 한정한다.
- 현재 published/current-version, Brain published revision, privacy 정책, owner 인증·Origin·command revision/idempotency를 모든 새 읽기/쓰기 경로에서 검증한다.
- 성능 결과에는 fixture·환경·표본 수·cold/warm 조건을 함께 기록한다. 준비 실행·최댓값·소수 표본의 중앙값을 운영 p95로 표시하지 않는다.
- 실험 DB·파일·프로세스는 본 작업이 생성한 대상을 확인한 뒤 정리한다. 운영 적용·실제 콘텐츠 발행·OCI/DNS/TLS·provider·timer·외부 알림은 기존의 명시 승인 절차를 따른다.
- 공개 UI는 승인된 화면/상호작용을 인수 기준으로 사용한다. 질문 데이터는 작성자가 기록한 항목의 계약을 따른다.

## 2026-12-01 구현 및 검증 기록

원본 검색과 projector는 같은 함수로 글·현재 버전의 제목/요약, Markdown, 원래 태그를 검색 문서로 만든다. 기존 블로그 검색은 공백을 합치고 한국어 로캘 소문자로 변환한다. 전각 `ＣＰＵ`와 `CPU`는 서로 다른 검색어다. 같은 토큰의 반복도 점수의 분모·분자에 포함한다. 태그 별칭은 완전 일치, 원문은 부분 일치이며 동점은 기존 한국어 로캘 slug 순서로 정렬한다.

017은 파생 테이블에 검증된 `search_text`와 공개 후보용 부분 GIN 인덱스를 추가한다. 검색 문서와 표시 태그의 SHA-256이 맞아야 생성 열을 읽을 수 있다. 후보 조회는 같은 repeatable-read snapshot에서 현재 공개 버전·metadata revision·generation·정책을 확인한다. 유효한 빈 결과는 `[]`, 누락·손상·버전 불일치는 `null`이다. 재생성 입력 fingerprint에는 검색기, 정규화, 태그 사전 버전이 들어간다. 로컬에서 파생 행 삭제, 검색 본문 손상, 정책 변경, 새 글 버전 선택, 다른 글 소유의 버전 연결, 철회 후 결과 및 복구를 검증했다.

**한국어 평가.** 합성 글 5편(v1)과 질문 12개, 정답 검토일, 기존 키워드 상위 3개의 ID·점수를 고정했다. 현재 글과 검토한 corpus의 내용·버전이 달라지면 정답표를 먼저 재검토한다. 각 평가의 Hit@3 분모는 정답이 있는 질문 수다. [질문·정답·기존 순위](../../scripts/fixtures/blog-search-ko-v1.json)

| 질문셋 | 기존 → DB 후보 Hit@3 | 무정답 질문에 결과를 반환한 건수 |
| --- | --- | --- |
| 조정용 6개 | 3/4 → 3/4 | 1/2 → 1/2 |
| 최종 평가용 6개 | 2/5 → 2/5 | 0/1 → 0/1 |

조정용 `DB 은하수`는 DB 한 단어가 일치해 무관한 두 글을 반환했다. 최종 평가에서는 `알티오`와 두 의역 질문을 놓쳤다. 원본과 후보의 ID·점수·순서·태그는 같았다. 검색 방식 변경 시 같은 질문과 정답표로 다시 비교한다.

**로컬 DB 측정.** PostgreSQL 16 컨테이너(1 CPU, 1 GiB), F1 합성 공개 글 1,000개와 초안·철회 각 1개, 글당 버전 2개를 사용했다. 한 글 제목에 선택적 한글·영문 표식을 추가했다. 전체 재생성은 9.43초, VACUUM ANALYZE 후 인덱스는 4,562,944 B였다. 같은 DB에서 인덱스 적용 상태를 측정한 뒤 인덱스를 제거하고 반복했다. 각 조건은 예열과 실행 계획 확인 후 순차 32회이며, 시간은 snapshot 확인·SQL·결과 수신·정렬까지의 로컬 p50/p95(ms)다.

| 질의 | 후보 수 | 인덱스 없음 | 인덱스 있음 | 인덱스가 있을 때 실행 계획 |
| --- | ---: | ---: | ---: | --- |
| WALArchive | 1 | 14.78 / 21.62 | 8.73 / 10.26 | Bitmap Index Scan |
| 선별복원 | 1 | 22.63 / 38.58 | 9.97 / 13.05 | Bitmap Index Scan |
| 복원 | 1 | 18.30 / 41.28 | 18.82 / 20.47 | Seq Scan |
| 성능 | 1,000 | 15.68 / 18.83 | 16.17 / 20.35 | Seq Scan |
| 없는은하 | 0 | 18.19 / 20.05 | 8.52 / 9.44 | Bitmap Index Scan |
| `97%` | 0 | 15.12 / 15.80 | 8.85 / 10.24 | Bitmap Index Scan |
| WALArchive 없는은하 | 1 | 24.34 / 26.74 | 16.31 / 20.27 | Bitmap Index Scan |

부분 일치가 선택적인 질의에서 이득을 확인해 GIN 인덱스 하나를 채택했다. 두 글자 검색은 순차 검색을 허용한다. SQL 패턴의 `%`, `_`, 역슬래시는 리터럴로 검사한다.

**F1 및 회귀 검사.** F1 `--local --smoke`에서 공개 글 10개, Brain 노드 28개, warm HTTP 256회와 브라우저 표본 24개가 통과했다. 기존 `/api/search?q=Redis`의 p50/p95는 동시성 1에서 8.34/13.09 ms, 동시성 8에서 39.54/48.40 ms였다(각 32회). 위의 1,000개 글 측정은 DB 후보 조회에 해당한다. 앱 단위 테스트 305개 통과·29개 건너뜀, 일반 DB 통합 33개 통과, projection DB 검증과 타입 검사·린트·프로덕션 빌드가 통과했다. 분리된 migrator로 017을 적용·재생성한 뒤 runtime이 발행 글을 읽었고, `--no-owner --no-acl` 백업을 새 DB에 복원해 소유권을 전환한 뒤에도 같은 후보가 나왔다.

**재현.** 테스트용 loopback DB의 `DATABASE_URL`과 `HLOG_PROJECTION_TEST=1`을 설정한 뒤 아래 명령을 실행한다. 통합 테스트가 별도의 임시 DB를 생성·정리한다. 성능 비교에는 `HLOG_SEARCH_BENCHMARK=1`도 설정한다. CLI 재생성은 기존 소유 확인 표식이 있는 로컬 DB를 대상으로 한다.

```sh
node --no-warnings --experimental-strip-types --test scripts/blog-search-index.integration.test.mjs
node --no-warnings --experimental-strip-types scripts/public-read-rebuild.mjs rebuild --kind all --confirm-owned-local
```

## 다음 단계

F4 Step 1 `single-read-search-flow`.
