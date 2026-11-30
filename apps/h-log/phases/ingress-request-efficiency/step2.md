# Step 2 remove-home-render-from-healthcheck

헬스체크가 홈과 DB를 매번 조회하는 비용을 없앤다. F4–F7과 독립 실행한다. 공개 사용자 경로를 측정하는 기존 blackbox probe는 유지한다.

## 읽을 파일

앱 디렉터리를 기준으로 한다. [검토 근거와 실행 순서](../../.codex/docs/harness/SECURITY_PERFORMANCE_REVIEW_2026-11-19.md), [PRD](../../.codex/docs/harness/PRD.md), [ADR](../../.codex/docs/harness/ADR.md), [아키텍처](../../.codex/docs/harness/ARCHITECTURE.md), [워크플로](../../.codex/docs/harness/WORKFLOW.md), [실행 루프](../../.codex/docs/harness/AGENT_LOOP.md), [구현 계획](../../.codex/docs/harness/IMPLEMENTATION_PLAN.md)을 함께 읽는다.

- `AGENTS.md`
- `../../AGENTS.md`
- `../../.codex/skills/harness/SKILL.md`
- `../../.codex/skills/tdd/SKILL.md`
- `compose.yaml`
- `app/page.tsx`
- `components/blog/HomeRecentPosts.tsx`
- `lib/public-blog-list.ts`
- `lib/blog-public-source.ts`
- `deploy/observability/probes/host-db-http.yml`
- `.codex/docs/deploy-smoke-rollback-runbook.md`

## 작업

앱 프로세스가 HTTP를 받을 수 있다는 상태와 DB/실사용 페이지의 가용성 신호를 구분한다. 기존 경량 HTTP 응답을 먼저 검토하고 필요할 때만 내부 전용 경로를 만든다. 같은 컨테이너와 합성 DB에서 기존 홈 probe와 후보를 같은 횟수로 호출해 SQL 수·응답 크기·시간·재기동 뒤 healthy 전환을 비교한다.

## 인수 기준

정상 probe 1회당 업무 SQL 0건, 홈 렌더 0회이고 기존 5초 timeout 안에 응답한다. web 정지/재기동에 따라 health 상태가 바뀌고 DB 중단 시 실제 DB/공개 페이지 장애 신호는 별도 경로에서 관측된다. 공개·관리자 차단, NGINX 기동 순서, 외부 공개 정보의 범위를 유지한다.

## 검증

앱 디렉터리에서 실행한다. 동작 변경은 해당 경로의 실패하는 회귀 검사를 먼저 확인한다. Compose 명령은 격리된 로컬 테스트 프로젝트를 지정한 세션에서 수행한다.

```sh
docker compose config --quiet
node --test scripts/web-healthcheck.test.mjs
# 격리 프로젝트에서 반복 전후의 상태와 DB 통계를 비교한다.
docker compose ps
npm run test && npm run typecheck && npm run lint && npm run build
```

검증 결과와 남은 제한을 이 phase의 `index.json`에 기록한다.

## 2026-12-01 로컬 검증 결과

동일한 Next.js standalone 컨테이너와 PostgreSQL 16에 합성 글 12건(공개 10건)을 넣고 각 경로를 1회 예열한 뒤 30회씩 순차 호출했다. SQL은 앱 runtime 계정의 `pg_stat_statements.calls` 증가분이다. 시간은 컨테이너 내부 HTTP 요청 시작부터 응답 본문 수신 완료까지이며, 본문 크기는 압축 전 기준이다.

| 요청 | 홈 렌더 | SQL 호출 합계 (조회) | 응답 본문/회 | 응답 p50 / p95 |
| --- | ---: | ---: | ---: | ---: |
| `GET /` | 30회 | 270건 (150건) | 63,787 B | 13.79 / 26.98 ms |
| `HEAD /icon.svg` | 0회 | 0건 (0건) | 0 B | 1.19 / 3.66 ms |

- Compose에 설치한 명령을 5회 연속 실행해 모두 성공했고 SQL 증가분은 0이었다. 별도 HTTP 회귀 검사에서 200은 성공하고 리다이렉트(302), 서버 오류(503), 연결 거부는 실패했다.
- 웹을 정지·재기동했을 때 두 설정 모두 `exited → starting → healthy`를 거쳤다. 기동부터 첫 성공까지 기존 5.34초, 변경 후 5.21초였으며 첫 검사 자체는 각각 245 ms, 113 ms였다. 각 설정을 한 번씩 재기동한 로컬 관측값이다.
- 검증용 웹을 `probe_net`에 연결하고 기존 exporter로 장애 신호를 확인했다. DB만 중지하면 실제 예약된 웹 헬스체크는 계속 성공하고 `pg_up`은 0이었다. 홈 직접 요청은 최근 글 오류 안내와 HTTP 200, 발행 글 Markdown은 500이었고 같은 시점의 home·blog `probe_success`는 모두 0이었다.
- 웹만 중지하면 `pg_up`은 1이고 home·blog probe는 모두 실패했다. 각 서비스 복구 후 두 probe와 `pg_up`이 모두 1로 돌아왔다. 공개 Nginx에서 `/`와 `/blog`는 200, `/admin`과 `/api/internal`은 404였다. [배포 시 상태 해석](../../.codex/docs/deploy-smoke-rollback-runbook.md#실패-처리)

## 하지 말 것

헬스체크를 단순 프로세스 존재 검사로 대체하지 않는다. NGINX의 depends_on은 앱의 HTTP 응답 가능 여부에 의존한다.
