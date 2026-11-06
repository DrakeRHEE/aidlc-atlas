# 업무 규칙 — U12 대시보드 핵심 지표 영역

> 입력: `inception/user-stories/stories.md`(US2.1~US2.3, AC2.1.1~AC2.3.1), `inception/requirements-analysis/requirements.md`(FR2, NFR1, NFR7), `inception/refined-mockups/{mockups.md 1절, interaction-spec.md HeroMetricCard·OnboardingCard}`, `inception/contract-design/contract-summary.md`(C19, C20, C24, C26, C28), 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A), 지금 코드 `src/shared/time-rules/{segments.ts, totals.ts, calendar.ts}`(humanWaitIntervals, periodIntentTotal, weekStartsOf, splitByWeeks), `src/server/u4-decisions-time/{index.ts, timeline/events.ts}`(isHumanDecision, 승인 사건의 subkind·personId), `src/server/u3-hierarchy-people/people/resolve.ts`(personBasis mapping·git·unresolved), `src/server/u5-cost/ledger/summary.ts`(단계 비용, hasCostEver), `src/server/u8-reports-analytics/index.ts`(한 번 읽기 순서, 409), `src/web/u3-hierarchy-people/Dashboard.tsx`, `src/web/u2-ingestion/notices.tsx`(첫 실행 알림).
>
> 용어: "핵심 지표 영역" = 대시보드 맨 위 큰 숫자 넷(화면 제목 "핵심 지표", 코드 이름 `dashboard.hero`).

