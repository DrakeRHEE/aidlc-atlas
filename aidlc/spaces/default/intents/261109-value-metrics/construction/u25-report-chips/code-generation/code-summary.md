# 코드 요약 — u25-report-chips

> 입력: 이 단위의 `code-generation-plan.md`(17단계, Testing Contract test-after), `unit-test-instructions.md`, `functional-design/`(BR231.1~BR235.4), `nfr-requirements/`, `nfr-design/`, `inception/contract-design/contract-summary.md`(C19 확장·C40 `Delta.unit`·C43·C47).
> 방식: test-after — 층(계약 → 서버 순수 → API → visual-kit → 화면 순수 → 화면 부품 → 묶음 → e2e)마다 구현한 뒤 같은 단위 안에서 그 층의 시험을 쓰고 돌렸다.

## 1. 단계별로 만든 것

| Step | 내용 |
|---|---|
| 1 | `vitest.config.ts` — server include `tests/u25-report-chips/{server,web}/**/*.test.ts`, server exclude·perf include `tests/u25-report-chips/server/perf/**`, web include `tests/u25-report-chips/web/**/*.test.tsx`; PATH_TARGETS 43 → 47곳(신설 순수 4파일, 95%, 소유 `u25-report-chips`). 설정 시험 기대값 43 → 47, U25 범위 실행 시험 1개 추가 |
| 2 | 계약 선택 필드 3개: `value-insights.ts` `Delta.unit?: 'pct' \| 'pp'`(+ `DeltaUnit` 타입), `value-metrics.ts` `HeroMetric.delta?: Delta`(`import type`만), `charts.ts` `PeriodDelta.goodDirection?: 'up' \| 'down'`(글자 그대로). 필수 필드 목록 3개 불변 |
| 3 | `tests/u25-report-chips/server/contracts.test.ts`(3) — 필수 목록 불변, 선택 필드가 목록 밖, 계약 파일 import 모양(순환 없음) |
| 4 | `value-metrics/hero-delta.ts`(신설 순수) — `comparisonInstant`(서버 시간대 벽시계로 56일 전 같은 시각, 전환 틈은 가장 가까운 앞 시각·두 번 있는 시각은 앞의 것, 현재 창 첫 주 시작 − 1ms로 묶기), `beforeInstant`(비교 마지막 주 입력 거르기), `heroMetricDelta`·`withHeroDeltas`(비율 pp·비용 상대 %, new/none/up/down, 값 없으면 생략). `value-metrics/good-direction.ts`(신설 순수) — 히어로·추이 표와 `withGoodDirections`. ESLint의 기존 "시계 금지" 목록에 두 파일을 더함(새 규칙 아님). `metrics.ts`·`weeks.ts`·`trend.ts`·`activity.ts`는 고치지 않음 |
| 5 | `hero-delta.test.ts`(11)·`good-direction.test.ts`(6) |
| 6 | `value-metrics/index.ts` — `hero()`가 비교 창(`comparisonWindow`)을 같은 `heroWeeks`·`computeWeeks`·`toHeroMetrics`로 계산, 두 번째 `cost.weekly()`(비교 창)를 `Promise.all`로 함께 받고 스냅샷 일치 검사에 넣음(어긋나면 기존 재시도·다섯 번 뒤 409), `HeroCacheEntry`에 `prevPastWeeks`·`prevPastCents`·`prevLastWeek`, 캐시 맞음 경로는 비교 마지막 주를 매 요청 다시 계산. 캐시 키 불변. `trend()`는 `buildTrend` 결과에 `withGoodDirections`를 씌운 뒤 캐시 |
| 7 | `hero-delta-route.test.ts`(8), 시험 보조 `hero-world.ts`에 기간 인자(기본 8주 — 기존 호출·난수 순서 불변), 시간 시험 `server/perf/hero-delta-scale.perf.test.ts`(4). 기존 `hero-scale.test.ts` 세 시험 그대로 녹색 |
| 8 | visual-kit — `MetricCard` 선택 prop `valueAside`(값 Box 안 `.atlas-number` 바로 뒤 `span.atlas-metric__aside`), `HeroMetricCard` `valueAside` 전달(값이 있는 상태에서만) + `secondary`를 ReactNode로 넓힘, `delta-format` pp 분기(`pctTemplateKey`), `DeltaChip`이 틀 키로 그림, 문구 `u10.visual.delta.ppValue`, CSS(줄바꿈 없음·앞 간격 6px·칩 안 `.atlas-number`는 카드 숫자 크기를 받지 않음) |
| 9 | 소유 폴더에 추가: `u22 delta-format.test.ts`(pp 6), `u22 DeltaChip.test.tsx`(ko·en 2), `u18 metric-card.test.tsx`(valueAside 3) |
| 10 | `hero-chips.ts`(신설 순수 — `heroChipDelta`·`leverageTexts`·`heroPeriodKey`), `trend-view.ts`(신설 순수 — `periodDeltaToDelta` 결정표·`trendPeriodLabel`·`currentValueText`·`showsUnpricedNote`), `hero-format.ts` 비용 큰 숫자 `wholeUsdText`(moneyWhole), `trend-format.ts`에서 `deltaText`·`deltaPrefix`·`amountText` 제거, 문구 추가·옛 키 6개 제거 |
| 11 | `web/hero-chips.test.ts`(10)·`web/trend-view.test.ts`(14) + 소유 폴더 기대값 이동(아래 5절) |
| 12 | `HeroSlot` — 칩 자리 `lazy(() => import('./HeroDeltaChip.tsx'))`(마운트마다 하나) + `Suspense fallback={null}` + `ChipBoundary`(실패 시 칩만 지우고 `console.warn('u25-hero-chip-failed', 오류 이름)`), 사람 차례 보조 줄 두 토막(보이는 축약형 `aria-hidden` + `atlas-visually-hidden` 문장), 기간 줄 키. `HeroDeltaChip.tsx`·`ChangeWords.tsx` 신설, `TrendLine` 값 = 현재 값·보조 줄 = 칩/낱말(`u8-trend-change`), `ReportCharts` 기간 라벨 한 번 계산 |
| 13 | `web/hero-slot.test.tsx`(8)·`web/hero-chip-failure.test.tsx`(1, 칩 묶음 import 실패 흉내 — 파일 단위 mock이라 따로 둠)·`web/report-cards.test.tsx`(7) |
| 14 | `vite.config.ts` — `REPORT_CHART_FILES` +2(`trend-view.ts`·`ChangeWords.tsx`), 새 그룹 `delta-chip`(`DeltaChip.tsx`·`delta-format.ts`·`HeroDeltaChip.tsx`); `check-bundle.mjs`/`.d.mts`에 `DELTA_CHIP_CHUNK`·`DELTA_CHIP_LIMIT_BYTES = 4,096`을 `CHART_CHUNKS`에(진입에서 정적으로 닿지 않음·import()로만 적재·경로 한도). 시험 `server/check-bundle-chip.test.ts`(4), U13 묶음 시험 고정 자료에 칩 묶음 추가 |
| 15 | `tests/e2e/u25-report-chips/report-chips.spec.ts`(5) — 히어로 칩 네 상태 + axe 라이트·다크, 보고 결정표 + 팝오버 열린 상태 axe 라이트·다크 + 키보드, 배치 측정 900·1280·1600 × ko·en × 최장, 1600×1000 실제 "지난주" 겹침 0, 옛 응답. `watchProblems`·`test.use({ channel: 'chromium' })`, 칩은 `delta-chip` 수를 확인한 뒤 측정. 기존 e2e 2곳 기대값 이동 |
| 16 | 단위 범위 명령·소유 단위 커버리지·lint·typecheck·`npm run verify` 완주(아래 3절) |
| 17 | 이 문서, `source-manifest.json`, `traceability.json` |

