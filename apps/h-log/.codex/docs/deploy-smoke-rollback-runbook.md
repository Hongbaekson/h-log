# H-Log Deploy Smoke and Rollback Runbook

2026-11-02 A3 Step 3에서 현재 앱 이미지의 로컬 관리자 릴리스 검수, 키 회전/차단, 합성 자료 backup/restore와 이전 artifact 호환성을 확인했다. 선택형 Nginx/Compose 예시와 실행·복구 절차는 [관리자 릴리스 인계](../../deploy/admin/README.md), 정확한 근거·한계는 [Step 3](../../phases/admin-operations-control/step3.md)에 있다. 운영 보류와 별도 승인 조건은 유지한다.

이 문서는 OCI self-hosted Docker Compose 배포 후 smoke와 rollback 판단 기준이다. 실제 OCI 접속, `docker compose up -d`, restart, rollback 실행은 사용자 승인 후에만 수행한다.

## 범위

- 대상 runtime: `hlog-nginx`, `hlog-web`, `hlog-postgres`
- local ingress: `http://localhost:8080`
- production ingress: Nginx 80/443
- app image: Next.js standalone image
- 제외: 운영 서버 IP, SSH key path, secret, production env 값 문서화

현재 저장소에는 PostgreSQL blog adapter, migration runner, DB-backed public routes, manual worker와 local fake-provider dry-run이 있다. `sitemap.xml`, `feed.xml`, `llms.txt`, `llms-full.txt`는 200과 published-only 포함 여부를 smoke에서 확인한다.

## 배포 전 확인

`apps/h-log`에서 아래를 통과한 artifact만 배포 대상으로 본다.

```bash
npm run test
npm run lint
npm run typecheck
npm run build
docker compose config
docker compose --profile worker config --quiet
docker compose --profile worker --profile scheduler config --format json
docker compose --profile dry-run config --quiet
```

Rendered Compose에서 `hlog-worker`는 internal `app_net`/`data_net`만 사용하고 host port가 없어야 한다. 내부 검증 origin은 `HLOG_WORKER_PUBLIC_BASE_URL=http://hlog-nginx`이며 canonical public origin과 구분한다. `hlog-auto-publish`의 `egress_net`, server-local env 주입과 privacy/cost 설정은 유지한다.

배포 기록에는 아래 값만 남긴다.

- git SHA
- image tag
- Compose config hash 또는 변경 요약
- migration 포함 여부
- smoke 결과
- rollback 기준 image tag

기록에 서버 IP, DB password, API key, private URL, SSH key path를 남기지 않는다.

## Reproducible Release Inputs

`docker buildx imagetools inspect <image:tag>`로 Docker Hub manifest를 확인하고 tag와 digest를 함께 고정한다. Nginx 확인일은 2026-11-19이며 나머지 이미지는 2026-08-07 기준이다.

| 용도 | immutable reference | 확인된 platform |
| --- | --- | --- |
| Next.js build/job/runtime | `node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43` | `linux/amd64`, `linux/arm64` |
| Nginx ingress | `nginx:1.30.7-alpine@sha256:bef154735288bc38d99fac41ae63730684bcc661503673a04a0f9bc526ba8598` | `linux/amd64`, `linux/arm64` |
| PostgreSQL + pgvector | `pgvector/pgvector:pg16@sha256:a36250871de0833b8757561c72f2477ef1ddd1101afa4e617fb552e0de514c6b` | `linux/amd64`, `linux/arm64` |
| Hermes auto-publish | `nousresearch/hermes-agent:v2026.7.7.2@sha256:9c841866021c54c4596849f6135717e8a4d52ba510b7f52c50aef1de1a283973` | `linux/amd64`, `linux/arm64` |

`hlog-*:dev`는 local Compose build output 이름이며 upstream source image가 아니다. 실제 OCI release note에는 target platform, app registry `image@sha256`, git SHA, 위 base-image set와 이전 전체 `image@sha256` set를 함께 남긴다. 이전 set가 rollback reference다. OCI platform override, image pull, Compose restart는 이 runbook 변경으로 승인되지 않는다.

