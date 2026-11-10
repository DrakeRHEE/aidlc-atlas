# 비즈니스 규칙 — u25-report-chips

> 입력: `inception/user-stories/stories.md`(US1.1·US1.3·US5.3·US10.2의 AC), `inception/requirements-analysis/requirements.md`(FR1.1~1.4·FR5.1~5.4·FR10.2, NFR3·NFR6·NFR7·NFR10·NFR11), `inception/contract-design/contract-summary.md`(C19 확장·C40 Delta·C43 어댑터·C44·C47), `inception/refined-mockups/mockups.md`(0.1·0.2·1·3절), U23 `functional-design/rules.md`(BR211 지렛대·BR216 델타), 이 단위의 `functional-design-questions.md`(Q1~Q7 전부 A), 기존 코드(`hero-format.ts`·`trend-format.ts`·`TrendLine.tsx`·`ReportCharts.tsx`·`HeroMetricCard.tsx`·`MetricCard.tsx`·`DeltaChip.tsx`·`delta-format.ts`, server-u8 `value-metrics/index.ts`·`trend.ts`), 실측(2026-11-10 샘플 모드 — 히어로 카드 132px·안쪽 폭 최소 약 263px, 보고 추이 카드 136px·900px에서 폭 230px).
>
> 번호는 U25 묶음 BR23x다(U22 BR20x, U23 BR21x, U24 BR22x, U26 BR24x, U27 BR25x).