추가로 만든 시험 하나: `tests/u25-report-chips/server/static-check.test.ts`(3) — 보안 설계 8절 "기존 색 참조 검사가 덮지 않으면 단위 시험 한 개"에 따라, 이 단위가 바꾼 화면 파일에 색 값·색 변수가 없고 visual-kit.css의 U25 규칙이 색을 정하지 않으며 `dangerouslySetInnerHTML`이 없음을 확인한다(기존 시험은 이 파일들을 덮지 않았다).

## 2. 결정과 편차

1. **visual-kit `index.ts`에서 `DeltaChip`·`deltaDisplay` 값 재내보내기를 뺐다(타입은 그대로 재내보냄).** 계획대로 `delta-chip` 그룹만 두고 처음 빌드했더니 진입 묶음이 708,821B(몫 708,650B 초과 171B)이고 `delta-chip` 경로는 173B — DeltaChip·delta-format이 진입에 남았다. 원인: 진입이 정적으로 가져오는 `index.ts`가 두 값을 재내보내므로 번들러가 두 모듈을 첫 화면(`$initial`) 모듈로 보고, 지연 묶음이 쓰기 시작하자 트리 셰이킹으로 지우지 않고 진입에 둔 채 지연 묶음에 내보냈다(그룹 우선순위를 0으로 올려도 해시 동일 — 효과 없음, 우선순위는 −2로 되돌림). 두 값을 쓰는 곳은 U22 시험(직접 파일 import)과 이 단위의 `TrendLine`·`HeroDeltaChip`뿐이라, 재내보내기를 타입만 남기고 두 곳은 `DeltaChip.tsx`를 직접 가져오게 했다. 결과 진입 708,266B(몫 안), `delta-chip` 913B. 성능 설계 4절의 "지연 분리"를 실제로 성립시키는 데 필요한 변경이며 한도는 하나도 바꾸지 않았다. `check-bundle-chip.test.ts`가 이 상태(재내보내기 없음)를 지킨다.
2. **비교 마지막 주 입력의 거르기 기준을 "비교 시점"이 아니라 "비교 마지막 주의 끝(현재 창 첫 주 시작)"으로 했다.** 성능 설계 1절은 캐시 항목의 `prevLastWeek`를 "시작 < 비교 시점 실행, 발생 < 비교 시점 이벤트"로 거른다고 적었다. 그런데 같은 캐시 키 동안 비교 시점은 `now`와 함께 움직이므로, 만든 순간의 비교 시점으로 거르면 그 뒤 비교 시점 사이에 시작한 실행·이벤트가 캐시 맞음 경로에서 빠져 캐시 없는 계산과 값이 달라진다. 비교 마지막 주의 끝은 같은 키 동안 고정이고, 그 주 안에서 비교 시점 이후의 기록은 `computeWeeks`가 0으로 자르므로 결과는 전체 계산과 같다(`hero-delta-route.test.ts`의 "캐시 맞음 재계산" 시험이 비교 시점 사이에 끼운 실행·결정으로 캐시 맞음 답 = 새 계산 답을 확인). 일의 양은 설계 의도대로 비교 마지막 주에 걸친 기록만이다. `beforeInstant`는 거르기 함수 그대로(기준 시각만 인자).
3. **히어로 칩 자리 CSS를 `vertical-align: top` + `line-height: 36px`로 했다.** 처음 `middle`로 두었을 때 히어로 카드가 137px(상한 144 안, 기준점 132)였다. 숫자 줄과 같은 36px 줄을 위에서부터 차지하게 바꾸자 132px(변화 0)이 되었고 칩 세로 중심은 숫자 상자 안이다.
4. **보고 카드의 현재 값 비용 표기는 요약 카드와 같은 `costText`("$2976.16 (추정)")** — BR233.1 "같은 화면 요약 카드와 같은 형식". 실패·대기 중이면 값과 보조 줄 모두 "—".
5. **`ChangeWords`의 단서 아이콘 이름은 `u8.trend.noteLabel`("비용 단서 보기")**, 칩 쪽 단서 아이콘은 DeltaChip 고유의 "단서 보기" 그대로(U22 부품 불변).
6. **지렛대 배수의 소수점**은 U24 `multiplierText`와 같은 규칙(한 자리 반올림, `.0`은 뺌 — "×4", "×3.5")으로 기존 `decimalText`를 썼다.
7. **히어로 칩 묶음 적재 실패 시 로그**는 `console.warn`(오류 이름만). 칩은 보조 정보라 오류 상태·재시도 버튼은 없고 다음 마운트(다음 방문)에 다시 적재한다.
8. **`chart-messages.test.ts`는 고치지 않았다.** 계획은 "키 목록" 기대값 이동을 적었지만 그 시험에는 키 목록 단언이 없다(ko·en 쌍·빈 값·중복만 검사 — 새 키 3쌍도 그대로 통과). 지운 옛 키 6개의 남은 참조 0건은 `trend-view.test.ts`가 `src/` 전체를 훑어 확인한다.
9. **화면 시험 수**: 계획 어림(약 84)보다 많다 — server 56·web 16·perf 4 = 76(신설) + 소유 폴더 추가 11 + U25 설정 시험 1.

