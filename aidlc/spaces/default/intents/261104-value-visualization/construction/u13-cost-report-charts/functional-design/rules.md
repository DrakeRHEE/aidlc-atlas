# 업무 규칙 — U13 비용·보고 차트

> 입력: `inception/user-stories/stories.md`(US6.1~US6.4, AC6.1.1~AC6.4.3), `inception/requirements-analysis/requirements.md`(FR6.1~FR6.5, NFR1, NFR3, NFR8, NFR10), `inception/refined-mockups/{mockups.md 4·5절, design-system-mapping.md 1·2·5절, interaction-spec.md ActivityHeatmap}`, `inception/contract-design/contract-summary.md`(C20~C23, C25, C28), 지금 코드 `src/server/u5-cost/{index.ts, ledger/weekly.ts, ledger/summary.ts, ledger/period.ts}`, `src/web/u5-cost/{paths.ts(기본 period=all), CostPage.tsx, ShareBars.tsx}`, `src/shared/contracts/cost.ts`(hasUnpriced, modelRoundingDiffUsd·agentRoundingDiffUsd), `src/server/u8-reports-analytics/{index.ts(summary, intentsOf, auditTimesOf — 비공개), calc/{summary.ts(tallyOf), period.ts(REPORT_MIN_DATE)}, value-metrics/}`, `src/shared/time-rules/calendar.ts`, `src/web/u8-reports-analytics/SummaryTab.tsx`, `src/web/app-shell/visual/`(Sparkline, colors), 첫 리뷰(`reviews/review-01.md`, NOT-READY: Critical 1·Major 4·Minor 4 — 모두 반영).

