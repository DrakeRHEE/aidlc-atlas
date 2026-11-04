# 업무 규칙 — U8 보고와 분석

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C8, C9, C12, C13, C14), `inception/requirements-analysis/requirements.md`(FR14, FR16, NFR8), `inception/user-stories/stories.md`(US5.2, US5.3, US5.5~US5.9), `inception/units-generation/unit-of-work.md`(U8, R-01), U3 `rules.md`(조직·미분류), U4 `rules.md`(BR26~BR35, 사람 의사결정 BR33.2, 지적 처리 BR26.9), U5 `rules.md`(BR36~BR43), U6 `rules.md`(BR44~BR53), U7 `rules.md`(BR58 '샘플' 표기), 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A, Q3 A, Q4 A). 아래 YAML이 기준이다. U8 규칙은 BR61~BR69를 쓴다. U1~U7 규칙(BR1~BR60)은 그대로 유효하다.

```yaml
rules:
  # BR61 — 기간 (ReportPeriod, NFR8, Q3 A)
  - id: BR61.1
    statement: 기간 고르기는 이번 주·지난주·이번 달·지난달·직접 고르기다
    category: calculation
    applies_to: ReportPeriod
    trigger: 보고 화면에서 기간을 고를 때
    logic: "오늘 = 서버 시간대의 오늘 날짜. 주는 월요일에 시작한다. 이번 주 = 이번 주 월요일 ~ 오늘, 지난주 = 지난주 월요일 ~ 일요일, 이번 달 = 이달 1일 ~ 오늘, 지난달 = 지난달 1일 ~ 말일(U5 BR38과 같은 달 규칙), 직접 고르기 = 두 날짜. 처음 화면: 실제 모드는 지난주, 샘플 모드는 `demo/demo-guide.json`의 `reportPeriod`(샘플 기준 기간, 2026-10-01 ~ 2026-10-31, preset custom, 화면에 '샘플 기준 기간' 표시) — 샘플 기록은 날짜가 고정이라 오늘 기준 기간은 시간이 지나면 비기 때문이다. 읽는 쪽은 U7이다: U7이 demo-guide.json을 읽을 때 `reportPeriod`도 느슨하게 읽어(계약 `DemoGuideConfig`에 선택 필드 `reportPeriod?: { from, to }`) U7 입구 함수 `reportPeriod()`로 돌려주고, U8은 서버 시작 때 그 함수(U7 입구 `loadReportPeriod(appRoot, logger)`, `loadDemoGuide` 반환 모양은 그대로)의 결과를 받는다(U8은 U7 내부 파일을 가져오지 않음). 없거나 깨졌으면(날짜 아님, from > to) null → 지난주(시험). 고른 값은 주소 query(preset, from, to)에 둔다"
    violation: 해당 없음
    source: FR14.1, AC5.2.1, Q3 A
  - id: BR61.2
    statement: 기간은 from 날짜 00:00부터 to 날짜 다음 날 00:00 전까지다
    category: calculation
    applies_to: ReportPeriod
    trigger: 서버가 기간을 받을 때
    logic: "startMs = from 00:00(시간대 기준)의 UTC 밀리초, endMs = to 다음 날 00:00의 UTC 밀리초. 시각 t가 기간 안 = startMs ≤ t < endMs. 서머타임이 있는 시간대도 그날의 실제 00:00을 쓰고, 그 시간대에 00:00이 없는 날(자정에 시계가 넘어감)은 그날의 첫 유효 시각을, 00:00이 두 번인 날은 첫 번째 00:00을 쓴다"
    violation: 해당 없음
    source: NFR8, FR14.1
  - id: BR61.3
    statement: 기간 입력이 틀리면 400이다
    category: validation
    applies_to: ReportPeriod
    trigger: GET /reports/summary, GET /analytics/{kind}
    logic: "from·to는 둘 다 있거나 둘 다 없어야 하고(없으면: 요약 = 처음 기간 BR61.1을 서버가 정해 meta.defaultPeriod로 알림, 병목·품질 = 지금까지 전체), 실제 있는 날짜(YYYY-MM-DD, U5 `isRealDate`와 같은 규칙), from ≤ to. timeZone은 선택이며, 주면 서버 시간대(응답 meta.timeZone)와 같아야 한다. 다르면 400 INVALID_INPUT(field timeZone) — 비용(U5)과 시간이 같은 날짜 경계를 쓰게 하기 위해서다. 서버 시간대의 출처는 하나다: U5 `CostLedger.timeZone`(설정 없으면 이 컴퓨터 시간대)이고, 서버 시작 때 같은 값을 U4·U8에 넘긴다. 화면은 성공 응답의 meta.timeZone으로만 서버 시간대를 안다(오류 응답에는 meta가 없음). 기간을 받지 않는 분석(org-comparison, rule-spread)에 from·to가 오면 400 INVALID_INPUT(field from)"
    violation: "400 INVALID_INPUT, field 이름만 (값은 응답·로그에 넣지 않음)"
    source: NFR8, C8

  # BR62 — 기간 요약 (PeriodSummary, US5.2, Q4 A)
  - id: BR62.1
    statement: 완료 인텐트는 기간 안에 끝난 인텐트다
    category: calculation
    applies_to: SummaryMetrics
    trigger: 기간 요약 계산
    logic: "상태 그룹(BR5.6)이 complete이고 끝난 시각이 기간 안인 인텐트 수. 끝난 시각 = 그 인텐트 단계 실행(StageRun, U4) completedAt 중 가장 늦은 것. 완료인데 completedAt이 하나도 없으면 끝난 시각을 몰라 완료 수에 넣지 않고, 그 인텐트의 처음 활동이 기간 끝 전이거나 감사 기록이 없을 때만 completedWithoutTime으로 센다(기간보다 뒤에 시작한 인텐트는 그 기간과 관계없으므로 빼며, 코드 생성 리뷰에서 코드에 맞춤; 화면 각주 '끝난 시각을 모르는 완료 인텐트 n개')"
    violation: 해당 없음
    source: FR14.1, AC5.2.1, Q4 A
  - id: BR62.2
    statement: 진행 인텐트는 기간 끝에 아직 진행 중인 인텐트다
    category: calculation
    applies_to: SummaryMetrics
    trigger: 기간 요약 계산
    logic: "처음 활동(감사 기록 항목 중 가장 이른 Timestamp)이 endMs 전이고, (상태 그룹이 in-progress) 또는 (complete이고 끝난 시각 ≥ endMs)인 인텐트 수. archived·other는 넣지 않는다. 오늘이 든 기간이면 '기간 끝' 대신 지금 시각으로 본다(같은 결과)"
    violation: 해당 없음
    source: FR14.1, Q4 A
  - id: BR62.3
    statement: 경과·대기 시간은 U4와 같은 단계 실행 정의로 재고, 기간에 걸친 부분만 잘라 더한다
    category: calculation
    applies_to: SummaryMetrics
    trigger: 기간 요약 계산
    logic: "정의는 U4(C12 BR28.3, BR28.4)와 같다: 단계 실행 하나의 경과 = runSpan [startedAt, completedAt 또는 now], 대기 = 그 실행의 대기 구간(runWaits, 열린 대기는 now까지, 겹침은 C12 규칙으로 합침). 사람별 참여 구간(participationSegments)은 쓰지 않는다. 기간 요약은 실행마다 경과 구간과 대기 구간을 [startMs, endMs)로 자른 길이를 더한다(now = min(지금, endMs)). 넣는 실행: outcome approved인 실행(U4 intentTotal과 같음) + 아직 끝나지 않은 실행(completedAt 없음, skipped 아님) — 진행 중인 단계를 지금 시각까지 보이려고. 그래서 '기간이 모든 기록을 덮고 진행 중인 실행이 없으면 인텐트 합 = U4 `/decisions/totals`의 경과·대기'가 성립하고 시험으로 확인한다. 진행 중 실행이 있으면 그만큼 U4 합계보다 크며 화면 각주 '진행 중인 단계는 지금까지의 시간을 넣습니다(인텐트 상세 합계는 끝난 단계만)'를 보인다. 이 계산은 C12 모듈에 둔다(R-01): U8이 C12에 순수 함수 `periodRunTotal(run, now, startMs, endMs)`·`periodIntentTotal(runs, now, startMs, endMs)`를 더하고 기존 `runWaits`를 입구에서 내보낸다(BR68.4). 전체·조직 합은 인텐트 값의 합(반올림 전), 보일 때만 소수 첫째 자리"
    violation: 해당 없음
    source: FR14.1, C12, R-01, Q4 A
  - id: BR62.4
    statement: 비용은 U5 규칙으로 센 기간 안 금액이다
    category: calculation
    applies_to: SummaryMetrics
    trigger: 기간 요약 계산
    logic: "U5 입구 `summary({ level: 'org', from, to })`를 한 번 불러 그 합계(전체)와 조직 줄(rows, 열쇠는 U3 orgKey — 미분류는 `unassigned`)을 그대로 쓴다. 한 번에 받으므로 조직 줄 합 = 전체이고, 그 응답의 `view.snapshot.snapshotId`를 BR68.1의 비교에 쓴다. U5 규칙 그대로: 단계가 끝난 날에 속함, 아는 금액만, 정보 없음 인텐트는 제외 건수(costExcludedIntents). costUsd null('비용 정보 없음') 판정: 전체는 U5 응답 `hasCostEver`가 거짓일 때, 조직 줄은 그 줄의 `cents`가 null일 때(줄 안 인텐트가 모두 정보 없음). 기록은 있으나 기간에 없으면 '0.00'. 조직 이름은 U5 줄 라벨이 아니라 U3에서 가져온다(BR62.6). '추정' 표시"
    violation: 해당 없음
    source: FR14.1, U5 BR36~BR38
  - id: BR62.5
    statement: 의사결정 수는 기간 안 사람 의사결정 수다
    category: calculation
    applies_to: SummaryMetrics
    trigger: 기간 요약 계산
    logic: "U4 입구의 의사결정 점(DecisionEvent) 중 사람 의사결정(BR33.2: 사람의 승인·변경 요청·답, 자동 승인 제외)이고 시각이 기간 안인 것의 수"
    violation: 해당 없음
    source: FR14.1, U4 BR33.2
  - id: BR62.6
    statement: 조직별 줄은 같은 숫자를 조직으로 나눈다
    category: calculation
    applies_to: OrgSummaryRow
    trigger: 기간 요약 계산
    logic: "인텐트의 조직 = 그 프로젝트의 조직(U3, 원격 주소에서 나온 조직, 없으면 미분류). 조직 열쇠는 U3 orgKey 그대로이고 미분류는 `unassigned`(UNASSIGNED_ORG_KEY), 이름은 U3 조직 목록(OrgSummary)의 displayName 하나에서만 가져온다(같은 이름이면 접미사가 붙은 이름, 미분류는 U3 값 '미분류'). 화면은 orgKey가 `unassigned`이면 지금 언어의 '미분류'·'Unassigned'로 그린다. 줄마다 BR62.1~BR62.5를 그 조직 인텐트로만 센다. 줄은 displayName 순(코드 단위), 미분류는 맨 끝, 기간 안 활동이 없는 조직도 0으로 보인다(비교가 목적). 조직 줄 숫자의 합은 전체와 같다(시간은 반올림 전 값 기준)"
    violation: 해당 없음
    source: FR14.1, AC5.2.1
  - id: BR62.7
    statement: 기간 안 활동이 없으면 빈 상태 문구를 보인다
    category: policy
    applies_to: PeriodSummary
    trigger: 기간 요약 계산
    logic: "hasActivity = 스냅샷의 감사 기록 항목 중 Timestamp가 기간 안인 것이 하나라도 있음. 거짓이면 숫자 카드·표 대신 '이 기간에는 활동이 없습니다'를 보이고 내보내기 버튼은 비활성. 기간 안 활동은 없지만 그때 진행 중이던 인텐트가 있으면(inFlightIntents > 0) 문구 아래 '이 기간 끝에 진행 중이던 인텐트 n개(이 기간 활동 없음)' 한 줄을 더한다"
    violation: 해당 없음
    source: AC5.2.2

  # BR63 — 내보내기 (ExportFile, US5.3, Q2 A)
  - id: BR63.1
    statement: PDF·PNG는 화면의 보고 영역을 그린 그림을 담는다
    category: policy
    applies_to: ExportFile
    trigger: [PDF] 또는 [PNG]
    logic: "보고 영역 = 머리 줄(제목 '기간 요약', 기간 'from ~ to', 시간대, 데이터 '샘플/실제', 만든 시각) + 숫자 카드 + 조직별 표. 메뉴·버튼·알림은 넣지 않는다. 브라우저 안에서 그 영역을 그림으로 바꾸고(라이브러리, 내보내기를 누를 때만 불러옴) PNG는 그대로, PDF는 A4 가로 쪽에 맞춰 넣으며 길면 여러 쪽으로 나눈다. 화면의 지금 언어·밝기(라이트·다크 중 라이트로 고정)로 그린다. 이 기능 때문에 서버에 내보내기 API를 두지 않는다(C8)"
    violation: "그리기·불러오기 실패 → 파일을 만들지 않고 '내보내지 못했습니다. 다시 시도해 주세요' 오류 알림. 시험: 그릴 영역(DOM)에 화면과 같은 머리 줄·숫자 글자가 있음 + 만든 파일의 형식 표지(PDF `%PDF-`, PNG 시그니처)와 파일 이름 확인"
    source: FR14.2, AC5.3.1, Q2 A
  - id: BR63.2
    statement: Markdown은 같은 값을 글로 담는다
    category: policy
    applies_to: ExportFile
    trigger: [Markdown]
    logic: "PeriodSummary로 만든다: 같은 머리 줄, 숫자 목록, 조직별 표(Markdown 표). 숫자 모양은 화면과 같다(시간 소수 첫째 자리 + '시간', 비용 '$12.34 (추정)', 정보 없음은 화면 글자). 기록에서 온 글자(조직 이름, 머리 줄 값)는 순서 있는 한 규칙으로 바꾼다: ① 역슬래시를 두 개로, ② Markdown 구문 글자(백틱 별표 밑줄 중괄호 대괄호 괄호 샵 더하기 빼기 마침표 느낌표 세로 막대 부등호 앰퍼샌드 물결) 앞에 역슬래시, ③ CR·LF를 공백으로, ④ GFM 자동 링크를 막으려고 `:`·`@` 뒤와 `www`와 뒤 마침표 사이에 보이지 않는 단어 결합자(U+2060)를 넣음 — 링크·이미지·HTML·표 칸 나눔이 생기지 않게. 부작용: 내보낸 .md에서 `a@b` 같은 글자를 글자 그대로 검색하면 찾지 못할 수 있다(README에 적음) (NFR Requirements 리뷰에서 고침, ④는 코드 생성에서 더함, NFR2.43)"
    violation: 해당 없음
    source: FR14.2, AC5.3.1
  - id: BR63.3
    statement: CSV는 조직별 표 데이터와 합계 줄이다
    category: policy
    applies_to: ExportFile
    trigger: [CSV]
    logic: "열(고정 순서): row_type, org, completed_intents, in_flight_intents, elapsed_hours, wait_hours, cost_usd, cost_excluded_intents, decisions. 첫 줄 열 이름, 조직마다 한 줄(row_type org, org = 조직 이름, 미분류는 '미분류'), 마지막 줄 row_type total, org = '합계'(en 'Total') — row_type으로 '합계'라는 이름의 조직과 구분한다. 시간은 소수 첫째 자리 숫자, 비용은 '12.34'(정보 없음은 빈 칸). UTF-8 BOM + CRLF(엑셀이 한글·줄을 맞게 엶). 쉼표·따옴표·줄바꿈이 든 칸은 큰따옴표로 감싸고 안의 큰따옴표는 둘로"
    violation: 해당 없음
    source: FR14.2, AC5.3.2
  - id: BR63.4
    statement: CSV에서 수식으로 읽힐 값은 글자로 만든다
    category: validation
    applies_to: ExportFile
    trigger: CSV의 모든 칸
    logic: "칸 값이 '=', '+', '-', '@', 탭, CR, LF로 시작하면 앞에 작은따옴표(')를 붙인 뒤 BR63.3의 따옴표 규칙을 적용한다. 숫자 칸은 음수가 없으므로 영향이 없다"
    violation: 해당 없음
    source: FR14.3, AC5.3.3
  - id: BR63.5
    statement: 파일 이름과 샘플 표시
    category: policy
    applies_to: ExportFile
    trigger: 내보낼 때
    logic: "이름 = 'atlas-summary-<from>_<to>.<pdf|png|md|csv>'. 샘플 모드면 머리 줄 데이터 칸에 '샘플'(BR58.1)을, 이 저장소 자신의 기록이 섞이면(U7 selfIncluded) 머리 줄 아래 'U7 안내 줄과 같은 문구'를 넣는다(PDF·PNG·Markdown). CSV는 표 데이터만"
    violation: 해당 없음
    source: FR14.2, BR58.1

  # BR64 — 병목 분석 (BottleneckRow, US5.5, FR16.1)
  - id: BR64.1
    statement: 단계·조직별 평균 승인 대기 시간과 변경 요청 수를 센다
    category: calculation
    applies_to: BottleneckRow
    trigger: GET /analytics/bottleneck
    logic: "승인 대기 = 단계 실행(skipped 제외)의 대기 하나하나. C12에 더하는 `waitEntries(run, now)`(BR68.4)가 주는 값을 쓴다: 실행 구간으로 자르고 겹친 대기를 C12 규칙(닫은 결정을 남기며 합침)으로 합친 대기마다 { start, end, open, closedBy } — open은 원본 기록의 끝이 없는 대기(end는 now까지), closedBy는 원본 그대로(없으면 null). 그래서 열린 대기와 결정 없이 끝난 대기를 구분한다. 결정으로 끝난 대기(closedBy 있음)이고 끝난 시각이 기간 안인 것만 평균에 넣는다: avgWaitHours = 그 대기 길이 합 / closedWaits(대기 하나는 기간으로 자르지 않은 전체 길이 — 대기가 얼마나 걸렸는지가 목적). open이거나 끝이 endMs 이후인 대기 중 시작이 endMs 전인 것은 openWaits(이번 주에 승인 대기 중인 단계가 있으면 openWaits 1 — 시험). open이 아니고 closedBy가 없으며 끝이 기간 안인 대기(결정 없이 끝남, 예: 자동 진행)는 평균에 넣지 않고 otherClosedWaits로 센다. 변경 요청 = GATE_REJECTED 의사결정 점 중 시각이 기간 안인 것. 단계 표는 단계 slug로(Construction 단위 실행도 단계 이름으로 묶음), 조직 표는 BR62.6의 조직으로 묶는다. 기간이 없으면 지금까지 전체"
    violation: 해당 없음
    source: FR16.1, AC5.5.1
  - id: BR64.2
    statement: 병목 순위는 평균 대기가 긴 순이다
    category: calculation
    applies_to: BottleneckRow
    trigger: 표를 보일 때
    logic: "정렬: avgWaitHours 큰 순(null은 맨 뒤) → changeRequests 많은 순 → label 순. closedWaits·openWaits·changeRequests가 모두 0인 줄은 넣지 않는다. 변경 요청 순위는 같은 표를 changeRequests 순으로 바꿔 보는 정렬 버튼으로 준다(화면, 서버는 한 순서만)"
    violation: 해당 없음
    source: FR16.1, AC5.5.1

  # BR65 — 품질 신호 (QualityBucket, US5.6, FR16.2)
  - id: BR65.1
    statement: 리뷰 판정과 지적 심각도를 주·달 칸으로 센다
    category: calculation
    applies_to: QualityBucket
    trigger: GET /analytics/quality
    logic: "칸 크기: 기간이 92일 이하면 주(월요일 시작), 그보다 길거나 기간이 없으면 달. 칸 날짜는 서버 시간대(BR61.3) 기준. 기간이 있으면 from이 든 칸부터 to가 든 칸까지, 없으면 첫 활동이 든 달부터 지금이 든 달까지이며 빈 칸도 0으로 보인다. 첫·마지막 주 칸이 기간에 일부만 걸리면 칸에 실제로 센 날짜 범위(bucketStart·bucketEnd, 기간으로 자름)를 함께 준다. reviews·notReady = 의사결정 점 중 kind review(REVIEW_COMPLETED)이고 시각이 기간 안인 것, Verdict NOT-READY면 notReady. 지적 = 의사결정 점 중 kind approved(GATE_APPROVED)인 것의 findingDispositions만 센다 — 별도 지적 처리 점(D)은 같은 기록을 다시 가지므로 세지 않는다. 심각도 글자(decided_at_severity 또는 severity, 대소문자 무시): critical → findingsCritical, major → findingsMajor, minor → findingsMinor, 그 밖·없음 → findingsOther. 깨진 처리 기록은 세지 않는다"
    violation: 해당 없음
    source: FR16.2, AC5.6.1
  - id: BR65.2
    statement: 커버리지는 기록에 없으므로 '커버리지 정보 없음'이다
    category: policy
    applies_to: QualityBucket
    trigger: 품질 화면
    logic: "이번 버전의 읽기 계약(C14)은 테스트 커버리지를 읽지 않는다. 화면은 표 아래 '커버리지 정보 없음'을 보인다. 커버리지를 읽는 것은 다음 인텐트의 요구사항 추적 트리와 함께 다룬다(deferred-backlog.md)"
    violation: 해당 없음
    source: FR16.2, AC5.6.1

  # BR66 — 조직 간 비교 (OrgComparisonRow, US5.7, FR16.3)
  - id: BR66.1
    statement: 조직별 인텐트 수·완료율·평균 경과 시간을 지금까지 전체로 센다
    category: calculation
    applies_to: OrgComparisonRow
    trigger: GET /analytics/org-comparison
    logic: "기간을 받지 않는다(도입 정도 비교). intentCount = 그 조직의 인텐트 중 archived가 아닌 것, completedCount = complete인 것, completionRate = completedCount / intentCount × 100(소수 첫째 자리, U5 퍼센트 반올림 규칙), avgElapsedHours = 완료 인텐트마다 C12 `intentTotal`(now = 지금)의 경과 시간 평균. 줄은 BR62.6과 같은 순서"
    violation: 해당 없음
    source: FR16.3, AC5.7.1
  - id: BR66.2
    statement: 플러그인 적용률은 판정할 수 있는 칸 줄 중 켜진 비율이다
    category: calculation
    applies_to: OrgComparisonRow
    trigger: GET /analytics/org-comparison
    logic: "U6 입구의 판정(Judgement)에서 그 조직 프로젝트의 칸 줄(카탈로그 플러그인 × 프로젝트 × 하니스)만 본다. 분모 = enabled + installed-disabled + not-applied, 분자 = enabled. not-offered는 넣지 않고, unknown(확인 불가)은 분모에서 빼서 pluginLinesUnknown으로 따로 보인다. 분모 0이면 null — 화면은 '—'와 이유(카탈로그 없음 / 모두 확인 불가)"
    violation: 해당 없음
    source: FR16.3, AC5.7.1, U6 BR46

  # BR67 — 학습된 규칙 확산 (RuleGroup, US5.8, FR16.4)
  - id: BR67.1
    statement: 학습 규칙은 스페이스 memory 파일의 '(learned 날짜)' 줄이다
    category: calculation
    applies_to: RuleGroup
    trigger: GET /analytics/rule-spread
    logic: "스냅샷 스페이스마다 U2가 읽은 규칙 줄(RuleLine) 중 learnedAt이 있고 file이 team·project·phase인 것. org.md는 프레임워크 기본 규칙이라 넣지 않는다. 스페이스 열쇠 = projectKey/space(U3 팀 열쇠)"
    violation: 해당 없음
    source: FR16.4, C14
  - id: BR67.2
    statement: 같은 내용은 글자를 고르게 만든 뒤 같으면 한 묶음이다
    category: calculation
    applies_to: RuleGroup
    trigger: 묶을 때
    logic: "비교 글자 = NFKC 정규화 → 소문자 → 연속 공백을 공백 하나로 → 앞뒤 공백·끝의 '.' 제거. 같은 비교 글자의 줄을 한 묶음으로, 서로 다른 스페이스 수가 spaceCount(같은 스페이스의 두 파일은 한 번). 묶음 정렬: spaceCount 큰 순 → firstLearnedAt 이른 순 → text 순. 화면은 'N개 스페이스' 글자와 스페이스 목록, 따로 스페이스별 학습 규칙 수 표"
    violation: 해당 없음
    source: FR16.4, AC5.8.1

  # BR68 — 응답·화면 공통
  - id: BR68.1
    statement: 보고와 분석은 같은 스냅샷 하나로 계산한다
    category: constraint
    applies_to: PeriodSummary
    trigger: GET /reports/summary, GET /analytics/{kind}
    logic: "U5·U6·U7과 같은 스냅샷 맞추기 반복: 쓰는 입구 결과의 snapshotId(U4 view, U5 `summary()`의 view.snapshot, U6 view의 snapshot)가 지금 스냅샷과 같을 때만 답하고, 5번 넘게 어긋나면 409 READ_IN_PROGRESS. kind가 bottleneck·quality·org-comparison·rule-spread가 아니면 404(tool-links는 이번 버전에 없음, Q1 A). 응답에 사람 이름은 없다(조직·단계·스페이스 이름과 숫자만). 학습 규칙 글은 기록 원문 그대로 보낸다(화면은 글자로만 그림)"
    violation: "409 READ_IN_PROGRESS, 404 NOT_FOUND"
    source: C8, C9, NFR11
  - id: BR68.2
    statement: 보고 화면은 메뉴 '보고' 하나에 탭 다섯이다
    category: policy
    applies_to: PeriodSummary
    trigger: 늘
    logic: "경로 /reports, 탭: 요약(기본) | 병목 | 품질 | 조직 비교 | 규칙 확산(주소 query tab). 요약·병목·품질은 같은 기간 고르기를 함께 쓰고(탭을 바꿔도 기간 유지), 조직 비교·규칙 확산은 기간이 없다. 내보내기 버튼 넷은 요약 탭에만. 두 데이터 모드에서 같은 화면이며 샘플 모드는 BR58 표기를 따른다"
    violation: 해당 없음
    source: FR14, FR16, C13
  - id: BR68.3
    statement: U8 이름의 샘플 조각으로 최근 완료 인텐트·NOT-READY 판정·지적 심각도·겹치는 학습 규칙을 더한다
    category: policy
    applies_to: RuleGroup
    trigger: 저장소의 샘플 데이터
    logic: "단위 사이 규칙('데모 기록 조각은 자기 이름 아래에 더한다')을 따른다. (1) 샘플 인텐트 하나를 더한다: insights/default의 `261006-dashboard-filters`(지어낸 값, Claude Code, costs true), 2026-10-06 시작 · 2026-10-24 무렵 완료 — 생성기의 시간은 단계 안에서 분 단위로만 흐르므로 클론 둘로 만들고 두 번째 클론에 `startOffsetHours`(약 17일)를 준다 —, 단계 셋 이상, 그중 한 단계는 리뷰가 NOT-READY → READY(두 번), 승인 때 지적 처리 셋(Major 1, Minor 2, severity 글자 있음), 한 단계는 변경 요청 한 번. 감사 기록 생성기 DEMO_INTENTS의 맨 끝(billing 뒤)에 더하고, 생성기에 이 항목만 쓰는 선택 필드(판정 순서, 지적 심각도 목록)를 더한다 — 기존 항목에는 그 필드가 없으므로 기존 감사 기록 파일은 한 글자도 바뀌지 않는다(U7과 같은 확인: 생성 전후 기존 파일 해시 같음). intents.json·상태 파일도 지어낸 값으로 더한다. (2) 샘플 스페이스 두 곳(orders/default, insights/default)의 memory/project.md를 새로 만들어 같은 내용의 학습 규칙 한 줄('(learned 2026-10-…)')과 각자 다른 학습 규칙 한 줄씩을 둔다. (3) `demo/demo-guide.json`에 `reportPeriod: { from: '2026-10-01', to: '2026-10-31' }`를 더한다(U7 파일, 더하기만 — U7은 모르는 필드를 무시함). 모두 지어낸 값이며 BR54.3을 따른다. 그래서 샘플 기준 기간(10월)에 완료 1 이상·진행 인텐트·NOT-READY·Major·Minor·변경 요청이 모두 나온다. 숫자가 바뀌는 U2~U7 시험(인텐트 수, 완료 수, 감사 기록 수, 비용 합계, 규칙 수, 대표 인텐트 점수 등)은 기대값만 고친다(확인 수 유지). 그 목록은 Infrastructure Design의 CI 문서에 처음 적고, Code Generation의 첫 작업으로 실제 시험을 돌려 확정하며, `npm run demo:audit:check`가 통과해야 한다"
    violation: 해당 없음
    source: AC5.2.1, AC5.5.1, AC5.6.1, AC5.8.1, BR54.3
  - id: BR68.4
    statement: C12에 기간 자르기 함수를 더한다 (더하기만)
    category: constraint
    applies_to: SummaryMetrics
    trigger: 코드 생성
    logic: "C12 입구(src/shared/time-rules/index.ts)에 다음을 더한다. 기존 함수의 동작은 바꾸지 않는다. (a) `runWaits`를 내보낸다(이미 있는 함수). 새 순수 함수 `waitEntries(run, now)` → { start, end, open, closedBy }[]: runWaits와 같은 자르기·합치기(닫은 결정을 남김)를 하되 원본의 열림(end 없음)과 closedBy(없으면 null)를 그대로 함께 준다 — runWaits는 열린 끝을 now로, 없는 closedBy를 빈 글자로 바꾸므로 병목(BR64.1)이 구분할 수 없기 때문이다. (b) `periodRunTotal(run, now, startMs, endMs)` → { elapsedHours, waitHours, open }: skipped면 0, 아니면 runSpan과 [startMs, endMs)의 겹친 길이, 대기는 runWaits를 C12 규칙으로 합친 뒤 각각 [startMs, endMs)와 겹친 길이의 합. (c) `periodIntentTotal(runs, now, startMs, endMs)` → { elapsedHours, waitHours }: approved 실행과 끝나지 않은 실행(skipped 아님)의 periodRunTotal 합. startMs = -∞, endMs = +∞이고 끝나지 않은 실행이 없으면 intentTotal과 같다(시험). 모두 시계를 읽지 않는 순수 함수(NFR6.33)이고 이 모듈은 계속 U4 소유다"
    violation: 해당 없음
    source: C12, R-01

  # BR69 — 이번 버전에서 뺀 것 (Q1 A)
  - id: BR69.1
    statement: 사내 도구 링크(US5.9)는 다음 인텐트로 넘긴다
    category: policy
    applies_to: PeriodSummary
    trigger: 늘
    logic: "지라·컨플루언스·피그마 플러그인이 아직 없어 기록에 남는 링크 형식이 없다. C8 `/analytics/{kind}`의 tool-links는 이번 버전에 등록하지 않고, 인텐트 상세에 그 영역을 만들지 않는다. 인텐트가 끝날 때 deferred-backlog.md의 'Could' 표에서 'Won't this time' 표로 옮긴다"
    violation: 해당 없음
    source: FR16.5, AC5.9.1, Q1 A
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 기간 | BR61.1~BR61.3 | 월요일 시작 주·달력 달·직접, [from 00:00, to+1 00:00), 서버 시간대와 같아야 함 | FR14.1, NFR8, Q3 |
| 기간 요약 | BR62.1~BR62.7 | 완료·진행 수, 잘라서 더한 시간(C12), U5 비용, 사람 의사결정, 조직별, 빈 상태 | FR14.1, Q4 |
| 내보내기 | BR63.1~BR63.5 | PDF·PNG = 보고 영역 그림, Markdown·CSV = 값, 수식 막기, 파일 이름·샘플 표시 | FR14.2, FR14.3, Q2 |
| 병목 | BR64.1~BR64.2 | 평균 승인 대기·변경 요청, 순위 | FR16.1 |
| 품질 | BR65.1~BR65.2 | 주·달별 판정·심각도, 커버리지 정보 없음 | FR16.2 |
| 조직 비교 | BR66.1~BR66.2 | 인텐트 수·완료율·평균 경과, 플러그인 적용률 | FR16.3 |
| 규칙 확산 | BR67.1~BR67.2 | 학습 규칙 줄, 같은 내용 묶기 | FR16.4 |
| 공통·샘플 | BR68.1~BR68.4 | 같은 스냅샷·409·404, 화면 탭, U8 샘플 조각, C12 기간 자르기 | C8, C12, C13 |
| 뺀 것 | BR69.1 | US5.9 다음 인텐트로 | FR16.5, Q1 |

## Assumptions & Open Questions

None.