## 3. 실측

| 항목 | 값 | 한도·몫 |
|---|---|---|
| 진입 묶음(gzip, verify의 check:bundle) | **708,281B**(직전 707,450B → +831B) — 단독 빌드 708,266B | 몫 708,650B(+1,200B), 한도 709,610B |
| `report-charts` 경로 | **8,658B**(4파일 — 공유 `delta-chip` 포함) | 10,905B |
| `delta-chip` 경로 | **913B** | 4,096B |
| 히어로 16주 세계(perf) | 캐시 없음 계산 중앙값 **215ms**, 라우트 **259.6ms**, 캐시 라우트 **23.8ms**, 2,000/200 비 **10.38**(24.4 / 253.0ms) | 500ms, 1s, 200ms, 12배(CI는 2배만) |
| 기존 8주 세계(`hero-scale.test.ts`) | 계산 **223ms**(직전 108ms), 라우트 **268.1ms**(131.5), 캐시 라우트 **35.7ms**(10.1), 비 **10.43**(10.46) | 같은 한도 |
| 신설 순수 4파일 줄 커버리지(U25 범위 실행) | `hero-delta.ts` 100%(60/60), `good-direction.ts` 100%(8/8), `hero-chips.ts` 100%(19/19), `trend-view.ts` 100%(28/28) — 분기도 모두 100% | 95% |
| 전체 줄 커버리지(verify) | **96.98%** | 80% |
| 히어로 카드(`.atlas-metric`) 높이 | 900·1280·1600 × ko·en 최장 경우 모두 **132px**, 네 장 같음 | 144px |
| 보고 추이 카드 높이 | 칩 줄 **142px**, 낱말 줄 136px | 96~144px |

