# 비즈니스 규칙 — u23-value-server

> 입력: `inception/user-stories/stories.md`(US1.1·1.2, US2.1~2.3, US3.1~3.3, US4.1, US5.2, US12.1의 AC), `inception/requirements-analysis/requirements.md`(FR1~FR4·FR12, NFR6·NFR7), `inception/contract-design/contract-summary.md`(C40·C41·C44·C47), `inception/domain-design/components.md`·`decisions.md`(ADR-001·003·006), `inception/refined-mockups/mockups.md`, 이 단위의 `entities.md`·`functional-design-questions.md`(수식 확정 근거), 기존 코드(히어로 `human-share` 분자·분모, `HERO_WEEK_COUNT`).
>
> **FD가 확정한 수식 4건**은 BR211.1(지렛대)·BR213.1(절감)·BR215.2~215.3(보증 ②③)이고, 기간은 BR214.1(최근 8주)이다. 근거는 질문 파일.

```yaml
rules:
  # --- 지렛대 (FR1) ---
  - id: BR211.1
    statement: 지렛대 배수는 전체 경과 시간을 사람 차례 시간으로 나눈 값이다
    category: calculation
    applies_to: LeverageFacts
    trigger: 파생 지표 조회
    logic: >
      IF humanHours > 0 THEN multiplier = totalHours / humanHours, available = true
      ELSE available = false (배수·시간 필드 없음)
    violation: 분모 0에서 계산하면 무한대가 나가므로 available=false로 떨어진다
    source: FR1.1 (가치 자료 3.1의 제안 수식 — 기존 사람 차례 %의 역수 프레임)
  - id: BR211.2
    statement: 사람 차례 시간과 전체 경과 시간은 기존 히어로 human-share 지표가 쓰는 값과 같은 원천·같은 기간을 쓰고, 밀리초를 시간으로 바꾸는 변환도 같은 함수를 쓴다
    category: constraint
    applies_to: LeverageFacts
    trigger: 계산
    logic: >
      IF 시간 값이 필요 THEN 기존 시간 규칙(사람 대기 구간 합·경과 합)과 같은 함수를 쓴다;
      조직 범위의 기간은 기존 8주 창, intentKey 범위는 그 인텐트의 전체 기간(검토 R-01의 범위 규칙과 같은 기준);
      밀리초 → 시간 변환은 기존 시간 상수를 그대로 쓰고(검토 R-04), 반올림은 하지 않는다 —
      표시 자리수는 화면 몫이고 배수 계산은 변환 전 값으로 한다
    violation: 같은 화면의 두 숫자(27.7%와 ×배수)가 서로 어긋나거나 반올림 누적 오차가 생긴다
    source: FR1.4 (기존 지표 불변 + 파생만 추가)
  - id: BR211.3
    statement: 기존 "사람 차례 %" 지표의 값·의미·계산은 바뀌지 않는다 — 지렛대는 새 필드로만 더해진다
    category: constraint
    applies_to: 기존 히어로 응답
    trigger: 구현
    logic: IF 히어로 응답을 넓힌다 THEN 선택 필드 추가만 하고 기존 필드·필수 필드 목록은 그대로 둔다
    violation: NFR7 호환 위반 — 기존 시험이 깨진다
    source: FR1.4, NFR7
  # --- 결과물 규모 (FR1.2) ---
  - id: BR212.1
    statement: 결과물 규모는 완료 인텐트 수·완료 단위 수·상위/하위 FR 수·NFR Met 수이고, 전부 기존 서버 값의 재조합이다
    category: calculation
    applies_to: ScaleFacts
    trigger: 파생 지표 조회
    logic: IF 규모가 필요 THEN 기존 계층·추적 집계에서 읽어 모은다 (새 수집·새 기록 해석 없음)
    violation: 새 수집이 생기면 FR1.2·NFR1 전제가 깨진다
    source: FR1.2 (AC1.2.1~1.2.2)
  - id: BR212.2
    statement: 추적 데이터가 없는 범위에서는 FR·NFR Met 조각만 빠지고 나머지 규모 숫자는 보인다
    category: policy
    applies_to: ScaleFacts
    trigger: 추적 집계 없음
    logic: IF 추적 값 없음 THEN topFr·subFr·nfrMet 생략, completedIntents·completedUnits는 유지
    violation: 전부 생략하면 규모 주장이 사라진다
    source: FR1.2 (AC1.2.3)
  - id: BR212.3
    statement: 시험 수·커버리지(testMetrics)는 두 값이 함께 있을 때만 규모에 더해지고, 없으면 그 조각만 조용히 빠진다
    category: policy
    applies_to: ScaleFacts
    trigger: 스냅샷의 선택 필드 존재 여부
    logic: IF 스냅샷에 testMetrics 있음 THEN 규모에 함께 더함 ELSE 그 조각 생략 (다른 지표 영향 없음)
    violation: 부분 값이 나가면 계약 C45의 "함께 있거나 함께 없음"이 깨진다
    source: FR11.1 (U29 채택 시에만 값이 존재), NFR6
  # --- 기준선 (FR2.1·FR2.4) ---
  - id: BR213.4
    statement: 기준선은 세 값(시간당 단가·통화·상위 FR당 시간)이 모두 양수·목록 값일 때만 저장된다
    category: validation
    applies_to: Baseline
    trigger: 저장 요청
    logic: >
      IF hourlyRate > 0 AND hoursPerTopFr > 0 AND currency ∈ {USD, KRW} THEN 저장하고 updatedAt을 올린다
      ELSE 거절하고 필드별 사유(not-a-number | not-positive | unknown-currency)를 돌려준다
    violation: 0·음수·알 수 없는 통화가 저장되면 절감 수식이 무의미해진다
    source: FR2.1a (AC2.1.2~2.1.3, 계약 C41)
  - id: BR213.5
    statement: 기준선은 현재 데이터 모드의 구역에만 저장·조회되고, 모드 간에 섞이지 않는다
    category: constraint
    applies_to: Baseline
    trigger: 저장·조회
    logic: IF 모드가 real THEN baseline 구역, IF demo THEN baseline-demo 구역 — 다른 모드의 값은 영향받지 않는다
    violation: 실제 값이 시연에 새거나 그 반대가 된다
    source: FR2.4 (AC2.3.1~2.3.3), NFR5
  - id: BR213.6
    statement: 샘플 모드에는 지어낸 기준선 기본값이 미리 있어 같은 기능이 보인다
    category: policy
    applies_to: Baseline
    trigger: 샘플 모드 첫 조회
    logic: IF demo 구역이 비어 있음 THEN 지어낸 기본값으로 응답 (실제 사내 값 아님)
    violation: 시연에서 절감 카드가 늘 미입력 안내로만 보인다
    source: FR12.1 (AC12.1.1), NFR4
  # --- 절감 추정 (FR2.2) ---
  - id: BR213.1
    statement: 절감 추정액은 (상위 FR 달성 수 × 기준선 FR당 시간 − 사람 차례 시간) × 시간당 단가이고, 두 입력은 반드시 같은 범위에서 읽는다
    category: calculation
    applies_to: SavingsEstimate
    trigger: 기준선이 있는 상태의 파생 지표 조회
    logic: >
      범위 통일(검토 R-01): FR 달성 수와 사람 시간은 같은 범위여야 한다. 추적 단위의 문은
      8주 창의 FR 수를 주지 않고 누적 집계만 주므로, **절감은 누적 범위로 통일한다** —
      topFrMet = 누적 상위 FR 달성 수, humanHoursCumulative = 같은 범위(전체 기간)의 사람 차례 시간 합.
      savedHours = topFrMet × baseline.hoursPerTopFr − humanHoursCumulative;
      amountCents = round(savedHours × baseline.hourlyRate × 100)   # 단위 변환(검토 R-04): 주 단위 → 센트, 정수 반올림(half-up)
      IF amountCents > 0 THEN state = estimated ELSE state = non-positive
      intentKey 범위에서는 그 인텐트의 누적 값(그 인텐트의 FR 달성 수와 그 인텐트의 사람 시간 전체)을 쓴다.
    violation: 범위가 다르면 오래된 FR이 8주 사람 시간과 대비돼 절감이 부풀어 오른다; 음수를 긍정 주장으로 꾸미면 FR3.2a 위반
    source: FR2.2 (가치 자료 3.2의 제안 수식 + 계약 Q7 A의 FR 단위 확정)
  - id: BR213.8
    statement: 절감의 누적 범위는 리드 문장·히어로의 8주 창과 다르므로, 응답은 절감이 누적 기준임을 범위 표시로 함께 준다
    category: policy
    applies_to: SavingsEstimate
    trigger: state = estimated
    logic: IF 절감을 응답한다 THEN basis에 범위 항목(누적, 또는 그 인텐트)을 포함해 화면이 "누적 기준"을 밝힐 수 있게 한다
    violation: 사용자가 절감을 8주 수치로 오해한다
    source: 검토 R-01 (범위 통일의 귀결 — 과장 방지 FR3.2a의 연장)
  - id: BR213.2
    statement: 기준선이 없으면 절감은 계산하지 않고 안내 상태(unset)로만 응답한다
    category: policy
    applies_to: SavingsEstimate
    trigger: 기준선 미입력
    logic: IF 기준선 없음 THEN state = unset (금액·근거 필드 없음) — 오류가 아니다
    violation: 오류·빈칸이 나가면 AC2.2.2 위반
    source: FR2.3 (AC2.2.2)
  - id: BR213.3
    statement: 기준선 통화가 비용 데이터의 통화(USD)와 다르면 환산하지 않고 통화 불일치 상태로 응답한다
    category: policy
    applies_to: SavingsEstimate
    trigger: baseline.currency ≠ USD
    logic: IF 통화 불일치 THEN state = currency-mismatch (금액 없음) — 환율 추정 금지
    violation: 틀린 환산이 정직한 안내보다 나쁘다
    source: FR2.1a (AC2.1.4)
  - id: BR213.7
    statement: 절감 응답은 항상 계산 근거 항목(basis)을 함께 주고, 각 항목은 원 값과 단위만 담는다
    category: policy
    applies_to: SavingsEstimate
    trigger: state = estimated
    logic: >
      IF 추정 성립 THEN basis = [FR 달성 수(count), 기준선 FR당 시간(hours), 사람 시간(hours),
      시간당 단가(cents — 기준선의 주 단위 값 × 100, 검토 R-04의 변환과 같은 규칙), 절감 시간(hours), 범위(BR213.8)]
    violation: 근거 없는 금액은 "추정" 주장을 검증 불가로 만든다; 단가 단위가 금액과 어긋나면 근거가 계산을 설명하지 못한다
    source: FR2.2 (AC2.2.1), 계약 C40(표시 형식은 화면 몫)
  - id: BR213.9
    statement: 통화 소수 자릿수 때문에 센트 변환은 USD에만 적용된다 — KRW 기준선은 통화 불일치로 먼저 끝난다
    category: constraint
    applies_to: SavingsEstimate
    trigger: 금액 변환
    logic: >
      IF baseline.currency ≠ USD THEN state = currency-mismatch로 먼저 끝나므로(BR213.3) amountCents 변환에 도달하지 않는다;
      따라서 ×100 변환은 USD(소수 2자리)에만 쓰이고, 다른 통화의 자릿수 문제는 발생하지 않는다
    violation: KRW에 ×100을 적용하면 금액이 100배로 나간다
    source: 검토 R-04 (BR213.3과의 관계 명시)
  # --- 리드 문장 (FR3) ---
  - id: BR214.1
    statement: 리드 문장의 기간은 기존 히어로 지표와 같은 최근 8주 고정이다
    category: constraint
    applies_to: LeadFragment
    trigger: 조각 계산
    logic: IF 기간이 필요 THEN 기존 8주 창을 그대로 쓴다 (보고 기간과 연동하지 않는다)
    violation: 문장과 바로 아래 카드 숫자가 어긋난다
    source: FR3.3 (목업 Q4 A)
  - id: BR214.2
    statement: 각 조각은 분모가 성립할 때만 available=true이고, 서버는 원 값만 준다
    category: calculation
    applies_to: LeadFragment
    trigger: 조각 계산
    logic: >
      people: 활동 인원 수(산출 불가면 false) / completed: 완료 인텐트 수(0이면 false)
      involvement: 사람 차례 비율(경과 0이면 false) / cost: 기간 비용 합(비용 기록 전무면 false)
      decisions: 결정 수(0이면 false)
    violation: 성립하지 않은 조각이 문장에 들어가면 과장이 된다
    source: FR3.2a (AC3.2.3~3.2.4)
  - id: BR214.3
    statement: 결정 추적률이 100% 미만이면 "전부 추적 가능" 주장을 쓰지 않고 추적률을 함께 알리는 단서를 붙인다
    category: policy
    applies_to: LeadFragment (decisions)
    trigger: 추적률 < 100%
    logic: IF 추적률 = 100% THEN note = full-trace ELSE note = partial-trace (화면이 문구를 가름)
    violation: 가치 주장이 검증에서 뒤집힌다
    source: FR3.2a (AC3.2.1)
  - id: BR214.4
    statement: 비용에 누락 단서가 있으면 비용 조각에 단서 표시를 붙인다
    category: policy
    applies_to: LeadFragment (cost)
    trigger: 비용 집계에 누락 단서
    logic: IF 일부 인텐트 비용 정보 없음 THEN note = cost-caveat
    violation: 비용 숫자가 전체인 것처럼 읽힌다
    source: FR3.2a (AC3.2.2)
  - id: BR214.5
    statement: 모든 조각이 성립하지 않으면 리드 문장 데이터는 빈 조각 묶음으로 응답하고 오류를 내지 않는다
    category: policy
    applies_to: LeadFragment
    trigger: 전 조각 available=false
    logic: IF 성립 조각 0개 THEN fragments는 전부 available=false로 응답 (화면이 생략·안내를 고른다)
    violation: 데이터 없는 범위에서 화면이 깨진다
    source: AC3.2.5, NFR6
  # --- 거버넌스 보증 (FR4) ---
  - id: BR215.1
    statement: 결정 추적률은 기존 대시보드 지표를 그대로 쓴다 — 새 판정 없음
    category: constraint
    applies_to: AssuranceItem (decision-trace)
    trigger: 보증 계산
    logic: IF 추적률이 필요 THEN 기존 히어로 trace-rate 계산을 재사용한다
    violation: 같은 이름의 두 숫자가 달라진다
    source: FR4.3 ①, 계약 C44 (u8 문 노출)
  - id: BR215.2
    statement: 실명 승인자 비율은 사람이 한 게이트 승인 중 승인자가 사람 디렉터리에 연결된 비율이다
    category: calculation
    applies_to: AssuranceItem (named-approver)
    trigger: 보증 계산
    logic: >
      기존 필드로 확정(검토 R-05):
      분모 = 결정 종류가 게이트 승인이고 subkind가 gate이며 actorKind가 human인 이벤트 수
      (subkind가 autonomous인 자동 승인은 사람 승인이 아니므로 분모에서 제외 — "실명" 주장의 대상이 아니다);
      분자 = 그중 personId가 있고 personBasis가 mapping인 수
      (personBasis가 git인 추정 연결과 unresolved는 분자에서 제외 — 매핑표로 확인된 실명만 센다);
      IF 분모 = 0 THEN available = false
    violation: 새 판정 규칙을 만들면 FR4.3의 "판정 신설 없음"에 걸리고, 추정 연결을 실명으로 세면 주장이 과장된다
    source: FR4.3 ② (기존 U4 이벤트 필드의 새 집계 — 필드 조건은 검토 R-05로 확정)
  - id: BR215.3
    statement: 리뷰 지적 처리율은 기록된 지적 처분 중 처분 종류를 알아볼 수 있는(열거 값으로 해석되는) 비율이다
    category: calculation
    applies_to: AssuranceItem (finding-disposition)
    trigger: 보증 계산
    logic: >
      실제 데이터 기준 확정(검토 R-02): 기록된 처분의 status는 네 열거 값으로 해석되거나(accepted-risk,
      fix-requested, changed-after-review, approved-autonomously) 해석 불가(null)다. "거절"에 해당하는
      값은 없으므로 FR4.3의 "수락/수정/거절"은 **"처분이 기록되고 그 종류를 알아볼 수 있음"**으로 읽는다.
      분모 = 모든 게이트 승인의 findingDispositions 항목 수;
      분자 = 그중 처분 종류가 네 열거 값 중 하나로 해석되는 항목 수(해석 불가는 분자에서 제외);
      네 값은 전부 분자에 든다(approved-autonomously·changed-after-review도 기록된 처리 결과다);
      원문만 있고 항목으로 파싱되지 않은 승인(dispositionsRaw만 있는 경우)은 **분모에서 제외**한다 —
      처분 수를 셀 수 없으므로 비율을 왜곡한다;
      IF 분모 = 0 THEN available = false
    violation: 분자 조건을 못 박지 않으면 비율이 늘 100%거나 구현마다 달라진다
    source: FR4.3 ③ (기존 dispositions 데이터의 새 집계 — 열거 값 대응은 검토 R-02로 확정)
  - id: BR215.4
    statement: 요구사항 사슬 연결률은 추적 단위(U9)의 기존 집계를 그대로 읽는다 — 이 단위에서 재계산하지 않는다
    category: constraint
    applies_to: AssuranceItem (chain-link)
    trigger: 보증 계산
    logic: IF 연결률이 필요 THEN 추적 단위의 문에서 읽는다
    violation: 추적 상태의 단일 원천이 둘이 된다
    source: FR4.3 ④, ADR-006
  - id: BR215.6
    statement: 보증 네 항목의 pct는 0~100 백분율 값이다 — 비율(0~1)로 주지 않는다
    category: calculation
    applies_to: AssuranceItem
    trigger: 보증 계산
    logic: >
      pct = numerator / denominator × 100 (재검토 지적 — 같은 응답의 Delta.pct와 같은 단위);
      기존 지표(추적률 등)가 0~1 비율로 오면 ×100 해서 담는다 — 반올림은 하지 않고 화면이 자리수를 정한다
    violation: 같은 응답에 비율과 백분율이 섞여 화면이 100배 틀린 값을 보인다
    source: 계약 C40 (Delta.pct와의 단위 정합)
  - id: BR215.5
    statement: 보증 네 항목 중 분모가 빈 항목은 그 항목만 available=false로 떨어지고 카드와 나머지 항목은 응답된다
    category: policy
    applies_to: AssuranceItem
    trigger: 분모 0
    logic: IF 한 항목의 분모 0 THEN 그 항목만 available=false
    violation: 항목 하나 때문에 보증 카드 전체가 사라진다
    source: FR4.1 (AC4.1.3), NFR6
  # --- 델타·좋은 방향 (FR5.2) ---
  - id: BR216.1
    statement: 델타를 주는 지표는 좋은 방향(goodDirection)을 함께 준다 — 비용은 감소가 좋음, 완료·추적·지렛대는 증가가 좋음
    category: calculation
    applies_to: 델타를 담은 응답 필드
    trigger: 델타 계산
    logic: >
      IF 지표가 비용 THEN goodDirection = down ELSE goodDirection = up;
      보고 기간 응답(C47)에도 같은 기준으로 선택 필드를 더한다
    violation: 비용 증가가 긍정색으로 보이는 오독(UI 자료 1.1의 문제)이 남는다
    source: FR5.2 (AC5.2.2, 계약 Q2 A·C47)
  - id: BR216.2
    statement: 지렛대 델타의 비교 기간은 직전 8주이고, 변화율은 백분율 값으로 준다
    category: calculation
    applies_to: leverage.delta (계약 C40)
    trigger: 지렛대 계산
    logic: >
      계약이 U23·U25로 넘긴 비교 기간 정의를 여기서 확정한다(검토 R-03):
      current = 최근 8주 창의 배수, previous = 그 직전 8주 창(같은 길이, 겹치지 않음)의 배수;
      pct = (current − previous) / previous × 100  (백분율 값 — 칩이 절댓값 반올림해 표기)
    violation: 개발자가 비교 기간을 추측해 구현하고, 보고 화면과 기준이 어긋난다
    source: 계약 C40 열린 항목 (히어로 델타의 비교 기간 — U23 몫)
  - id: BR216.3
    statement: 델타 상태는 직전 기간의 성립 여부와 변화량으로 판정한다 — 분모 불성립은 신규, 변화 0은 변화 없음
    category: calculation
    applies_to: leverage.delta
    trigger: 델타 계산
    logic: >
      IF 직전 8주 창의 배수가 없음(그 기간에 사람 시간 0 또는 경과 0) THEN state = new (pct 없음)
      ELSE IF current = previous THEN state = none
      ELSE IF current > previous THEN state = up ELSE state = down;
      현재 창의 배수 자체가 없으면(available = false) delta 필드를 생략한다;
      **intentKey 범위에서는 delta 필드를 생략한다**(재검토 지적) — 그 범위의 지렛대는 인텐트 전체 기간이라
      비교할 직전 8주 창이 없고, 인텐트 하나의 전후 기간을 가르는 기준도 정해져 있지 않다
    violation: 분모 0에서 무한대·NaN이 나가거나, 화면이 상태를 추측한다
    source: 계약 C40 Delta enum (AC5.1.3의 분모 불성립 표기와 같은 기준)
  # --- 캐시·호환·보안 ---
  - id: BR217.1
    statement: 파생 지표 응답은 스냅샷 id·사람 매핑 버전(U4 view의 mappingVersion)·현재 모드 기준선의 updatedAt·데이터 모드, 그리고 조직 범위는 히어로의 현재 주 시작일(인텐트 범위는 인텐트 키)을 키로 캐시하고, 캐시 없이 매 요청 계산하지 않는다
    category: constraint
    applies_to: ValueMetricsEngine 캐시
    trigger: 조회
    logic: >
      IF 키 성분이 모두 같음 THEN 캐시 결과 재사용 ELSE 다시 계산;
      성분은 "새 스냅샷 없이도 답을 바꾸는 것" 전부다 — 사람 매핑 수정(personId·personBasis 재연결 → 보증 ①②·리드 decisions 단서),
      기준선 저장(절감), 모드 전환, 주 경계 넘김(조직 범위의 8주 창이 한 주 밀림 → 지렛대·리드).
      매핑 버전과 주 시작일은 히어로 캐시 키(snapshotId | mappingVersion | weekStart)와 같은 성분이라
      같은 화면의 두 숫자가 어긋나지 않는다(BR211.2·BR215.1)
    violation: 기준선 저장·모드 전환·사람 매핑 수정·주 경계 넘김 뒤에도 옛 값이 나가 히어로와 어긋난다
    source: ADR-001 (도메인 설계 검토 R-04), 코드 생성 검토 R-01(매핑 버전·주 시작일 추가)
  - id: BR217.2
    statement: 여러 단위의 문을 읽는 동안 스냅샷 id가 바뀌면 다시 읽고, 반복 실패하면 읽는 중 오류로 답한다
    category: policy
    applies_to: ValueMetricsEngine
    trigger: 조회 중 스냅샷 교체
    logic: IF id 확인 → await → 재확인에서 불일치 THEN 재시도, 5회 실패 시 읽는 중 오류(기존 규칙과 동일)
    violation: 서로 다른 스냅샷의 값이 한 응답에 섞인다
    source: NFR6, 기존 U8 일관성 규칙
  - id: BR217.5
    statement: 인텐트 범위 조회는 그 인텐트의 값만 계산하고, 알 수 없는 인텐트 키는 찾을 수 없음으로 답한다
    category: policy
    applies_to: C40 조회
    trigger: intentKey 질의
    logic: >
      IF intentKey가 스냅샷에 없음 THEN 404 NOT_FOUND(C1 오류 모양) — 빈 값으로 성공 응답하지 않는다;
      있으면 그 인텐트 범위로 계산한다(검토 R-06): completedIntents는 그 인텐트가 완료면 1 아니면 0,
      people은 그 인텐트에 활동 기록이 있는 인원 수, involvement·cost·decisions는 그 인텐트의 값,
      보증 ①~④도 그 인텐트의 분모·분자, 지렛대·절감은 그 인텐트 전체 기간(BR211.2·BR213.1)
    violation: 없는 인텐트에 0으로 채운 응답이 나가면 화면이 "값 0"을 사실로 보인다
    source: 계약 C40 (오류 규칙), 검토 R-06
  - id: BR217.3
    statement: 응답에는 사람 이름·기록 원문이 들어가지 않는다 — 수·비율·열거 값만 담는다
    category: constraint
    applies_to: C40·C41 응답
    trigger: 응답 생성
    logic: IF 응답을 만든다 THEN 숫자·열거·ISO 시각만 — 개인정보·원문 금지
    violation: NFR2 위반(로그·응답에 개인정보 금지)
    source: NFR2
  - id: BR217.4
    statement: 기존 응답(히어로·보고·추적)의 필수 필드 목록과 값은 바뀌지 않는다 — 새 필드는 선택 필드로만 더한다
    category: constraint
    applies_to: 기존 계약 파일
    trigger: 구현
    logic: IF 기존 응답을 넓힌다 THEN 선택 필드 추가만, 기존 REQUIRED_FIELDS 불변
    violation: NFR7 위반 — 기존 시험이 깨진다
    source: NFR7 (계약 C47의 호환 규칙)
```

