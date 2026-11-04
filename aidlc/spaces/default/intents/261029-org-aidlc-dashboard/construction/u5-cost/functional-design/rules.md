# 업무 규칙 — U5 비용

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C6, C9, C11, C13, C14), `inception/requirements-analysis/requirements.md`(FR8.1~FR8.5, NFR8), `inception/user-stories/stories.md`(US3.3, US3.4, US2.1·US2.4·US2.5의 비용 칸), U1~U4 `rules.md`(BR1~BR35, 그대로 유효), 이 단계의 `functional-design-questions.md`(Q1 C, Q2 A, Q3 A, Q4 A). 아래 YAML이 기준이다. U5 규칙은 BR36~BR43을 쓴다.

```yaml
rules:
  # BR36 — 단계 비용 읽기 (CostLedger, FR8.1, C14)
  - id: BR36.1
    statement: 비용은 Cost USD 필드가 있는 STAGE_COMPLETED 항목에서만 읽는다
    category: calculation
    applies_to: StageCost
    trigger: 인텐트의 비용을 만들 때 (스냅샷의 감사 기록 항목)
    logic: "사건이 STAGE_COMPLETED이고 Cost USD 필드가 있으면 StageCost 후보다. Cost USD가 없는 STAGE_COMPLETED(초기화 단계, 비용 기록 전 형식)는 비용이 아니고 '끝난 단계'로만 센다(BR37.2). 그 밖의 사건은 비용에 쓰지 않는다. 단계는 그 항목의 Stage 필드다. Unit 필드가 있어도 열쇠로 쓰지 않는다(BR36.2)"
    violation: 해당 없음
    source: FR8.1, C14
  - id: BR36.2
    statement: 한 클론의 같은 단계 비용은 마지막 완료 기록 하나만 센다
    category: calculation
    applies_to: StageCost
    trigger: BR36.1 뒤
    logic: "기록 도구는 한 컴퓨터에서 한 단계에 쓴 비용을 단계 이름 하나의 버킷에 누적해 완료 때마다 다시 적는다(버킷에 단위 구분이 없다). 그래서 (인텐트, 클론, 단계)가 같은 후보가 여럿이면 — Unit 필드가 달라도 — Timestamp가 가장 늦은 것, 같으면 파일 안 순번이 뒤인 것 하나만 StageCost로 쓴다. 가정: 한 클론의 같은 단계 누적값은 줄어들지 않는다. 마지막 값이 앞 값보다 작으면 그래도 마지막 값을 쓰고 meta.nonMonotonicCostStages를 하나 늘린다. 서로 다른 클론(다른 사람·컴퓨터)의 값은 따로 두고 인텐트 합계에서 더한다(BR36.6). 시험 입력: 같은 클론·같은 단계 완료 둘(4.00 → 5.50)은 5.50 하나, Unit만 다른 완료 둘도 마지막 하나, 다른 클론 둘은 합, 줄어드는 값(5.50 → 3.00)은 3.00 + nonMonotonicCostStages 1"
    violation: 해당 없음
    source: FR8.1, 기록 형식(.claude/tools/aidlc-usage.ts 단계 누적값)
  - id: BR36.3
    statement: Cost USD 글자를 센트 정수로 바꾼다
    category: validation
    applies_to: StageCost
    trigger: BR36.2의 StageCost마다
    logic: "앞뒤 공백을 지운 값이 정규식 `^\\d+(\\.\\d{1,2})?$`에 맞으면(예 4.76, 5, 0.4, 007.50) 부동소수 없이 글자로 센트를 만든다(4.76 → 476, 0.4 → 40, 007.50 → 750). `5.`, `.5`, `4.761`은 맞지 않는다(기록 도구는 toFixed(2)만 쓴다). 만든 센트가 10^10을 넘거나 안전 정수가 아니어도 깨진 값이다(NFR6.47). 'null'이면 costCents = null, priceKnown = unknown. 그 밖의 값(음수, 지수, 셋째 자리, 글자)은 깨진 비용 필드다"
    violation: "깨진 비용 필드는 그 단계를 비용 없이 '끝난 단계'로 두고 meta.brokenCostFields를 하나 늘린다. 인텐트 전체를 버리지 않는다"
    source: FR8.5, C6(소수 둘째 자리 문자열)
  - id: BR36.4
    statement: By Model을 모델별 몫으로 나누고 가격 모름을 표시한다
    category: calculation
    applies_to: ModelShare
    trigger: BR36.3 뒤
    logic: "값을 ';'로 나누고 조각마다 앞뒤 공백을 지운 뒤 마지막 '='에서 이름과 값으로 나눈다. 이름이 비지 않고 값이 BR36.3의 숫자 형식이면 cents, 'null'이면 cents = null(가격 모름). priceKnown: Cost USD가 null이면 unknown, 아니고 null 모델이 하나라도 있으면 partial, 아니면 known. By Model이 없거나 모든 조각이 깨졌는데 금액이 있으면 그 금액 전체를 '(구분 없음)' 몫 하나로 둔다(BR39.2의 차이가 커지지 않게)"
    violation: "깨진 조각은 건너뛰고 meta.brokenCostFields를 하나 늘린다"
    source: FR8.4, Q4 A, 기록 형식
  - id: BR36.5
    statement: By Agent를 에이전트별 몫으로 나눈다
    category: calculation
    applies_to: AgentShare
    trigger: BR36.3 뒤
    logic: "BR36.4와 같은 방식으로 나누되 값은 숫자만 받는다(기록 도구는 금액 0인 에이전트를 남기지 않는다). By Agent가 없거나 모든 조각이 깨졌는데 금액이 있으면 '(구분 없음)' 몫 하나"
    violation: "깨진 조각은 건너뛰고 meta.brokenCostFields를 하나 늘린다"
    source: FR8.4
  - id: BR36.6
    statement: 인텐트 비용은 기간 안 StageCost의 합이다
    category: calculation
    applies_to: IntentCost
    trigger: 기간(BR38.1)을 정한 뒤
    logic: "기간 안 StageCost의 costCents(null은 0)를 모두 더한다. 모델별·에이전트별 몫은 이름이 같은 것끼리 아는 금액(cents)만 더한다. 모델 몫마다 '가격 일부 모름' 표시(그 모델이 어느 단계에서든 null이었음)를 따로 둔다. 모든 단계에서 null인 모델만 '가격 모름' 줄(cents null)이다. hasUnpriced = 기간 안에 priceKnown이 partial이나 unknown인 StageCost가 있음. 인텐트 수준 보기의 stages는 단계마다 클론 합을 첫 완료 시각 순으로"
    violation: 해당 없음
    source: FR8.1, Q4 A

  # BR37 — 정보 없음 (FR8.2, FR8.3, Q1 C)
  - id: BR37.1
    statement: 비용 기록이 하나도 없는 인텐트는 0이 아니라 '정보 없음'이고, 기록은 있지만 고른 기간에 없으면 $0.00이다
    category: policy
    applies_to: IntentCost
    trigger: 인텐트 비용을 만들 때(기간을 정한 뒤)
    logic: "상태는 셋이다. no-info = 인텐트 전체 기간에 StageCost가 하나도 없음: cents = null('정보 없음'), 어느 기간에서도 합계·순위에 들지 않고 제외 건수에 든다(BR37.3). has-cost = 고른 기간 안에 StageCost가 하나 이상: 합계·순위에 든다. no-cost-in-period = 전체 기간에는 StageCost가 있지만 고른 기간 안에는 없음: cents = 0, 합계에는 0으로 들고 순위·제외 건수에는 들지 않는다(기간을 고르지 않으면 생기지 않는다). 가격 모르는 단계만 있어 금액이 0인 인텐트도 has-cost(cents 0, hasUnpriced). 하니스로 미리 거르지 않는다: 하니스를 모르는 프로젝트라도 비용 기록이 있으면 센다. 시험 입력: 기간 안 기록 → has-cost, 기간 밖 기록만 → no-cost-in-period($0.00), 기록 없음 → no-info"
    violation: 해당 없음
    source: FR8.3, AC3.3.2, Q1 C
  - id: BR37.2
    statement: '정보 없음'의 이유를 넷으로 나눈다
    category: calculation
    applies_to: IntentCost
    trigger: BR37.1에서 no-info일 때
    logic: "IF 인텐트 하니스(C2)가 unknown이면 unknown-harness('하니스 모름'). ELSE IF claude가 아니면 other-harness('다른 하니스'). ELSE IF 초기화 단계(workspace-scaffold, workspace-detection, state-init)를 뺀 STAGE_COMPLETED가 하나도 없으면 no-completed-stage('아직 끝난 단계 없음'). ELSE no-cost-record('비용 기록 없음': 비용을 남기기 전 형식이거나 비용 필드가 깨짐)"
    violation: 해당 없음
    source: Q1 C
  - id: BR37.3
    statement: 제외 건수는 범위와 기간 안의 정보 없음 인텐트 수다
    category: calculation
    applies_to: CostSummary
    trigger: 합계를 만들 때
    logic: "범위(BR40.1) 안 no-info 인텐트 중 기간에 걸친 것을 센다. 기간에 걸친다 = 그 인텐트의 감사 기록 항목 하나 이상의 시각이 기간 안(이 컴퓨터 시간대 날짜), 감사 기록이 없으면 시작일이 기간 안, 시작일도 없으면 기간을 고르지 않았을 때만. 이유별 수(excludedByReason)도 함께 낸다"
    violation: 해당 없음
    source: FR8.2, AC3.3.1, Q1 C

  # BR38 — 기간과 진행 중 (FR8.4, NFR8, Q2 A, Q3 A)
  - id: BR38.1
    statement: 단계 비용은 그 단계가 끝난 날에 속한다
    category: calculation
    applies_to: StageCost
    trigger: 기간을 고를 때
    logic: "날짜 변환은 서버가 한다: 서버 프로세스의 시간대(Intl 해석 시간대, 시험에서는 주입)로 completedAt(UTC)을 날짜로 바꿔 from 이상 to 이하(둘 다 포함)이면 기간 안이다. from만 있으면 그 날 이후 전부, to만 있으면 그 날까지 전부, 둘 다 없으면 전체. 한 인텐트의 비용이 여러 달에 나뉠 수 있다. 같은 단계를 다시 끝내면 누적값 전체가 마지막으로 끝난 날에 속한다(BR36.2) — 화면 각주로 알린다. 응답 meta.timeZone(예 Asia/Seoul)에 그 시간대를 싣고, 화면은 preset 날짜(이번 달·지난 달·올해)를 그 시간대와 현재 시각으로 만든다. 현재 시각과 시간대는 시험에서 바꿔 끼울 수 있다(시험: 월말 23:59 UTC 경계, 일광절약 시간대)"
    violation: 해당 없음
    source: FR8.4, NFR8, Q2 A
  - id: BR38.2
    statement: 기간 값을 검사한다
    category: validation
    applies_to: CostSummary
    trigger: API 요청
    logic: "from·to는 YYYY-MM-DD이고 실제 날짜여야 한다. from > to는 틀림"
    violation: "400 INVALID_INPUT, details.fields에 from 또는 to와 사유(format / after-to)"
    source: FR8.4, U3 BR 검사 방식
  - id: BR38.3
    statement: 진행 중 인텐트도 끝난 단계까지의 비용을 합계와 순위에 넣고 '진행 중'으로 표시한다
    category: policy
    applies_to: IntentCost
    trigger: 합계·순위를 만들 때
    logic: "inProgress = U3 statusGroup이 in-flight. 합계와 순위에 넣고, 화면은 금액 옆에 '진행 중'을 글자로 붙인다. 합계에는 '진행 중 인텐트 n건 포함'을 붙인다. 아직 끝나지 않은 단계의 비용은 기록에 없으므로 들어가지 않는다(각주)"
    violation: 해당 없음
    source: Q3 A

  # BR39 — 금액, 반올림, 비율 (FR8.5)
  - id: BR39.1
    statement: 금액은 센트 정수로 더하고 USD 소수 둘째 자리로 보인다
    category: calculation
    applies_to: CostSummary
    trigger: 늘
    logic: "모든 합은 센트 정수 덧셈이다. 응답의 금액은 '6.28'처럼 소수 둘째 자리 글자(C6 totalUsd 형식), 음수 차이는 '-0.01'. 화면은 '$6.28', 천 단위 쉼표('$1,234.56'), 추정치 표시 '*'를 붙인다"
    violation: 해당 없음
    source: FR8.5, C6
  - id: BR39.2
    statement: 나눠 보인 금액의 합이 전체와 다르면 그 차이를 보인다
    category: calculation
    applies_to: CostSummary
    trigger: 합계를 만들 때
    logic: "modelRoundingDiffCents = totalCents − (cents가 null이 아닌 모델 몫의 합). agentRoundingDiffCents = totalCents − (에이전트 몫의 합). 차이가 0이 아니면 그 표 아래에 보인다: 가격 모르는 몫이 없으면 '반올림 차이 $0.01'(음수면 '−$0.01'), 가격 모르는 몫이 있으면 '나눠 보인 금액과 전체의 차이 $x (반올림·가격 모름 포함)'. 반올림 차이는 기록이 이미 반올림한 값을 더해서 생긴다(예: 이 저장소 기록 4.33 + 0.42 = 4.75, 단계 합계 4.76)"
    violation: 해당 없음
    source: FR8.5, AC3.3.3
  - id: BR39.3
    statement: 비중은 금액과 비율 숫자를 함께 보인다
    category: calculation
    applies_to: ShareRow
    trigger: 비중 막대를 만들 때
    logic: "percent = 그 줄 cents ÷ (그 분해에서 cents가 null이 아닌 줄의 합) × 100, 소수 첫째 자리 반올림. 가격 모름 줄은 cents·percent가 null이고 '가격 모름'으로 맨 아래. 정렬은 cents 큰 순, 같으면 이름의 코드 단위 비교(`<`) 순. 합이 0이면 막대를 그리지 않는다. 비율은 줄마다 반올림하고 합이 100이 되도록 보정하지 않는다(줄 n개면 합의 오차는 최대 0.05n). 시험은 줄별 값으로 한다"
    violation: 해당 없음
    source: FR8.4, AC3.4.2, Q4 A

  # BR40 — 계층 합산과 순위 (FR8.1, FR8.4, C11)
  - id: BR40.1
    statement: 고른 범위의 한 단계 아래 묶음으로 합계 표를 만든다
    category: calculation
    applies_to: CostRow
    trigger: GET /cost/summary
    logic: "범위: level + key 없음 = 그 수준 전체(level = org면 앱 전체), level + key = 그 하나. 표의 줄: key 없음이면 그 수준의 모든 항목(조직 전체·프로젝트 전체·팀 전체·인텐트 전체), key가 있으면 한 단계 아래(조직 → 프로젝트, 프로젝트 → 팀, 팀 → 인텐트, 인텐트 → 단계). 인텐트의 소속은 U3 계층(C11, 조직 지정 반영)이다. 단, level = intent이고 key가 없으면 rows는 비우고 순위(BR40.2)만 준다. 줄 금액은 그 안 has-cost 인텐트 합(no-cost-in-period는 0으로 더함). 줄 안 인텐트가 하나 이상이고 모두 no-info일 때만 null('정보 없음'), 그 밖에는 0이라도 금액('$0.00*'). 인텐트가 하나도 없는 줄(빈 팀)은 cents 0, excludedIntentCount 0. 줄의 excludedIntentCount는 그 줄 안에서 BR37.3으로 센 수. 정렬은 금액 큰 순, null은 끝, 같으면 표시 이름의 코드 단위 비교 순. 검사 가능한 성질: totalCents = null이 아닌 줄 금액의 합, 전체 excludedIntentCount = 줄 excludedIntentCount의 합"
    violation: "없는 key는 404 NOT_FOUND"
    source: FR8.1, FR8.4, AC3.4.1, C6
  - id: BR40.2
    statement: 범위 안 인텐트를 비용 순위로 보인다
    category: calculation
    applies_to: RankRow
    trigger: GET /cost/summary
    logic: "범위와 기간 안 has-cost 인텐트를 cents 큰 순, 같으면 intentKey 순으로 순위를 매긴다(같은 금액도 다른 순위). 20개씩 쪽(page), meta.page.total. 줄에 프로젝트·팀 이름, 진행 중, 가격 모름 표시"
    violation: "page가 정수가 아니거나 1보다 작으면 400 INVALID_INPUT. 마지막 쪽을 넘으면 200 + 빈 ranking. meta.page = { page, pageSize: 20, total }"
    source: FR8.4, AC3.4.1
  - id: BR40.3
    statement: 여러 인텐트의 비용을 한 번에 준다
    category: calculation
    applies_to: IntentCost
    trigger: GET /cost/intents?keys=
    logic: "쉼표로 나눈 intentKey 목록(최대 50개, query 전체 8,000자 이하 — Node 기본 요청 줄 한도 안. 화면은 이 두 상한으로 나눠 부른다)의 IntentCost를 기간 없이(전체) 돌려준다. 없는 키는 빠진다(오류 아님). 목록 화면의 비용 열에 쓴다"
    violation: "키가 50개 초과·빈 목록·query 8,000자 초과는 400 INVALID_INPUT"
    source: C13 intentList.cost, space.intentList.cost
  - id: BR40.4
    statement: 비용 결과는 스냅샷과 조직 지정이 같으면 다시 계산하지 않는다
    category: policy
    applies_to: CostSummary
    trigger: 요청마다
    logic: "기간과 상관없는 것(StageCost, 인텐트별 StageCost 묶음, no-info 여부와 이유)만 (snapshotId, 계층 상태)를 열쇠로 한 번 만들어 둔다. has-cost / no-cost-in-period 상태와 기간·범위별 합계는 요청 때 그 위에서 정한다. 열쇠가 바뀌면 새로 만든다"
    violation: 해당 없음
    source: NFR1(응답 시간), U3 C11

  # BR41 — 비용 화면 (US3.4, FR8.2, FR8.4)
  - id: BR41.1
    statement: 비용 화면은 기간·범위를 고르고 합계·표·순위·비중을 보인다
    category: policy
    applies_to: CostSummary
    trigger: /cost 열기
    logic: "기간: 전체(처음 값) / 이번 달 / 지난 달 / 올해 / 직접 고르기(시작일·끝일). 이 컴퓨터 시간대로 날짜를 만든다. 범위: 조직 → 프로젝트 → 팀을 차례로 고른다(앞을 바꾸면 뒤가 비워짐). 고른 값은 주소 query에 남는다. 보이는 것: 합계(BR41.2), 합계 표(BR40.1), 인텐트 순위(BR40.2), 모델별·에이전트별 비중 막대(막대 옆에 금액과 비율 글자, 색만으로 구분하지 않음), 표 아래 반올림 차이(BR39.2), 각주. 빈 화면은 두 가지다(BR41.5)"
    violation: 해당 없음
    source: FR8.4, AC3.4.1, AC3.4.2, AC3.4.3, NFR7
  - id: BR41.2
    statement: 비용 숫자 옆에는 언제나 추정치 표시와 제외 건수가 따라온다
    category: policy
    applies_to: CostSummary
    trigger: 합계를 보일 때
    logic: "'$6.28*' 아래(또는 옆)에 '* 추정치 · Claude Code 작업만 · n건 제외'. n > 0이면 이유별 수를 0이 아닌 것만 덧붙인다(예: '다른 하니스 1', '하니스 모름 2'). 진행 중 포함이면 '진행 중 인텐트 n건 포함', hasUnpriced면 '가격을 모르는 모델 포함'. 모두 글자로 보이고, 스크린 리더도 '추정치'를 읽는다"
    violation: 해당 없음
    source: FR8.2, AC3.3.1, Q1 C, Q3 A, Q4 A
  - id: BR41.3
    statement: 이름은 기록 그대로 보이되 'main'은 '주 대화'로 보인다
    category: policy
    applies_to: ShareRow
    trigger: 비중을 보일 때
    logic: "모델 이름은 기록 그대로(opus-5-5 등). 에이전트 'main'은 '주 대화'(en: Main conversation), 그 밖은 기록 그대로. '(구분 없음)'은 '구분 없음'. 모든 이름은 글자로만 그린다"
    violation: 해당 없음
    source: FR8.4, U1 원문 규칙
  - id: BR41.4
    statement: 표 줄을 누르면 한 단계 아래로 들어간다
    category: policy
    applies_to: CostRow
    trigger: 줄 누르기(키보드 Enter 포함)
    logic: "조직·프로젝트·팀 줄 → 같은 기간으로 그 범위의 비용 화면. 인텐트 줄과 순위 줄 → 인텐트 상세(/intents/:intentKey, U4). 단계 줄은 누를 수 없음"
    violation: 해당 없음
    source: FR8.4

  - id: BR41.5
    statement: 비용이 없는 화면은 이유에 따라 두 문구로 나뉜다
    category: policy
    applies_to: CostSummary
    trigger: 범위·기간 안 has-cost 인텐트가 0일 때
    logic: "IF 범위 안 인텐트 중 전체 기간에 StageCost가 있는 것이 하나도 없으면 'Claude Code 작업이 없어 비용 정보가 없습니다'(AC3.4.3) + 제외 건수 줄. ELSE(기록은 있지만 고른 기간에 없음) '이 기간에는 비용이 없습니다' + 합계 '$0.00*'과 기간을 바꾸라는 안내. 두 경우 모두 순위·막대는 그리지 않는다"
    violation: 해당 없음
    source: AC3.4.3, FR8.3, 리뷰 1회차

  # BR42 — 다른 화면의 비용 숫자 (C13)
  - id: BR42.1
    statement: 다른 화면의 비용 칸을 채운다
    category: policy
    applies_to: IntentCost
    trigger: 해당 화면을 열 때
    logic: "dashboard.card.cost: 앱 전체 합계(기간 없음) '$6.28*' + 제외 건수 줄, 누르면 /cost. project.summary.cost: 그 프로젝트 합계. space.intentList.cost와 intentList.cost: 보이는 줄의 인텐트 비용(BR40.3), 진행 중이면 '진행 중', no-info면 '정보 없음'과 이유 글자. 모든 비용 숫자에 '*' 추정치 표시. 불러오기에 실패하면 그 칸에 '불러오지 못함'만 보이고 화면의 나머지는 그대로"
    violation: 해당 없음
    source: C13, AC2.1.1, AC2.4.1, AC2.5.1, AC3.3.2

  # BR43 — 소유
  - id: BR43.1
    statement: 비용 필드 해석은 U5 서버 폴더에만 둔다
    category: policy
    applies_to: StageCost
    trigger: 늘
    logic: "Cost USD·By Model·By Agent·Tokens 필드의 뜻은 U5가 정한다(C9 해석 책임). 다른 단위(U7·U8)는 C6 API나 U5가 내보내는 함수 하나로만 비용을 받는다: costSummary({ level, key?, from?, to?, page? }) → Promise<CostSummary>(금액은 센트 정수, 화면용 글자 변환 전). 없는 key는 null"
    violation: 해당 없음
    source: C9, C6
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 단계 비용 읽기 | BR36.1~BR36.6 | STAGE_COMPLETED의 Cost USD만, (클론, 단계) 마지막 기록(단위 구분 없음), 센트 정수, 모델·에이전트 분해와 가격 모름, 인텐트 합 | FR8.1, FR8.5, Q4 |
| 정보 없음 | BR37.1~BR37.3 | 기록 없으면 정보 없음(0 아님)·기간에 없으면 $0.00, 이유 넷, 제외 건수 | FR8.2, FR8.3, Q1 |
| 기간·진행 중 | BR38.1~BR38.3 | 단계가 끝난 날 기준, 기간 검사, 진행 중 포함 | FR8.4, NFR8, Q2, Q3 |
| 금액 | BR39.1~BR39.3 | 센트 덧셈·두 자리 글자, 반올림 차이, 비율 | FR8.5, AC3.3.3, AC3.4.2 |
| 합산·순위 | BR40.1~BR40.4 | 한 단계 아래 표, 인텐트 순위, 여러 인텐트 비용, 캐시 | FR8.1, FR8.4, C6 |
| 비용 화면 | BR41.1~BR41.5 | 기간·범위·표·순위·막대, 추정치 표시, 이름, 들어가기, 빈 화면 두 가지 | US3.4, FR8.2 |
| 비용 칸 | BR42.1 | 대시보드·프로젝트·팀·인텐트 목록 | C13 |
| 소유 | BR43.1 | 비용 필드 해석은 U5만 | C9 |

U1~U4의 규칙(BR1~BR35)은 그대로 유효하다.

## Assumptions & Open Questions

None.