기존 8주 세계의 계산 시간이 약 2배가 된 것은 성능 설계 1절의 예상(모든 실행 훑기를 한 번 더 — 약 220ms)과 같다. 소유 단위 범위 실행(u12·u13·u18·u22, `--coverage`)은 경로별 기준 오류 없이 통과했다(전체 80% 바닥 메시지만 — 단위 범위 실행에서 시험 실패가 아님).

## 4. 시험 실행 결과

| 명령 | 결과 |
|---|---|
| `npx vitest run --project server tests/u25-report-chips` | 8파일 56 통과 |
| `npx vitest run --project web tests/u25-report-chips` | 3파일 16 통과 |
| `npx vitest run --project perf tests/u25-report-chips/server/perf` | 1파일 4 통과 |
| u22 delta-format·DeltaChip + u18 metric-card | 3파일 40 통과 |
| u12 hero-format·hero-slot·hero-scale | 3파일 19 통과 |
| u13 trend-format·report-charts·chart-messages·check-bundle-charts + u10 vitest-config | 5파일 34 통과 |
| `npx playwright test` u25 + u12 dashboard-hero + u13 charts + u18 dashboard | 22 통과(U18 `dashboard.spec.ts`는 고치지 않고 통과) |
| `npm run lint` / `npm run typecheck` | 통과 / 통과 |
| `npm run verify` | **종료 코드 0** — 단위·통합 349파일 2,153 통과, e2e 156 통과, check:bundle 통과 |

## 5. 기존 시험 기대값 이동 (단언 수 유지 — NFR7.252)

| 파일 | 바뀐 것과 이유 | `expect(` 수 전 → 후 |
|---|---|---|
| `tests/u12-dashboard-hero/server/routes.test.ts` | 값이 있는 지표의 키 목록 끝에 선택 필드 `delta`가 붙음(C19 확장, 필수 목록 불변) — `extra`에 조건부 `'delta'` | 같음(단언 줄 수 변화 없음) |
| `tests/u12-dashboard-hero/server/cache.test.ts` | 요청마다 비교 창 비용을 한 번 더 물음(BR231.6): `[8, 1]` → `[8, 8, 1, 1]` | 1 → 1 |
| `tests/u12-dashboard-hero/server/retry.test.ts` | 시도마다 비용 응답 두 개: 두 번 시도의 `calls.cost` 2 → 4 | 1 → 1 |
| `tests/u12-dashboard-hero/web/hero-format.test.ts` | 비용 큰 숫자 센트 생략(BR234.5): "$141.74" → "$141", "$0.00" → "$0"; 묶음·0쪽 자르기·옛 형식 대체 단언 3개 추가(소유 경로 커버리지) | 39 → 42 |
| `tests/u13-cost-report-charts/server/routes.test.ts` | 첫 델타(completedIntents)에 선택 필드 `goodDirection`(C47) | 같음 |
| `tests/u13-cost-report-charts/web/trend-format.test.ts` | `deltaText`·`deltaPrefix`·`amountText` 제거로 그 시험 17개 단언을 `tests/u25-report-chips/web/trend-view.test.ts`로 옮김(상승·하락·신규·변화 없음·0 → 0·직전 자료 없음·한쪽 없음 "—"·부호 붙은 반올림 %·단서·전주/직전 n일 — 결정표 행마다, 새 파일 단언 49). 차이 금액("2개", "$2.34")은 그리지 않으므로(BR233.5) 같은 수의 현재 값·백분율·상태 단언으로. 남은 함수(`daysOf`·`isWholeWeek`·`numberOf`) 단언 10개를 U13 폴더에 추가(소유 경로 95% 유지) | 25 → 18(+ 이동처 49) |
| `tests/u13-cost-report-charts/web/report-charts.test.tsx` | 값 줄 = 현재 값 "12", 변화는 보조 줄 칩("▲+20%증가(직전 31일)", "—신규(직전 31일)", "—변화 없음(직전 31일)") | 48 → 49 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | `CHART_CHUNKS`에 `delta-chip`이 더해져 고정 자료에 칩 묶음 추가, 경로 줄 단언 1개 추가, "import()로 닿지 않음" 시나리오의 목록에 칩 포함 | 15 → 16 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | PATH_TARGETS 43 → 47, U25 범위 실행 시험 추가 | 69 → 78 |
| `tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx` | `TrendLine`의 `prefix` prop이 `periodLabel`로 바뀌고 값 줄이 현재 값 "12"로; 칩 표기 단언 1개 추가(시험 이름도 새 배치로) | 23 → 24 |
| `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts` | 샘플 응답에 delta가 있어 기간 줄이 "최근 8주 · 변화는 직전 8주 대비 · 샘플 데이터" | 1 → 1 |
| `tests/e2e/u13-cost-report-charts/charts.spec.ts` | 기간 낱말이 변화 줄에서 칩 안으로: `u8-trend-text` "직전 31일 대비" → `u8-trend-change` "(직전 31일)" | 1 → 1 |
| `tests/u12-dashboard-hero/fixtures/hero-world.ts`(시험 보조) | 기간 인자 `weeks`(기본 8 — 기존 호출·난수 순서 불변) | — |

