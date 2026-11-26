# Step 0 define-runtime-database-grants

DB 소유자와 런타임 권한을 분리한다. 새로 만든 로컬 PG16+pgvector에서 독립 실행한다.

## 읽을 파일

앱 디렉터리를 기준으로 한다. [검토 근거와 실행 순서](../../.codex/docs/harness/SECURITY_PERFORMANCE_REVIEW_2026-11-19.md), [PRD](../../.codex/docs/harness/PRD.md), [ADR](../../.codex/docs/harness/ADR.md), [아키텍처](../../.codex/docs/harness/ARCHITECTURE.md), [워크플로](../../.codex/docs/harness/WORKFLOW.md), [실행 루프](../../.codex/docs/harness/AGENT_LOOP.md), [구현 계획](../../.codex/docs/harness/IMPLEMENTATION_PLAN.md)을 함께 읽는다.

- `AGENTS.md`
- `../../AGENTS.md`
- `../../.codex/skills/harness/SKILL.md`
- `../../.codex/skills/tdd/SKILL.md`
- `deploy/env.dev`
- `deploy/postgres.env.dev`
- `compose.yaml`
- `scripts/blog-migrations.mjs`
- `migrations/001_blog_core.sql`
- `migrations/015_public_read_freshness.sql`
- `lib/blog-postgres-repository.ts`
- `lib/public-read-rebuild.ts`
- `deploy/observability/database-roles.sql`

## 작업

앱·worker·migrator·projection 재생성·복구가 실제 사용하는 SQL을 표로 만든다. 우선 평상시 앱 연결과 schema/extension 관리 연결을 분리할 최소 역할과 권한을 정한다. 트리거, sequence, 신규 migration의 권한 승계와 모니터링 전용 역할도 검사한다. 앱 내부의 관리자 기능에 필요한 쓰기는 보존한다.

## 인수 기준

새 DB에서 런타임 역할의 superuser/createdb/createrole은 false이며 DB·schema·업무 테이블 소유자가 아니다. DDL·권한 부여가 거부되고 공개 조회·관리자 명령·worker·receipt·projection freshness가 정상이다. 초기화/upgrade 시 extension·migration은 지정 역할로 성공한다. 각 명령 전 접속 DB와 소유한 fixture를 확인한다.

## 검증

앱 디렉터리에서 실행한다. 동작 변경은 해당 경로의 실패하는 회귀 검사를 먼저 확인한다.

```sh
# 격리 DB에서 실제 역할별 접속을 사용한다.
npm run db:migrate
npm run test:integration
npm run test:projection:db
```

DB 명령은 CI workflow와 각 `scripts/*integration.test.mjs`의 fixture·opt-in을 먼저 확인한다. `test:projection:db`에는 `HLOG_PROJECTION_TEST=1`과 소유 확인된 테스트 DB를 사용한다. fixture 관리자와 검증할 런타임 역할을 구분해 실행한다.

검증 결과와 남은 제한을 이 phase의 `index.json`에 기록한다.

## 2026-11-27 역할별 SQL과 검증 결과

빈 전용 DB에서 클러스터 관리자가 [bootstrap.sql](../../deploy/database/bootstrap.sql)을 한 번 실행한다. 두 역할은 처음에 로그인이 잠겨 있다. 별도로 인증을 설정한 뒤 `hlog_migrator`로 `npm run db:migrate`를 실행하고, 같은 테이블 소유자로 [runtime-grants.sql](../../deploy/database/runtime-grants.sql)을 적용한다. 기존 역할 이름과 충돌하면 bootstrap 전체가 취소된다.

