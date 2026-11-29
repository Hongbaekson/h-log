# Step 1 minimize-ingress-access-logs

검색어와 식별자가 접근 로그에 남는 범위를 줄인다. C0과 독립 실행한다. 보존 정책 결정은 로컬 제안과 운영 적용을 구분한다.

## 읽을 파일

앱 디렉터리를 기준으로 한다. [검토 근거와 실행 순서](../../.codex/docs/harness/SECURITY_PERFORMANCE_REVIEW_2026-11-19.md), [PRD](../../.codex/docs/harness/PRD.md), [ADR](../../.codex/docs/harness/ADR.md), [아키텍처](../../.codex/docs/harness/ARCHITECTURE.md), [워크플로](../../.codex/docs/harness/WORKFLOW.md), [실행 루프](../../.codex/docs/harness/AGENT_LOOP.md), [구현 계획](../../.codex/docs/harness/IMPLEMENTATION_PLAN.md)을 함께 읽는다.

- `AGENTS.md`
- `../../AGENTS.md`
- `../../.codex/skills/harness/SKILL.md`
- `deploy/nginx/conf.d/hlog.conf`
- `deploy/admin/admin.nginx.conf.example`
- `deploy/admin/compose.example.yaml`
- `deploy/observability/gateway.conf`
- `compose.yaml`
- `.codex/docs/harness/ADMIN_ACCESS_CONTRACT.md`
- `deploy/observability/README.md`

## 작업

공개·관리자 ingress에서 필요한 최소 필드(상태·지연 등)와 진단 용도를 정한다. 합성 query/경로/주소/referrer를 사용해 기본 포맷의 기록 여부를 확인하고 최소 포맷 또는 기존 로그 비활성 방식 중 용도에 맞는 것을 적용한다. 접근 로그와 오류 로그를 별개로 점검하고, 남는 진단 정보와 로컬 회전 상한을 문서화한다.

## 인수 기준

정상·거부·없는 경로의 합성 요청 후 공개/관리자 access log에서 검색어·query·개인 식별자·referrer·인증 문자열이 0건이다. 보존하기로 한 상태·지연은 읽을 수 있어야 한다. stderr에 남는 오류 맥락도 별도 기록한다. gateway의 기존 비공개 설정과 공개 404 검증을 통과한다.

## 검증

앱 디렉터리에서 실행한다. Compose 명령은 격리된 로컬 테스트 프로젝트를 지정한 세션에서 수행한다.

```sh
docker compose config --quiet
node --test scripts/ingress-access-log.test.mjs
# 합성 요청 직후 해당 테스트 컨테이너의 로그만 사용한다.
docker compose logs --no-color hlog-nginx
```

## 2026-11-30 로컬 검증 결과

- 고정 NGINX 1.30.7의 공개·관리자 프록시에 합성 요청을 보냈다. 변경 전에는 양쪽 접근 로그에서 검색어·경로, 전달 IP, 리퍼러, 사용자 에이전트, Basic 인증 사용자명을 확인했다.
- 변경 후 공개 프록시 7건과 관리자 HTTPS 프록시 5건에서 각 요청의 응답 상태와 초 단위 처리 시간만 남았다. 정상·인증 거부·없는 경로·upstream 장애를 포함했고 검색어·경로·주소·헤더·인증 표식은 0건이었다. 공개 `/admin`, `/api/internal`, `/metrics`는 404였다. 모니터링 gateway는 health 200, metrics·probe 404였고 접근 로그는 0건이었다.
- 양쪽 502의 stderr에는 upstream 연결 종료 사유와 클라이언트 주소, 요청 경로·검색어, upstream 주소, 리퍼러가 남았다. 합성 Authorization 헤더와 쿠키 값은 이 오류에서 발견되지 않았다. 두 프록시의 실제 컨테이너에서 `json-file` 회전 설정 10 MiB × 3개를 확인했다. 운영 보존 정책과 적용 시점은 별도다. [로그 해석·보존 기준](../../deploy/observability/README.md#nginx-접근-로그와-오류-로그)

## 하지 말 것

실제 운영 로그나 키를 테스트에 쓰지 않는다. 민감한 값의 재수집 없이 표식으로 검증할 수 있다.