U22·U18 시험의 기존 단언은 그대로이고 새 행만 더했다(delta-format 35 → 54, DeltaChip 40 → 46, metric-card 28 → 40). `tests/u12-dashboard-hero/web/hero-slot.test.tsx`는 고칠 필요가 없었다(옛 응답 고정 자료에 delta가 없어 기간 줄·보조 줄 단언이 그대로 성립 — 새 표기는 U25 화면 시험이 확인). 시험을 지우거나 약하게 한 곳은 없다.

## 6. 멈춤 조건

- 진입 몫: 첫 빌드에서 넘었으나(708,821B) 계획된 지연 분리가 실제로 성립하지 않은 탓이었고, 2절 1의 재내보내기 정리로 분리를 성립시킨 뒤 708,266B(verify 708,281B)로 몫 안 — 한도·몫은 바꾸지 않았고 성능 설계 4절의 선택지(문구 축약·U29/U28 재배분)는 쓰지 않았다.
- 시간 시험: 16주 세계 네 한도 모두 안 — 측정 안정화 추가 없음. 이 기기에서 시간 때문에만 실패한 기존 시험은 없었다.

## 7. 검토 반영 (코드 검토 READY — Minor 3)

- **칩 가져오기 경로 규칙**: 계약 요약 C43에 `import-path` 한 줄을 더했다 — `DeltaChip`·`deltaDisplay` 값은 visual-kit `index.ts`로 내보내지 않고 소비 화면은 `DeltaChip.tsx`/`delta-format.ts`를 직접 가져온다(U28도 이 규칙).
- **거르기 기준 문장**: `nfr-design/performance-design.md` 1절의 `prevLastWeek` 거르기 기준을 코드와 같게 "비교 마지막 주의 끝(현재 창 첫 주 시작) 이전"으로 고치고 이유를 적었다(2절 2).
- **기존 히어로 시간 시험의 여유**: 기존 8주 세계에서 캐시 없는 계산 108 → 223ms(한도 500ms), 캐시 라우트 10.1 → 35.7ms(한도 200ms)로 늘었다 — 한도 안이지만 여유가 줄었다. 이 시험이 GitHub Actions에서 흔들리면 팀 규칙대로 한도는 그대로 두고 측정을 안정시킨다(예: `hero-scale.test.ts`를 perf 프로젝트로 옮겨 한 파일씩 돌리기). 이 방침은 Build and Test 요약에도 적는다.

## Assumptions & Open Questions

- [assumption] 2절 2(거르기 기준 = 비교 마지막 주의 끝)는 설계 문장보다 넓게 거르지만 결과는 같고 시험으로 확인했다 — 설계 문서 정정이 필요하면 Build and Test 요약에 함께 적는다.
- [assumption] visual-kit `index.ts`의 `DeltaChip`·`deltaDisplay` 값 재내보내기 제거(2절 1)는 U22 공개 모양의 축소다. 지금 그 경로로 가져오는 코드는 없고, 다음 단위(U28 등)가 칩을 쓸 때도 `DeltaChip.tsx`를 직접 가져와야 지연 묶음이 유지된다.
