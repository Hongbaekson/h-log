# Deployment and CI/CD

2026-11-05 SEO S3 Step 0의 [로컬 릴리스 검수](harness/SEO_RELEASE_REVIEW.md)를 완료했다. 새 production 이미지·두 ingress·공개/철회/오류/이미지 실패와 Brain 상호작용을 확인했고 운영 의존성 audit는 0건이다. no-JS DB 장애의 빈 500 안내·Home 최근 글 직접 링크와 실제 이미지/field 미측정은 남은 한계다. S3 Step 1 진입 전 실제 origin/privacy·콘텐츠/PDF 검토와 오류 안내 처리 판단, 배포 시점 audit를 다시 확인한다. OCI/도메인/GSC·운영 모니터링 → 관리자 → timer 보류는 유지하며 다음 로컬 작업은 R1 Step 0이다.

2026-11-02 A3 Step 3에서 현재 앱 이미지의 로컬 관리자 릴리스 검수, 키 회전/차단, 합성 자료 backup/restore와 이전 artifact 호환성을 확인했다. 선택형 Nginx/Compose 예시와 실행·복구 절차는 [관리자 릴리스 인계](../../deploy/admin/README.md), 정확한 근거·한계는 [Step 3](../../phases/admin-operations-control/step3.md)에 있다. 운영 보류와 별도 승인 조건은 유지한다.

이 문서는 배포 작업을 할 때만 읽는다.

## SEO 배포 검증 계획 — 아직 미적용

2026-10-26 [claude-seo 기반 SEO 계획](harness/SEO_OPTIMIZATION_PLAN.md)을 등록했다. S1/S2·S3 Step 0은 로컬 도입/감사/개선/회귀이며 production image에 SEO Python·extension·계정 키를 넣지 않는다. S3 Step 1의 실제 도메인·Search Console·sitemap 제출은 OCI 보류 해제·공개 HTTPS origin/소유권·범위별 운영 승인 이후다. A4 Step 3에서 기존 Next.js critical 경고를 패치/로컬 재검증했으며, 배포 시점에 감사를 다시 확인하고 실제 콘텐츠 검수와 비공개 경계 확인을 선행한다. 이 문서 변경으로 배포·DNS/계정·robots·발행 상태가 바뀌지 않는다.

## 관리자 도메인 계획 — 아직 미적용

2026-10-22 [통합 관리자 계획](harness/ADMIN_CONSOLE_PLAN.md)을 등록했다. 기존 Next.js `/admin`을 유지하면서 `admin.<선택 도메인>`을 별도 진입점으로 사용하는 목표다. 공개 Nginx의 `/admin`·`/api/internal` 차단은 유지하며, 관리자 host에는 인증된 관리자 경로와 필요한 정적 자산만 허용한다. 정확한 Host 전달·origin 제한·직접 upstream 차단을 격리 로컬에서 검증한 뒤 적용한다. 현재 `Host hlog-web` 재작성 설정을 그대로 사용해 관리자 인증이 된다고 가정하지 않는다.

실제 DNS/TLS·운영 secret·migration·관리 경로 개방은 `admin-operations-control / Step 4`이며 기존 OCI 보류로 blocked다. 로컬 관리자 검수와 운영 모니터링 Step 7이 선행한다. 관리자 rollout 자체는 provider·공개 발행·timer를 활성화하지 않으며, 이들은 기존 `auto-publish-ops-hardening / Step 4`의 별도 범위다. public canonical과 worker의 공개 검증 origin도 관리자 도메인으로 바꾸지 않는다.

2026-10-23 A1 Step 0에서 [관리자 접근 계약](harness/ADMIN_ACCESS_CONTRACT.md)을 확정했다. 운영 초기 기본안은 SSH 공개키 터널 안의 관리자 HTTPS 진입점 + 앱 Basic 인증이다. 실제 도메인·인증서·터널 포트는 rollout에서 선택하며 인터넷에 Basic 로그인만 직접 열지 않는다. `HLOG_ADMIN_ENABLED/OWNER_KEY/ORIGIN`으로의 명시적 이전과 키 회전은 ingress를 닫은 상태에서 코드/env를 함께 전환하고 모든 웹 인스턴스의 옛 키 거부를 검증한다. 공개 ingress는 계속 404, 관리자 ingress는 canonical Host 전달/forwarded header 덮어쓰기와 경로 허용 목록을 사용한다. web 포트 직접 외부 노출은 금지한다. 이 문단은 목표 계약이며 현재 Compose/Nginx/env는 변경하지 않았다.

## Target Flow

2026-10-23 A1 Step 1 로컬 구현: 앱은 `HLOG_ADMIN_ENABLED/OWNER_KEY/ORIGIN`만 읽고 구 Brain owner 환경값으로 fallback하지 않는다. 운영 전환은 여전히 승인된 rollout에서 수행한다. 공개 `127.0.0.1:3030`/관리자 `localhost:3031`의 격리 Nginx로 Host 전달·공개 404·RSC/API 인증을 검증했고, 저장소의 Compose/Nginx/env는 바꾸지 않았다. 공개 보기 링크를 위해 `HLOG_PUBLIC_BASE_URL`은 공개 origin을 유지한다.

A4 Step 1에서 제한된 PostgreSQL 비공개 PDF 저장·관리 화면을 구현했다. 공개 current handler는 Step 2 대상이다. 관리자 rollout 시 해당 migration·파서 자원 예산·파일을 포함한 backup/restore·관리 업로드 크기 제한도 확인한다. 공개 정적 디렉터리나 bucket을 만들지 않으며 기존 Nginx의 2m 제한은 관리자 업로드 경로에서만 확정된 값으로 조정한다. 복구/rollout 시 PDF 공개 게이트는 닫고 실제 파일 검토·공개 선택을 별도로 수행한다. 현재 설정/DB/다운로드 API는 이 문서 갱신으로 변경되지 않았다.

