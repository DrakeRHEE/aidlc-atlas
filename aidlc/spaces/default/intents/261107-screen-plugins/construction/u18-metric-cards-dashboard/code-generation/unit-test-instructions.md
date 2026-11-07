# 단위 시험 안내 — U18 숫자 카드·대시보드 재배치

> 입력: `code-generation-plan.md`(Step 1~16, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.181~NFR1.184, NFR9.181~NFR9.183), `nfr-design/{performance-design.md 1~2절, security-design.md 4절, logical-components.md 시험 구성}`, `infrastructure-design/cicd-pipeline.md`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest 프로젝트
  - **web**(jsdom + Testing Library): `tests/u18-metric-cards-dashboard/web/**/*.test.tsx` — 카드 규격·대시보드 배치·교체·storage 불변.
  - **server**(node): `tests/u18-metric-cards-dashboard/server/**/*.test.ts` — 정적 검사(측정 훅 부재), 린트 자체 시험(실제 설정을 읽는 `ESLint` 클래스).
  - include 두 곳과 `PATH_TARGETS`(24 → 25)는 Step 1에서 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e` 재귀 — 설정 변경 불필요). U10 공용 `axeViolations`로 라이트·다크 × 접힘·펼침을 나눠 확인한다.
- jsdom은 CSS 컨테이너 쿼리를 계산하지 않는다 — 글자 크기 단계는 끝-끝(chromium)에서만 잰다(NFR1.184). 시간을 재는 시험은 이 단위에 없다.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 2):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts
```

U18 시험 전부(web·server 프로젝트):

```bash
npx vitest run tests/u18-metric-cards-dashboard
```

U18 범위 커버리지(`MetricCard.tsx` 95% 소유 확인 — Step 15):

```bash
npx vitest run tests/u18-metric-cards-dashboard --coverage
```

U18 끝-끝:

```bash
npx playwright test tests/e2e/u18-metric-cards-dashboard
```

U18이 기대값을 고칠 수 있는 지난 시험(기능 명세 4절 표 — 따로 확인, 단언 수 유지):

```bash
npx vitest run tests/u3-hierarchy-people tests/u5-cost tests/u7-demo tests/u12-dashboard-hero
npx playwright test tests/e2e/u14-polish-fixes tests/e2e/u13-cost-report-charts tests/e2e/u5-cost tests/e2e/u8-reports-analytics tests/e2e/u6-governance tests/e2e/u7-demo tests/e2e/u12-dashboard-hero tests/e2e/u3-hierarchy-people
```

전체 검증(커밋 전, Step 15):

```bash
npm run verify
```

## 확인 기준 (단언 수 유지 규칙)

- 이동 표(기능 명세 4절)의 파일마다 전후 단언 수를 세어 코드 요약 표에 적는다. 줄이지 않는다.
- axe는 등급 무관 0건(라이트·다크 × 접힘·펼침). 기존 다른 화면 axe 시험도 그대로 통과.
- 커버리지: 전체 80% + 경로별 95% 25곳. U18 단독 실행에서 `MetricCard.tsx` 95% 실측(모자라면 owners 목록 확장 여부를 코드 요약에 적고 결정).
- 묶음: `check:bundle` 한도(709,610B) + 전후 실측 순증가 기록.
