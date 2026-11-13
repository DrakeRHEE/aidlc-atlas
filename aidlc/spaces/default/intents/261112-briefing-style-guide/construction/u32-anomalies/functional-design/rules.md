# 업무 규칙 — U32 u32-anomalies

> 입력: `functional-design-questions.md`(Q1~Q4 모두 A), `inception/requirements-analysis/requirements.md`(FR1.1~FR1.6, FR7.4), `inception/user-stories/stories.md`(US1.1~US1.5), `inception/contract-design/contract-summary.md`(C48, C59, C60, C63), 샘플 모드 실측(질문 파일 머리).
>
> 이 판은 자문 검토(NOT-READY, Major 5·Minor 6) 뒤에 고친 판이다(Guard Policy off). 고친 곳은 다음과 같다.
> - BR321.2·324.1: 겹침
> - BR323.2·329.1: 대상 키와 id
> - BR321.7: 지적 식별
> - BR322.3: 읽기 상태 결정표
> - BR328.1: 데모 데이터
> - BR321.4·321.5·323.1·323.3·325.2·326.2: 경계·필드

```yaml
rules:
  - id: BR321.1
    statement: 오래 머문 단계 — 진행 중 인텐트의 열린 실행(승인 대기 아님)이 기준 시각까지 3일 이상 머물면 특이점이다.
    category: calculation
    applies_to: RunFacts (completedAt 없음, awaitingApproval false, startedAt 있음)
    trigger: 판정
    logic: dwellMs = max(0, asOf - startedAt). dwellMs ≥ 3일(ms)이면 medium, ≥ 7일이면 high. 비교는 밀리초 원값으로 한다(BR323.3). 같은 대상 키(BR329.1)의 열린 실행이 여럿이면 startedAt이 가장 늦은 하나만 본다. 근거는 dwellDays(days, threshold 3)다.
    violation: 해당 없음(판정 규칙)
    source: FR1.1
  - id: BR321.2
    statement: 긴 사람 대기 — 끝난 실행(completedAt 있음)의 결정으로 닫힌 사람 대기 가운데 가장 긴 것이 24시간 이상이면 그 실행마다 특이점이다.
    category: calculation
    applies_to: RunFacts (completedAt 있음).closedWaits
    trigger: 판정
    logic: 열린 실행의 닫힌 대기는 보지 않는다. 열린 실행의 시간은 BR321.1이나 BR321.8이 한 번에 센다(BR324.1). waitMs ≥ 24시간이면 low, ≥ 72시간이면 medium. 같은 대상 키에 끝난 실행이 여럿이면(재진입) 가장 긴 대기를 가진 실행 하나만 낸다. 근거는 waitHours(hours, threshold 24)와, 그 단계에서 24시간 이상인 닫힌 대기 수(count)다.
    violation: 해당 없음
    source: FR1.1
  - id: BR321.3
    statement: 반복된 변경 요청 — 같은 단계(단위)의 R이 2번 이상이면 특이점이다.
    category: calculation
    applies_to: IntentFacts.changeRequests
    trigger: 판정
    logic: 2번이면 medium, 3번 이상이면 high. 근거는 changeRequests(count, threshold 2)다.
    violation: 해당 없음
    source: FR1.1
  - id: BR321.4
    statement: 비용이 튀는 인텐트 — 인텐트 전 기간 비용이 같은 스페이스 중앙값의 2배 이상이면 특이점이다.
    category: calculation
    applies_to: IntentFacts (costCents 있음, costHasUnpriced false)
    trigger: 판정
    logic: |
      대상: 문의 `cents`가 null(비용 정보 없음)이거나 `hasUnpriced`(단가 모르는 사용 있음)인 인텐트는 뺀다. 모르는 단가를 0으로 보지 않는다.
      조건: 같은 스페이스에 남은 진행 중 인텐트가 3개 이상일 때만 본다.
      중앙값: median = 그 인텐트들 costCents의 중앙값이다. 짝수면 가운데 둘의 합을 2로 나눠 정수로 내림한다.
      비교: 정수로 한다. costCents ≥ 2 × median이면 medium, ≥ 4 × median이면 high다.
      median 0: 판정하지 않는다. 의도는 이렇다. 대부분이 0센트인 스페이스에서는 "몇 배"가 뜻이 없고, 0이 아닌 인텐트 하나가 늘 튀어 보인다.
      근거: costCents(cents), spaceMedianCents(cents), ratio(multiplier, threshold 2). ratio는 출력에서만 소수 둘째 자리로 반올림한다.
    violation: 해당 없음
    source: FR1.1
  - id: BR321.5
    statement: 추적 끊김 — 추적 기록이 있는 진행 중 인텐트의 끊긴 링크가 1개 이상이면 특이점이다.
    category: calculation
    applies_to: IntentFacts.brokenTraceLinks
    trigger: 판정
    logic: 추적 기록이 없는 인텐트(TraceListRow의 traceState가 none·not-yet 또는 추적 행 없음)는 brokenTraceLinks가 없음(null)이고 판정에서 뺀다. 문의 brokenCount 0을 "없음"으로 읽지 않는다. 1~9개면 low, 10개 이상이면 medium. 근거는 brokenLinks(count, threshold 1)다.
    violation: 해당 없음
    source: FR1.1
  - id: BR321.6
    statement: 실명 승인자 없는 승인 — 사람 승인(A) 가운데 실명 근거가 없는 것(unresolved)이 1건 이상이면 인텐트마다 한 줄의 특이점이다.
    category: calculation
    applies_to: IntentFacts.unnamedApprovals
    trigger: 판정
    logic: 자율 승인(agent, autonomous)은 사람 결정이 아니라 세지 않는다(U4 isHumanDecision). 심각도는 medium이다. 근거는 unnamedApprovals(count, threshold 1)다. 사람 이름과 클론 id는 내지 않는다.
    violation: 해당 없음
    source: FR1.1
  - id: BR321.7
    statement: 처리 안 된 리뷰 지적 — 지적마다 가장 늦은 처분이 fix-requested이거나 분류되지 않은 것이 1건 이상이면 인텐트마다 한 줄의 특이점이다.
    category: calculation
    applies_to: IntentFacts.openFindings
    trigger: 판정
    logic: |
      식별: 지적 하나는 (intentKey, stage, unit, findingId)로 식별한다. findingId는 단계마다 다시 쓰일 수 있으므로 단계까지 키에 넣는다.
      처분 고르기: 승인 이벤트(kind approved)를 시각 → eventId 순으로 읽는다. 같은 식별자의 더 늦은 처분이 앞선 처분을 대체한다.
      열린 지적: 가장 늦은 처분이 fix-requested이거나 분류되지 않은 것(분류 null, 원문만 남은 처분 dispositionsRaw)이다.
      처리된 지적: accepted-risk·changed-after-review·approved-autonomously다.
      근거: openFindings는 열린 식별자의 수(count, threshold 1)다.
      심각도: 열린 지적의 심각도 중 Critical이 있으면 high, Major가 있으면 medium, 그 밖은 low다.
      기록에 없는 것: 처분 밖의 "다음 리뷰에서 고쳐졌는지"는 추측하지 않는다.
    violation: 해당 없음
    source: FR1.1
  - id: BR321.8
    statement: 결정 대기(승인 게이트) — 진행 중 인텐트에서 사람의 승인을 기다리는 단계는 대기 시간과 상관없이 늘 특이점이다.
    category: calculation
    applies_to: RunFacts (awaitingApproval true)
    trigger: 판정
    logic: waitMs = max(0, asOf - awaitingSince). awaitingSince가 없으면 startedAt, 둘 다 없으면 0이다. ≥ 72시간이면 high, ≥ 24시간이면 medium, 그 밖은 low다. 같은 대상 키의 승인 대기가 여럿이면 가장 늦게 시작한 하나만 본다. origin은 { kind: approval-gate, location: <출처 기준 기록 폴더>/aidlc-state.md }다. 줄 번호 대신 파일만 쓰고, 단계는 대상 키에 있다. 근거는 waitHours(hours, threshold 24)다.
    violation: 해당 없음
    source: FR1.5
  - id: BR321.9
    statement: 결정 대기(미룬 항목) — 스페이스 deferred-backlog 표의 "결정 필요" 행은 행마다 특이점이다.
    category: calculation
    applies_to: SpaceFacts.decisionRows
    trigger: 판정
    logic: 대상은 space, 심각도는 medium이다. origin은 { kind: deferred-backlog, location: 상대 경로#줄 }이다. 줄은 화면 표시용이고 id에는 쓰지 않는다(BR329.1). 라벨은 행 제목(BR325.2)이다. 근거는 decisionRows(count, value 1)다. 인텐트 상태와 상관없이 늘 계산한다(Q3 A).
    violation: 해당 없음
    source: FR1.5
  - id: BR322.1
    statement: 진행 중 인텐트만 계산한다. 완료·보관된 인텐트의 재료는 판정 입력에 넣지 않는다(Q3 A).
    category: policy
    applies_to: AnomalyInput.intents
    trigger: 재료 모으기
    logic: 기존 인텐트 상태 묶음이 complete·archived면 뺀다. in-flight·other(모름 포함)는 넣는다.
    violation: 해당 없음
    source: FR1.3
  - id: BR322.2
    statement: 판정은 조직 전체에서 한 번 하고, 스페이스·인텐트 범위는 그 목록에서 거른다.
    category: constraint
    applies_to: AnomalyList
    trigger: 조회
    logic: 스페이스 범위는 target이 그 스페이스이거나 그 스페이스 인텐트의 인텐트·단계 대상인 항목이다. 인텐트 범위는 target이 그 인텐트이거나 그 인텐트의 단계인 항목이다. 조직 목록은 스페이스 목록의 합과 같고(같은 id, 같은 수), 인텐트 목록은 스페이스 목록의 부분이다. total은 items의 수다.
    violation: 계약 시험 실패
    source: FR1.3
  - id: BR322.3
    statement: "0건"과 "읽지 못함"을 범위별 결정표로 구분한다.
    category: constraint
    applies_to: AnomalyList.readState
    trigger: 조회
    logic: |
      입력: 스냅샷의 출처 요약(sources[].status ok·failed)과 읽기 문제(issues: sourceId·경로·이유). too-large·읽기 오류·해석 실패가 여기에 들고, 이 단위가 더하는 deferred-backlog too-large도 같다.
      귀속: 문제를 경로로 스페이스·인텐트에 붙인다. 경로가 aidlc/spaces/<space>/ 아래면 그 스페이스, 그 인텐트 기록 폴더 아래면 그 인텐트(와 그 스페이스)다. 어느 쪽도 아니면 출처 전체다.
      조직:
        - 설정된 출처가 0이거나 모든 출처가 failed → unreadable
        - 출처 하나라도 failed이거나 문제가 하나라도 있음 → partial
        - 그 밖 → complete
      스페이스:
        - 그 스페이스의 출처가 failed → unreadable
        - 그 스페이스나 그 출처 전체에 귀속된 문제가 있음 → partial
        - 그 밖 → complete(진행 중 인텐트가 없어도 complete, 0건)
      인텐트:
        - 그 출처가 failed → unreadable
        - 그 인텐트나 그 스페이스에 귀속된 문제가 있음 → partial
        - 그 밖 → complete
      unreadable 범위의 결과: items가 비고 total은 0이다. 화면은 "0건"이 아니라 "읽지 못함"을 보인다.
    violation: 화면·계약 시험 실패
    source: FR1.3
  - id: BR323.1
    statement: 기준 시각은 입력이다. 실제 모드는 스냅샷을 읽은 시각, 샘플 모드는 demo-guide.json의 anomalyAsOf를 쓴다(Q1 A).
    category: policy
    applies_to: AnomalyInput.asOf
    trigger: 재료 모으기
    logic: 샘플 모드 값은 2026-11-04T00:00:00Z다(BR328.1). 값이 없거나 날짜가 아니면 스냅샷 readAt으로 대신하고, 서버 로그에 이름만 남긴다. 판정 함수는 시계를 읽지 않는다. 고정되는 것은 시간 종류(체류·대기·결정 대기의 시간)뿐이다. R 수·승인·지적·비용·추적은 asOf 뒤의 기록도 센다. 그래서 늘어나는 기록(이 저장소 자신, demo:self)의 특이점 수는 시간이 가며 바뀔 수 있다. e2e는 데모 워크스페이스(고정 기록)에 대해서만 수를 단언한다.
    violation: 순수성 시험 실패
    source: FR1.6
  - id: BR323.2
    statement: 특이점 id는 종류·대상 키·출처 키에서 결정적으로 만든다. 서로 다른 사실은 다른 id다.
    category: calculation
    applies_to: Anomaly.anomalyId
    trigger: 판정
    logic: id = SHA-256(kind + '|' + target.kind + '|' + target.key + '|' + originKey)의 16진수 앞 16자. 대상 키는 BR329.1이다. originKey는 approval-gate면 'gate', deferred-backlog면 행 키(BR329.1), 그 밖은 ''다. 시각·숫자 값·줄 번호는 넣지 않는다. 같은 (kind, 대상 키, originKey)가 둘 나오지 않도록 BR321.1·321.2·321.8이 대상 키마다 하나만 낸다. 그래도 판정 결과에 같은 id가 둘이면, 판정 함수가 오류를 던진다(불변식 시험).
    violation: 결정성·유일성 시험 실패
    source: FR1.2, FR1.6
  - id: BR323.3
    statement: 같은 입력이면 같은 결과 JSON이다. 비교는 원값으로, 반올림은 출력에서만 한다.
    category: constraint
    applies_to: AnomalyList
    trigger: 판정
    logic: 임계값 비교는 밀리초·센트·건수 원값으로 한다. 출력 근거의 hours·days·ratio는 소수 둘째 자리로 반올림하고(2.999일 → 3.00으로 찍혀도 판정은 원값), cents·count는 정수다. 정렬은 심각도(high → medium → low), 종류(enum 순서), 대상 키(코드 단위 비교), anomalyId 순이다. 근거 배열 순서는 규칙에 적힌 순서다.
    violation: 결정성 시험 실패
    source: FR1.6
  - id: BR324.1
    statement: 같은 시간은 한 번만 센다(AC1.4.5). 실행 하나에서 시간 종류 특이점은 많아야 하나다.
    category: constraint
    applies_to: RunFacts
    trigger: 판정
    logic: |
      실행별 판정:
        - 열린 실행이 승인 대기 → BR321.8만
        - 열린 실행이 승인 대기 아님 → BR321.1만. 열린 실행 안의 닫힌 대기 시간은 체류에 들어 있으므로 따로 세지 않는다.
        - 끝난 실행 → BR321.2만
      다른 사실은 같은 대상이어도 따로 센다. R 수·비용·추적·승인·지적이 그렇다.
      겹침 시험 사례:
        (a) 열린 실행(revising) + 그 안의 닫힌 대기 30시간 + 체류 4일 → stage-dwell 하나만, human-wait 없음
        (b) 승인 대기 실행 + 앞선 닫힌 대기 30시간 → decision-pending 하나만
        (c) 끝난 실행 + 닫힌 대기 30시간 → human-wait 하나
    violation: 겹침 시험 실패
    source: FR1.5
  - id: BR325.1
    statement: deferred-backlog 파일은 stat 후 크기 상한 64 KiB로 읽는다.
    category: validation
    applies_to: record-reader 스페이스 읽기
    trigger: 기록 읽기
    logic: 경로는 aidlc/spaces/<space>/knowledge/aidlc-shared/deferred-backlog.md다. 없으면 빈 목록이고 문제가 아니다. 상한을 넘으면 too-large 읽기 문제(경로 포함)로 기록하고 그 파일만 건너뛴다. 다른 기록은 그대로 읽는다. 쓰기는 없다.
    violation: 읽기 문제 기록
    source: FR7.4
  - id: BR325.2
    statement: 표의 항목 칸이 강조 표시를 지운 뒤 "결정 필요"로 시작하는 행만 뽑고, 제목과 위치만 남긴다.
    category: validation
    applies_to: deferred-backlog 표
    trigger: 기록 읽기
    logic: |
      대상 줄: 마크다운 표 줄(공백 뒤 | 로 시작)만 본다. 머리 줄과 구분 줄(|---|)은 뺀다.
      첫 칸 정리: **·__·~~·*·_ 표시를 지운다.
      판정: 정리한 첫 칸이 "결정 필요"로 시작하면 행이다.
      제목: 그 뒤의 구분(—, –, -, :, 공백)을 지운 나머지다. 120자를 넘으면 120자에서 자르고 …을 붙인다. 비면 "(제목 없음)"이다.
      위치: 상대 경로#줄(1부터)이다.
      읽지 않는 것: 메모 칸과 다른 칸이다.
    violation: 해당 없음
    source: FR1.5
  - id: BR326.1
    statement: 특이점 목록은 C59 자리 셋에 보인다(Q4 A).
    category: policy
    applies_to: 화면
    trigger: 자리 그리기
    logic: |
      팀 상세(space-detail.briefing)·인텐트 요약 탭(intent-summary.briefing): 목록이다. 처음 5줄을 보이고 나머지는 "모두 보기(n)"로 펼친다.
      대시보드(dashboard.lead-anomalies): 개수 한 줄이다.
        - 기본: "특이점 n건 · 높음 k"
        - 0건: "특이점 0건"
        - unreadable: "특이점 — 읽지 못함"
        - partial: 뒤에 " · 일부 읽지 못함"
        - 링크는 팀 목록이다.
      개수 한 줄은 C48 data에 선택 필드로 더하는 counts { high, medium, low }를 쓴다(더하기만, 계약 소유 규칙).
      자리의 내용은 지연 청크 anomalies에서 그린다.
    violation: 화면 시험 실패
    source: FR1.4, FR1.3
  - id: BR326.2
    statement: 브리핑이 아직 없는 자리(이 단위)는 특이점 목록과 켜는 방법 링크 한 줄을 보인다.
    category: policy
    applies_to: space-detail.briefing, intent-summary.briefing
    trigger: 자리 그리기
    logic: 링크 문구는 "브리핑을 켜려면 설정 >"이고 /settings#briefing으로 간다(U35가 그 부분을 만든다). 0건이면 U28의 빈 상태 부품(EmptyStateKit, 긍정 톤)으로 "특이점 없음"과 같은 링크를 보인다. 긍정 톤 기호는 그 부품이 aria-hidden 장식으로 그리고, 문구 글자에는 기호를 넣지 않는다(U37 규칙). 결정 대기 줄에는 결정 버튼이나 결정 제안이 없다(AC1.4.6).
    violation: 화면 시험 실패
    source: FR1.4
  - id: BR326.3
    statement: 줄마다 심각도 배지 → 종류 → 대상 → 근거 값 → 상세 링크 순서다. 모르는 심각도·종류 값은 중립으로 그린다.
    category: policy
    applies_to: AnomalyList 부품
    trigger: 그리기
    logic: 심각도 배지 색은 의미 고정 색이다(high = 나쁨, medium = 주의, low = 정보). 글자도 함께 보여 색만으로 뜻을 전하지 않는다. 직접 CSS 없이 Cloudscape 부품과 U37 토큰만 쓴다.
    violation: 화면 시험·정적 시험 실패
    source: FR1.2
  - id: BR327.1
    statement: 조회 API는 GET /api/v1/anomalies?spaceKey=|intentKey=이고, C48 모양에 선택 필드 counts를 더한 것이다.
    category: constraint
    applies_to: 서버 문
    trigger: 요청
    logic: 둘 다 없으면 조직, 하나만 있으면 그 범위, 둘 다 있으면 400 INVALID_INPUT, 모르는 키는 404 NOT_FOUND, 일관성 실패는 409 READ_IN_PROGRESS다. 재료는 withStableSnapshot()의 한 시도 안에서 모으고, 같은 스냅샷임을 확인한 뒤 동기로 판정한다(U30, AC8.1.5).
    violation: 계약 시험 실패
    source: FR1.3, FR8.1
  - id: BR327.2
    statement: 상세 링크는 앱 안 경로다.
    category: calculation
    applies_to: Anomaly.detailPath
    trigger: 판정
    logic: |
      경로는 종류별로 이렇다.
      - 단계 대상(체류·대기·결정 대기): /intents/{key}?tab=timeline&stage={stage}(&unit={unit})
      - R: /intents/{key}?tab=decisions&stage={stage}
      - 비용: /intents/{key}?tab=summary
      - 추적: /intents/{key}?tab=trace
      - 승인·지적: /intents/{key}?tab=decisions
      - 미룬 항목: /spaces/{spaceKey}
      키는 기존 경로 함수처럼 encodeURIComponent로 만든다.
    violation: e2e 링크 시험 실패
    source: FR1.2
  - id: BR328.1
    statement: 이 단위는 데모 데이터 둘을 더한다. 모두 지어낸 값이고, 실명·사내 데이터가 없다.
    category: policy
    applies_to: demo/
    trigger: 코드 생성
    logic: |
      (1) demo/demo-guide.json에 "anomalyAsOf": "2026-11-04T00:00:00Z"를 더한다. 데모 기록이 끝난 다음 날이다.
      (2) 데모 워크스페이스 하나(orders)의 aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md를 만든다.
          - 표에는 "**결정 필요** — 내보내기 파일 보관 기간" 행과 일반 행 하나가 있다.
          - 메모 칸에는 지어낸 설명 글자가 있다(응답에 나오지 않는지 확인하는 표본).
          - 이 파일은 AC1.4.2의 확인 재료다.
      demo:audit:check가 감사 기록을 다시 만들 필요가 없는 위치다(knowledge 폴더). 이 파일 때문에 기존 데모 수치가 바뀌면 이유를 적고 기대값만 고친다.
    violation: 데모 시험 실패
    source: FR1.5
  - id: BR329.1
    statement: 대상 키와 행 키의 모양.
    category: constraint
    applies_to: AnomalyTarget.key, DecisionRow.rowKey
    trigger: 판정
    logic: |
      대상 키:
        - 인텐트 대상: intentKey
        - 단계 대상: intentKey + '#' + stage, 단위가 있으면 + '@' + unit. target.intentKey도 함께 둔다.
        - 스페이스 대상: spaceKey
      행 키: sourceId + ':' + 상대 경로 + '#' + 정리한 제목. 같은 파일에 같은 제목이 둘 이상이면 두 번째부터 '~2', '~3'을 붙인다.
      줄 번호는 행 키에 넣지 않는다. 그래서 줄이 밀려도 id가 그대로다. 줄은 origin.location에만 있다.
    violation: 결정성·유일성 시험 실패
    source: FR1.2
```

