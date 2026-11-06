# 단위 시험 안내 — U13 비용·보고 차트

> 입력: `code-generation-plan.md`(Step 1~20, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.41~NFR1.45, NFR9.41·9.42, NFR10.41·10.42), `nfr-design/{performance-design.md 7절, logical-components.md 2절}`, `infrastructure-design/cicd-pipeline.md` 2절, team.md Testing Posture.

## 시험 도구와 설정

- Vitest: U13 시험은 **server**(node: 날짜별 비용·scope 도우미·계산 입력·증감·활동·캐시·재시도·경로·경계 린트·규모·계약, 그리고 화면 순수 함수 `web/*.test.ts`)와 **web**(jsdom + Testing Library: 비용 차트·보고 차트 `web/*.test.tsx`) 프로젝트에 들어간다. Step 3에서 include를 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e`) + U10 공용 `axeViolations`·기존 `watchCsp`.
- 규모 시험은 beforeAll 180초, 시험마다 60초, `CI === 'true'`면 시간 한도 두 배.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 4):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts
```

U13 시험 전부(Step 18):

```bash
npx vitest run tests/u13-cost-report-charts
```

U13 범위 커버리지(따로 — 이 명령만 커버리지 기준으로 끝날 수 있다):

```bash
npx vitest run tests/u13-cost-report-charts --coverage
```

U13 끝-끝:

```bash
npx playwright test tests/e2e/u13-cost-report-charts
```

U13이 옮기거나 넓히는 코드의 지난 시험(따로 확인 — 모두 그대로 통과해야 함):

```bash
npx vitest run tests/u5-cost tests/u8-reports-analytics tests/u12-dashboard-hero tests/u10-visual-kit/server/vitest-config.test.ts
```

U11 시간 초과 고침 확인(Step 1):

```bash
npx playwright test tests/e2e/u11-intent-detail/detail-tabs.spec.ts
```

묶음 검사(Step 16):

```bash
npm run build && npm run check:bundle
```

전체 확인(Step 19):

```bash
npm run verify
```
