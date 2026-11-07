# 단위 시험 안내 — U15 플러그인 기록 읽기

> 입력: `code-generation-plan.md`(Step 1~20, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.151~NFR1.157, NFR9.151~NFR9.153), `nfr-design/{performance-design.md 4절, scalability-design.md 3절, logical-components.md 2절}`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest 프로젝트
  - **server**(node): `tests/u15-plugin-records/server/**/*.test.ts`. 기록 읽기, 등록, 스냅샷, 출처 경로, 샘플 데이터, 성능 시험을 돌린다.
  - **memory**(`--expose-gc`): `tests/u15-plugin-records/server/memory/**/*.test.ts`
  - **web**(jsdom + Testing Library): `tests/u15-plugin-records/web/**/*.test.tsx`
  - include·exclude 네 곳은 Step 1에서 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e`). U10 공용 `axeViolations`로 라이트·다크를 테마별 시험으로 나눠 확인한다.
- 시간 한도가 있는 시험은 `process.env.CI === 'true' ? 2 : 1` 배수만 쓴다. 한도 값은 올리지 않는다.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 2):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts
```

U15 시험 전부(server·memory·web 프로젝트):

```bash
npx vitest run tests/u15-plugin-records
```

U15 범위 커버리지(두 새 파일의 95% 기준 확인):

```bash
npx vitest run tests/u15-plugin-records --coverage
```

U15 끝-끝:

```bash
npx playwright test tests/e2e/u15-plugin-records
```

샘플 감사 기록 확인:

```bash
npm run demo:audit:check
```

U15가 기대값을 고칠 수 있는 지난 시험(따로 확인, 단언 수 유지):

```bash
npx vitest run tests/u1-walking-skeleton tests/u2-ingestion tests/u3-hierarchy-people tests/u4-decisions-time tests/u5-cost tests/u6-governance tests/u7-demo tests/u8-reports-analytics tests/u9-traceability tests/u10-visual-kit tests/u12-dashboard-hero tests/u13-cost-report-charts tests/u14-polish-fixes
```

## 커버리지 목표

- 전체 줄 80% 이상을 유지한다(지금 기준).
- `src/server/record-reader/plugins.ts`, `src/server/record-reader/harness-plugins.ts`는 각각 줄 95% 이상이어야 한다(`PATH_TARGETS`, 소유자 u15-plugin-records). U15 시험만으로 덮는다.
- 공유 경로(`snapshot/`, `source-registry/`, `app-settings/` 등)는 전체 실행에서 지금 기준을 지킨다.

## 대역(mock)과 시험 데이터

- 파일 시스템 대역: `SafeFs`를 갈아끼운다(지금 `fsFor` 이음매). 쓰는 경우는 다음과 같다.
  - 크기를 거짓말하는 `stat`
  - 해석 호출 수 세기
  - 던지는 fs
  - 느린 fs
- 링크·고리·FIFO 같은 실제 파일 시스템 동작은 `beforeAll`에서 `os.tmpdir()` 아래 임시 폴더로 만들고 `afterAll`에서 지운다. 저장소 밖 임시 폴더는 시험이 만들고 지운다.
- 샘플 데이터: `demo/plugins/`, `demo/workspaces/{orders,insights,studio}/`는 지어낸 값이다. 실제 사내 이름·이메일을 넣지 않는다(project.md Forbidden). 저장소 검사 시험이 이를 확인한다.
- 성능 fixture(플러그인 200개)와 메모리 fixture(출처 20 × 200, 프로젝트 2,000)는 시험 안에서 만들고 재는 구간 밖에 둔다.

## 단위별 시험 수 (Standard: 구성 요소마다 5~8개 + 경계 통합)

| 파일 | 대략 |
|---|---|
| `server/contracts.test.ts` | 5 |
| `server/plugins.test.ts` | 18(훑기·링크 6, 한도 6, 매니페스트·frontmatter 4, 캐시·되살리기 2) |
| `server/harness-plugins.test.ts` | 10 |
| `server/register.test.ts` | 8 |
| `server/snapshot.test.ts` | 10(문제 수 표 포함) |
| `server/sources-route.test.ts` | 7 |
| `server/demo-data.test.ts` | 5 |
| `server/perf/plugin-read.perf.test.ts` | 3 |
| `server/memory/plugin-memory.test.ts` | 1 |
| `web/settings-kind.test.tsx` | 5 |
| `e2e/u15-plugin-records/settings.spec.ts` | 3(샘플 줄, axe 라이트, axe 다크) |
