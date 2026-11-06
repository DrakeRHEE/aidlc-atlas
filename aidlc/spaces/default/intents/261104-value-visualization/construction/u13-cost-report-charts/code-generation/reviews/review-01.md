## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/contract-design/contract-summary.md > C20 `add_by_U13`, C21 data, C22 `previousPeriod`, C23 data | 만들어진 코드와 계약 문서가 몇 곳에서 다르다. (1) C20은 `CostLedger.daily(level, key, from, to)`가 `{ hasCostEver, points }`를 돌려준다고 적었으나, 코드는 객체 쿼리 `daily({ level, key, from, to })`이고 `DailyAnswer`(`daily`, `view`, `timeZone`, 개수)를 돌려준다(`src/server/u5-cost/index.ts` 225행 부근). (2) C21 data는 `hasCostEver`·`points`·`clipped`만 적었는데 `src/shared/contracts/charts.ts`의 `CostDaily`는 `level`·`key`·`from`·`to`도 실어 보낸다. (3) C22 `previousPeriod`는 object(널 불가)로 적혔으나 `ReportTrend.previousPeriod`는 REPORT_MIN_DATE 앞에서 `null`이다. (4) C23 data에 `max`가 없는데 `ActivityHeatmap`은 `max`를 필수로 싣는다. 모두 U13이 혼자 더하는 변경이라 소비자를 깨지 않지만, 문서와 코드가 어긋나 있어 다음 단위(U14)가 계약 문서만 보면 틀린 모양을 가정한다. | contract-summary.md의 C20(`daily` 객체 쿼리와 돌려주는 모양), C21(`level`·`key`·`from`·`to`), C22(`previousPeriod`는 널 가능), C23(`max`)을 코드 모양에 맞춰 고친다. 코드는 바꾸지 않는다. | New |
| R-02 | Minor | tests/u13-cost-report-charts/server/trend.test.ts, trend-cache.test.ts (시간대 사용 전반) | 서머타임·30분·45분 시간대 시험은 `activity.test.ts`(New_York, Kolkata, Kathmandu)에만 있다. 증감·주간 추이 쪽의 `trendWeeks`(주 끝 `to`/`endMs`, `dateInZone(end - 1)`)와 캐시 규칙 `current.to < today`는 서버 시간대 한 곳(Asia/Seoul)에서만 시험한다. 구현을 읽어서는 틀린 곳이 없으나(`weekStartsOf`가 `endInstant - 1`을 쓰고 `today`를 `dateInZone(now, timeZone)`으로 구함), 서머타임 주(23·25시간)와 "UTC 날짜 ≠ 서버 시간대 날짜"인 순간의 캐시 경계는 시험이 지켜 주지 않는다. | `trend.test.ts`에 서머타임이 낀 주(예: America/New_York 11월 첫 주)가 있는 기간과 Asia/Kolkata 한 건, `trend-cache.test.ts`에 UTC 날짜와 서버 시간대 날짜가 다른 `now`에서 어제/오늘 끝 기간의 `cached` 값을 확인하는 시험을 더한다. 기대값은 지금 구현으로 통과해야 한다. | New |
| R-03 | Minor | src/web/u8-reports-analytics/heatmap/ActivityHeatmap.tsx > 변수 `live` (aria-live 줄) | aria-live 한 줄은 불러오는 중, 실패, "사람 활동만 보는 중 — 합계 n건"만 알린다. 사람 활동 토글을 다시 끄면 `live`가 빈 문자열이라 스크린리더 사용자는 다시 그려졌다는 알림을 받지 못한다. 실패일 때는 같은 문구가 live 줄과 화면 `u8-heatmap-failed` 두 곳에 있어 두 번 읽힌다. 규칙 BR97.2의 나열(불러오는 중·불러오지 못함·사람 활동만)과는 맞다. | 토글을 끈 뒤 로드가 끝나면 "전체 활동 — 합계 n건" 같은 짧은 문구를 live 줄에 넣고(새 문구 ko·en은 지연 묶음 `chart-messages.ts`), 실패 문구는 live 줄과 화면 중 한 곳에만 둔다. 막지 않는 개선이다. | New |
| R-04 | Minor | src/web/u5-cost/charts/use-chart-request.ts, src/web/u8-reports-analytics/chart-request.ts, src/web/u5-cost/LazyCostCharts.tsx, src/web/u8-reports-analytics/ReportChartsSlot.tsx | 요청 훅 둘과 `ChartBoundary` 클래스 둘이 사실상 같은 코드로 두 번 있다. U5↔U8 화면 사이 가져오기 금지 린트 때문에 일부러 나눈 것으로 보이나, 나중에 한쪽만 고치면 오류 처리 방식(NFR6.42)이 갈라진다. | 단기에는 둘이 같아야 한다는 주석(이미 비슷한 문장 있음)을 각 파일 첫머리에 서로의 경로와 함께 적는다. U14에서 앱 틀 쪽(`src/web/app-shell/`)으로 올릴지 정한다. | New |
| R-05 | Minor | scripts/check-bundle.mjs > `checkChartChunks` (dynamic 확인) | "진입이 닿는 조각 가운데 하나가 그 조각으로 닿는 dynamicImports를 가졌다"만 확인하므로, 지연 껍데기가 아닌 다른 진입 조각이 차트 조각을 동적으로 부르게 바뀌어도 통과한다. 정적으로 닿는 경우(가장 위험한 경우)는 막는다. | 필요하면 `LazyCostCharts`/`ReportChartsSlot` 조각이 소유자임을 확인하는 이름 검사를 더한다. 지금 위험은 낮아 막지 않는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u13-cost-report-charts` | PASS: 20 파일, 111개 통과(규모 시험 중앙값: trend 지난 기간 캐시 없음 558 ms/한도 1,500, 캐시 있음 0.3 ms/100, 오늘 포함 493 ms/1,500, activity 3.3 ms/500, 캐시 0.2 ms/50, daily 366일 21 ms/200) | 코드 요약의 숫자와 같다. 성능 한도 안이다. |
| `npm run typecheck` | PASS (server, web, root 세 tsc 모두 오류 없음) | 계획과 다른 타입 설계(`ChartDecisionsDoor`, `ChartCostDoor & HeroCostDoor`)가 `main.ts` 무수정으로 통과한다. |
| `npx eslint`(U5·U8 서버·화면, shared/contracts, tests/u13) | PASS (출력 없음) | 새 경계 규칙(U5 화면 금지, trend·activity 시계 금지)이 충돌 없이 적용된다. |
| `npm run verify`·e2e·`check:bundle` | 직접 돌리지 않음(앞선 두 시험 실행으로 시간 예산을 썼고, 코드 요약이 213초·종료 코드 0과 e2e 85개를 기록함) | 요약 기재만 믿는다. 이 항목은 확인하지 못했다는 사실만 적는다. 판정 근거로 쓰지 않았다. |

### Summary

핵심 정확성은 소스로 확인했다. BR96.1 센트 비교와 `previousHasData`(첫 감사 시각 < 직전 기간 끝), BR96.2 8주(`weekStartsOf(min(기간 끝, now))`, `partial` 두 뜻, 마지막 주 `to` 자르기), BR97.1 활동 수 세기(`wallClockCell`, 서머타임·30·45분 시간대는 activity 시험이 지킴), 한 스냅샷 읽기(`await` 이후 비교, 5회 재시도 뒤 409), 캐시 규칙(`period.to < today`, 최근 8개, 새 스냅샷이면 비움, 지금 스냅샷일 때만 저장)이 설계와 맞다. 보안(`no-store`, 스키마 검증, `dangerouslySetInnerHTML` 없음, 새 의존성 없음), 번들 분리(지연 조각 정적 도달 금지, 한도), 지난 API 값(`weekly.ts`는 공용 도우미로 바뀌었으나 동작 동일)은 그대로다. 코드 요약의 계획과 다른 점은 모두 근거가 있고 합리적이다: 계약 필드 우선, `ChartDecisionsDoor`, 객체 쿼리 `daily`(문서 미반영은 위 첫 Minor), 문구를 지연 묶음으로 옮김, 별도 `checkChartChunks`, 히트맵 칸 이름과 글자 대비, `u8-empty`를 h2 태그로 바꾼 일(모양 그대로, 문구·testid 그대로). 기존 시험 변경은 `vitest-config.test.ts`가 값만 바뀌었고(`toHaveLength(14)`→17, 단언 수 3→3), U11 axe는 테마별 둘로 나눠 단언 수가 줄지 않으며, U5·U8 helpers는 새 경로 응답만 더했다. 지휘자의 U2·U9 시험 준비·정리 변경(afterAll 60초, 준비 읽기 120초, 인텐트 수 확인)은 단언과 성능 한도를 건드리지 않고 오히려 인텐트 수 확인으로 빈 스냅샷을 일찍 잡아 주므로 검사를 약하게 하지 않는다. Critical·Major가 없어 READY이며, 위 Minor는 모두 문서 정리나 시험 보강이다.