### Production Dependency Audit Evidence

2026-08-07에는 lockfile-only 검토로 `npm ls --package-lock-only --omit=dev --all`을 통과했고, lockfile v3 production package 69개가 모두 `resolved`와 `integrity`를 가진 것을 확인했다. registry metadata를 보내는 `npm audit --omit=dev` live 실행은 사용자 명시 승인이 없어 수행하지 않았으므로 현재 vulnerability 0건을 주장하지 않는다. 이전 phase의 audit 0건 기록은 historical evidence일 뿐이다. 승인 후에는 실행 날짜, 정확한 command, exit code, `--omit=dev` 결과를 이 release note에 추가한다.

## Local Smoke

운영 배포 전 같은 Compose boundary를 로컬에서 먼저 확인한다.

정적 자산은 실제 HTML이 참조하는 `/_next/static/` CSS·JS로 검사한다. 정상 파일의 200과 ETag 조건부 304에는 Next.js의 장기 캐시 지시가 한 번만 있어야 한다. 이전 빌드에서만 존재한 파일의 404와 upstream 오류에는 `Cache-Control: no-store`가 있어야 한다. 이 응답들에서 nosniff·frame·referrer·permissions 헤더도 확인한다. 로컬 상태별 회귀 검사는 앱 디렉터리에서 `node --test scripts/ingress-static-cache.test.mjs`로 실행한다.

릴리스 전환 검수에서는 이전 빌드로 탭 두 개를 열어 둔다. 같은 프록시를 새 빌드로 전환한 뒤 한 탭에서는 내부 링크를 누르고 다른 탭에서는 새로고침한다. 두 경로의 본문과 스타일, CSS·JS 응답 상태(200 또는 304)를 확인한다. [C0 검증 기록](../../phases/ingress-request-efficiency/step0.md)

```bash
docker compose up -d hlog-postgres hlog-web hlog-nginx
docker compose ps
docker compose logs --tail=100 hlog-web hlog-nginx
```

현재 구현된 public route는 200을 기대한다.

블로그 상세 smoke에는 DB에서 `published`이고 `current_version_id`가 일치하는 실제 slug 하나를 선택한다.

```bash
PUBLISHED_SLUG=<published-db-slug>
curl -fsS http://localhost:8080/
curl -fsS http://localhost:8080/resume
curl -fsS http://localhost:8080/portfolio
curl -fsS http://localhost:8080/projects
curl -fsS http://localhost:8080/blog
curl -fsS "http://localhost:8080/blog/${PUBLISHED_SLUG}"
curl -fsS "http://localhost:8080/blog/${PUBLISHED_SLUG}.md"
curl -fsS http://localhost:8080/sitemap.xml
curl -fsS http://localhost:8080/feed.xml
curl -fsS http://localhost:8080/llms.txt
curl -fsS http://localhost:8080/llms-full.txt
```

Nginx가 아직 public admin surface를 막는지 확인한다.

```bash
test "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/admin)" = "404"
test "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:8080/api/internal/smoke)" = "404"
```

## Header/Proxy Smoke