## 규칙 요약

| 그룹 | ID | 요지 |
|---|---|---|
| 지렛대 | BR211.1~211.3 | 배수 = 경과/사람 시간, 기존 지표와 같은 원천·기존 지표 불변 |
| 규모 | BR212.1~212.3 | 기존 값 재조합, 추적 없으면 FR 조각만 생략, 시험 수는 함께-있거나-없음 |
| 기준선 | BR213.4~213.6 | 세 값 양수·목록 검증, 모드별 구역 분리, 샘플 기본값 |
| 절감 | BR213.1~213.3·213.7~213.9 | **누적 범위 통일** + (FR 달성 × 기준선 시간 − 사람 시간) × 단가, 센트 변환(USD만), 미입력·불일치·0 이하 상태, 근거 항목·범위 표시 |
| 리드 문장 | BR214.1~214.5 | 8주 고정, 조각별 성립 플래그, 추적·비용 단서, 전 조각 공백 허용 |
| 보증 | BR215.1~215.6 | ① 기존 재사용, ② 실명 승인 비율(사람 게이트 승인 중 mapping 연결), ③ 지적 처리율(열거 해석 가능 비율, 원문만은 분모 제외), ④ U9 읽기, 분모 0은 항목만 생략, pct는 백분율 값 |
| 델타 | BR216.1~216.3 | 좋은 방향을 서버가 준다(비용은 down), **비교 기간은 직전 8주**, 상태 판정(new·none·up·down), 인텐트 범위는 생략 |
| 캐시·호환·보안·범위 | BR217.1~217.5 | 캐시 키(스냅샷·매핑 버전·기준선 updatedAt·모드·주 시작일 또는 인텐트 키), 스냅샷 일관성, 개인정보 금지, 선택 필드만 추가, 인텐트 범위·404 |

## Assumptions & Open Questions

- 없음. (수식 확정의 근거는 `functional-design-questions.md`의 가정 3건.)
