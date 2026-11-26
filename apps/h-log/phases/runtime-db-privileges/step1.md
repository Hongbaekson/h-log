# Step 1 wire-runtime-and-migration-credentials

Compose와 릴리스 절차에 분리한 계정을 연결한다. B0의 역할별 성공·거부 표가 먼저 통과해야 한다.

## 읽을 파일

앱 디렉터리를 기준으로 한다. [검토 근거와 실행 순서](../../.codex/docs/harness/SECURITY_PERFORMANCE_REVIEW_2026-11-19.md), [PRD](../../.codex/docs/harness/PRD.md), [ADR](../../.codex/docs/harness/ADR.md), [아키텍처](../../.codex/docs/harness/ARCHITECTURE.md), [워크플로](../../.codex/docs/harness/WORKFLOW.md), [실행 루프](../../.codex/docs/harness/AGENT_LOOP.md), [구현 계획](../../.codex/docs/harness/IMPLEMENTATION_PLAN.md)을 함께 읽는다.

- `AGENTS.md`
- `../../AGENTS.md`
- `../../.codex/skills/harness/SKILL.md`
- `compose.yaml`
- `deploy/env.dev`
- `deploy/postgres.env.dev`
- `deploy/systemd/hlog-auto-publish.service`
- `lib/blog-hermes-article-provider.ts`, `lib/blog-hermes-article-provider.test.ts`, `scripts/blog-hermes-auth-preflight.mjs`
- `Dockerfile.auto-publish`, `../../.codex/skills/tdd/SKILL.md`
- `scripts/blog-migrations.mjs`
- `deploy/observability/database-roles.sql`
- `.codex/docs/deployment-ci-cd.md`
- `.codex/docs/backup-restore-runbook.md`
- `../../.github/workflows/h-log.yml`

## 작업

web·worker·scheduler와 migrate/복구에서 각각 어느 접속 정보를 받는지 명시한다. 기본 개발 Compose에서도 실행자에게 bootstrap 암호가 전달되지 않게 한다. 과거 기본 계정이 이미 데이터 소유자인 경우 기존 volume을 복제한 합성 DB에서 권한 부여 → 앱 전환 → 확인 → 이전 과권한 연결 회수 순서와 실패 시 복귀 지점을 검증한다.

발행 부모 프로세스가 DB 접속을 소유한다. Hermes 글 작성과 `auth status`는 같은 허용 목록을 사용한다. 실행 경로, 홈·로케일·임시 경로, 이미지의 Hermes 홈·쓰기 경계·지연 설치 비활성 설정을 전달한다.

## 인수 기준

렌더링한 기본·worker·scheduler·tools profile의 계정 매핑을 비밀번호 출력 없이 확인한다. 빈 DB와 기존 데이터 fixture 모두에서 B0의 권한 표, 발행·철회·복구·원본 hash가 통과한다. 이전 앱 호환 및 rollback 절차에는 평상시 앱 계정과 관리 자격 증명의 사용 지점을 구분한다.

가짜 Hermes 실행 파일에서 DB·관리자 전용 표식이 보이는지 값 출력 없이 검사한다. 작성·인증 확인 양쪽 모두 전달 0건이어야 하며, 정상 인증·인증 실패 처리와 부모의 합성 초안 저장이 동작해야 한다.

## 검증

앱 디렉터리에서 실행한다. Compose 명령은 격리된 로컬 테스트 프로젝트를 지정한 세션에서 수행한다.

```sh
docker compose --profile tools --profile worker --profile scheduler config --quiet
node --no-warnings --experimental-strip-types --test lib/blog-hermes-article-provider.test.ts lib/blog-hermes-auth-preflight.test.ts
npm run test:integration
npm run test:projection:db
```

DB 명령은 CI workflow와 각 `scripts/*integration.test.mjs`의 fixture·opt-in을 먼저 확인한다. `test:projection:db`에는 `HLOG_PROJECTION_TEST=1`과 소유 확인된 테스트 DB를 사용한다. fixture 관리자와 검증할 런타임 역할을 구분해 실행한다.

## 기존 설치 전환과 복귀

| 실행 주체 | DB 연결과 용도 |
| --- | --- |
| 웹·워커·자동 발행 부모 | `hlog_runtime`으로 공개 조회, 업무 쓰기와 워커 작업을 실행한다. |
| 마이그레이션·격리 dry-run | `hlog_migrator`가 업무 객체를 소유한다. Compose의 마이그레이션은 실행할 버전이 0개여도 runtime 권한을 다시 적용한다. dry-run은 합성 데이터를 지우고 만드는 로컬 도구다. |
| PostgreSQL 초기화·백업·복원 | 별도로 인증한 클러스터 관리자 `hlog_bootstrap`을 사용한다. 모니터링은 기존 exporter·collector 전용 계정으로 연결한다. |