```yaml
rules:
  - id: BR88.1
    statement: 범위와 8주
    category: calculation
    applies_to: ValueMetrics.scope(), ValueMetrics.weekWindow()
    trigger: GET /metrics/hero
    logic: >
      범위 = 지금 스냅샷(지금 데이터 모드)의 모든 인텐트. 시각은 요청마다 한 번 읽어(now) 그 요청 안에서 같은 값을 쓴다.
      주 = weekStartsOf(now, 서버 시간대, 8). 각 주의 partial은 weekStartsOf가 준 값을 그대로 쓴다 — 월요일 0시 정각에는 weekStartsOf가 직전 주를 마지막 주로 주고
      partial이 false이므로 그 순간에는 "이번 주, 진행 중" 표시가 없다(리뷰 R-07). 주 i의 구간 = [weeks[i].startMs, weeks[i+1].startMs), 마지막 주는 [weeks[7].startMs, now).
      8주 구간 = [weeks[0].startMs, now). 그 앞이나 now 뒤의 시간·사건·비용은 어느 주에도 넣지 않는다.
      시간 구간(경과·대기)은 주 경계로 잘라 각 주에 나눠 넣고(splitByWeeks), 결정은 occurredAt이 든 주, 비용은 단계가 끝난 날(서버 시간대)이 든 주에 넣는다
    violation: 고정 입력 시험 실패(AC2.1.7 일요일 22시~월요일 02시 → 앞 주 2시간, 뒤 주 2시간, 승인 결정은 결정 시각의 주; 월요일 0시 정각 now → 마지막 주 partial false)
    source: FR2.1, AC2.1.7, C24
  - id: BR88.2
    statement: 사람 차례 비율
    category: calculation
    applies_to: ValueMetrics.hero() human-share
    trigger: GET /metrics/hero
    logic: >
      센 실행 = 승인된 실행 + 아직 끝나지 않고 건너뛰지 않은 실행(지난 U8 기간 경과 periodIntentTotal과 같은 고르기). 다른 실행(변경 요청으로 다시 하게 된 실행 등)은 분자·분모 모두에서 뺀다.
      주별 분모(전체 경과, h) = 센 실행마다 runSpan(run, now)을 그 주로 자른 길이의 합.
      주별 분자(사람을 기다린 시간, h) = 센 실행마다 humanWaitIntervals([그 실행], 그 실행의 사건, now)(승인 대기 + 질문 받음→답 대기, 겹침은 한 번만)를 그 주로 자른 길이의 합.
      실행마다 따로 합치므로 분자 ≤ 분모다. 점 = 분자 ÷ 분모(분모 0이면 null). 8주 value = Σ분자 ÷ Σ분모, numerator·denominator는 그 두 합(h).
      Σ분모가 0이면 value null, emptyReason no-runs
    violation: 고정 입력 시험 실패(AC2.1.2 경과 10h, 승인 대기 2h, 질문 대기 1h 중 30분 겹침 → 2.5h ÷ 10h = 0.25)
    source: FR2.1, AC2.1.2, AC2.1.8, AC2.1.9
  - id: BR88.3
    statement: 사람 결정 추적률
    category: calculation
    applies_to: ValueMetrics.hero() trace-rate
    trigger: GET /metrics/hero
    logic: >
      사람 결정 = isHumanDecision(사건)이 참인 사건(사람의 승인 A·변경 요청 R·답 a, 자동 진행 승인과 AI 리뷰·에이전트 행위 제외 — 지난 U4 규칙 그대로).
      연결됨 = 그 사건의 personId가 비어 있지 않음(사람 매핑표로 이어짐 또는 커밋 작성자 이메일로 이어짐; 미확인 참여자는 아님, Q1 A).
      FR2.1·AC2.1.3의 "사람 매핑표로 이어짐"을 요청자가 이 단계 Q1에서 "미확인이 아님"(매핑표 + 커밋 작성자)으로 넓혔다 — 문구가 다른 것은 이 결정 때문이다(리뷰 R-06).
      주별 점 = 그 주 연결된 사람 결정 수 ÷ 그 주 사람 결정 수(분모 0이면 null). 8주 value = Σ연결 ÷ Σ사람 결정.
      Σ사람 결정이 0이면 value null, emptyReason no-human-decisions
    violation: 고정 입력 시험 실패(AC2.1.3 사람 결정 8건 중 6건 연결, 자동 승인 3건 → 0.75, 자동 승인은 분모에 없음; 그 6건 중 1건을 커밋 작성자 연결로 바꿔도 0.75, 미확인으로 바꾸면 0.625)
    source: FR2.1, AC2.1.3, AC2.1.9
  - id: BR88.4
    statement: 자동화율
    category: calculation
    applies_to: ValueMetrics.hero() automation-rate
    trigger: GET /metrics/hero
    logic: >
      승인 = kind approved, letter A, subkind가 gate 또는 autonomous인 사건(단계 게이트 승인만). 계획 승인(subkind plan-approval)과 요약 확인(summary-confirmation)은
      같은 kind·letter라도 넣지 않는다(리뷰 R-01). 자동 승인 = 그중 subkind autonomous. 사람 승인 = 그중 subkind gate이고 isHumanDecision이 참인 것.
      변경 요청·답은 넣지 않는다. 미확인 사람의 승인도 사람 승인이다.
      주별 점 = 자동 승인 ÷ (자동 승인 + 사람 승인)(분모 0이면 null). 8주 value = Σ자동 ÷ Σ(자동 + 사람).
      분모 합이 0이면 value null, emptyReason no-approvals
    violation: 고정 입력 시험 실패(AC2.1.3 자동 승인 3, 사람 승인 5 → 0.375; 같은 입력에 사람 계획 승인 2건을 더해도 0.375), AC2.1.4 승인 없는 주 null
    source: FR2.1, AC2.1.3, AC2.1.4, AC2.1.9
  - id: BR88.5
    statement: 비용
    category: calculation
    applies_to: ValueMetrics.hero() cost, CostLedger.weekly
    trigger: GET /metrics/hero
    logic: >
      CostLedger.weekly(weekStarts: 여덟 weekStart, lastDay: now의 서버 시간대 날짜)로 주별 아는 금액 합(센트)을 얻는다. 주 i의 날짜 범위 = weekStarts[i] ~ 그 주 일요일,
      마지막 주는 weekStarts[7] ~ lastDay(그 뒤 날짜에 끝난 단계는 어느 주에도 넣지 않음). 포함 규칙은 U5 summary({ level: 'org', from, to })와 같다:
      모든 인텐트(진행 중 포함)의 단계 비용 중 끝난 날짜(서버 시간대)가 범위 안인 것, 금액 모르는 단계는 0으로 더하지 않고 unknownCount에 셈 —
      그래서 주 하나의 합은 그 주를 기간으로 고른 U5 비용 화면의 합계와 같다(리뷰 R-02). 응답은 { snapshotId, hasCostEver, weeks[] }(C20). 점 = 그 주 센트를 달러 글자("12.34")로. value = 여덟 주 센트의 합을 달러 글자로(점의 합과 같음).
      isEstimate true. 스냅샷에 비용 기록이 한 번도 없으면(hasCostEver false) value·points 모두 null, emptyReason no-cost-ever.
      기록은 있으나 8주에 없으면 value "0.00", points 여덟 "0.00"(빈 이유 없음)
    violation: 고정 입력 시험 실패(AC2.1.6 value = 점의 합, 기록 0건 → 정보 없음, 8주에 없음 → "0.00", 주 하나의 합 = 같은 기간 summary 합계, lastDay 뒤 비용 제외)
    source: FR2.1, AC2.1.6
  - id: BR88.6
    statement: 다시 계산과 캐시
    category: policy
    applies_to: ValueMetrics 캐시 슬롯
    trigger: GET /metrics/hero
    logic: >
      캐시는 하나: 키 (snapshotId, 사람 매핑 버전, 이번 주 weekStart). 캐시에 넣는 것은 다 지난 앞 일곱 주(weeks[0]~weeks[6], 끝이 weeks[7].startMs ≤ now)의
      주별 경과·대기, 결정 수, 비용뿐이다 — 이 값은 같은 스냅샷·매핑 안에서 now와 상관없다.
      마지막 주(weeks[7]~now)는 요청마다 새로 계산한다(진행 중 실행, now 뒤 시각으로 적힌 기록이 시간이 지나 들어오는 경우 포함, 리뷰 R-03).
      어떤 주에도 now 뒤의 시간·결정·비용은 넣지 않는다. 키 하나라도 다르면 버리고 새로 계산한다.
      기존 U8 응답(/reports/summary, /analytics/*)과 그 캐시는 건드리지 않는다
    violation: 캐시 시험 실패(같은 키 두 번째 요청은 앞 일곱 주를 다시 계산 안 함, 같은 주 안에서 now가 지나면 진행 중 실행 경과와 now 뒤로 적혔던 결정이 마지막 주에 들어옴, 매핑 바꾸면 추적률 다시 계산)
    source: C19, NFR1, NFR7
  - id: BR88.7
    statement: 한 스냅샷에서 읽기와 입력 검사
    category: validation
    applies_to: GET /metrics/hero 경로, ValueMetrics
    trigger: 요청
    logic: >
      쿼리는 timeZone 하나만 받는다. 다른 이름이 있으면 400 INVALID_INPUT(details.fields만), timeZone이 서버 시간대와 다르면 400.
      지난 U8 순서대로 id = 지금 snapshotId → U4 문·U5 문 await → 모든 답의 snapshotId가 id와 같은지 비교 → 그 뒤 await 없이 계산. 다르면 처음부터, 5번 넘으면 409 READ_IN_PROGRESS.
      응답은 cache-control no-store, meta.timeZone. 사람 이름·이메일은 싣지 않는다(수만 실음)
    violation: 경로 시험 실패(모르는 쿼리 400, 다른 시간대 400, 스냅샷 바뀜 재시도·409, no-store, 이름 없음)
    source: C19, NFR2, NFR7
  - id: BR89.1
    statement: 대시보드 배치
    category: policy
    applies_to: DashboardPage(U3)
    trigger: 대시보드 열기
    logic: >
      기록이 있으면(인텐트 또는 프로젝트가 하나 이상) 위에서부터: 제목 → 핵심 지표 영역(숫자 자리 dashboard.hero) → 안내 카드(BR89.2 조건일 때) → 지난 요약 카드 → 최근 의사결정 → 조직 표.
      지난 카드·표의 값·뜻·순서는 그대로(FR2.4). 기록이 하나도 없으면(인텐트·프로젝트 0개) 핵심 지표 영역을 그리지 않고, 지난 "기록 없음" 안내 자리에 안내 카드만 그린다(닫음 표시와 상관없이, Q2 A).
      실제 모드 출처 없음일 때 앱 위쪽에 나오는 U2 첫 실행 알림은 그대로 둔다. 그때 대시보드 안내 카드도 AC2.2.1대로 버튼 셋을 모두 보인다 —
      U2 알림은 모든 화면 위에 뜨는 앱 알림이고 안내 카드는 대시보드의 내용이라, 지난 EmptyGuide처럼 카드를 빼면 AC2.2.1(출처 없음 → 안내 카드)을 지킬 수 없다.
      Q2 A의 "하나로 합침"은 대시보드 안의 두 안내(지난 기록 없음 안내와 새 안내 카드)를 합친다는 뜻으로 읽었다(리뷰 R-04). dashboard.hero를 채우는 단위가 없으면 그 자리는 그리지 않는다(C26 기존 규칙)
    violation: 화면 시험·끝-끝 실패(AC2.3.1 같은 스냅샷에서 지난 카드·표 값 같음, 히어로 아래), 빈 기록 화면 시험
    source: FR2.4, AC2.3.1, AC2.2.1, C26
  - id: BR89.2
    statement: 안내 카드를 보일 때와 버튼
    category: policy
    applies_to: OnboardingCard(U3)
    trigger: 대시보드 그리기, 닫기
    logic: >
      실제 모드: 등록 출처가 0개이거나 인텐트가 3개 미만이면 보인다. 출처 수를 아직 모르면(U2 상태 불러오는 중) 인텐트 수만으로 정한다.
      샘플 모드: 인텐트가 3개 미만일 때만 보인다(샘플 기본 데이터 9개에서는 안 보임).
      이 브라우저에서 닫았으면(localStorage atlas.onboarding.dismissed = "1") 보이지 않는다 — 기록이 0개인 경우(BR89.1)는 예외로 늘 보인다.
      버튼: [출처 등록] → /settings, [샘플 모드 켜기](실제 모드에서만) → 샘플 모드로 설정 저장 뒤 상태 다시 읽기, [시연 시작] → 숫자 자리 dashboard.onboarding.demo(U7이 채움, 없으면 그 버튼 없음).
      [닫기]를 누르면 표시를 쓰고 카드를 숨기며 포커스를 "핵심 지표" 제목(tabindex -1)으로 옮긴다. localStorage를 쓸 수 없으면 이번 화면에서만 숨긴다(오류를 띄우지 않음)
    violation: 화면 시험 실패(AC2.2.1 실제 모드 버튼 셋, AC2.2.3 샘플 모드 버튼 둘·9개면 없음, AC2.2.2 닫고 새로 고침 → 안 보임, 포커스)
    source: FR2.3, AC2.2.1, AC2.2.2, AC2.2.3
  - id: BR89.3
    statement: 핵심 지표 카드 넷과 글자
    category: policy
    applies_to: HeroSlot(U8 화면, dashboard.hero 채움)
    trigger: GET /metrics/hero 응답
    logic: >
      카드 순서 human-share, cost, trace-rate, automation-rate(C25 HeroMetricCard). 영역 머리: "핵심 지표"(h2) + "최근 8주 · <샘플 데이터|실제 데이터> · 서버 시간대 <timeZone>".
      비율 표시: 100을 곱해 소수 첫째 자리에서 반올림, ".0"은 지움(25%, 37.5%). 시간: 소수 첫째 자리, ".0" 지움(2.5시간, 10시간). 비용: "$" + 글자 그대로.
      보조 글자: 사람 차례 "사람을 기다린 시간 {n}시간 / 전체 {d}시간", 비용 "8주 합계", 추적률 "결정 {d}건 중 {n}건 책임자 확인", 자동화율 "승인 {d}건 중 {n}건 자동 진행".
      뜻 한 줄: "전체 경과 중 사람 차례", "단계가 끝난 날 기준", "결정마다 책임자가 남음", "단계 승인 중 자동". 비용 라벨은 "비용 (추정)".
      value null이면 큰 숫자 "—"와 보조 글자 자리에 이유: no-runs "이 기간에 단계 실행이 없습니다", no-human-decisions "이 기간에 사람 결정이 없습니다",
      no-approvals "이 기간에 승인 기록이 없습니다", no-cost-ever는 카드 status no-cost("비용 정보 없음" + U5 기존 정보 없음 문구). 모르는 emptyReason 값은 "알 수 없음".
      스파크라인 점: 비율은 퍼센트 수, 비용은 달러 수, null은 빈 점. 마지막 점은 weeks[7].partial이면 속 빈 점 + "이번 주, 진행 중".
      [표로 보기] 하나가 표 하나(행 = 주 8개, 열 = 지표 넷, null = "기록 없음", 마지막 행 이름 "이번 주(진행 중)")를 펼치고 포커스를 표 제목으로.
      ko·en 문구 모두 둔다
    violation: 화면 시험 실패(AC2.1.1 카드 넷·점 여덟·뜻 한 줄, AC2.1.4·AC2.1.9 "—"와 이유, AC2.1.5 이번 주, AC2.1.6 추정·정보 없음·$0.00, AC2.1.8 "25%"와 보조 글자)
    source: FR2.1, FR2.2, AC2.1.1, AC2.1.4, AC2.1.5, AC2.1.6, AC2.1.8, AC2.1.9
  - id: BR89.4
    statement: 불러오기·오류·다시 읽기
    category: policy
    applies_to: HeroSlot
    trigger: 대시보드 열기, 상태 폴링
    logic: >
      요청 하나(/metrics/hero)로 카드 넷을 채운다. 응답 전에는 넷 모두 status loading. 실패(409 포함)면 넷 모두 status error와 영역 아래 [다시 시도] 하나 — 대시보드의 나머지는 그대로 그린다.
      앱 틀의 스냅샷 dataVersion이 바뀌면 다시 부른다(지난 자리 부품과 같음). 다시 부르는 동안에는 지난 값을 그대로 보이고(U3 useRequest의 stale과 같은 방식),
      loading은 첫 요청에만 보인다. 다시 부르기가 실패하면 지난 값을 버리고 error로 간다(오래된 숫자를 새것처럼 보이지 않게, 리뷰 R-05). 자동 재시도는 없다
    violation: 화면 시험 실패(첫 요청 불러오는 중, 다시 읽는 중 지난 값 유지, 오류·다시 시도, 다시 읽기 뒤 새 값)
    source: FR2.1, C19
```