| 실행 주체 | 필요한 작업과 권한 |
| --- | --- |
| 클러스터 관리자 | DB·역할 생성, pgvector 설치, DB의 PUBLIC TEMP/CREATE 회수. 앱 테이블은 migrator가 생성한다. |
| migrator | public 스키마에서 migration DDL, migration 이력 기록, 테이블·트리거·함수 생성. 소유 확인된 로컬 DB에서 projection 재생성·활성화·초기화를 실행한다. 파생 테이블을 다시 만들면 runtime 권한도 재적용한다. |
| 웹·관리자 | 공개 대상 및 projection 조회, 글·버전·태그·출처 저장, Brain·이력서 명령, 발행 정책과 명령 영수증 기록. 이력 테이블에는 행 추가를, 감사 행에는 대상 ID와 영수증 갱신을 허용한다. migration 이력은 버전 열만 읽는다. |
| 워커·작성 부모 프로세스 | 같은 runtime 역할로 작업·초안·사용량을 기록하고 행 잠금으로 작업을 선점·완료한다. 원본 변경 트리거는 호출자 권한으로 source revision과 해당 원본의 변경 표식을 갱신한다. generation 전환 권한은 migrator에 있다. |
| 모니터링 | 기존 exporter는 기본 DB 통계를 읽고 collector는 monitoring 스키마의 집계 뷰를 읽는다. 두 계정 모두 업무 원본 테이블 읽기가 거부된다. |
| 백업·복구 및 fixture 준비 | 기존 운영 도구는 별도 관리 연결로 전체 DB를 dump하고 빈 DB에 restore한다. 통합 테스트의 DB 생성·TRUNCATE, 로컬 dry-run의 합성 글 삭제도 준비 계정 작업이다. |

- 초기화 계정을 런타임으로 사용한 대조군은 클러스터 권한 검사에서 실패했다. 분리 후 런타임의 superuser·createdb·createrole·replication·bypassrls는 모두 false였다. DB·public 스키마·업무 테이블 소유권도 없었다. 일반/임시 테이블 생성, ALTER, TRUNCATE와 migrator 역할 전환이 거부됐고 다른 사용자에게 읽기 권한을 부여할 수도 없었다.
- runtime으로 실제 저장소에 합성 글을 저장해 source·projected 공개 조회, freshness 표식, 관리자 명령의 동일 영수증 재조회, 워커 선점·완료를 검증했다. migrator로 초기 migration 16개 일괄 적용과 015에서 016으로의 업그레이드, projection 재생성·활성화가 통과했다.
- 현재 업무 스키마는 시퀀스를 사용하지 않는다. 후속 migration을 모사해 migrator가 만든 테이블·identity 시퀀스·함수에는 runtime 권한이 자동 부여되지 않았다. 후속 기능이 필요로 하는 권한은 생성 주체를 확인하고 명시적으로 추가한다. [PostgreSQL 16 기본 권한](https://www.postgresql.org/docs/16/sql-alterdefaultprivileges.html)
- collector로 발행 집계 뷰를 조회했고 exporter의 같은 조회는 거부됐다. 별도 빈 DB에 기존 `--no-owner --no-acl` 옵션으로 복원한 결과 글 버전과 명령 영수증의 행 수·해시가 일치했다. 복원 계정이 업무 테이블 소유자가 됐고 runtime의 읽기 권한은 사라졌다. B1 전환 시 기존 데이터가 있는 DB에서 소유권·기본 권한·명시 권한을 먼저 복구하고 서비스 접속을 검증한다.

역할 회귀 검사는 [H-Log CI](../../../../.github/workflows/h-log.yml)의 일회용 PG16에서 재현한다. 고정된 로컬 DB 이름과 소유 표식을 확인한 뒤 실제 runtime·migrator 접속으로 실행한다. [테스트 코드](../../scripts/runtime-database-grants.integration.test.mjs)

```sh
node --no-warnings --experimental-strip-types --test scripts/runtime-database-grants.integration.test.mjs
```

## 하지 말 것

통합 테스트 도구의 fixture 생성·TRUNCATE 권한을 앱 역할에 주지 않는다. 준비 계정과 실제 요청 계정을 분리해 검증한다.