Nginx 보안 헤더와 upstream proxy 경계도 확인한다.

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`가 camera, microphone, geolocation을 막는다.
- upstream은 `hlog-web:3000`만 사용한다.

```bash
curl -fsSI http://localhost:8080/ | sed -n '1,20p'
```

PostgreSQL은 host port를 publish하지 않아야 한다.

```bash
docker compose exec -T hlog-postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB"
docker compose port hlog-postgres 5432
```

`docker compose port`가 PostgreSQL host port를 반환하면 배포를 멈춘다.

## Phase-Gated Public Smoke

아래 route는 관련 phase에서 구현된 뒤 배포 smoke의 필수 항목이 된다.

| Route | 현재 상태 | 필수 확인 |
| --- | --- | --- |
| `/sitemap.xml` | implemented | published 글 URL만 포함 |
| `/feed.xml` | implemented | published 최신 version만 포함 |
| `/llms.txt` | implemented | 공개 가능한 요약과 URL만 포함 |
| `/llms-full.txt` | implemented | 공개 글 Markdown만 포함, source raw snapshot, secret, private URL 제외 |
| `/api/search` | implemented | rate limit, cache, published-only 결과 |

구현 전에는 404를 정상으로 기록한다. 구현 후 404, 비공개 글 노출, content hash mismatch가 있으면 배포 실패로 본다.

## OCI Manual Deploy

아래 절차는 사용자 승인을 받은 뒤에만 실행한다.

```bash
ssh oci
cd /opt/stacks/h-log
docker compose pull
docker compose up -d
docker compose ps
docker compose logs --tail=100 hlog-web hlog-nginx
```

운영 배포 중에도 secret 값이 출력되면 공유 전 제거한다. 서버 로컬 env 파일과 Compose override는 저장소에 복사하지 않는다.

## Production Smoke

production smoke는 domain만 바꾸고 local smoke와 같은 route boundary를 확인한다.

```bash
PUBLISHED_SLUG=<published-db-slug>
curl -fsS https://<public-domain>/
curl -fsS https://<public-domain>/resume
curl -fsS https://<public-domain>/portfolio
curl -fsS https://<public-domain>/projects
curl -fsS https://<public-domain>/blog
curl -fsS "https://<public-domain>/blog/${PUBLISHED_SLUG}"
curl -fsS "https://<public-domain>/blog/${PUBLISHED_SLUG}.md"
curl -fsS https://<public-domain>/sitemap.xml
curl -fsS https://<public-domain>/feed.xml
curl -fsS https://<public-domain>/llms.txt
curl -fsS https://<public-domain>/llms-full.txt
```

운영 노트에는 domain별 private 설정, 서버 IP, credential을 쓰지 않는다.

## Migration Gate

DB migration이 포함된 배포는 `docker compose up -d` 전에 rollback 가능 여부를 먼저 판단한다.

- `hlog-migrate` runner로 app 시작 전에 migration을 적용하고 현재 version을 기록한다.
- migration이 포함되면 배포 전 backup/restore rehearsal을 통과해야 한다.
- destructive migration, data rewrite, `content_hash` 재계산은 rollback 불가 가능성이 있으므로 별도 승인 없이는 진행하지 않는다.
- rollback 불가 migration이면 app image rollback만으로 복구 가능하다고 기록하지 않는다.

## Rollback

rollback 기준은 이전 image tag와 이전 server-local env/Compose 설정이다. rollback 실행도 사용자 승인 후에만 수행한다.

```bash
ssh oci
cd /opt/stacks/h-log
docker compose ps
docker compose logs --tail=100 hlog-web hlog-nginx
```

rollback 전 판단한다.

- 이전 image tag가 남아 있는가?
- DB migration이 없거나 되돌릴 수 있는가?
- `posts.current_version_id`, `post_versions.content_hash`, published-only public route 조건이 유지되는가?
- 실패가 app image 문제인지, env/secret/Nginx/DB 상태 문제인지 분리했는가?

rollback 후에는 production smoke를 다시 실행한다. smoke가 계속 실패하면 public publish job, IndexNow, Discord 알림, 자동 발행 worker를 진행하지 않는다.

## 실패 처리

- `hlog-web`은 컨테이너 안에서 30초마다 `HEAD http://127.0.0.1:3000/icon.svg`를 보낸다. 제한 시간은 5초이고 HTTP 200이면 성공한다. 실패하면 웹 로그와 이미지 태그, 정적 아이콘 응답을 확인한다. Nginx는 웹이 `healthy`가 된 뒤 기동한다.
- 웹이 `healthy`인데 최근 글이나 블로그를 읽을 수 없으면 DB 연결 지표 `pg_up`과 공개 페이지의 `probe_success`(home, blog)를 함께 확인한다. 홈은 최근 글 조회 실패를 안내하면서 HTTP 200을 반환할 수 있다. 발행 글 상세와 Markdown 응답은 공개 ingress에서 별도로 검수한다. [C2 장애 검증](../../phases/ingress-request-efficiency/step2.md)
- Nginx 502/504: `hlog-web:3000` upstream, `hlog-web` health, Nginx config mount를 확인한다.
- public blog 404: published fixture 또는 DB selector가 `status=published` 최신 version만 읽는지 확인한다.
- Markdown endpoint 실패: `content_hash` mismatch와 `renderCrawlerMarkdownForPostVersion` 경계를 확인한다.
- private route 200: 즉시 배포 실패로 보고 `/admin`과 `/api/internal` Nginx 차단을 복구한다.
- migration mismatch: 앱을 계속 올리지 말고 backup/restore runbook 기준으로 복구 판단을 먼저 한다.