```yaml
rules:
  - id: BR95.1
    statement: 날짜별 비용 점
    category: calculation
    applies_to: CostLedger.daily, GET /cost/daily
    trigger: 비용 화면 기간·범위 고르기
    logic: >
      범위(level, key)와 검사는 지난 /cost/summary와 같다(모르는 key 404). 기간은 from·to를 따로 받을 수 있다(지난 Period의 열린 끝 그대로):
      from이 없으면 그 범위에서 가장 이른 단계 끝난 날(서버 시간대 localDate), to가 없으면 오늘(서버 시간대). 범위에 단계 비용이 하나도 없으면 points 빈 목록.
      정한 날짜 범위가 366일을 넘으면 to에서 거꾸로 366일만 싣고 `clipped: true`(400이 아님 — 기본 화면 period=all에서도 선이 그려짐). from·to를 둘 다 주었는데 366일을 넘을 때만 400.
      점은 날짜 범위의 모든 날짜(조밀, 비용 없는 날 "0.00"). 날짜 = 단계가 끝난 날, 포함 규칙은 summary와 같다(U12 weekly와 같은 계산을 날짜 단위로, 금액 모르는 단계는 0으로 더하지 않고 unknownCount).
      clipped가 false면 점 합 = 같은 범위·기간 summary 합계, true면 화면이 "최근 366일만 보입니다"를 적는다. hasCostEver = 그 범위에 비용 기록이 한 번이라도 있는지
    violation: 경로·계산 시험 실패(AC6.2.1 점 합 = 합계, 조밀, period=all·from만·to만, 366일 넘으면 clipped·둘 다 주면 400, 모르는 key 404)
    source: FR6.2, AC6.2.1, C21
  - id: BR95.2
    statement: 비중 도넛
    category: policy
    applies_to: CostShareDonut(U5 비용 화면, 지연 불러오기)
    trigger: 비용 화면 응답
    logic: >
      지난 /cost/summary의 byModel·byAgent 줄에서 금액을 아는 줄만 조각으로(지난 순서 = 금액 큰 순). 1~9번째 조각은 U10 모델·에이전트 색 1~9, 10번째부터 "기타" 하나(neutral) — 기타의 금액은 센트 합, 비중은 그 센트 합 ÷ 아는 금액 합(반올림한 비중의 합이 아님).
      가운데 innerMetricValue = 기간 합계("$141.74"), innerMetricDescription = "합계(추정)". 조각 합과 가운데 합계의 차이(금액 모르는 줄, 일부만 아는 단계, 지난 summary의 반올림 차이 modelRoundingDiffUsd·agentRoundingDiffUsd)는 도넛 아래 한 줄:
      "금액을 모르는 항목 n개와 반올림 차이 $x는 표에만 있습니다"(해당할 때만). 글자 대안: PieChart ariaLabel("모델별 비용 비중, 합계 $141.74"), ariaDescription, i18nStrings(조각·범례·툴팁 ko·en), 그리고 지난 비중 표(`u5-share-model`, 에이전트 표)가 같은 값의 표로 아래에 그대로 있다(시연 장면 5)
    violation: 화면 시험 실패(AC6.1.1 도넛 둘·가운데 합계·표 그대로, 9색·기타 센트 계산, 차이 줄, ariaLabel)
    source: FR6.1, AC6.1.1
  - id: BR95.3
    statement: 날짜별 비용 선
    category: policy
    applies_to: DailyCostLine(U5 비용 화면, 지연 불러오기)
    trigger: 비용 화면 기간·범위 고르기
    logic: >
      /cost/daily 한 번. LineChart 하나(x = 날짜, y = 달러 수, 선 색 series.value, ariaLabel "날짜별 비용", i18nStrings ko·en). 툴팁 "10월 3일 $12.34", 그날 금액 모름이 있으면 "(금액 모름 n)".
      차트 아래 [표로 보기](날짜·금액·금액 모름 수 표). clipped면 "최근 366일만 보입니다". 기간·범위를 바꾸면 다시 부른다
    violation: 화면 시험 실패(AC6.2.1 선 점 수·값, 표로 보기, clipped 글자, ariaLabel)
    source: FR6.2, AC6.2.1
  - id: BR95.4
    statement: 비용 차트의 상태 셋 — 기록 없음, 금액 모름뿐, 진짜 0
    category: policy
    applies_to: CostShareDonut, DailyCostLine
    trigger: 응답
    logic: >
      (1) 범위에 비용 기록이 한 번도 없으면(hasCostEver false 또는 summary 정보 없음 상태) 도넛·선 대신 지난 U5 이유 문구 그대로("Claude Code 작업이 없어 비용 정보가 없습니다" 등).
      (2) 기간에 단계 비용은 있는데 모두 금액을 모르면(합계 0이고 hasUnpriced, 또는 daily 점 usd가 모두 0이고 unknownCount 합 > 0) "이 기간의 비용 {n}건은 금액을 알 수 없습니다"(도넛 대신, 선은 0 선 + 그 글자).
      (3) 그 밖에 기간 합계가 0이면 "이 기간에는 비용이 없습니다". 요청 실패는 그 차트 자리만 "불러오지 못함" + [다시 시도]
    violation: 화면 시험 실패(AC6.1.2 기록 없음·진짜 0 문구, 금액 모름뿐 문구, 실패 자리만)
    source: FR6.5, AC6.1.2
  - id: BR96.1
    statement: 직전 기간 증감과 그 자료 경로
    category: calculation
    applies_to: ValueMetrics.trend, GET /reports/trend
    trigger: 보고 요약 기간
    logic: >
      기간 규칙·기본 기간·검사는 /reports/summary와 같다(모르는 쿼리 400). 직전 기간 = 기간 바로 앞의 같은 날 수.
      자료 경로: U8 안 새 모듈 `calc/inputs.ts`로 지난 `intentsOf`·`auditTimesOf`(지금 ReportsAnalytics 비공개)를 옮겨 내보내고, ReportsAnalytics와 ValueMetrics가 함께 쓴다(같은 CalcIntent — status, runs, events, 오름차순 auditTimes, 조직).
      한 스냅샷 읽기: id → U4 view → U5 summary(지금 기간, 직전 기간, 8주 각각 — org 수준) → U3 listProjects → 모든 snapshotId 같은지 비교, 다르면 다시(5번 넘으면 409), 비교 뒤 await 없이 지난 calc `summarizePeriod`로 기간마다 계산.
      그래서 deltas[].current는 같은 기간 /reports/summary totals와 같다. change·isNew는 정수(개수·센트·시간은 그대로의 수)로 비교한다 — 비용은 센트로: change = (현재 센트 − 직전 센트) ÷ 직전 센트, isNew = 직전 0이고 현재 > 0.
      직전 기간 끝이 그 범위의 첫 감사 기록보다 앞이면(자료가 시작되기 전) `previousHasData: false`이고 isNew false·change null(화면 "직전 자료 없음"). 직전 기간이 REPORT_MIN_DATE 앞으로 나가면 400이 아니라 previous null·previousHasData false.
      비용 값이 금액 모름을 품으면(summary hasUnpriced) `costHasUnpriced: true`(C22 더하는 필드). 캐시: (snapshotId, from, to, 오늘) 키, 최근 8개(지난 analytics 캐시와 같은 방식), 목표 인텐트 2,000개에서 캐시 없음 1.5초·있음 100ms(NFR 단계에서 확정)
    violation: 계산·경로 시험 실패(AC6.3.3 12·10 → 0.2, 같음·둘 다 0 → 변화 없음, AC6.3.2 직전 0 → 새로 생김, current = summarizePeriod totals, 직전 자료 없음, REPORT_MIN_DATE 앞 → null, 센트 비교, 재시도·409)
    source: FR6.3, AC6.3.2, AC6.3.3, C22, C28
  - id: BR96.2
    statement: 8주 주간 추이
    category: calculation
    applies_to: ValueMetrics.trend weekly
    trigger: 보고 요약 기간
    logic: >
      주 = weekStartsOf(min(period.to 다음 날 0시, now), 서버 시간대, 8)(U12와 같은 주 규칙). 주마다 여섯 값을 BR96.1과 같은 경로·calc로 그 주 구간(마지막 주는 위 끝까지)에서 구한다. 비용은 그 주 summary(BR96.1의 U5 호출 안).
      `partial`은 weekStartsOf 값 그대로 — 뜻은 "그 주가 기간 끝이나 지금에서 잘림"(아직 안 끝난 주와 기간 끝에서 잘린 주 둘 다). 화면 글자는 이번 주면 "이번 주, 진행 중", 지난 주가 잘린 것이면 "기간 끝에서 잘린 주".
      ValueMetrics scope()는 U12 C28 그대로 쓰고 auditTimes(인텐트별 Map, calc/inputs의 값)를 더한다(C28 더하는 변경)
    violation: 계산 시험 실패(주 여덟, partial 두 경우, 주 값 = 그 주를 기간으로 한 summary totals)
    source: FR6.3, AC6.3.1, C22, C28
  - id: BR96.3
    statement: 증감 글자와 주간 추이 그림
    category: policy
    applies_to: 보고 요약(U8 SummaryTab 안 TrendLine — 지연 묶음)
    trigger: /reports/trend 응답
    logic: >
      숫자마다 한 줄: 늘면 "▲", 줄면 "▼" + 단위 그대로의 차이(개수 "개"·"건", 시간 소수 첫째 "시간", 비용 "$0.01") + change가 있으면 " (+20%)"(정수로 반올림, 부호).
      isNew면 "새로 생김", 두 값이 같거나 둘 다 0이면 "변화 없음", previousHasData false면 "직전 자료 없음", 한쪽 null이면 "—". 비용이 costHasUnpriced면 끝에 "(일부 금액 모름)".
      앞말은 기간이 월~일 7일이고 직전도 그렇면 "전주 대비", 그 밖은 "직전 {n}일 대비". 기호와 글자를 늘 함께(색만으로 뜻 없음).
      그 아래 U10 Sparkline(8주): aria-label에 여덟 값과 주 이름을 모두 글자로, 마지막 partial 점은 속 빈 점 + 위 글자. 여섯 지표에 비율이 없으므로 AC6.3.1의 "%p" 절은 이 단위에 해당하지 않는다(비율은 U12 핵심 지표 몫)
    violation: 화면 시험 실패(AC6.3.1 전주 대비·단위·8주 점·aria-label, AC6.3.3 "▲ 2 (+20%)", 새로 생김, 변화 없음, 직전 자료 없음, 일부 금액 모름)
    source: FR6.3, AC6.3.1, AC6.3.2, AC6.3.3
  - id: BR97.1
    statement: 활동 수 세기
    category: calculation
    applies_to: ValueMetrics.activity, GET /reports/activity
    trigger: 보고 히트맵, 사람 활동만 토글
    logic: >
      기간 규칙은 /reports/summary와 같다. humanOnly false: 지금 데이터 모드 모든 인텐트의 감사 기록 항목 시각(calc/inputs auditTimesOf — 지난 U8과 같은 값)이 기간 안이면 wallClockCell(시각, 서버 시간대) 칸에 하나.
      humanOnly true: 사람 결정 사건(isHumanDecision 참)의 occurredAt 칸에 하나. 서머타임으로 같은 시각이 두 번 오면 같은 칸에 합쳐지고, 없는 시각은 그날 셀 일이 없다(wallClockCell 규칙). total = 칸 합.
      한 스냅샷 읽기는 BR96.1과 같다. 캐시 (snapshotId, from, to, humanOnly, 오늘) 최근 8개
    violation: 계산 시험 실패(AC6.4.1 칸 수, AC6.4.2 서머타임 두 번·없는 시각, humanOnly total ≤ 전체 total)
    source: FR6.4, AC6.4.1, AC6.4.2, C23
  - id: BR97.2
    statement: 히트맵 그리기와 조작
    category: policy
    applies_to: ActivityHeatmap(U8 보고 화면, 지연 불러오기)
    trigger: /reports/activity 응답
    logic: >
      7행(월~일) × 24열(0~23시), 칸 28×24px, 칸마다 수 글자(0은 글자 없이, 이름은 "0건"). 칸 바탕은 U10 series.value 색을 수 ÷ 최대 수에 비례해 0~40% 진하기(상한 40% — 글자 대비 4.5:1, 라이트·다크 대비 시험).
      role grid, columnheader(시)·rowheader(요일), gridcell aria-label "화요일 10시 34건". Tab 정지 하나(처음 월요일 0시, 다시 들어오면 마지막 칸), ←→ 시, ↑↓ 요일, Home·End 그 요일 0시·23시.
      [사람 활동만] Cloudscape Toggle + 옆 한 줄 "사람 활동 = 사람이 한 결정"(C23). 토글로 다시 그려도 포커스는 토글에 남고, 격자에 다시 들어오면 기억한 칸(요일·시)으로 간다. aria-live polite 한 줄이 "불러오는 중"·"불러오지 못함"·"사람 활동만 보는 중 — 합계 n건"을 알린다.
      [표로 보기](요일 × 시 표). total 0이면 히트맵 대신 "이 기간에는 활동이 없습니다"
    violation: 화면 시험·끝-끝 실패(AC6.4.1 칸·글자·토글, AC6.4.3 빈 상태, 키보드, 포커스 기억, aria-live, axe)
    source: FR6.4, FR6.5, AC6.4.1, AC6.4.3, NFR3
  - id: BR98.1
    statement: 차트 화면 나눠 불러오기와 지난 화면 유지
    category: policy
    applies_to: U5 비용 화면, U8 보고 화면
    trigger: 화면 열기
    logic: >
      지연 묶음 둘: `cost-charts`(도넛·선 — Cloudscape PieChart·LineChart), `report-charts`(TrendLine·증감 글자 함수·히트맵). 진입 묶음에 남는 것은 두 껍데기(lazy + 자리), 두 api 함수, 새 문구(ko·en)뿐이다 — 어림 gzip 약 1.5~2.5KB(문구 약 1~1.5KB, 껍데기·api 약 0.5~1KB), U9 뒤 여유 9,595B 안.
      코드 생성이 잰 진입 증가분이 4KB를 넘으면 새 문구를 지연 묶음 쪽 문구 등록으로 옮긴다(지난 i18n 등록 방식에 지연 단위 문구 합치기가 없으면 그것을 더함). `check:bundle`에 "cost-charts·report-charts 조각은 진입에서 dynamicImports로만 닿는다"는 검사를 더한다(지난 report-export·markdown 검사와 같은 방식).
      지난 합계 표·순위·비중 표·보고 요약 표는 그대로. 지연 묶음을 불러오는 동안 그 자리만 불러오는 중(aria-live), 실패하면 그 자리만 "불러오지 못함" + [다시 시도]. axe(라이트·다크): 도넛·선·증감 줄·히트맵·불러오는 중·빈 상태 셋
    violation: 묶음 검사·화면 시험·끝-끝 실패(진입 묶음 한도, 차트 조각 dynamicImports만, 지난 표 testid 그대로, 시연 장면 5)
    source: FR6.1, FR6.2, FR6.4, NFR10, NFR3
```

