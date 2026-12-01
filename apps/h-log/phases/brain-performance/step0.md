# Step 0 reusable-graph-layouts

## 상태와 선행 조건

completed — 2026-12-02. 다섯 배치의 좌표 복원, 검색 인덱스 재사용과 키보드 선택을 검증했다.

F1 Step 0 완료. F3/F4와 독립 진행 가능.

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
- `apps/h-log/.codex/rules/frontend.md`
- `apps/h-log/.codex/docs/harness/UI_GUIDE.md`
- `apps/h-log/lib/brain-layout.ts`
- `apps/h-log/lib/brain.ts`
- `apps/h-log/lib/brain-curation.ts`
- `apps/h-log/components/brain/BrainExplorer.tsx`
- `apps/h-log/components/brain/BrainScene.tsx`
- `apps/h-log/lib/brain-layout.test.ts`
- `apps/h-log/lib/brain.test.ts`

## 범위와 산출물

배치 좌표와 검색 인덱스 재사용을 한 작업 단위로 수행한다. 전체 설계·측정 조건·인계는 [성능 및 재생성 계획](../../.codex/docs/harness/PERFORMANCE_REBUILD_PLAN.md)을 따른다.

## 작업

1. graph fingerprint·노드/edge 입력·layout·spread·알고리즘 버전에 따른 제한된 좌표 캐시를 만든다. d3가 수정하는 객체와 재사용 결과를 복사 경계로 구분한다.
2. 노드 degree·주제/유형 집계·정규화 검색 문자열을 graph 변경 단위로 계산한다. 검색 입력 처리는 즉시 반영하고 배치 계산의 연속 실행을 합친다.
3. 다섯 배치·다시 정렬·간격 변경·필터 부분 그래프의 기존 좌표 계약을 테스트한다. 캐시 비움/graph 변경 때 원본 공개 graph로 재구성한다.

## 인수 기준

- 같은 입력의 배치 결과가 일치하고 반복 실행량이 줄어든다. 캐시 key 수/bytes 상한과 eviction 뒤 복구가 검증된다.
- 노드 28/100/300/1,000개, 명시된 연결 분포에서 CPU와 입력 지연을 비교한다. 검색어 변경·reset·reduced motion 동작이 일치한다.

## 검증

Production 동작을 수정할 때는 focused RED의 예상 실패를 확인한 뒤 GREEN으로 진행한다. 실행 디렉터리는 `apps/h-log`이며 DB/HTTP 명령은 각 test의 opt-in·fixture 계약을 읽고 격리 loopback 환경에서 실행한다. 새 회귀의 파일/명령과 F1 benchmark 결과를 완료 기록에 남긴다.

가까운 검증 명령은 다음과 같다.