## 완료 기준

- container health가 정상이다.
- `/`, `/resume`, `/portfolio`, `/blog`, published blog detail, `.md` endpoint smoke가 통과했다.
- `/admin`과 `/api/internal`이 public ingress에서 404다.
- PostgreSQL host port가 publish되지 않았다.
- phase-gated crawler route는 구현 상태에 맞게 200 또는 expected 404로 기록했다.
- Nginx 보안 헤더와 upstream proxy 경계를 확인했다.
- rollback image tag와 migration 판단 결과가 운영 노트에 남아 있다.

## 이력서 PDF release/rollback 확인

A4 Steps 0–3의 합성 로컬 검증은 완료했다. A3 운영 적용 전 다음을 같은 artifact로 확인한다.

- 007 schema와 pinned native 도구, UID/GID 1001·0700·32 MiB tmpfs가 함께 준비돼야 한다. 관리자 쓰기를 닫고 backup/restore 경계를 확인한다. 개인 PDF·dump·환경 키를 image나 공개 artifact에 포함하지 않는다.
- 공개 host의 /admin 차단, 관리자 HTTPS·Host/Origin/소유자 인증, 업로드 전용 5 MiB 제한, private/no-store/noindex를 확인한다. PDF GET/HEAD는 feature OFF/epoch 없음/미등록/해제 시 404다. DB 오류는 고정 503이며 Resume 본문은 계속 읽힌다.
- 실제 파일은 source에서 전화번호·생년월일·내부 URL/IP·비공개 회사/고객/저장소명을 정리한 새 버전으로 등록한다. 전 페이지 이미지와 텍스트/metadata/annotation/link/hidden content를 직접 비교한다. 검사 통과는 공개 적합성 승인을 대신하지 않는다. 문제를 발견하면 원본 문서를 수정해 새 PDF를 등록하고 새로운 hash를 검토한다.
- 검토한 공개본은 파일명 이력서.pdf, SHA-256 일치, no-store다. B 비공개 업로드는 A를 유지하고 B 공개 후 옛 ETag는 B의 전체 응답, 해제 후 조건부/Range도 404다. 이미 내려받은 사본의 회수는 보장하지 않는다.
- 장애 rollback은 PDF 공개/관리 쓰기를 닫고 기존 web을 중지한 뒤 검증한 이전 image로 전환한다. PDF 기능 OFF와 epoch 비움을 모든 instance에 적용하고 404를 확인한다. 새 bytea/보고서/감사를 삭제하는 down migration은 실행하지 않는다. DB를 되돌려야 하면 [복구 runbook](backup-restore-runbook.md)의 새 epoch·오프라인 reset·전 페이지 재검토를 따른다.

이 단계에서 실제 파일을 공개하거나 OCI·DNS/TLS·운영 migration·timer를 실행하지 않았다. 기능 배포와 파일 공개는 별도 검수/행동이다.

## 모니터링 로컬 검증 추가 — 2026-10-28

[선택형 실행 절차](../../deploy/observability/README.md)의 config/promtool/smoke를 별도 project에서 통과했다. 기본 Compose는 그대로이며 공개 Nginx에 metrics/probe/Prometheus/Grafana 경로 404만 추가했다. 기존 공개 경로 통과와 관리자 차단도 합성 upstream으로 검증했다. 운영 적용 시 해당 ingress 변경을 포함해 다시 확인한다. 운영 stack·exporter·외부 감시/알림은 아직 적용하지 않았고 승인된 rollout 전에는 운영 Compose를 재시작하지 않는다.