```yaml
rules:
  # --- 히어로 델타 (서버 server-u8, C19 선택 필드 — Q1 A) ---
  - id: BR231.1
    statement: 히어로 네 지표는 각자 8주 값의 델타를 선택 필드 delta로 함께 준다 — 비교 창은 같은 8주 창을 8주(56일) 앞 같은 시점까지로 옮긴 창이다
    category: calculation
    applies_to: HeroMetric.delta (C19 확장)
    trigger: 히어로 조회
    logic: >
      현재 창 = 기존 히어로 8주 창(이번 주는 지금까지 — 기존 그대로);
      비교 창 = 기존 히어로 창 함수를 "지금 − 56일" 시각으로 부른 창 — 8주이고 마지막 주는 같은 요일까지.
      비율 지표(사람 차례·추적률·자동화율)는 그 시각까지, 비용은 비용 문이 날짜 단위로만 자르므로 그 날짜까지다.
      두 창은 겹치지 않는다(비교 창의 마지막 주는 현재 창 첫 주보다 앞선 주).
      값은 기존 히어로 계산 함수(사람 대기·경과 합, 추적·사람 결정 수, 자동·전체 승인 수, 비용 센트 합)를
      두 창에 똑같이 적용해 얻는다 — 새 판정·새 변환 없음
    violation: 이번 주가 덜 지난 현재 창과 꽉 찬 직전 8주를 비교하면 합계 지표(비용)가 주초마다 약 11% 줄어든 것처럼 보인다
    source: >
      FR5.4, FR7.1(히어로 4카드 델타 칩), Q1 A, Q5 A. U23 BR216.2의 "꽉 찬 직전 8주"는 U23 지렛대 델타(C40)의 정의로 남고,
      히어로 칩의 비교 창은 이 규칙이 정한다 — U23 BR216.2와 계약 C40 열린 항목 "히어로 델타의 비교 기간"에
      "히어로는 U25 BR231.1"이라는 정정 메모가 필요하다(아래 Open questions)
  - id: BR231.2
    statement: 히어로 델타는 비율 지표는 퍼센트포인트, 비용은 상대 백분율로 변화를 주고, 상태는 비교 창 값의 성립 여부와 변화량으로 판정한다
    category: calculation
    applies_to: HeroMetric.delta
    trigger: 히어로 조회
    logic: >
      비율 지표(0~1 비율 값으로 비교):
        IF 비교 창 값 없음(분모 0) THEN state = new (값 없음)
        ELSE IF 현재 = 비교 THEN state = none
        ELSE state = up/down, pct = (현재 − 비교) × 100, unit = pp (부호 있는 퍼센트포인트, 반올림 없음 — 직전 0%에서도 계산됨);
      비용(정수 센트로 비교):
        IF 비교 창 비용 기록 없음 THEN state = new
        ELSE IF 비교 = 0 THEN (현재 = 0 → none, 현재 > 0 → new)
        ELSE IF 현재 = 비교 THEN none
        ELSE state = up/down, pct = (현재 − 비교) ÷ 비교 × 100 (unit 생략 = 상대 백분율)
    violation: 큰 숫자가 %인 카드에서 상대 변화율(+8%)이 %p 변화로 오독되거나, 분모 0에서 무한대·NaN이 나간다
    source: AC5.1.3(분모 불성립은 "— 신규"), 계약 C40 Delta 모양(+ BR235.4의 unit 선택 필드), Q6 A
  - id: BR231.3
    statement: 현재 창 값이 없는 지표(빈 지표·비용 기록 없음)는 delta 필드를 싣지 않는다
    category: policy
    applies_to: HeroMetric.delta
    trigger: 히어로 조회
    logic: IF metric.value = null THEN delta 생략
    violation: 값이 없는 카드에 변화 칩이 붙어 없는 숫자가 변한 것처럼 읽힌다
    source: NFR6
  - id: BR231.4
    statement: 히어로 지표의 좋은 방향은 서버가 준다 — 사람 차례는 감소, 비용은 감소, 사람 결정 추적률은 증가, 자동화율은 증가가 좋음
    category: policy
    applies_to: HeroMetric.delta.goodDirection
    trigger: 히어로 조회
    logic: GOOD = { human-share: down, cost: down, trace-rate: up, automation-rate: up }
    violation: 비용 증가가 긍정색으로 보이는 오독이 남는다
    source: FR5.2, Q3 A, 계약 Q2 A(메타데이터는 서버) — U23 BR216.1("비용이면 down, 아니면 up")은 U23 응답에만 적용되고 히어로 지표는 이 표를 따른다
  - id: BR231.5
    statement: 히어로 응답 확장은 선택 필드 하나뿐이다 — 기존 값·주별 점·필수 필드 목록·캐시 키는 그대로다
    category: constraint
    applies_to: C19 /metrics/hero
    trigger: 구현
    logic: >
      HeroMetric에 선택 필드 delta만 더하고 HERO_REQUIRED_FIELDS는 바꾸지 않는다;
      value·numerator·denominator·points·emptyReason의 값과 의미는 변경 전후 동일하다;
      delta의 타입은 계약 C40의 Delta(value-insights.ts) — value-metrics.ts가 그 타입만 가져온다(두 파일 다 다른 계약 파일을 가져오지 않아 순환 없음)
    violation: NFR7 호환 위반 — 기존 히어로 시험이 깨진다
    source: NFR7("히어로/요약의 지렛대·델타 필드 추가"가 허용 확장으로 적혀 있음)
  - id: BR231.6
    statement: 비교 창 값은 히어로 응답과 같은 일관성 규칙 안에서 얻는다 — 비교 창의 비용 응답도 같은 스냅샷이어야 하고, 캐시는 바뀌지 않는 부분만 둔다
    category: constraint
    applies_to: ValueMetrics.hero()
    trigger: 히어로 조회
    logic: >
      비교 창 비용을 묻는 두 번째 비용 응답도 기존 스냅샷 id 일치 검사에 넣는다(어긋나면 기존 재시도 규칙 — 다섯 번 뒤 409);
      비교 창의 앞 7주는 같은 캐시 키(스냅샷·매핑 버전·이번 주 시작일) 동안 바뀌지 않으므로 히어로 캐시 항목에 함께 둘 수 있고,
      시각에 따라 움직이는 비교 창의 마지막 주(비율 셀과 그 날짜까지의 비용)는 현재 창의 이번 주처럼 매 요청 다시 계산한다;
      캐시 분할의 확정과 히어로 계산 시간 한도(SLOW_HERO_MS 500ms, 기존 히어로 성능 기준) 재확인은 NFR 단계
    violation: 현재 창과 비교 창이 다른 스냅샷에서 계산되거나, 캐시가 시각에 따라 바뀌는 값을 들고 있다
    source: 기존 히어로 일관성 규칙(재시도·409), NFR1(성능 유지), 설계 검토 지적
  # --- 보고 델타의 좋은 방향 (서버 server-u8, C47) ---
  - id: BR232.1
    statement: 보고 "직전 기간 대비" 델타는 좋고 나쁨이 분명한 지표에만 좋은 방향을 싣는다
    category: policy
    applies_to: PeriodDelta.goodDirection (C47)
    trigger: 보고 추이 조회
    logic: >
      completedIntents: up, waitHours: down, costUsd: down;
      inFlightIntents·elapsedHours·decisionCount는 goodDirection 생략(중립색)
    violation: "일이 많아짐"과 "흐름이 느려짐" 양쪽으로 읽히는 지표에 색을 정하면 데이터가 말하지 않는 판단을 덧씌운다
    source: >
      FR5.2, 계약 C47, Q3 A. U23 BR216.1의 "보고 기간 응답(C47)에도 같은 기준(비용이면 down, 아니면 up)" 문장은
      이 규칙이 대신한다 — U23 문서 정정 메모가 필요하다(아래 Open questions)
  - id: BR232.2
    statement: 보고 응답 확장은 선택 필드 goodDirection 하나뿐이다
    category: constraint
    applies_to: C22 /reports/trend
    trigger: 구현
    logic: PeriodDelta의 기존 다섯 필드와 CHART_REQUIRED_FIELDS는 그대로 두고 goodDirection만 선택 필드로 더한다
    violation: NFR7 호환 위반
    source: NFR7, 계약 C47
  # --- 보고 6카드 표시 (web-u8, 지연 묶음 report-charts) ---
  - id: BR233.1
    statement: 보고 추이 카드의 큰 숫자 자리는 그 지표의 현재 값이고, 표기는 같은 화면 요약 카드와 같은 형식이다
    category: policy
    applies_to: TrendLine 값 줄
    trigger: 보고 요약 탭 표시
    logic: >
      완료·진행 중 인텐트·결정 수는 정수, 전체 경과·사람 대기 시간은 기존 시간 형식, 비용은 기존 비용 형식(센트 유지);
      현재 값이 null이면 "—"; 추이 요청 실패·대기 중이면 기존과 같이 "—"
    violation: 같은 숫자가 위 요약 카드와 다른 자리수로 보이거나, 보고 비용에서 센트가 빠진다
    source: Q4 A, 목업 3절(변경 후 "$2,976.16 [▲ +2685% (전주)]"), AC10.2.2
  - id: BR233.2
    statement: 보고 카드의 변화 표시는 아래 결정표로 칩 또는 기존 낱말을 고르고, 칩은 서버 값을 C43 Delta 모양으로 바꿔 넘긴다
    category: calculation
    applies_to: periodDeltaToDelta (C43 어댑터, U25 소유)
    trigger: 보고 요약 탭 표시
    logic: >
      1. 델타 없음(요청 실패·대기) 또는 current = null → 낱말 "—"
      2. previousHasData = false → 낱말 "직전 자료 없음"
      3. previous = null → 낱말 "—"
      4. isNew → 칩 new ("— 신규")
      5. current = previous(0 → 0 포함, 비용은 센트로 비교) → 칩 none ("— 변화 없음")
      6. change > 0 → 칩 up, < 0 → 칩 down, pct = change × 100(상대 백분율); change = 0 → 칩 none
      7. 그 밖(change = null이고 isNew = false — 앞 단계가 거르므로 정상 응답에서는 생기지 않음) → 칩 new
      goodDirection은 응답에 'up'·'down'이 있을 때만 옮기고 없거나 모르는 값이면 생략(중립색)
    violation: 0 → 0이 "신규"로 보이거나, 비교할 수 없는 경우에 백분율·NaN이 보인다
    source: FR5.1, AC5.3.1, AC5.1.3(기존 보고 카드의 뜻 유지), 계약 C43 어댑터 규칙(5번은 그 규칙의 "change null → new"보다 앞서는 정밀화 — 기존 화면의 0 → 0 "변화 없음"을 지킨다)
  - id: BR233.3
    statement: 보고 칩의 기간 라벨은 기존 앞말의 기간 부분이고 칩 안에 들어간다
    category: policy
    applies_to: DeltaChip periodLabel (보고)
    trigger: 보고 요약 탭 표시
    logic: IF 이번 기간과 직전 기간이 둘 다 월~일 한 주 THEN "전주" ELSE "직전 {n}일" (n = 이번 기간 일수)
    violation: 기존 "전주 대비"·"직전 n일 대비"와 다른 기간을 말한다
    source: 목업 0.1절(보고 카드는 기존 기간 라벨), 기존 deltaPrefix 규칙, Q7 A(보고 칩은 라벨 유지)
  - id: BR233.4
    statement: 비용 카드의 "일부 금액 모름" 단서는 줄에 붙이지 않고 정보 아이콘 팝오버에 담는다
    category: policy
    applies_to: 보고 비용 카드
    trigger: costHasUnpriced = true
    logic: >
      IF metric = costUsd AND costHasUnpriced THEN 칩 상태에서는 칩의 noteText로,
      "직전 자료 없음" 낱말 상태에서도 같은 모양의 정보 아이콘 팝오버로 단서를 보인다("—" 상태에는 붙이지 않음 — 기존과 같음)
    violation: 긴 단서가 줄을 늘려 옆 카드와 겹친다(UI 자료 1.1의 확정 버그)
    source: FR5.3, FR5.4, 목업 3절
  - id: BR233.5
    statement: 차이 금액·개수 표기("▲ 2개", "▲ $206.34")는 보고 카드에서 빠지고, 확인하던 내용은 현재 값·백분율·상태로 옮긴다
    category: policy
    applies_to: TrendLine
    trigger: 구현
    logic: >
      변화 표시는 칩(또는 낱말)만 남긴다; 스파크라인·접근 이름·부분 주 안내는 그대로다;
      기존 시험의 차이 금액 단언은 같은 수의 현재 값·백분율·상태 단언으로 바꾸고 이유를 코드 요약에 남긴다
    violation: 긴 한 줄이 남아 겹침 버그가 고쳐지지 않거나, 시험이 줄어든다
    source: Q4 A, team.md Testing Posture(단언 수 유지)
  # --- 히어로 카드 표시 (web-u8, 진입 묶음) ---
  - id: BR234.1
    statement: 히어로 네 카드는 응답에 delta가 있을 때 큰 숫자 바로 옆 같은 줄에 기간 라벨 없는 짧은 델타 칩을 보인다
    category: policy
    applies_to: HeroSlot 카드
    trigger: 히어로 표시(ready·refreshing)
    logic: >
      IF 카드가 값이 있는 상태(default·partial-gap·zero-cost) AND metric.delta가 C43 Delta 모양 THEN 칩(periodLabel 없음);
      loading·error·empty·no-cost 상태와 delta 없음(옛 응답 포함)·모양이 틀린 delta는 칩 없음;
      히어로 칩에는 단서 팝오버가 없다
    violation: 값 없는 카드에 칩이 붙거나, 칩이 줄을 바꿔 카드 높이 상한을 넘는다
    source: FR5.4, FR7.1, AC5.3.1, AC1.3.1(카드 4장 유지), Q2 A, Q7 A
  - id: BR234.6
    statement: 히어로 칩의 비교 기간은 카드 위 기간 줄에 한 번 적는다
    category: policy
    applies_to: HeroSlot 기간 줄
    trigger: 히어로 표시
    logic: >
      IF 칩을 보이는 카드가 하나라도 있으면 기간 줄 = "최근 8주 · 변화는 직전 8주 대비 · {모드} · 서버 시간대 {시간대}"
      ELSE 기존 기간 줄 그대로("최근 8주 · {모드} · 서버 시간대 {시간대}");
      기간 줄은 카드보다 먼저 읽히므로 화면 읽기 프로그램도 칩보다 먼저 비교 기간을 듣는다
    violation: 칩이 무엇과 비교한 변화인지 알 수 없거나, 칩이 없을 때 비교 기간을 말한다
    source: Q7 A, 목업 0.1절(히어로 칩 기간 라벨 — 확정값 "직전 8주")
  - id: BR234.2
    statement: 사람 차례 카드의 보조 문구는 지렛대 축약형이다 — 같은 응답의 사람 대기 시간 N과 전체 경과 M, 배수 M ÷ N
    category: calculation
    applies_to: 사람 차례 카드 보조 문구
    trigger: 히어로 표시
    logic: >
      N = human-share numerator(시간), M = denominator(시간), 배수 = M ÷ N;
      표기: N·M은 기존 히어로 숫자 형식(소수 한 자리까지, 언어별 자리 구분), 배수는 소수 한 자리 반올림(×3.5);
      ko "사람 {N}h → {M}h · ×{배수}", en "Human {N} h → {M} h · ×{배수}";
      N 또는 M이 10,000 이상이면 축약형 ko "사람 {N}h → ×{배수}", en "Human {N} h → ×{배수}";
      일 단위 병기는 하지 않는다(카드 높이 상한 — 목업 0.2절);
      화면 읽기 프로그램에는 같은 숫자로 "사람 {N}시간으로 {M}시간 분량 진행, {배수}배" / "{N} hours of people moved {M} hours of work, {배수} times"를 준다
    violation: 같은 카드의 27.7%와 배수가 서로 다른 시간에서 나오거나, 줄이 길어져 카드가 144px를 넘는다
    source: FR1.1, FR1.3, AC1.1.1, 목업 1절(지렛대 표기), U23 BR211.1~211.2(전체 경과 ÷ 사람 차례, 같은 원천·같은 창 — 같은 배수)
  - id: BR234.3
    statement: 지렛대를 말할 수 없으면 사람 차례 카드는 기존 보조 문구를 그대로 쓴다
    category: policy
    applies_to: 사람 차례 카드 보조 문구
    trigger: 히어로 표시
    logic: >
      IF value = null OR N·M이 유한한 수가 아님 OR N ≤ 0 OR M ≤ 0 THEN
      기존 보조 문구(빈 지표의 이유 문구, 또는 "사람을 기다린 시간 {n}시간 / 전체 {d}시간")
    violation: 사람 시간 0에서 무한대 배수가 보이거나 화면이 오류를 낸다
    source: AC1.1.2, NFR6
  - id: BR234.4
    statement: 사람 차례 %의 값·의미·주별 점·뜻 문구는 바뀌지 않는다 — 지렛대는 보조 문구 자리의 표현만 바꾼다
    category: constraint
    applies_to: 사람 차례 카드
    trigger: 구현
    logic: 큰 숫자·스파크라인·뜻 문구·주별 표의 값과 계산은 변경 전후 동일; 바뀌는 것은 보조 문구 한 줄과 칩
    violation: FR1.4 위반 — 기존 지표의 의미가 흔들린다
    source: AC1.1.3, FR1.4
  - id: BR234.5
    statement: 히어로 비용 카드의 큰 숫자는 센트 없이 보이고, 그 밖의 금액은 센트를 유지한다
    category: policy
    applies_to: 히어로 비용 카드
    trigger: 히어로 표시
    logic: >
      히어로 비용 값 = 공용 금액 형식(센트 생략, visual-kit moneyWhole) — 예 "$2,976";
      히어로 "표로 보기" 주별 표·보고 화면·비용 화면의 금액은 기존 형식(센트 유지) 그대로
    violation: 주장 문구에 센트가 남거나, 회계 숫자에서 센트가 사라진다
    source: FR10.2, AC10.2.1, AC10.2.2, 목업 0.2절
  # --- 배치·규격 ---
  - id: BR235.1
    statement: 칩은 줄을 바꾸지 않는 자리에 둔다 — 히어로는 값 줄의 숫자 옆, 보고는 값 아래 보조 줄 자리
    category: constraint
    applies_to: 히어로 4카드, 보고 6카드
    trigger: 화면 표시
    logic: >
      히어로: 값 줄은 줄바꿈 없이(숫자 + 칩) — 최악 예시 "$123,456"(28px 약 125px) + 간격 6px + "▲ +2685%"(약 72px)
      또는 "▲ +12.3%p"(약 80px) ≈ 211px < 최소 안쪽 폭 약 263px(1600px 4열);
      보고: 칩(또는 낱말)과 단서 아이콘은 MetricCard의 기존 보조 줄 자리에 한 줄로 — 최악 예시
      en "▲ +2685% (prior 366 days)" + 아이콘 ≈ 206px < 최소 폭 230px(900px 3열);
      높이: 히어로 네 카드는 900·1280·1600px에서 같은 높이·144px 이하(실측 기준점 132px, 변화 0 목표),
      보고 카드는 96~144px(실측 136px − 보조 줄 자리표시 16px + 칩 22px = 142px — 칩 높이는 줄 높이 20px + 테두리 2px로 글꼴과 무관),
      1600×1000 지난주 보기에서 비용 카드의 변화 표시가 옆 카드와 겹치지 않음(경계 상자 교차 0)
    violation: 칩이 줄을 바꿔 카드가 약 +48px 커지거나(U18 NFR1.184 위반), 겹침 버그가 남는다(FR5.4)
    source: AC5.3.2, 단위 정의의 합격 기준(겹침 0·카드 높이 동일), Q2 A, Q7 A, 실측
  - id: BR235.2
    statement: 공용 카드 틀에는 값 옆 자리 하나만 더한다 — U18 카드 규격은 재구성하지 않는다
    category: constraint
    applies_to: visual-kit MetricCard·HeroMetricCard
    trigger: 구현
    logic: >
      MetricCard에 선택 prop 하나(값 줄의 숫자 뒤에 놓이는 자리, 줄바꿈 없음)를 더하고 HeroMetricCard가 그대로 넘긴다 — 히어로가 쓴다;
      보고 카드는 기존 secondary prop(보조 줄)에 칩을 넣으므로 새 자리를 쓰지 않는다;
      숫자 글자(.atlas-number)·글꼴 단계(28→24→20)·라벨·보조 줄·시험 id는 그대로; 새 자리가 비면 그리기 결과는 변경 전과 같다
    violation: U18 재구성 금지(요청자 제약) 위반 또는 다른 화면 카드가 달라진다
    source: 제약(U18 카드 규격 재구성 금지), NFR11(공통 부품은 visual-kit 한 곳), Q2 A, Q7 A
  - id: BR235.3
    statement: 새 색 참조를 만들지 않는다 — 칩 색은 DeltaChip이 가진 델타 색 변수만 쓴다
    category: constraint
    applies_to: web-u8·visual-kit 변경분
    trigger: 구현
    logic: 새 코드에는 색 값·새 CSS 변수 참조가 없다; 색은 DeltaChip 안의 --atlas-g-delta-* 뿐
    violation: U28 색 통일 합격 기준을 해친다
    source: 단위 정의 제약(새 색은 --atlas-g-*만)
  - id: BR235.4
    statement: 공용 Delta에 변화 단위 선택 필드를 더하고 DeltaChip이 퍼센트포인트를 표기한다
    category: calculation
    applies_to: 계약 C40 Delta(value-insights.ts), visual-kit delta-format·DeltaChip(C43)
    trigger: 칩 표시
    logic: >
      Delta에 선택 필드 unit: 'pct' | 'pp'(없으면 pct — 기존 응답·U23·보고는 그대로 상대 백분율);
      unit = pp이면 칩은 절댓값을 소수 한 자리 반올림(half-up)하고 상태에서 부호를 붙여 ko "+2.3%p" / en "+2.3 pp"로,
      반올림 결과 0이면 "+0.0%p" 그대로(U22의 "0%" 선례), 모르는 unit 값은 pct로 읽는다;
      unit = pct의 표기(정수 반올림 "+12%")와 색·상태 낱말·기호 규칙은 U22 BR201 그대로
    violation: %p 값이 상대 %로 표기되어 오독되거나, 기존 칩의 표기가 바뀐다
    source: Q6 A, NFR7(선택 필드 추가만), U22 BR201.2(정수 반올림·부호 규칙)
```