## 요약

| ID | 규칙 | 종류 |
|---|---|---|
| BR88.1 | 지금 모드 모든 인텐트, 서버 시간대 월요일 시작 8주(마지막은 오늘까지), 구간은 주 경계로 자름 | 계산 |
| BR88.2 | 사람 차례 = 실행마다 합친 사람 대기 ÷ 전체 경과(U8 기간 경과와 같은 실행) | 계산 |
| BR88.3 | 추적률 = personId 있는 사람 결정 ÷ 사람 결정 | 계산 |
| BR88.4 | 자동화율 = 자동 승인 ÷ (자동 승인 + 사람 승인) | 계산 |
| BR88.5 | 비용 = 주별 아는 금액 합, 정보 없음·$0.00 구분 | 계산 |
| BR88.6 | 캐시 (스냅샷, 매핑 버전, 이번 주), 진행 중 실행은 요청마다 | 정책 |
| BR88.7 | 쿼리 검사, 한 스냅샷 읽기·409, no-store, 이름 없음 | 검증 |
| BR89.1 | 제목 → 핵심 지표 → 안내 카드 → 지난 카드·표; 기록 0개면 안내 카드만 | 정책 |
| BR89.2 | 안내 카드 조건(실제: 출처 0 또는 인텐트 < 3, 샘플: 인텐트 < 3), 버튼, 닫기 | 정책 |
| BR89.3 | 카드 넷의 숫자·보조 글자·뜻·빈 이유·스파크라인·표로 보기 | 정책 |
| BR89.4 | 한 요청, 불러오는 중·오류·다시 시도, 다시 읽기 | 정책 |