```text
Local development
  -> Git push
  -> CI lint/build
  -> Docker image build
  -> Registry push
  -> OCI SSH deploy
  -> Docker Compose restart
  -> Nginx reverse proxy
```

## Recommended Order

1. 로컬 MVP 개발
2. 로컬 `npm run lint`와 `npm run build` 통과
3. DB-backed blog의 local contract와 migration strategy 확정
4. 로컬 Docker Compose로 web, manual `--once` worker, PostgreSQL + pgvector, Nginx topology 검증
5. OCI에서 수동 배포 성공
6. Nginx, 도메인, HTTPS 확인
7. DB backup/restore와 deploy smoke/rollback 확인
8. CI/CD 자동화 추가

처음부터 CI/CD까지 한 번에 구현하지 않는다.

## 운영 모니터링 도입 계획

2026-10-06 [operations-observability](harness/OBSERVABILITY_PLAN.md)를 등록했다. Prometheus/Grafana와 host/DB/HTTP exporter, 지속적인 발행·비용·백업 신호, 운영 알림을 8개 step으로 나눈다. 2026-10-28 Step 1에서 선택형 `compose.observability.yaml`의 비공개 로컬 기반만 구현했다. 기본 앱 Compose는 그대로이며 [실행 절차](../../deploy/observability/README.md)에 image pin·secret·접근/보존 검증을 기록했다. Docker 29 대응 localhost gateway는 Grafana로만 전달하고 공개 Nginx는 metrics/probe/모니터링 경로를 404로 막는다. 운영에는 적용하지 않았다.

- Steps 0–6은 격리 로컬에서 계약·수집·화면/알림·장애·자원 예산을 검증한다. Grafana는 localhost + SSH 터널을 기본안으로 두고 metrics/probe와 DB를 public ingress에 노출하지 않는다.
- Step 7은 기존 OCI 보류로 blocked다. 검증된 artifact·자원 측정·변경 서비스·secret·rollback을 준비한 뒤 명시적 재개/배포 범위에 따라 운영에 적용한다. 실제 알림 수신처와 독립 외부 HTTP/heartbeat 감시도 이때 검증한다.
- 반복 발행 timer는 이 phase에서 켜지 않는다. 운영 모니터링 완료 후 `auto-publish-ops-hardening / Step 4`에서 HTTPS/privacy 등 기존 gate와 함께 활성화 여부를 판단한다. 운영 준비가 부족하면 로컬 완료 상태만 기록한다.

2026-10-29 Step 5에서 선택형 `compose.observability-alerts.yaml`과 대시보드/규칙 file provisioning을 로컬 검증했다. 원본은 `scripts/observability-config.mjs`이며 regenerate 후 테스트한다. 외부 전송은 모든 route의 기본 mute·무 egress로 차단하고, 비공개 수신처 예제는 자동 mount하지 않는다. 원문 datasource 오류 로그는 보관하지 않는다. 기본 stack의 datasource 전용 mount와 인증/격리 회귀도 확인했다. 승인된 Step 7 전에 수신처·secret·payload 형식·egress·mute 해제·rollback과 Step 6의 24시간 자원 증거를 검수해야 한다.

## Terraform 전환 계획

**현재 실행 경계 (2026-09-30): 사용자가 OCI 작업을 보류했다.** 준비 구성·계획은 보존하지만 앞선 승인으로 bucket 생성, 운영 backup/restore, remote backend 연결/import를 실행하지 않는다. 명시적인 재개 지시 전에는 [독립 로컬 블로그 검증](../../phases/local-blog-design-verification/step0.md)을 진행한다. 실제 운영 작업은 아직 실행하지 않았다.

2026-09-22 결정: 앞으로 클라우드 자원은 Terraform으로 관리한다. [`terraform-infrastructure-adoption`](../../phases/terraform-infrastructure-adoption/index.json)의 Step 0은 2026-09-28 승인된 SSH/IMDS 및 OCI API 조사로 완료했다. [조사 결과](../../phases/terraform-infrastructure-adoption/inventory.md)는 공유 Compute, 47 GiB boot volume의 PostgreSQL/Hermes 데이터, reserved public IP와 연결 network/security/DHCP를 확인한다. 사용자는 수동 관리 중이며 기존 state가 없다고 확인했다. 2026-09-29 Step 1에서 공유 인프라를 별도 `infra/terraform/oci-shared/` root로 코드화하고 고정 CLI/provider, lockfile과 credential 없는 CI 검증을 완료했다. 실제 입력과 자원 8개의 import 매핑은 비공개로 보관한다. Backend 생성/연결, import와 live plan/apply는 Step 2에 남아 있다.

2026-09-30 Step 2 준비: [`infra/terraform/oci-backend/`](../../../../infra/terraform/oci-backend/README.md)에 private/versioned bucket 하나의 독립 bootstrap 구성과 private saved plan(1 create/0 update/0 delete)을 준비했다. Bootstrap은 별도 private local state, shared root는 OCI remote state를 사용한다. 현재 운영자는 기존 관리자 그룹에 속하므로 중복 IAM policy는 추가하지 않는다. 두 root의 credential 없는 CI와 [편입·실패 재개·drift·state 복구 절차](../../../../infra/terraform/oci-shared/adoption.md)를 검증했다. Bucket apply, shared remote backend 연결/import와 사후 no-change plan은 아직 미실행이며 최신 DB backup/격리 restore 근거도 확인해야 한다.

### 관리 범위