## 규칙 요약

| 묶음 | 규칙 | 요지 |
|---|---|---|
| 히어로 델타(서버) | BR231.1~231.6 | 비교 창 = 8주 앞 같은 시점(비용은 같은 날짜)까지의 8주, 비율은 %p·비용은 상대 %, 값 없으면 생략, 좋은 방향(사람 차례↓·비용↓·추적률↑·자동화율↑), 선택 필드만, 두 번째 비용 응답도 스냅샷 검사·바뀌지 않는 부분만 캐시 |
| 보고 좋은 방향(서버) | BR232.1~232.2 | 완료↑·사람 대기↓·비용↓만, 진행 중·경과·결정 수는 중립 / 선택 필드만 |
| 보고 6카드 | BR233.1~233.5 | 큰 숫자 = 현재 값(요약 카드 형식), 결정표로 칩·낱말, 칩 안 기간 라벨 "전주"/"직전 n일", 비용 단서는 팝오버, 차이 금액 제거 |
| 히어로 4카드 | BR234.1~234.6 | 값 옆 짧은 칩, 비교 기간은 기간 줄에 한 번, 지렛대 축약형과 대체 문구, 사람 차례 % 불변, 히어로 비용 센트 생략 |
| 배치·규격 | BR235.1~235.4 | 줄바꿈 없는 자리(히어로 값 옆·보고 보조 줄)와 최악 폭 계산, 카드 틀엔 값 옆 자리만, 새 색 참조 없음, Delta 단위 선택 필드와 %p 표기 |

