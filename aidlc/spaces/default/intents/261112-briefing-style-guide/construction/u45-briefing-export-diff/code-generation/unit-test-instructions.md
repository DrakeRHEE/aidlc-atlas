# 단위 시험 안내 — u45-briefing-export-diff

## 러너·설정

지금 쓰는 Vitest(server·web·perf)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- **server 프로젝트**(node)의 `.test.ts`
  - 대상: 계약, 서버 `diff.ts` 순수 함수, 웹 순수 파일 `report-section.ts`, Markdown 절 도우미, 서비스 차이(done 두 갈래·가명 LRU·던짐·두 탭), 묶음 도구(`check-bundle`, `isAnomaliesModule`), 린트 시험
  - 위치: `tests/u45-briefing-export-diff/server/`
  - `vitest.config.ts` server `include`에 `tests/u45-briefing-export-diff/server/**/*.test.ts`를 더한다.
  - 모든 파일의 첫 두 줄은 `installNoNetwork()`(U35 `tests/u35-bedrock-client/fixtures/no-network.ts`)다.
- **web 프로젝트**(jsdom + Testing Library, `.test.tsx`만)
  - 위치: `tests/u45-briefing-export-diff/web/**/*.test.tsx`
  - 대상: 보고 절 부품(폴링·구조 수명·콘솔·저장소), 보고 화면 Markdown 연결, 카드 차이 표시
- **perf**
  - 새 파일은 없다. `tests/u33-briefing-thread/server/perf/briefing.perf.test.ts`에 두 줄을 더한다. 파일 수는 10 그대로다.
  - 세계는 슬롯 200항목(보이는 1 + 건너뜀 198 + 직전 1)과 U33 `briefingWorld()`(2,000 인텐트)다.
- **가짜와 주입**
  - 서비스 시험: U33 `briefingWorld()`, 가짜 포트, 시계 주입, 슬롯에 직접 넣은 캐시 항목
  - 화면 시험: `vi.useFakeTimers()`, 가짜 `apiGet`(요청 수 셈), 셸 `dataVersion`·언어 바꾸기
- **바깥 호출:** 없다. 데이터는 데모 데이터와 시험 파일 안에서 지어낸 값뿐이다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u45-briefing-export-diff
npx vitest run --project web tests/u45-briefing-export-diff
npx vitest run --project perf tests/u33-briefing-thread
npx playwright test tests/e2e/u45-briefing-export-diff
```

첫 시험을 쓰기 전에 빈 폴더에서 앞의 두 명령이 "no test files"로 끝나는지 확인한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS는 둘이다.
- `src/server/u11-briefing/briefing/diff.ts`
- `src/web/u11-briefing/report/report-section.ts`

```bash
npx vitest run --coverage tests/u45-briefing-export-diff
```

## 영향받는 기존 시험

```bash
npx vitest run tests/u8-reports-analytics tests/u33-briefing-thread tests/u34-briefing-privacy tests/u36-briefing-controls tests/u44-org-briefing tests/u39-screens-shell-dashboard tests/u43-space-status-glossary tests/u13-cost-report-charts tests/u35-bedrock-client
npx playwright test tests/e2e/u8-reports-analytics tests/e2e/u13-cost-report-charts tests/e2e/u21-polish-spread tests/e2e/u25-report-chips tests/e2e/u38-shared-components tests/e2e/u41-screens-reports-cost tests/e2e/u46-empty-states
```

둘째 줄은 보고 화면을 여는 기존 명세 일곱이다. 폴더 이름은 Step 1에서 실제 이름으로 확인한다.

## 묶음

```bash
npm run build
node scripts/check-bundle.mjs
npx -y node@22 scripts/check-bundle.mjs
npx -y node@24 scripts/check-bundle.mjs
```

진입은 Node 22·24 숫자로 판정선 705,473B와 대조한다. `briefing-report` 경로 ≤ 4,096B(경로에 `briefing`·`anomalies` 없음), `briefing` 경로 ≤ 16,384B다.

## 끝에

`npm run verify`를 끝까지 돌린다. 녹색이 아니면 시험을 약하게 하지 않고 고친다.