- 확인된 공유 Compute, reserved IP, VCN/subnet/gateway와 default route/security/DHCP 8개를 독립 shared root/state 경계로 관리한다. H-Log 앱 state 및 backend bootstrap state와 분리한다. 실제 import와 자원 변경은 별도 승인 대상이다.
- DB 데이터가 있는 boot volume과 primary VNIC/private IP는 Compute와 중복 관리하지 않는다. Boot volume과 IP assignment는 data source/비공개 입력으로 확인하고, IAM과 inventory 밖 공유 자원은 편입하지 않는다.
- DNS는 도메인과 DNS provider가 정해진 뒤 해당 provider의 지원 범위에서 추가한다. 아직 provider나 zone을 가정하지 않는다.
- Compose/Nginx/systemd 설정, 앱 image 배포, DB migration/backup, OAuth/secret 주입은 기존 배포 절차에 남긴다. Terraform provisioner로 배포나 timer 활성화를 실행하지 않는다.

### 전환 순서와 검증

1. **Inventory**: 승인된 read-only 조회로 대상 compartment와 자원을 좁혀 소유권, 의존성, import ID/resource address 매핑을 확인한다. 기존 다른 state가 관리하는 자원은 중복 편입하지 않는다. 식별자와 원본 export는 비공개로 보관한다.
2. **코드화**: 확인된 공유 자원만 `infra/terraform/oci-shared/`의 작은 root module로 작성한다. Terraform 1.16.4/provider 9.3.0과 `.terraform.lock.hcl`을 고정하고 `terraform fmt -check -recursive`, `terraform init -backend=false -input=false -lockfile=readonly`, `terraform validate`를 검증한다. 이 단계의 init은 provider 설치만 허용하며 OCI 조회나 state 연결은 하지 않는다. 실제 설정 대응은 별도의 읽기 전용 inventory로 확인한다.
3. **승인된 편입**: private backend 준비와 import/state 변경을 별도로 승인받는다. 사전 backup과 복구 경로를 확인하고, 검토한 import만 실행한다. 편입 plan에 기존 자원 create/update/delete/replace가 있으면 중단한다. Import 후 `terraform plan -detailed-exitcode`의 exit 0으로 변경 없음을 확인한다. Exit 1은 오류, exit 2는 차이이므로 완료로 처리하지 않는다.
4. **이후 변경**: 고정 commit으로 만든 plan에서 비용, 네트워크 공개 범위, 교체/삭제와 DB disk 영향을 검토한다. 승인받은 저장 plan만 apply하고 재조회/plan으로 결과를 확인한다. Drift 확인이 곧 자동 수정 승인은 아니며 PR/push만으로 production apply하지 않는다.

### State와 보안

- 기본안은 OCI Object Storage의 native `oci` backend다. 전용 private bucket, state locking, bucket versioning, 최소 IAM 권한과 복구 절차를 준비한다.
- Backend bucket/IAM bootstrap은 별도 승인과 별도 state로 관리한다. `oci-backend` root는 저장소·임시 폴더 밖의 private 영구 local state를 쓰며 승인된 bucket 1개만 생성한다. 아직 없는 bucket을 그 bucket에 의존하는 root에서 만들려고 하지 않는다. Bootstrap state/backup은 별도 private 복구 위치에 보존한다.
- Native backend용 전용 주체의 권한은 대상 bucket에 한정한 `OBJECT_INSPECT`, `OBJECT_READ`, `OBJECT_CREATE`, `OBJECT_OVERWRITE`, `OBJECT_DELETE`다. 기존 관리자 사용을 최소 권한 전용 계정 검증으로 오인하지 않는다. 새 IAM 주체/권한이 필요하면 별도 승인받는다.
- `.terraform/`, `*.tfstate*`, 저장 plan, 실제 tfvars/backend 설정은 Git/공개 artifact에서 제외한다. Placeholder example과 provider lockfile만 커밋한다. CI에 OCI credential 없이 fmt/validate부터 연결한다.
- Credential은 환경변수 또는 저장소 밖 OCI 설정으로 주입한다. State/plan에도 민감값이 남을 수 있으므로 접근·보관을 제한하고 plan 원문을 공개 log/comment에 올리지 않는다. DB password/OAuth/TLS private key는 Terraform 입력으로 옮기지 않는다.
- 잠금 충돌은 원인을 확인하고 중단한다. `-lock=false`, 확인 없는 force-unlock, state 삭제나 `ignore_changes`로 차이를 숨기지 않는다.