## Assumptions & Open Questions

- [assumption] 샘플 데이터는 현재 창보다 8주 이전 기록이 거의 없어 샘플 모드의 히어로 칩은 대부분 "— 신규"로 보일 수 있다 — 꾸미지 않은 정직한 표기이며, 보고 화면(이번 기간 대 직전 기간)은 샘플에서도 증감 칩이 보인다.
- [assumption] 최악 폭 예시(BR235.1)는 실측 카드 폭과 칩 규격(12px 글자, 좌우 안쪽 여백 6px, 테두리 1px)으로 어림한 값이다 — NFR 단계가 끝-끝 시험의 경계 상자 측정(ko·en, 가장 긴 칩)으로 확정한다.
- [open — 소유 단위에 넘김] U23 `functional-design/rules.md` BR216.1의 "보고 기간 응답(C47)에도 같은 기준" 문장과 BR216.2·계약 C40 열린 항목 "히어로 델타의 비교 기간"은 이 단위의 BR232.1·BR231.1로 대체된다. U23은 완료된 단위라 그 문서는 이 단위가 고치지 않고, 이 단위의 코드 생성이 계약 요약(`contract-summary.md`)에 C19 확장 행·C44 server-u8 행·"계약 소유 규칙"의 예외 목록(히어로 `delta?`, Delta `unit?`)과 이 정정 메모를 함께 적는다.
- [open — 소유 단위에 넘김] AC10.3.1(지렛대 표기의 일 단위 병기)은 히어로 지렛대 보조 문구에는 적용하지 않는다(카드 높이 상한 — 목업 0.2절이 FD에 위임). US10.3은 U22·U24 몫이라 이 단위의 추적 대상이 아니므로, 적용 범위 축소는 이 문서와 Build and Test 요약에 남긴다.
