# 단위 시험 안내 — U3 계층과 사람

> 입력: `code-generation-plan.md`(Testing Contract: test-after, Standard, 줄 커버리지 80%), `construction/u3-hierarchy-people/infrastructure-design/cicd-pipeline.md`(Vitest include, 끝-끝 시험 규칙), `construction/u3-hierarchy-people/nfr-requirements/tech-stack-decisions.md`.

## 시험 도구

- **Vitest** + `@vitest/coverage-v8`. U3 시험은 기존 프로젝트에 들어간다(`vitest.config.ts` include를 넓힘):
  - `server`: `tests/u3-hierarchy-people/server/**/*.test.ts`(memory 폴더 제외)
  - `memory`: `tests/u3-hierarchy-people/server/memory/**/*.test.ts`(`--expose-gc`)
  - `web`: `tests/u3-hierarchy-people/web/**/*.test.tsx` (+ `i18n.test.ts`는 `server` 쪽 node 환경)
- **Playwright**(chromium) + `@axe-core/playwright`: `tests/e2e/u3-hierarchy-people/**`. 기존 `webServer`(임시 `ATLAS_DATA_DIR`) 그대로.
- 새 의존 없음. 처음 한 번: `npm install`, `npx playwright install --with-deps chromium`.

## 이 단위의 시험 실행 명령

아래 명령은 모두 이 단위의 시험만 돈다. 저장소 루트에서 실행한다.

1. 단위·통합 시험(모든 Vitest 프로젝트 중 U3 경로만):

   ```bash
   npx vitest run tests/u3-hierarchy-people
   ```

2. 끝-끝 시험(대시보드, 탐색, 검색, 조직 지정, 매핑표, 접근성):

   ```bash
   npx playwright test tests/e2e/u3-hierarchy-people
   ```

3. 커버리지 측정(줄 커버리지 기준이 있는 명령이라 따로 둔다):

   ```bash
   npx vitest run tests/u3-hierarchy-people --coverage
   ```

1번은 첫 시험 단계(Step 4) 전에 Step 2에서 빈 시험 하나로 돌아가는지 확인한다.

이 단위는 U1·U2 파일(공용 로그 훅, 저장 창구, 옮긴 C2 코드)과 그 시험을 고치므로, 코드 생성 끝에 `npm run verify`로 전체를 확인한다(Step 14). 그 명령은 이 안내의 단위 범위 명령이 아니다.

## 기대 커버리지

- 줄 커버리지 **80% 이상**은 프로젝트 전체 기준이다(team.md Testing Posture, `vitest.config.ts`의 `thresholds.lines: 80`). Build and Test가 전체 시험으로 판정한다.
- 3번은 U3 시험만 돌리므로 U1·U2 파일이 덜 덮여 기준만으로 실패할 수 있다. 시험이 모두 통과했는데 기준만으로 실패하면 그 사실을 이 단위의 시험 결과에 적는다(실패한 시험이 아님). 기준값은 낮추지 않는다.
- 이 단위만의 경로별 커버리지 목표는 따로 두지 않는다.

## 흉내(mock)·대역 지침

- **스냅샷**: 계층·사람 계산 시험은 파일을 읽지 않고 `fixtures/snapshot-builder.ts`·`synth-directory.ts`가 만든 스냅샷 객체를 쓴다(동기 순수 함수라 바로 부름).
- **저장**: 흉내 내지 않는다. 시험마다 임시 `ATLAS_DATA_DIR`에 실제 `AppSettings`(U2)를 연다. 동시 저장 시험은 `Promise.all`로 PUT 둘을 보낸다. 쓰기 실패는 U2 `WriteOps` 주입 지점으로 만든다.
- **repos.json**: 시험마다 임시 폴더에 워크스페이스와 하위 저장소 `.git/config`를 실제 파일로 만든다(Git 실행 없음).
- **HTTP(앱)**: Fastify `inject`. 모드 전환 중 409는 설정 모드와 스냅샷 모드를 다르게 둔 대역 스냅샷으로.
- **시간**: 검색 200ms 기다림은 `vi.useFakeTimers`. 날짜 거르기는 `TZ` 두 가지로 프로세스를 나눠 돌리지 않고 `startedLocalDate` 계산 함수에 시간대를 넘겨 시험한다. 성능 시험만 실제 시계(CI 2배 여유).
- **화면**: API 클라이언트를 시험용 응답으로 바꿔 끼운다(`vi.mock`). Cloudscape 구성 요소는 실제 것을 그린다. 숫자 자리 시험은 시험용 등록을 넣었다 뺀다.
- **로그**: pino 출력을 메모리 스트림으로 받아 `event`별 줄과 개인 정보 부재를 확인한다.
- **끝-끝**: 저장하는 시험은 데모 모드 구역에만 저장하고 끝에 되돌린다([자동으로 되돌리기], [데모 매핑표 처음으로]). U1·U2 시험과 같은 데이터 폴더를 쓰기 때문이다.

## 시험 데이터

- 데모: `demo/workspaces/**`(U1·U2) + `demo/people-mapping.json`(이 단위, 지어낸 사람·`example.com`).
- 합성: 설계 한계 규모 스냅샷(프로젝트 200, 팀 600, 인텐트 2,000, 클론 2,000, 감사 기록 파일 4,000, 사람 500)과 깨진 파일·위험한 이름·`<script>` 이름은 시험 안에서만 만든다. 저장소에 커밋하지 않는다.
- 실제 사내 데이터는 시험 데이터로도 쓰지 않는다(project.md 금지 규칙).

## 시험 수 (Standard: 구성 요소마다 5~8개, 시간·메모리 시험은 요구 수만큼)

| 구성 요소 | 파일 | 개수 |
|---|---|---|
| repos.json 읽기 | `server/repos-json.test.ts` | 8 |
| 데모 매핑표 | `server/demo-mapping.test.ts` | 5 |
| 조직 지정 저장 | `server/assignments.test.ts` | 8 |
| 매핑표 저장 | `server/mapping-store.test.ts` (+ U2 `sections.test.ts`에 3) | 8 + 3 |
| 계층 만들기 | `server/build.test.ts` | 8 |
| 거르기·검색 | `server/query.test.ts` | 8 |
| 사람 연결 | `server/resolve.test.ts` | 8 |
| 캐시·조회 창구 | `server/cache.test.ts` | 5 |
| 성능·메모리 | `server/perf.test.ts`, `server/memory/directory.memory.test.ts` | 6 + 2 |
| API | `server/routes-hierarchy.test.ts`, `server/routes-people.test.ts`, `server/privacy-log.test.ts` | 8 + 8 + 3 |
| 화면 | `web/dashboard.test.tsx`, `web/details.test.tsx`, `web/intent-filters.test.tsx`, `web/search.test.tsx`, `web/people.test.tsx`, `web/org-assign.test.tsx`, `web/i18n.test.ts` | 6 + 6 + 6 + 6 + 7 + 3 + 1 |
| 끝-끝 | `e2e/u3-hierarchy-people/hierarchy.spec.ts` | 8 |
