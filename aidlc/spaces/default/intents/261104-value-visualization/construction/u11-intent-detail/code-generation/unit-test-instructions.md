# 단위 시험 안내 — U11 인텐트 상세 재구성

> 입력: `code-generation-plan.md`(Step 1~20, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.11~1.15, NFR9.11·9.12), `nfr-design/{performance-design.md, logical-components.md}`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest: U11 시험은 **server**(node: 주소 해석, 사람 결정 판정, 간트 줄, 묶음, 범위, layout 범위, 성능, 경계 린트, 대표 인텐트 첫 A)와 **web**(jsdom + Testing Library: 탭, 요약, 간트, 그래프, 피드, 라우터 검사) 프로젝트에 들어간다. Step 1에서 두 프로젝트 `include`에 `tests/u11-intent-detail/...`를 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e`) + U10 공용 `axeViolations`·기존 `watchCsp`.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 2):

```bash
npx vitest run tests/u11-intent-detail
```

U11 시험 전부(Step 18):

```bash
npx vitest run tests/u11-intent-detail
```

U11 범위 커버리지(따로 — 이 명령만 커버리지 기준으로 끝날 수 있다):

```bash
npx vitest run tests/u11-intent-detail --coverage
```

U11 끝-끝:

```bash
npx playwright test tests/e2e/u11-intent-detail
```

U11이 기대값을 고치는 기존 시험(따로 확인):

```bash
npx vitest run tests/u4-decisions-time/web tests/u5-cost/web tests/u10-visual-kit/server/vitest-config.test.ts
```

```bash
npx playwright test tests/e2e/u4-decisions-time tests/e2e/u7-demo
```

## 기대 커버리지

- **경로별 95%**: `src/web/u4-decisions-time/graph/cluster.ts`, `graph/viewport.ts`, `timeline/gantt-rows.ts`(소유자 u11). U11 범위 커버리지 명령이 이 셋을 확인한다.
- U11 범위 실행에는 소유자 목록에 u11이 든 `src/shared/time-rules/**` 95%와 전체 80%도 걸려, 선택된 시험이 모두 통과해도 그 기준 때문에 0이 아닌 값으로 끝날 수 있다. 그것은 실패한 시험이 아니라 결과에 그렇게 적고, 그 두 기준은 Build and Test가 전체 `npm run verify`로 확인한다.

## 시험 양 (Standard: 부품마다 5~8개)

| 파일 | 수 |
|---|---|
| `tests/u11-intent-detail/server/detail-query.test.ts` | 8 |
| `tests/u11-intent-detail/web/router-guard.test.tsx` | 5 |
| `tests/u11-intent-detail/server/human-decision.test.ts` | 4 |
| `tests/u11-intent-detail/server/gantt-rows.test.ts` | 8 |
| `tests/u11-intent-detail/server/gantt-perf.test.ts` | 1 |
| `tests/u11-intent-detail/server/cluster.test.ts` | 8 |
| `tests/u11-intent-detail/server/viewport.test.ts` | 10 |
| `tests/u11-intent-detail/server/layout-range.test.ts` | 6 |
| `tests/u11-intent-detail/server/graph-perf.test.ts` | 1 |
| `tests/u11-intent-detail/server/lint-boundaries.test.ts` | 4 |
| `tests/u11-intent-detail/server/demo-first-a.test.ts` | 1 |
| `tests/u11-intent-detail/web/{detail-tabs, summary-tab, gantt, graph-zoom, graph-a11y, feed-default}.test.tsx` | 8+6+8+8+5+5 |
| `tests/u5-cost/web/intent-cost-slot.test.tsx` | 4 |
| `tests/e2e/u11-intent-detail/{detail-tabs, graph-zoom}.spec.ts` | 5 + 1 |

## 대역(mock)과 시험 데이터

- 화면 시험은 지난 U4 web 시험처럼 api 모듈 대역(`fetchIntentDetail`·`fetchStages`·`fetchEvents`·`fetchOutputs`)을 쓰고, 탭을 바꾸며 네 대역의 호출 수를 센다(자리 부품 요청은 세지 않음).
- 시각은 고정(`now` 인자·고정 ISO 문자열). 시간대는 시험 환경 기본.
- 큰 인텐트: `tests/u11-intent-detail/fixtures/big-intent.ts`가 같은 시드로 감사 기록 텍스트와 `StageRun[]`·`DecisionEvent[]`를 만든다(지어낸 이름). 끝-끝은 실행 때 임시 폴더에 쓰고 `afterAll`에서 지운다 — 저장소에 기록 파일을 커밋하지 않는다(project.md).
- 성능 시험 한도: `process.env.CI`가 있으면 두 배.
