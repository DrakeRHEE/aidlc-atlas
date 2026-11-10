# 단위 시험 안내 — u25-report-chips

## 러너·설정

기존 Vitest 체계: 서버 시험과 화면 순수 `.test.ts`(hero-chips·trend-view)는 **server 프로젝트**, 부품 `.test.tsx`는 **web 프로젝트**, 히어로 16주 시간 시험은 **perf 프로젝트**(`tests/u25-report-chips/server/perf/` — server에서 빠지고 다른 프로젝트가 끝난 뒤 한 파일씩), 끝-끝은 Playwright(chromium). 새 러너·새 의존 없음. 이 단위의 새 시험은 `tests/u25-report-chips/{server,web}/` 아래, e2e는 `tests/e2e/u25-report-chips/` 아래. 소유 단위 경로를 고치는 코드의 시험은 그 소유 단위 폴더의 정해진 파일에 더한다(아래 명령에 정확한 파일로).

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u25-report-chips
npx vitest run --project web tests/u25-report-chips
npx vitest run --project perf tests/u25-report-chips/server/perf
npx vitest run tests/u22-value-kit/web/delta-format.test.ts tests/u22-value-kit/web/DeltaChip.test.tsx tests/u18-metric-cards-dashboard/web/metric-card.test.tsx
npx vitest run tests/u12-dashboard-hero/web/hero-format.test.ts tests/u12-dashboard-hero/web/hero-slot.test.tsx tests/u12-dashboard-hero/server/hero-scale.test.ts
npx vitest run tests/u13-cost-report-charts/web/trend-format.test.ts tests/u13-cost-report-charts/web/report-charts.test.tsx tests/u13-cost-report-charts/web/chart-messages.test.ts tests/u13-cost-report-charts/server/check-bundle-charts.test.ts tests/u10-visual-kit/server/vitest-config.test.ts
npx playwright test tests/e2e/u25-report-chips tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts tests/e2e/u13-cost-report-charts/charts.spec.ts tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts
```

첫 시험 작성 전에 위 명령들이 도는지 확인한다(기존 러너라 include 등록 확인만 — 새 폴더에 시험이 없으면 "no tests"로 끝나는지 확인). 묶음 시험(`check-bundle-charts`)은 `npm run build` 뒤에 의미가 있다.

## 예상 시험 (약 84 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| server/contracts.test.ts | 필수 필드 목록 세 개 불변, 선택 필드가 목록 밖, 계약 파일 순환 없음 | ~3 |
| server/hero-delta.test.ts | 상태 판정 전수(new·none·up·down), 비율 pp·비용 상대 %, 비교 0·분모 0·비용 기록 없음, 값 없음 생략, 비교 시점(보통 주·일광 절약 시간 전환 주·묶기), 마지막 주 입력 거르기 | ~12 |
| server/good-direction.test.ts | 히어로·추이 표 전수, 모르는 지표 생략, 부착이 다른 필드를 바꾸지 않음 | ~6 |
| server/hero-delta-route.test.ts | 라우트의 지표별 delta, 비교 창 값, 두 번째 비용 응답 불일치 재시도·409, 캐시 맞음 경로 재계산, 기존 필드 불변, 추이 좋은 방향 셋·생략 셋 | ~8 |
| server/perf/hero-delta-scale.perf.test.ts (perf) | 16주 세계: 캐시 없음 500ms·라우트 1초·캐시 200ms·비 12배(CI 2배만) | 4 |
| u22 delta-format·DeltaChip (소유 폴더) | pp 행 6 + 표기 ko·en 2 | ~8 |
| u18 metric-card (소유 폴더) | valueAside 없음 = 기존 DOM, 값 Box 안 위치, 다음 형제 = 보조 줄 | ~3 |
| web/hero-chips.test.ts (server) | 칩 Delta 검증, 지렛대 long/short·대체 조건·읽기 문장, 기간 줄 키, ko·en | ~10 |
| web/trend-view.test.ts (server) | 결정표 일곱 행·0 → 0·단서, 기간 라벨, 현재 값 형식 — U13 `deltaText`·`deltaPrefix` 시험 내용을 옮김 | ~14 |
| web/hero-slot.test.tsx (web) | 상태별 칩, %p·상대 %, 기간 줄, 지렛대·대체, 칩 묶음 실패 → 칩만 사라짐, C40 요청 0회, 옛 응답 | ~8 |
| web/report-cards.test.tsx (web) | 결정표 화면 표기, 보조 줄 자리, 단서 팝오버 키보드, 기간 라벨, 중립색 폴백, ko·en | ~8 |
| e2e: report-chips.spec.ts | 히어로 칩 네 상태·보고 결정표 axe 라이트·다크, 키보드, 배치 측정(900·1280·1600 × ko·en × 최장), 1600×1000 지난주 겹침 0, 옛 응답 | 1명세 (~8) |

## 커버리지 목표

- 신설 순수 4파일(`value-metrics/hero-delta.ts`·`value-metrics/good-direction.ts`·`hero-chips.ts`·`trend-view.ts`)을 PATH_TARGETS에 기존 형식(95%, 소유 `u25-report-chips`)으로 등재 — **실측 100%를 code-summary에 기록**.
- 소유 경로(`hero-format.ts` u12, `trend-format.ts` u13, `MetricCard.tsx` u18, `delta-format.ts` u22)는 소유 단위 실행만으로 95% 유지 — 그래서 그 경로에 더하는 코드의 시험은 소유 폴더에. `value-metrics/**`(소유 없음)는 전체 실행 95%.
- 프로젝트 전체 줄 80% 바닥은 Build and Test가 전체 스위트로 확인한다 — 단위 한정 실행에서 전체 임계값 때문에만 실패하는 것은 시험 실패가 아니다.

## 모킹·시험 데이터

- 전부 지어낸 값: 서버 시험은 기존 U12 고정 자료·생성기(`tests/u12-dashboard-hero/fixtures/`)를 쓰고, 16주 세계는 생성기의 기간 인자로 만든다. e2e의 칩 상태·결정표 행·최장 경우는 `page.route` 응답 치환(쓰기 없음).
- 일광 절약 시간 사례는 그런 시간대(예: `America/New_York`)를 시험 안에서 지정한다 — 서버 시간대 설정을 바꾸지 않는다.
- 기존 시험의 기대값 이동은 단언 수 유지 + 이유 기록(NFR7.252). U18 `dashboard.spec.ts`는 고치지 않는다.
- e2e는 `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`, 히어로 칩은 지연 묶음이라 나타난 뒤(`delta-chip` 수 확인) 측정.