```bash
node --no-warnings --experimental-strip-types --test lib/brain-layout.test.ts lib/brain.test.ts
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

개발 서버와 production에서 1440/390/320px, 키보드, JS ON/OFF, history/URL, 로딩/오류/복구를 검수한다. 승인된 Brain 외관·다섯 배치·검색/reader와 Home 레이더를 화면 및 동작 회귀 기준으로 사용한다.

## 경계

- 원본·과거 버전·공개 선택·검수·감사는 기준 데이터로 보존한다. 재생성 권한은 파생 데이터에 한정한다.
- 현재 published/current-version, Brain published revision, privacy 정책, owner 인증·Origin·command revision/idempotency를 모든 새 읽기/쓰기 경로에서 검증한다.
- 성능 결과에는 fixture·환경·표본 수·cold/warm 조건을 함께 기록한다. 준비 실행·최댓값·소수 표본의 중앙값을 운영 p95로 표시하지 않는다.
- 실험 DB·파일·프로세스는 본 작업이 생성한 대상을 확인한 뒤 정리한다. 운영 적용·실제 콘텐츠 발행·OCI/DNS/TLS·provider·timer·외부 알림은 기존의 명시 승인 절차를 따른다.
- 공개 UI는 승인된 화면/상호작용을 인수 기준으로 사용한다. 질문 데이터는 작성자가 기록한 항목의 계약을 따른다.

## 구현과 검증 결과

그래프 화면은 공개 노드의 순서·ID·유형·주제·정리일과 연결의 순서·양 끝·관계를 좌표 입력으로 사용한다. 입력 전체의 직렬화, 알고리즘 버전, 배치, 간격이 같으면 d3의 250회 tick을 다시 실행할 필요가 없다. 캐시는 Float64 좌표만 보관하고 표시용 노드는 항상 현재 공개 그래프로 만든다. 드래그는 표시 좌표에만 적용된다.

화면별 LRU 한도는 24개와 2 MiB다. 바이트 계산은 키의 UTF-16 크기와 좌표 배열의 byteLength를 합산한다. JS 객체 관리 비용과 화면이 사용 중인 공개 그래프는 별도다. 한도를 넘는 단일 배치는 계산해서 표시하고 캐시에 넣지 않는다. 장면을 닫으면 캐시도 해제된다.

검색 문자열과 필터 개수는 공개 그래프가 바뀔 때, 연결 수는 표시할 부분 그래프가 바뀔 때 계산한다. 입력·결과·Enter 선택은 즉시 갱신한다. 검색어가 연속으로 바뀌면 캔버스는 마지막 입력 뒤 80ms에 최신 배치를 요청한다. 검색에서 제외된 이전 노드를 눌러도 필터를 유지하며, reader에서 관련 기록을 선택하면 해당 기록을 연다.

### F1 합성 그래프 측정

| 노드 / 연결 | 미캐시 / 적중 CPU (ms) | 좌표 1건과 키 (B) | 검색 입력 지연 이전 / 변경 후 (ms) |
| --- | ---: | ---: | ---: |
| 28 / 42 | 12.11 / 0.0007 | 8,942 | 25.7 / 27.0 |
| 100 / 150 | 68.00 / 0.0072 | 44,302 | 64.4 / 27.0 |
| 300 / 450 | 297.00 / 0.0173 | 142,442 | 259.9 / 27.2 |
| 1,000 / 1,500 | 1,874.00 / 0.1175 | 486,042 | 1,186.8 / 26.2 |

각 그래프에서 노드당 연결 수는 최소 2, 중앙값 3, 최대 6이다. CPU는 Windows Node 22에서 변경 후의 3D 배치 전체 계산과 동일 입력 적중을 비교했다. 준비 2회 뒤 5개 구간에서 프로세스 CPU 시간을 호출 수로 나눈 중앙값이다. 첫 배치는 큰 그래프에서 여전히 메인 스레드를 점유한다.

입력 지연은 이전 커밋 `b2210db`와 이번 standalone 빌드를 같은 로컬 PG16 fixture, 앱 2 CPU/2 GiB, Edge 1440×900, 감속 없음·reduced motion에서 비교했다. ‘기록’ 입력 이벤트부터 검색 결과 갱신 후 두 번째 animation frame까지 측정했다. 각 빌드에서 준비 1회 후 검색과 초기화를 3회 반복하고 캔버스 좌표 복원을 기다렸다. 이 값은 목록의 반응 시간이며, 80ms 대기와 최초 배치를 포함한 캔버스 완료 시간은 별도다.

### 재현과 회귀 검증

- F1의 기존 `measureBrainBrowser`로 28·1,000노드에서 배치 전환과 GC 후 heap을 추가 측정했다. 1440/390px × CPU 1/4배 × 브라우저 cold/warm에서 각각 3회, 총 48표본이다. 16개 조건의 중앙값이 각각의 F1 예산 이내였다. F1에서 편차가 컸던 28노드·390px·4배 cold 값은 참고용이다. 1,000노드·데스크톱·1배 warm에서 전환은 864.6ms(예산 1,046.7ms), heap은 7,999,972 B(예산 9,151,931 B)였다.
- `node --no-warnings --experimental-strip-types --test lib/brain-layout.test.ts lib/brain.test.ts` 16개 통과. LRU·바이트 한도·큰 항목 우회, 노드·연결 순서 변경, 드래그 후 복원, 제목 갱신과 검색 정규화를 검증했다. 이전 커밋의 좌표와 직접 비교한 전체·필터 그래프 × 5개 배치 × 3개 간격의 30조합이 모두 일치했다.
- `node --no-warnings --experimental-strip-types scripts/brain-layout.benchmark.mjs`로 CPU 표를 재현한다. 입력 지연은 F1의 `makeBrainFixture`에 맞춰 공개 snapshot을 넣은 loopback 앱에서 `scripts/brain-layout.browser-check.mjs`의 `measureBrainSearchInput`으로 측정한다.
- 전체 단위 테스트 308개 통과, DB 전용 29개는 단위 실행에서 생략했다. 커밋 대상 소스의 lint·typecheck·production build를 통과했다. 기존 Git 제외 `private/` 도구까지 포함한 작업 폴더 lint에서는 오류 10개와 경고 27개가 발생했다.
- 개발·프로덕션에서 1440/390/320px, JS ON/OFF 공개 목록, 다섯 배치, 키보드 검색·reader·뒤로 가기와 Home 레이더를 확인했다. 좌표를 드래그한 뒤 다시 정렬하거나 간격을 왕복하면 원래 좌표로 복귀했다. 지연 로딩 표시, reduced motion, WebGL context 손실 시 목록 전환과 그래프 복구도 확인했다.

## 다음 단계

F5 Step 1 [그래프 배치 계산의 Worker 분리](step1.md).