## 규칙 요약

| ID | 무엇 | 확인 |
|---|---|---|
| BR321.1~321.9 | 종류 여덟의 판정(임계값·심각도 — Q2 A), 비용·추적의 "없음 ≠ 0", 지적은 가장 늦은 처분 | 단위 시험(맞는 입력·바로 아래 입력) |
| BR322.1~322.3 | 진행 중 인텐트만, 조직 = 스페이스 합, 범위별 읽기 상태 결정표 | 계약·화면 시험 |
| BR323.1~323.3 | 기준 시각 입력(시간 종류만 고정), 결정적 id, 원값 비교·결정적 정렬 | 결정성 시험(바이트 같음), 유일성 불변식 |
| BR324.1 | 실행 하나에 시간 종류 하나 — 사례 (a)(b)(c) | 겹침 시험 |
| BR325.1~325.2 | deferred-backlog 64 KiB, "결정 필요" 행 제목·위치만 | record-reader 시험 |
| BR326.1~326.3 | 자리 셋, 5줄 + 모두 보기, 개수(counts), 켜는 링크, 빈 상태 부품 | 화면 시험·e2e |
| BR327.1~327.2 | API 모양과 오류, 상세 링크 | 계약 시험·e2e |
| BR328.1 | 데모 고정 시각, 데모 deferred-backlog | 데모 시험 |
| BR329.1 | 대상 키·행 키(줄 번호 없음) | 유일성·결정성 시험 |

## 뒤 단위에 넘기는 제한

- **U33(사실 묶음):** 결정 대기(미룬 항목)의 라벨은 deferred-backlog 행 제목, 곧 기록 원문이다. 그래서 사실 묶음에는 이 라벨을 싣지 않고 종류와 개수만 싣는다(project.md Forbidden: 기록 원문을 바깥 모델에 보내지 않음). 이 API는 로컬 화면에만 가므로 라벨을 보여도 된다.
