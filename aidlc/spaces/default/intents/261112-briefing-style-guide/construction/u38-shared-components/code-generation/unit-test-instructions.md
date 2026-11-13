# 단위 시험 안내 — u38-shared-components

## 러너·설정

지금 쓰는 Vitest와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 순수 `.test.ts`는 **server 프로젝트**(node)에서 돈다. `table-cells`, `gauge-text`, 판 색 목록·hex·대비, 화면 설명 메시지가 여기에 든다.
- 부품 `.test.tsx`는 **web 프로젝트**(jsdom + Testing Library)에서 돈다. PageHeader, 배지, 칩, 히어로, 스파크라인, 표, 게이지, 토글, 화면 h1이 여기에 든다.
- 새 시험은 `tests/u38-shared-components/{server,web}/`에 둔다. e2e는 `tests/e2e/u38-shared-components/`에 둔다. `vitest.config.ts`의 include에 두 줄을 더한다(계획 Step 1).
- jsdom은 외부 CSS와 `:focus-visible`을 계산하지 않는다. 그래서 보이는지(opacity, 테두리, 높이, 폭)는 e2e(Chromium)에서만 단언한다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u38-shared-components
npx vitest run --project web tests/u38-shared-components
npx playwright test tests/e2e/u38-shared-components
```

첫 시험을 쓰기 전에 앞의 두 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다(include 등록 확인). e2e는 `playwright.config.ts`가 직접 `npm run build`를 한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS 두 곳은 `src/web/app-shell/visual/table-cells.ts`와 `gauge-text.ts`다.

```bash
npx vitest run --coverage tests/u38-shared-components
```

이 단위가 고치지만 다른 단위가 소유하는 두 경로는 소유 단위의 시험만으로 잰다(NFR9.382).

```bash
npx vitest run --coverage tests/u22-value-kit
npx vitest run --coverage tests/u18-metric-cards-dashboard
```

`delta-format.ts`(u22)와 `MetricCard.tsx`(u18)가 각각 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

대상은 `functional-spec.md` 8절 표의 파일이다. 예를 들면 다음과 같다.

```bash
npx vitest run tests/u10-visual-kit tests/u22-value-kit tests/u18-metric-cards-dashboard tests/u12-dashboard-hero/web tests/u25-report-chips/web tests/u9-traceability/web tests/u20-trace-chain/web tests/u26-trace-before/web tests/u14-polish-fixes/web tests/u3-hierarchy-people/web tests/u1-walking-skeleton/web tests/u5-cost/web tests/u8-reports-analytics/web tests/u28-visual-polish/server tests/u37-style-foundation
npx playwright test tests/e2e/u24-value-dashboard tests/e2e/u25-report-chips tests/e2e/u9-traceability tests/e2e/u20-trace-chain tests/e2e/u26-trace-before tests/e2e/u1-walking-skeleton tests/e2e/u3-hierarchy-people tests/e2e/u21-polish-spread tests/e2e/u28-visual-polish
```

## 예상 시험 (약 70 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/table-cells.test.ts | 빈 값 셋 → "—", 숫자, 숫자 칸 판별 | ~5 |
| server/gauge-text.test.ts | "n/m · p%", m = 0, 반올림, aria 글자 | ~5 |
| server/tint-colors.test.ts | S3 두 블록 = 표, S4 판 hex = tintOf, S5 대비 ≥ 굳힌 최솟값(부품이 쓰는 변수로), 같은 hex 쌍 일치, R·D 채움, 진입 격리 | ~8 |
| server/descriptions.test.ts | S2 새 설명 8쌍 비어 있지 않음·자리 채움 없음 | ~2 |
| web/badges.test.tsx | 무게별, 점선, weight 대체, TintedBadge, 사람 화면 출처 같은 모양, 글자 자식 | ~7 |
| web/delta-chip.test.tsx | 크게 상태 말, 정확한 값 Popover, 메모와 함께, 기간 표시, 접근 이름 | ~5 |
| web/page-header.test.tsx | 순서, 설명, 행동, 글자 자식, 표 머리 h2 | ~6 |
| web/page-h1.test.tsx | S9 추적 오류·인텐트 목록 불러오는 중 h1 하나 | ~3 |
| web/hero-card.test.tsx | 순서, 두 줄, 의미 aria-describedby, 스파크라인 없는 상태 | ~5 |
| web/sparkline.test.tsx | 두 겹, 점 수, data-last 하나, 속 빈 점, tabIndex | ~5 |
| web/tables.test.tsx | 변형 셋, 숫자 칸, "—"·"값 없음", 첫 열 고정 값, 한 줄 이유, 도입 전 값 | ~7 |
| web/gauge-cell.test.tsx | 한 줄 글자, meter 이름, m = 0, 이름 없는 meter 0건 | ~4 |
| web/table-view-toggle.test.tsx | 글자, Enter·Space, 초점 유지, aria-controls, 알림 한 줄 | ~5 |
| e2e: shared-components.spec.ts | 15개 화면 머리·axe·폭, 첫 열 고정, 카드 높이, 스파크라인 크기·포커스, 추적 이유·게이지, 조직 탐색 1440px | ~8 |

u22 `delta-format.test.ts`와 u18 시험에는 새 분기의 기대값을 더한다(위 수와 별도).

## 커버리지 목표

- `table-cells.ts`·`gauge-text.ts`: PATH_TARGETS 95%, 소유 `u38-shared-components`. 이 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다.
- `delta-format.ts`·`MetricCard.tsx`: 소유 단위 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 대비 시험은 굳힌 hex(`theme-values.ts` 표)로 잰다. 판 hex는 시험 도우미 `tintOf(bg, graphic)`(sRGB, 채널마다 `round(bg + 0.14 × (g − bg))`)와 같아야 한다. 대비 식은 기존 도우미(U28 `tests/u28-visual-polish/helpers/`)를 쓴다.
- 최솟값 기대값은 잰 값을 내림한 수(소수 둘째 자리)다. 낮추지 않는다.
- 화면 h1 시험의 실패·불러오는 중 상태는 `apiGet` 가짜(거절, 끝나지 않는 Promise)로 만든다.
- e2e는 샘플 모드 데이터만 쓴다. 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`)를 쓰고, 다크는 `settings.ts`로 바꾼다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델을 부르지 않는다.
