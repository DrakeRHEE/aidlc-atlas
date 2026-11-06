# 단위 시험 안내 — U14 화면 다듬기·동작 수정

> 입력: `code-generation-plan.md`(Step 1~21, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.51~NFR1.55, NFR9.51·9.52, NFR10.51), `nfr-design/{performance-design.md 7절, logical-components.md 2절}`, `infrastructure-design/cicd-pipeline.md` 2절, team.md Testing Posture.

## 시험 도구와 설정

- Vitest: U14 시험은 **server**(node: 진행률 셈·조회표·key 나누기·경로·규모·경계 린트·계약, 그리고 화면 순수 함수 `web/*.test.ts` — 제목·필터 수·진행률 글자·문구 짝·파비콘 글자)와 **web**(jsdom + Testing Library: 앱 틀·설정 메뉴·상대 시간·부품·목록·상세 머리·배지·막대 색 `web/*.test.tsx`) 프로젝트에 들어간다. Step 2에서 include를 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e`) + U10 공용 `axeViolations`·기존 `watchCsp`. axe는 라이트·다크를 테마별 시험으로 나눈다.
- 규모 시험은 beforeAll 180초, 시험마다 60초, `CI === 'true'`면 시간 한도 두 배.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 3):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts
```

U14 시험 전부(Step 19):

```bash
npx vitest run tests/u14-polish-fixes
```

U14 범위 커버리지(따로 — 이 명령만 커버리지 기준으로 끝날 수 있다):

```bash
npx vitest run tests/u14-polish-fixes --coverage
```

U14 끝-끝:

```bash
npx playwright test tests/e2e/u14-polish-fixes
```

U14가 기대값을 고칠 수 있는 기존 시험(따로 확인 — 단언 수 유지):

```bash
npx vitest run tests/u1-walking-skeleton tests/u2-ingestion tests/u3-hierarchy-people tests/u4-decisions-time tests/u5-cost tests/u8-reports-analytics tests/u10-visual-kit tests/u13-cost-report-charts
```

첫 화면 확인(Step 1, 실제 빌드):

```bash
npm run build && npm run serve
```

묶음 검사(Step 1·20):

```bash
npm run build && npm run check:bundle
```

전체 확인(Step 20):

```bash
npm run verify
```