1. 쓰기 작업을 중지한다. 자동 발행 타이머와 실행 중인 워커·웹을 확인하고 원본 글 버전·명령 영수증의 행 수와 해시, 앱 버전과 DB migration 버전을 기록한다. 원본 볼륨을 보존하고 복구 가능한 복사본에서 먼저 아래 절차를 검증한다.
2. 기존 `hlog_app`이 유일한 관리 계정이면 기존 관리 세션에서 독립된 `hlog_bootstrap` 관리 계정을 만들고 대화식 `\password`로 암호를 설정한다. 별도 TCP 세션으로 인증하여 `current_user`와 대상 DB를 확인한다. 서버 전용 runtime·migrator·Postgres env 파일을 준비한다. 기존 데이터 디렉터리에서 `POSTGRES_USER`만 바꿔도 새 계정이 생성되지는 않는다. [env 구성](../../.codex/docs/deployment-ci-cd.md)
3. 대상 DB 컨테이너에 새 env와 SQL 마운트를 적용한다. 기존 설치에 두 역할이 모두 없을 때만 새 관리자로 `initialize.sql`을 실행한다. 두 역할이 이미 설치된 경우 실제 소유권·로그인·역할 멤버십과 암호를 확인한다. 한 역할만 있거나 예상하지 않은 권한·소유자가 있으면 작업을 멈추고 원인을 확인한다.

```sh
docker compose exec -T hlog-postgres sh -ec 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -f /opt/hlog-database/initialize.sql'
```

4. 기존 업무 객체의 소유자를 확인해 `source_owner`로 지정한다. 다음은 구 계정이 `hlog_app`인 경우다. 전환 SQL은 알려진 업무 테이블과 함수만 처리하며 예상하지 않은 소유권을 만나면 해당 트랜잭션을 취소한다. 이어서 migrator로 migration과 runtime 권한을 적용한다.

```sh
docker compose exec -T hlog-postgres sh -ec 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v source_owner=hlog_app -f /opt/hlog-database/adopt-existing.sql'
docker compose --profile tools run --rm --build hlog-migrate
```

5. runtime 연결로 웹·워커를 기동하고 공개 조회, 발행·철회, 워커 처리와 원본 해시를 확인한다. 이전 앱 버전도 같은 runtime 연결로 공개 글을 읽는지 확인한다. 복귀가 필요하면 쓰기를 다시 멈추고 이전 앱 이미지에 runtime env를 연결한다. 데이터 복원이 필요한 경우 전환 뒤 쓰기 유무를 먼저 확인한 후 별도 DB에 복원해 대조한다. [복구 절차](../../.codex/docs/backup-restore-runbook.md)
6. 백업·모니터링 등 기존 계정의 모든 사용처가 전환됐는지 확인한다. 독립 관리 세션에서 아래 SQL을 실행해 구 로그인을 닫고 남은 연결을 종료한다. 구 암호로 TCP 재접속이 거부되고 runtime으로 이전 앱 조회가 계속 성공하는지 확인한 뒤 정상 운영을 재개한다.

```sql
ALTER ROLE hlog_app NOLOGIN PASSWORD NULL;
SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = 'hlog_app';
```

## 2026-11-27 검증 결과

- 격리된 PG16의 새 볼륨에서 기본 개발 env로 migration 16개를 적용했다. 재실행 결과는 0개였으며 runtime으로 16개 버전을 조회했다.
- 예상과 다른 테이블 소유자와 중복 암호를 각각 넣어 오류를 확인했다. 올바른 소유자로 전환한 뒤 같은 전환 명령을 다시 실행해도 성공했다.
- 구 버전으로 합성 글을 저장한 정지 볼륨을 복제했다. 복사본에서 소유권·권한을 옮긴 뒤 B0 역할 검사, Hermes 초안 저장·발행·철회, 원본 버전 해시 대조가 통과했다. 별도 테이블은 구 소유권을 유지했다. 구 계정 회수 전후 모두 이전 앱의 공개 조회가 성공했고, 회수 후 구 계정의 TCP 인증은 거부됐다.
- 별도 빈 DB에 `--no-owner --no-acl`로 복원한 뒤 같은 전환 SQL을 적용했다. 글 버전·관리자 영수증 해시가 원본과 같았고 역할·발행 테스트 3개가 통과했다. 빈 DB와 볼륨 복사본 양쪽에서 collector의 집계 조회, exporter의 통계 조회, 두 역할의 원본·임시 테이블 권한 제한을 확인했다.
- Hermes 대역은 작성과 인증 확인 모두에서 DB·관리자 환경 변수를 받지 않았다. 로그인 성공과 로그아웃 오류를 확인했다. 실제 OAuth와 OCI 운영 전환은 이 로컬 검증 범위 밖이다.

## 하지 말 것

기존 volume을 초기화하거나 운영 계정을 회전하지 않는다. 이 step은 데이터가 있는 설치의 로컬 전환 가능성을 확인한다.
