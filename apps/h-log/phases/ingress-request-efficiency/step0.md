# Step 0 fix-static-cache-and-headers

정적 파일 성공·실패의 캐시와 보안 헤더를 바로잡는다. 로컬 NGINX 1.30.7 digest를 기준으로 독립 실행한다.

## 읽을 파일

앱 디렉터리를 기준으로 한다. [검토 근거와 실행 순서](../../.codex/docs/harness/SECURITY_PERFORMANCE_REVIEW_2026-11-19.md), [PRD](../../.codex/docs/harness/PRD.md), [ADR](../../.codex/docs/harness/ADR.md), [아키텍처](../../.codex/docs/harness/ARCHITECTURE.md), [워크플로](../../.codex/docs/harness/WORKFLOW.md), [실행 루프](../../.codex/docs/harness/AGENT_LOOP.md), [구현 계획](../../.codex/docs/harness/IMPLEMENTATION_PLAN.md)을 함께 읽는다.

- `AGENTS.md`
- `../../AGENTS.md`
- `../../.codex/skills/harness/SKILL.md`
- `deploy/nginx/conf.d/hlog.conf`
- `compose.yaml`
- `Dockerfile`
- `scripts/observability-stack.test.mjs`
- `.codex/docs/deploy-smoke-rollback-runbook.md`

## 작업

고정 이미지와 합성 upstream으로 정적 200/304/404/5xx를 대조한다. 정상 해시 자산에만 장기 재사용이 적용되고 실패 응답에는 장기/immutable 값이 남지 않게 한다. NGINX의 헤더 상속과 Next upstream의 Cache-Control을 함께 검사하고 중복·상충 지시를 제거한다.

## 인수 기준

nginx -t 성공. 실제 production 번들의 정적 파일은 유효한 장기 캐시, 누락 파일·upstream 오류는 장기 캐시 없음. 200/304/404/5xx에 의도한 nosniff·frame·referrer·permissions 정책이 유지된다. 같은 URL의 합성 404→200 회복, 공개 /admin·/api/internal 404, 관리자 no-store도 확인한다.

로컬에서 자산 해시가 다른 두 빌드를 같은 프록시에 순서대로 올린다. 첫 빌드로 연 브라우저 탭에서 두 번째 빌드로 전환 후 링크 이동과 새로고침을 각각 수행한다. 두 경로에서 참조한 CSS·JS는 200 또는 유효한 304여야 하며, 본문과 스타일이 표시되고 실패 응답에 장기 캐시가 남지 않아야 한다. [비교한 배포 사례](https://zerry.co.kr/blog/missing-revalidate-edge-pinned-html)

## 검증

앱 디렉터리에서 실행한다. Compose 명령은 격리된 로컬 테스트 프로젝트를 지정한 세션에서 수행한다.

```sh
docker compose config --quiet
node --test scripts/ingress-static-cache.test.mjs
# 실행 중인 격리 프로젝트에서 확인한다.
docker compose exec -T hlog-nginx nginx -t
```

## 2026-11-30 로컬 검증 결과

- 고정된 NGINX 1.30.7에서 기존 설정은 합성 upstream의 404에 1년 immutable 지시를 두 번 전달했다. 수정 후 같은 URL의 404는 `no-store`, 파일 생성 후 200·206·ETag 304는 upstream의 장기 캐시 지시 한 개였다. 짧은 정책을 지정한 파일은 `no-cache`를 유지했고 합성 503은 `no-store`였다. 각 응답에서 보안 헤더 4개를 확인했다. [회귀 테스트](../../scripts/ingress-static-cache.test.mjs) · [NGINX 헤더 상속](https://nginx.org/en/docs/http/ngx_http_headers_module.html)
- 같은 소스의 두 번째 사본에서 공통 CSS와 클라이언트 헤더 컴포넌트에 식별 표식을 넣어 서로 다른 CSS·JS 해시의 standalone 이미지를 만들었다. 첫 빌드의 Chrome 탭 두 개를 연 채 같은 Compose 프록시를 두 번째 빌드로 전환했다. 포트폴리오에서 프로젝트 상세로 이동한 탭의 자산 9개와 이력서를 새로고침한 탭의 자산 10개가 모두 정상 응답이었다. 두 화면의 본문·헤더 스타일과 새 빌드 표식이 일치했다. 브라우저가 취소한 스크립트 요청 한 건도 같은 탭에서 정상 응답을 받았다.
- 실제 번들의 CSS·JS는 200과 조건부 304에서 같은 장기 정책을 반환했다. 제거된 구 빌드 자산의 404와 웹 컨테이너 중단 후 프록시가 반환한 502에는 `no-store`와 보안 헤더 4개가 있었다. 공개 `/admin`·`/api/internal`은 404, 로컬 관리자 HTTPS 예시의 비활성 `/admin`은 404와 `private, no-store`였다. 검증 범위는 로컬 Docker와 Chrome이다.

## 하지 말 것

전체 경로에 immutable을 적용하지 않는다. 관리자 응답이나 철회된 글을 오래 보관하게 될 수 있다.