## 요약

| ID | 규칙 | 종류 |
|---|---|---|
| BR95.1 | 날짜별 비용 점(열린 끝 정하기, 366일은 clipped, 조밀, 합 = 합계) | 계산 |
| BR95.2 | 모델·에이전트 도넛(9색 + 기타 센트 계산, 가운데 합계, 차이 줄, 글자 대안) | 정책 |
| BR95.3 | 날짜별 비용 선 + 표로 보기 + clipped 글자 | 정책 |
| BR95.4 | 기록 없음·금액 모름뿐·진짜 0 세 상태, 실패 | 정책 |
| BR96.1 | 직전 기간 증감 — calc/inputs 공유, 한 스냅샷 읽기, 센트 비교, 직전 자료 없음, 캐시 | 계산 |
| BR96.2 | 8주 주간 추이(partial 두 뜻), scope().auditTimes | 계산 |
| BR96.3 | 증감 글자·스파크라인 글자 대안(%p는 해당 없음) | 정책 |
| BR97.1 | 활동 수(감사 항목 / 사람 결정), 서머타임, 캐시 | 계산 |
| BR97.2 | 히트맵 그리기·키보드·포커스 기억·aria-live·빈 상태 | 정책 |
| BR98.1 | 지연 묶음 둘, 진입 어림·대안, dynamicImports 검사, 지난 표 유지 | 정책 |