공식 지원 확인(2026-09-22): [OCI resource discovery](https://docs.oracle.com/en-us/iaas/tools/terraform-provider-oci/latest/docs/guides/resource_discovery.html), [Terraform import](https://developer.hashicorp.com/terraform/cli/import), [OCI backend와 locking/versioning](https://developer.hashicorp.com/terraform/language/backend/oci). 실제 자원별 import 지원과 CLI/provider 호환 버전은 Step 0-1에서 다시 확인한다.

## Runtime

- Next.js standalone output 사용
- 앱 컨테이너는 내부 포트 `3000`
- Nginx가 외부 `80/443`에서 앱 컨테이너로 reverse proxy
- PostgreSQL + pgvector는 DB-backed blog부터 필요하다
- Redis Compose service는 confirmed-unused removal 이후 두지 않는다. 다시 도입하려면 실제 consumer와 별도 phase를 먼저 정한다.
- worker는 자동 발행 phase 전까지 비활성 또는 수동 실행 가능하게 둔다
- PostgreSQL은 public internet에 노출하지 않는다

## Reproducible Release Inputs

외부 production base image는 tag와 immutable multi-architecture manifest digest를 함께 고정한다. 아래 명령으로 Docker Hub manifest를 확인했다. Nginx 확인일은 2026-11-19이며 나머지 이미지는 2026-08-07 기준이다.

```bash
docker buildx imagetools inspect <image:tag>
```

| 용도 | 고정 reference | 확인된 platform |
| --- | --- | --- |
| Next.js build/job/runtime | `node:24-alpine@sha256:d32cdf619f63fe0471182d08996dd516c6275bb5fd31ae06e55a570bd9e1ad43` | `linux/amd64`, `linux/arm64` |
| Nginx ingress | `nginx:1.30.7-alpine@sha256:bef154735288bc38d99fac41ae63730684bcc661503673a04a0f9bc526ba8598` | `linux/amd64`, `linux/arm64` |
| PostgreSQL + pgvector | `pgvector/pgvector:pg16@sha256:a36250871de0833b8757561c72f2477ef1ddd1101afa4e617fb552e0de514c6b` | `linux/amd64`, `linux/arm64` |
| Hermes auto-publish | `nousresearch/hermes-agent:v2026.7.7.2@sha256:9c841866021c54c4596849f6135717e8a4d52ba510b7f52c50aef1de1a283973` | `linux/amd64`, `linux/arm64` |

`hlog-*:dev`는 local `build` 산출 이름이므로 upstream release input이 아니다. 실제 OCI release는 server-local release note에 app registry `image@sha256`, git SHA, 위 base-image 목록, target platform과 이전 전체 `image@sha256` 목록을 함께 남긴다. digest 변경은 이 manifest 기록을 source artifact로 삼고, 이전 목록을 rollback reference로 보존한다. 아직 OCI platform을 override하거나 image를 pull/restart하지 않는다.

## Server-Local Compose Directory

운영 OCI host의 H-Log Compose 기준 경로는 `/opt/stacks/h-log`다.

- `ssh oci` 후 수동 배포, smoke, rollback은 이 경로에서 실행한다.
- `/home/ubuntu/h-log`는 과거 수동 검증 경로였고, 운영 기준 경로로 사용하지 않는다.
- 서버 로컬 env, credential, backup 파일은 저장소에 복사하지 않는다.

## Local Compose

로컬 검증은 `apps/h-log`에서 실행한다.

```bash
docker compose config
docker compose up hlog-postgres hlog-web hlog-nginx
```

로컬 ingress는 `http://localhost:8080`만 사용한다. PostgreSQL과 Redis는 host port를 publish하지 않고 Compose `data_net`에서만 접근한다.

Worker는 `worker` profile의 manual `--once` 실행으로 둔다. `hlog-worker`는 image CMD를 사용하며 internal `app_net`/`data_net`만 사용해 PostgreSQL과 내부 Nginx에 접근한다. Host port와 outbound network는 없고, `egress_net`은 Hermes OAuth writer가 사용하는 `hlog-auto-publish`에만 연결한다.

```bash
docker compose --profile worker run --rm hlog-worker
```

`deploy/env.dev`는 web/worker가 읽는 placeholder-only local development 파일이다. 실제 운영 값, 서버 IP, SSH key, DB password, API key, private URL은 이 파일에 넣지 않는다. PostgreSQL 컨테이너에는 필요한 `POSTGRES_*`만 주고, OCI 운영 값은 서버 로컬 env 파일 또는 CI/CD secret으로 주입한다.

## Nginx Boundary

로컬 Nginx config는 `deploy/nginx/conf.d/hlog.conf`에 둔다.

- local: `localhost:8080 -> hlog-nginx -> hlog-web:3000`
- production: `80/443 -> hlog-nginx -> hlog-web:3000`
- `/admin`과 `/api/internal`은 인증/접근 제어가 확정될 때까지 Nginx에서 404로 막는다.
- `/blog`, `/blog/:slug`, `/blog/:slug.md`, sitemap/feed/llms crawler surface는 reverse proxy를 통과해야 한다.
- upstream은 고정된 Compose service인 `hlog-web:3000`만 사용한다. request `Host`를 그대로 넘기지 않고 upstream `Host`는 `hlog-web`으로 고정한다.
- `X-Real-IP`와 `X-Forwarded-For`는 Nginx의 `$remote_addr` 기준으로 설정한다. 앱의 PDF 다운로드 rate limit은 `X-Real-IP`를 client 식별자로 사용한다.
- 기본 public route에서는 `Upgrade`/`Connection` header를 upstream으로 전달하지 않는다. WebSocket 또는 h2c가 필요하면 별도 route 설정과 보안 검토 후 추가한다.
- TLS certificate, private key path, domain-specific `server_name`은 저장소에 고정하지 않는다.

## DB Backup/Restore

기준 runbook은 `.codex/docs/backup-restore-runbook.md`에 둔다.

- 1차 백업 방식은 PostgreSQL logical dump다.
- 로컬 검증은 `apps/h-log`의 Compose service `hlog-postgres`와 volume `postgres_data` 기준으로 한다.
- 운영 백업/복구는 명시 승인 후 `ssh oci`로 접속해 서버 로컬 경로에서 수행한다.
- 운영 dump, Object Storage credential, bucket URL, server IP, DB password는 저장소에 남기지 않는다.
- 복구 완료 기준은 dump 생성이 아니라 local/test DB restore rehearsal, `vector` extension 확인, migration version 확인, `content_hash` 검증, public smoke 확인이다.
- 현재 저장소의 `hlog-migrate` runner로 migration version을 확인하고 배포 기록에 남긴다.

## Deploy Smoke/Rollback

기준 runbook은 `.codex/docs/deploy-smoke-rollback-runbook.md`에 둔다.

- 배포 전 `npm run lint`, `npm run build`, `docker compose config`를 통과해야 한다.
- 운영 배포는 명시 승인 후 `ssh oci`로 접속해 서버 로컬 compose 디렉터리에서 수행한다.
- 배포 전에는 app git SHA, image tag, Compose config hash, server-local env 기준을 기록한다. secret 값은 기록하지 않는다.
- registry pull, `docker compose up -d`, `docker compose ps`, `docker compose logs --tail=100` 순서로 상태를 확인한다.
- local smoke는 `localhost:8080 -> hlog-nginx -> hlog-web` 경계를 기준으로 한다.
- production smoke는 같은 public route 목록을 domain만 바꿔 확인한다.
- public smoke는 `/`, `/resume`, `/portfolio`, `/blog`, `/blog/:slug`, `/blog/:slug.md`, `/admin` 차단, `/api/internal/*` 차단을 포함한다.
- `sitemap.xml`, `feed.xml`, `llms.txt`, `llms-full.txt`는 구현된 crawler route이므로 published-only 포함/제외 조건과 함께 필수 200 smoke로 확인한다.
- rollback은 이전 image tag, 이전 server-local env/Compose 설정, migration rollback 가능 여부 또는 restore rehearsal을 확인한 뒤 승인 후 실행한다.

## CI Checks

기본 CI는 다음을 실행한다.

```bash
npm ci
npm run test
npm run test:integration
npm run typecheck
npm run lint
npm run build
```

`.github/workflows/h-log.yml`은 일회용 PG16의 fixture 관리자 연결로 통합 테스트용 DB를 만든다. 역할 회귀 검사는 같은 서버에 별도 DB를 만들고 실제 runtime·migrator 계정으로 실행한다. 로컬 개발 DB 초기화와 권한 재적용은 앱 디렉터리에서 다음 명령으로 실행한다.

```bash
docker compose up -d --wait hlog-postgres
docker compose --profile tools run --rm --build hlog-migrate
```

dependency나 보안 경계가 바뀌는 변경은 아래 local security check도 함께 실행한다.

```bash
# 사용자 명시 승인 후에만 실행: registry에 dependency metadata를 보낸다.
npm audit --audit-level=moderate
gitleaks detect --source <source-only-temp-dir> --no-git --redact
semgrep scan --novcs --no-git-ignore --config p/owasp-top-ten --config p/secrets --timeout=60 --exclude node_modules --exclude .next --exclude tsconfig.tsbuildinfo .
```

`gitleaks`와 `semgrep`은 설치된 경우에만 실행한다. `source-only-temp-dir`는 `git ls-files`와 `git ls-files --others --exclude-standard` 결과를 복사해 만들고, generated build output인 `.next`, `node_modules`, `tsconfig.tsbuildinfo`는 제외한다. Semgrep도 필요하면 `--novcs --no-git-ignore`를 붙여 git 미추적 소스 파일까지 포함한다.

`npm audit`은 registry에 dependency metadata를 보내므로 사용자 명시 승인 후에만 실행한다. `release-input-hardening / Step 1`의 2026-08-07 검토는 `npm ls --package-lock-only --omit=dev --all`과 lockfile v3의 production package 69개 `resolved`/`integrity` 확인만 수행했다. `npm audit --omit=dev`는 실행하지 않았으며, 이전 phase에 기록된 audit 0건을 현재 결과로 주장하지 않는다. 승인 후에는 실행 날짜, 정확한 command, exit code와 `--omit=dev` 결과를 release note에 남긴다.

## CD Strategy

권장:

- CI에서 Docker image build
- registry에 push
- OCI에 SSH 접속
- compose 파일이 있는 디렉터리에서 pull/up

## OCI SSH Access

기본 OCI 접속 명령은 아래 alias를 사용한다.

```bash
ssh oci
```

OCI 접속이나 수동 배포 확인이 필요한 작업에서 사용자가 별도 접속 명령을 다시 지정하지 않으면 이 alias를 기본값으로 본다. 서버 IP, SSH key 경로, 계정 상세는 저장소에 기록하지 않는다.

예상 명령:

```bash
cd /opt/stacks/h-log
docker compose pull
docker compose up -d
docker compose ps
```

## Secrets

CI/CD secret으로만 관리한다.

- OCI SSH host
- OCI SSH user
- SSH private key
- registry token
- domain-specific env vars
- PostgreSQL password
- LLM, embedding, IndexNow, Discord provider token

저장소에 secret, server IP, API key를 커밋하지 않는다.

## Hermes Codex OAuth

자동 글 writer는 OpenAI Platform API key 대신 Hermes의 `openai-codex` OAuth를 사용한다.

- 실행마다 provider는 `openai-codex`, model은 `gpt-5.6-sol`로 코드에서 고정하며 environment/factory override를 제공하지 않는다.
- Custom Hermes executable이 필요할 때만 server-local `HLOG_HERMES_COMMAND`를 override하고 model 설정은 두지 않는다.
- Writer는 `--safe-mode --toolsets context_engine`으로 실행해 user config/rules/plugins/MCP와 web/other tool capability를 차단한다.
- OAuth 등록은 실행 host에서 `hermes auth add openai-codex --type oauth --no-browser`로 수행하고 auth state를 저장소나 image에 복사하지 않는다.
- usage report가 `cost_status=included`, `estimated_cost_usd=0`, `api_calls=1`이 아니면 자동 글 생성을 중단한다. API key provider fallback은 두지 않는다.
- `HLOG_AUTO_PUBLISH_INPUT_FILE`은 서버 로컬의 검증된 topic/research/context JSON을 가리키며 저장소나 image에 포함하지 않는다. `npm run auto-publish:once`는 서울 날짜 advisory lock과 기존 daily post 확인 후 private `publishing` aggregate까지만 저장한다.
- 새 생성 전에 모든 `researchPackSources[].fetchedAt`이 실행 시각 이전 24시간 이내여야 한다(정확히 24시간 포함). 만료·미래·잘못된 시각은 usage/LLM/저장 전에 non-zero로 종료하고 cycle의 worker 실행을 막는다. 오래된 입력은 자료를 다시 수집/확인해 갱신해야 하며 timestamp만 바꾸지 않는다. 수집기 자동 갱신은 아직 연결되지 않았다.
- `Dockerfile.auto-publish`는 공식 `nousresearch/hermes-agent:v2026.7.7.2@sha256:9c841866021c54c4596849f6135717e8a4d52ba510b7f52c50aef1de1a283973` image에 H-Log runner만 추가하며 cycle CMD와 `HERMES_HOME=/opt/data` 기본값을 소유한다. Compose/systemd는 이를 반복하지 않고, OAuth state는 image가 아니라 Compose `hermes_data` volume에 저장한다.
- `npm run auto-publish:cycle`은 generation 뒤 같은 `post-YYYY-MM-DD`의 required job만 required job 수 + idle probe 1회까지 처리한다. `failed`, `retrying`, 한도 초과는 non-zero로 중단한다.
- `deploy/systemd/hlog-auto-publish.service`는 explicit container-local OAuth preflight 뒤 image CMD를 실행한다. `deploy/systemd/hlog-auto-publish.timer`는 `Asia/Seoul` 매일 09:00로 packaging했지만 OCI canary/rollback 전에는 enable하지 않는다.

2026-07-22 read-only preflight에서 OCI 기준 경로에는 이전 source artifact와 Docker만 있었고 host Node/npm/Hermes, production env, scheduler는 없었다. Host에 runtime을 중복 설치하지 않고 아래 container 경계로 준비한다.

서버 로컬 `.env`에는 secret이 아니라 production env 파일 경로만 둔다.

```dotenv
HLOG_RUNTIME_ENV_FILE=/opt/stacks/h-log/deploy/env.production
HLOG_POSTGRES_ENV_FILE=/opt/stacks/h-log/deploy/postgres.env.production
HLOG_MIGRATOR_ENV_FILE=/opt/stacks/h-log/deploy/migrator.env.production
HLOG_AUTO_PUBLISH_ENV_FILE=/opt/stacks/h-log/deploy/env.production
```

`env.production`에는 웹·워커·자동 발행 부모용 `hlog_runtime`의 `DATABASE_URL`, public base URL, privacy 목록과 입력 경로를 둔다. `migrator.env.production`에는 같은 DB를 가리키는 `hlog_migrator`의 `DATABASE_URL`만 둔다. 두 URL의 암호 부분은 URL 인코딩한다. `postgres.env.production`에는 `POSTGRES_DB`, `POSTGRES_USER=hlog_bootstrap`, `POSTGRES_PASSWORD`, `HLOG_RUNTIME_DB_PASSWORD`, `HLOG_MIGRATOR_DB_PASSWORD`를 설정한다. 세 암호는 서로 다르게 생성하고 각 URL의 디코딩된 암호와 해당 DB 역할의 암호를 맞춘다. 이 세 파일은 서버에서 접근을 제한한다.

빈 볼륨은 최초 기동 시 계정을 생성한다. 기존 볼륨에서는 env 변경만으로 DB 계정이나 소유권이 바뀌지 않는다. 기존 설치는 서비스 재기동 전에 [B1 전환·복귀 절차](../../phases/runtime-db-privileges/step1.md#기존-설치-전환과-복귀)를 따른다.

migration 017은 `public` 스키마의 `pg_trgm`을 사용한다. 새 DB는 bootstrap이 확장을 설치한다. 기존 DB는 017 실행 전에 DB 관리자가 대상 DB에서 `CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public`을 실행하고 설치 스키마를 확인한다. 017은 파생 테이블에 저장 생성 열과 GIN 인덱스를 추가하므로 기존 데이터 크기와 테이블 잠금을 배포 시간에 반영한다. 새 검색 manifest에 맞춰 projected 모드 전환 전에 전체 generation을 재생성한다. [검색 문서 검증 및 재생성](../../phases/indexed-blog-search/step0.md)

- `HLOG_PUBLIC_BASE_URL`은 sitemap/feed/llms에 기록할 실제 HTTPS canonical origin이다.
- `HLOG_WORKER_PUBLIC_BASE_URL`은 container가 Nginx를 확인할 내부 fetch origin이다. Worker는 내부 origin으로 요청하되 sitemap에는 canonical origin이 있는지 검증한다.
- Timer 활성화 전 `HLOG_PRIVACY_ORGANIZATION_NAMES`, `HLOG_PRIVACY_PRIVATE_REPOSITORIES`를 실제 차단 대상의 JSON string array로 설정한다. localhost canonical 또는 확인되지 않은 빈 목록을 scheduled production 값으로 사용하지 않는다.

```dotenv
HLOG_AUTO_PUBLISH_INPUT_FILE=/run/secrets/hlog-auto-publish-input.json
```

서버 로컬 `compose.override.yaml`에서 검증된 입력 파일을 read-only로 mount한다. 실제 host 경로나 내용은 저장소에 기록하지 않는다.

공식 Hermes image의 runtime user는 UID `10000`이다. Host/container UID가 다르면 mode `600` 파일이 `EACCES`로 실패하므로 입력 파일은 UID `10000` 소유 + mode `600`으로 두고, container에서 readable이면서 not writable인지 확인한다. Env/DB secret 파일은 application container에 bind mount하지 않고 Compose `env_file` 경계로만 주입한다.

```yaml
services:
  hlog-auto-publish:
    volumes:
      - /server-local/private/auto-publish-input.json:/run/secrets/hlog-auto-publish-input.json:ro
```

최신 artifact와 production override를 반영한 뒤 image와 OAuth volume을 준비한다.

```bash
cd /opt/stacks/h-log
docker compose --profile scheduler build hlog-auto-publish
docker compose --profile scheduler run --rm --no-deps hlog-auto-publish hermes auth add openai-codex --type oauth --no-browser
docker compose --profile scheduler run --rm --no-deps hlog-auto-publish npm run auth:preflight
```

OAuth status, backup/restore rehearsal, migration, 수동 canary와 rollback smoke가 모두 통과하고 실제 HTTPS canonical origin 및 privacy 목록이 설정된 뒤에만 user timer를 연결하고 활성화한다.

```bash
systemctl --user link /opt/stacks/h-log/deploy/systemd/hlog-auto-publish.service
systemctl --user link /opt/stacks/h-log/deploy/systemd/hlog-auto-publish.timer
systemctl --user daemon-reload
systemctl --user enable --now hlog-auto-publish.timer
systemctl --user list-timers hlog-auto-publish.timer
```

로그아웃 후에도 user timer가 필요하면 운영 계정에 대한 lingering을 서버 관리자 권한으로 별도 활성화한다. OAuth/device code, production input, env 값은 timer journal에 출력하지 않는다.

## OCI Guardrails

- 서버 접속, firewall/security list 변경, 실제 compose restart는 사용자 승인 후 수행한다.
- 운영 DB에 직접 연결하는 검증은 하지 않는다. 필요하면 local/test DB 또는 dump fixture를 먼저 사용한다.
- 운영 DB 백업/복구는 `.codex/docs/backup-restore-runbook.md` 기준으로 진행하고, restore rehearsal 없이 백업 성공만으로 완료 처리하지 않는다.
- 배포 smoke와 rollback은 `.codex/docs/deploy-smoke-rollback-runbook.md` 기준으로 public route, `/blog`, `/blog/:slug`, `/blog/:slug.md`, phase-gated sitemap/feed/llms, Nginx status, container health를 확인한다.
- rollback은 이전 image tag와 migration rollback 가능 여부를 함께 확인한 뒤 실행한다.

## 공개 편집 기록 migration — 2026-10-20

`editorial-trust-and-series / Step 0`은 `005_blog_public_editorial`을 추가했다. nullable JSONB 컬럼이며 기존 본문·HTML·hash나 운영 데이터를 backfill하지 않는다. 향후 명시적으로 승인된 배포에서 기존 migration runner로 005를 적용한 다음 새 web/worker 쓰기를 시작한다. 이전 앱은 추가 컬럼을 사용하지 않으므로 앱 rollback 시 컬럼을 즉시 삭제할 필요가 없다. 이번 작업은 격리 로컬 DB의 migration/repository/worker 전체 통합 검증만 수행했으며 운영 migration·배포·timer 활성화는 기존 OCI 보류 상태다.

## Brain 관리자 명령 migration — 2026-10-26

`admin-console-foundation / Step 3`은 `006_brain_admin_commands`를 추가했다. 기존 메모의 명령 revision은 0, 과거 감사의 명령 필드는 null로 시작한다. 원문 버전·공개 snapshot·과거 감사 내용을 재작성하지 않는다. 격리 DB에서 005→006 보존·재실행과 전체 DB 통합을 검증했다.

향후 승인된 배포에서 관리자 쓰기를 닫고 006 적용 후 새 UI/API를 함께 시작한다. 이전 화면의 commandId/commandRevision 누락 요청은 400으로 거부하므로 입력을 보관한 뒤 새로고침한다. 앱을 이전 버전으로 돌리면 옛 쓰기는 명령 revision/감사를 남기지 않으므로 관리자 쓰기를 계속 닫고 새 버전으로 복구한 뒤 다시 연다. 단순히 컬럼이 남았다는 이유로 구·신 버전의 동시 쓰기를 허용하지 않는다. 새 migration/웹 구현은 아직 로컬 검증 상태이며 운영 적용·DNS/TLS·provider·timer 활성화는 수행하지 않았다.

## PDF 비공개 보관 배포 전 확인 — 2026-10-26

- `007_resume_pdf_storage.sql`과 동일 버전 web image가 필요하다. `HLOG_RESUME_PDF_ENABLED=1`이 없으면 API는 닫히고 화면은 미설정을 표시한다. Linux 도구가 없으면 503이며 Windows에서 별도 무제한 parser로 대체하지 않는다.
- Dockerfile의 qpdf 12.3.2-r0, poppler-utils 25.12.0-r1, util-linux-misc 2.42.3-r1, Noto CJK/DejaVu 핀과 비 root 실행을 유지한다. 이미지/도구 증거와 검증 명령은 [Step 1](../../phases/admin-resume-pdf/step1.md)에 기록했다.
- 공개 ingress의 `/admin` 차단과 2m 제한은 유지한다. 정확한 관리자 업로드 경로에만 5m/수신 30초/upstream 90초/요청 buffering OFF를 적용하는 계약을 로컬 검증했다. 운영 Compose/Nginx/환경값은 이번 step에서 변경하지 않았다.
- Step 1 당시 Next.js 16.2.11의 production audit critical 1·high 3·moderate 1은 A4 Step 3에서 Next.js/eslint-config-next 16.4.3, sharp 0.35.5와 하위 의존성 갱신으로 0건이 됐다. 공개/관리 인증·SSR·RSC·프로필 이미지·빌드를 로컬 재검증했다. 이 결과는 운영 rollout 승인이 아니다.
- A4 Step 3에서 Compose web의 /tmp/hlog-resume을 size=32m,uid=1001,gid=1001,mode=0700,noexec,nosuid,nodev tmpfs로 지정했다. 같은 image의 비 root uid/gid를 고정했고 quota가 없으면 검사 503이다. 미설정·ENOSPC·복구/정리와 최대 임시 공간·RSS·backup/restore를 로컬 검증했다. 실제 rollout에서도 동일 mount와 native sandbox를 확인한다.

## PDF 공개 연결 배포 전 확인 — A4 Step 2

로컬에서 검토한 버전 공개·교체·해제와 `/api/resume/pdf`·Resume 링크를 구현했다. `HLOG_RESUME_PDF_ENABLED=1`과 유효한 UUID `HLOG_RESUME_PDF_PUBLICATION_EPOCH`가 있어야 공개를 허용한다. 미설정·epoch 불일치 때 공개 조회는 닫히고 비공개 검토·해제는 가능하다. 일반 재시작은 epoch를 유지하고, 복구·공개 게이트 재개는 새 epoch와 전 페이지 재검토를 거친다. 운영 환경값은 아직 주입하지 않았다.

공개 PDF 응답의 `Cache-Control: no-store`를 CDN/Nginx에서 덮어쓰지 않는다. 관리자 ingress의 private/no-store, 공개 host의 관리자 차단과 기존 업로드 제한을 유지한다. 로컬 캐시 프록시에서 공개 200/MISS, 해제 후 일반·조건부 404/MISS를 확인했다. 직접 개발 서버의 SSR 헤더는 ingress와 다르므로 관리자 HTTP 회귀는 두 ingress 환경에서 실행한다. 전체 예산·dump/restore·로컬 두 ingress와 의존성 패치는 A4 Step 3에서 완료했다. 운영 두 ingress/TLS·실제 자원/승인 검증은 A3 rollout에 남는다. 상세는 [Step 2 완료 기록](../../phases/admin-resume-pdf/step2.md)을 따른다.

## A4 완료 후 배포 인계

[Next.js 16.4.3](https://github.com/vercel/next.js/releases/tag/v16.4.3)와 [sharp 0.35.5](https://github.com/lovell/sharp/releases/tag/v0.35.5)의 공식 릴리스를 확인하고 lockfile을 갱신했다. npm audit --omit=dev 결과만 0건으로 기록하며 개발 도구까지 모든 취약점이 해소됐다고 표현하지 않는다. 후속 배포는 당시 감사 결과를 다시 확인한다.

007 schema·web/migrations image·native 도구·tmpfs를 함께 준비한다. 작업 전 비공개 backup/격리 restore를 검증하고 쓰기 중지 상태에서 migration한다. 개인 파일 없이 feature OFF/epoch 미설정을 기본값으로 시작한다. [백업 복구](backup-restore-runbook.md)의 오프라인 reset과 새 epoch 절차, 실제 파일 검수는 별도로 수행한다. 공개 ingress와 worker canonical은 공개 origin이며 테스트용 resume-rehearsal.nginx.conf를 운영 conf.d로 복사하지 않는다.

A3 Step 3/4는 [A4 실측](../../phases/admin-resume-pdf/step3.md)의 단일 검사와 4개 동시 다운로드·native 프로세스·tmpfs를 함께 검토하고 운영 메모리/보관 예산을 확인한다. 로컬 수치는 운영 SLO가 아니다.

## A2 Step 3 자동화 정책 — 2026-10-28

로컬 구현/검증을 완료했으며 운영 적용은 하지 않았다. migration 010은 generation/publication/jobs를 OFF로 시작한다. HLOG_BLOG_DRAFT_GENERATION_ENABLED, HLOG_BLOG_AUTO_PUBLISH_ENABLED, HLOG_BLOG_JOBS_ENABLED를 web/runner/worker 환경에 승인 범위대로 전달해야 하며 모두 기본 OFF다. 수동 발행의 별도 HLOG_BLOG_MANUAL_PUBLISH_ENABLED 상한도 유지한다. 관리자 토글만으로 프로세스/타이머를 켜거나 서버 상한을 넘지 않는다. 일일/수동 생성 모두 유한한 일/월 비용 한도가 필요하다. 로컬 dry-run도 정책을 우회하지 않으며 격리 테스트 fixture에서만 필요한 설정을 명시한다. 기존 실행 중 글의 보호 검증은 정책 OFF에도 계속 허용한다. 실제 설정 준비·migration·운영 활성화는 별도 승인된 rollout에서 [자동화 정책 계약](harness/AUTOMATION_POLICY.md)을 따른다.

## 모니터링 Step 2 로컬 검증 — 2026-10-28

선택형 `compose.observability-probes.yaml`과 [수집/계정/장애 검증 절차](../../deploy/observability/README.md)를 추가했다. Host root mount는 사용하지 않으며 통계 파일 3개와 빈 Docker volume의 backing filesystem만 측정한다. 최소 DB 계정 bootstrap은 앱 migration과 분리했고 격리 DB에서만 실행했다. 운영 적용 전 PUBLIC temp/DDL 권한 회수 영향, DB secret/고정 DB alias, 실제 disk/volume driver, 대상 probe_net·HTTPS/CA를 검토한다. 전체 앱 DB integration과 private stack/probe smoke·production build를 통과했으며 OCI·기존 운영 container·timer를 변경하지 않았다. 다음은 발행/비용 지속 신호 Step 3다.

## F3 목록 읽기 설정 — 로컬 검증만 완료

`HLOG_PUBLIC_READ_MODEL`은 미설정/`source`가 기본이며 `shadow`/`projected`를 지원한다. 현재 적용 범위는 `/blog` 일반·태그 목록과 Home 최근 글이다. 상세·검색·크롤러의 전환은 후속 단계다. 잘못된 설정은 오류로 처리한다.

전환 후보는 migration 016과 protocol 1, schema manifest 2·동일 privacy 정책의 검증된 active generation을 준비해야 한다. 이전 generation의 list column을 자동 backfill하지 않는다. 10개를 넘는 miss에서는 오류가 나므로 source 모드에서 rebuild/verify 후 shadow 비교, projected 순으로 검수한다. 되돌릴 때는 source로 설정하고 원본은 보존한다. 운영 migration/rebuild/배포는 이번 단계에 실행하지 않았다. 현 CLI는 소유 marker가 있는 loopback `hlog_projection_*` DB만 허용하며 운영용 실행기로 간주하지 않는다. [세부 검수](harness/PUBLIC_BLOG_LIST_REVIEW.md).
