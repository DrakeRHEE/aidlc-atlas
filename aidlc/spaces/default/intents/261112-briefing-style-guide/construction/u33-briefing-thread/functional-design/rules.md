# 업무 규칙 — U33 u33-briefing-thread

> 입력: `functional-design-questions.md`(Q1~Q5 모두 A), `inception/user-stories/stories.md`(US2.1, US3.1~US3.4, US4.6), `inception/requirements-analysis/requirements.md`(FR2.1·FR2.5, FR3.1~FR3.5·FR3.7, FR4.8), `inception/domain-design/decisions.md`(ADR-004~006), `inception/contract-design/contract-summary.md`(C50·C52·C54·C55·C56), `entities.md`, `functional-spec.md`.
>
> U33은 흐름 전체를 가짜 클라이언트로 얇게 잇는다(팀 관행 Q9 A). 개인정보 처리(허용 목록·정리·가명·오래됨)는 U34, 실제 클라이언트·비용·로그는 U35, 켜짐·동의·횟수·샘플 고정 브리핑은 U36이 붙인다. 이 판은 자문 검토(NOT-READY, Major 3·Minor 7) 뒤에 고친 판이다.

```yaml
rules:
  # BR331 — 사실 묶음 (FR2.1·FR2.5, US2.1)
  - id: BR331.1
    statement: 사실 묶음의 범위는 스페이스 하나와 인텐트 하나다. 묶음은 구조화 JSON이고 모든 사실에 id·값·단위·출처가 있다.
    category: constraint
    applies_to: FactPackBuilder(순수)
    trigger: GET·POST /api/v1/briefings
    logic: BriefingService가 기존 서비스의 값을 모아 넘기면, 순수 함수가 범위별 사실 목록을 만든다. 조직 범위는 U44다.
    violation: 단위 시험(두 범위의 묶음이 C55 모양이고 사실마다 네 필드가 있음)
    source: FR2.1, AC2.1.1
  - id: BR331.2
    statement: 출처는 일곱 가지 기존 서버 값뿐이다(Q4 A). 출처 이름은 정해진 표의 값이다.
    category: constraint
    applies_to: Fact.source
    trigger: 사실을 만들 때
    logic: 표 — u3.directory.status(인텐트 상태 묶음), u3.progress(완료 단계 수·전체 단계 수), u4.aggregate.elapsedHours·waitHours, u4.timeline.stageDwellHours(지금 단계 머문 시간), u4.events.humanDecisions·aiReviews·changesRequested, u5.ledger.intentCents·spaceTotalCents·hasUnpriced·noInfoReason, u6.version.isOlder·u6.documents.unresolvedLinks, u9.trace.state·frMet·frTotal·brokenCount, u10.value.leverage·humanHours·totalHours·assurancePct, u11.anomaly.kind·severity·evidence. 표 밖의 출처 이름이면 만들기가 실패한다(코드 잘못).
    violation: 단위 시험(묶음의 source를 모으면 표의 값뿐)
    source: FR2.1, AC2.1.2
  - id: BR331.3
    statement: 범위마다 담는 사실이 정해져 있고 수에 상한이 있다(스페이스 150개, 인텐트 80개).
    category: constraint
    applies_to: FactPackBuilder
    trigger: 사실을 만들 때
    logic: 인텐트 범위 — 상태, 진행, 경과·대기, 지금 단계 머문 시간, 결정 셋, 비용(또는 정보 없음 이유), 버전 낡음, 문서 끊긴 링크, 추적 상태·FR 충족·끊김, 가치(완료된 인텐트일 때만 지렛대·사람 시간·전체 시간, 확인 비율은 늘), 그 인텐트의 특이점(종류·심각도와 시간이 아닌 증거 값). 스페이스 범위 — 진행 중·완료 인텐트 수, 경과·대기 합, 결정 합, 비용 합·가격 모름, 추적 상태별 인텐트 수, 문서 끊긴 링크 합, 진행 중 인텐트 가운데 대기가 긴 순 15개의 상태·단계·대기·비용, 그 스페이스의 특이점(심각도 순 20개). 가치 지표는 스페이스 범위가 없어(U10은 조직·인텐트만) 스페이스 묶음에 넣지 않는다. 상한을 넘으면 우선순위가 낮은 것부터 뺀다(특이점 → 합계 → 인텐트 행 순으로 남김).
    violation: 단위 시험(두 범위의 사실 종류, 상한 넘는 입력 → 상한 안, 뺀 순서)
    source: FR2.1, AC2.1.1
  - id: BR331.4
    statement: 시간에 따라 자라는 값은 모두 정시로 내린 기준 시각(asOfHour)에서 다시 계산한다(Q5 A). 그래서 같은 정시 안에서는 기록이 바뀌지 않는 한 묶음과 해시가 같다.
    category: calculation
    applies_to: 시간 사실(경과·대기·단계 머문 시간), 특이점 판정, FactPack.asOf
    trigger: 사실을 만들 때
    logic: asOfHour = 기준 시각(실제 모드 readAt, 샘플 모드 고정 시각)을 UTC 정시로 내린 값. 경과·대기·머문 시간은 U4 단계 기록(runs)을 time-rules에 now = asOfHour로 넘겨 다시 계산하고, 시간 단위 정수로 내린다. 특이점은 AnomalyService에 기준 시각 asOfHour를 넘겨 판정한다(U32 서비스에 선택 인자 하나를 더함). 특이점의 시간 증거 값(시간·일)은 사실에 싣지 않는다(같은 값은 U4 사실이 갖음). U10의 시간 기반 가치 값은 서비스가 자기 시계로 계산하므로 완료된 인텐트일 때만 싣는다. 비용·결정·추적·거버넌스 값은 시간에 따라 자라지 않는다. asOf는 asOfHour의 ISO 글자이고 해시에는 넣지 않는다. 정시를 넘으면 경과가 1시간 늘어 묶음이 바뀌며, 그때는 dataChanged가 보이고 사람이 누를 때만 새로 만든다.
    violation: 단위 시험(정시 직후·한가운데·직전의 세 시각과 스페이스 15행 입력 → 같은 해시, 다음 정시 → 다른 해시, 특이점 판정 시각 = asOfHour)
    source: FR3.5, AC3.4.2, Q5 A
  - id: BR331.5
    statement: 사실 id와 순서는 결정적이다. 같은 내용이면 입력 순서와 상관없이 같은 해시다.
    category: calculation
    applies_to: Fact.id, packHash
    trigger: 묶음을 만들 때
    logic: 사실을 (kind 순서, subject.kind 순서, subject.label, source, 값의 글자) 순으로 정렬한 뒤 f-1부터 번호를 붙인다. 해시는 키를 정렬한 JSON(공백 없음, 숫자는 JSON 기본 표기)의 SHA-256이고, asOf는 해시에 넣지 않는다.
    violation: 단위 시험(입력을 섞은 두 묶음 → 같은 해시, 값 하나 바꿈 → 다른 해시)
    source: FR2.5, AC2.1.3
  - id: BR331.6
    statement: 사실 묶음에는 기록 원문과 사람 값이 없다. 이름 글자(인텐트 라벨, 단계 이름, 스페이스 이름)는 제어 문자를 빼고 120자로 자른 값만 싣는다.
    category: constraint
    applies_to: scope.label, subject.label
    trigger: 사실을 만들 때
    logic: 질문·답변·문서 본문, 결정 내용 글, deferred-backlog 메모 칸, 사람 이름·이메일·personKey는 입력 타입에서부터 받지 않는다. 사람 사실(가명)과 허용 목록·마크업 정리·가명 섞인 라벨 처리는 U34가 이 규칙을 넓힌다.
    violation: 단위 시험(입력 타입에 그 필드가 없음, 제어 문자·200자 라벨 → 정리·120자)
    source: FR2.2(부분, 나머지 U34), project.md Forbidden
  - id: BR331.7
    statement: 사실 묶음 생성 파일은 순수 파일이고 경로 목표 95% 이상이다.
    category: constraint
    applies_to: fact-pack 파일
    trigger: 시험
    logic: 파일 시스템·네트워크·시계를 가져오지 않는다(기준 시각은 입력). ESLint 순수 블록에 넣는다.
    violation: 커버리지(PATH_TARGETS), ESLint
    source: FR2.5, AC2.1.4

  # BR332 — 모델 출력 모양 (FR3.1, C56)
  - id: BR332.1
    statement: 모델 출력은 다섯 항목의 구조화 JSON이다. 판정은 넷 가운데 하나다(Q1 A).
    category: validation
    applies_to: BriefingOutput
    trigger: 가짜(뒤에는 실제) 클라이언트가 출력을 돌려줄 때
    logic: summary(문장 하나), verdict(on-track·watch·at-risk·unclear), items(3~5, C56·AC3.1.1 그대로), anomalyNotes(0~5), nextDecisions(0~3). 문장은 { text 1~200자, factIds 1~6개 서로 다른 f-<n> }. 지시문은 사실이 적거나 엇갈리면 unclear를 고르게 한다. 버린 뒤 안건이 3개 미만이 되는 것은 검증 결과이지 모양 오류가 아니다.
    violation: 단위 시험(모양 표본 — 맞음, 필드 없음, 판정 모름, 안건 2개·6개, 200자 넘음, 근거 7개)
    source: FR3.1, AC3.1.1
  - id: BR332.2
    statement: 모양이 정한 구조가 아니면 일부도 쓰지 않고 전체를 invalid-output으로 본다.
    category: validation
    applies_to: BriefingVerifier
    trigger: 출력 검사
    logic: 모르는 필드는 무시하지 않고 invalid-output이다(지어낸 필드를 화면에 흘리지 않음). 이때 버린 수는 세지 않고 작업이 failed가 된다.
    violation: 단위 시험(각 모양 오류 → invalid-output)
    source: FR3.1, AC3.6.3

  # BR333 — 문장 검증 (FR3.2·FR3.3, US3.2)
  - id: BR333.1
    statement: 문장마다 근거 id가 하나 이상이고 모두 사실 묶음에 있어야 남는다.
    category: validation
    applies_to: VerifiedSentence
    trigger: 문장 검증
    logic: factIds가 비었거나 묶음에 없는 id가 하나라도 있으면 그 문장을 버린다.
    violation: 단위 시험(근거 없음, 없는 id → 버림)
    source: FR3.2, FR3.3, AC3.2.1
  - id: BR333.2
    statement: 문장 속 숫자 하나하나가 그 문장의 근거 사실 값 가운데 하나와 같아야 남는다. 같음은 문장이 보인 자릿수로 반올림해 본다(Q2 A). 숫자 뽑기와 후보 표는 functional-spec.md 4.6절이 원본이다.
    category: validation
    applies_to: 문장 속 숫자
    trigger: 문장 검증
    logic: 1) 가리기 — 묶음의 scope.label·subject.label과 같은 글자 부분, 사실 id 꼴(f-12), 라틴 글자나 "글자-"에 붙은 숫자(U33, v2, x-3), 날짜(2026-11-15, 11월 15일, 2026년, 11/15), 시각(14:30), 점이 둘 이상인 버전(1.2.3)은 숫자로 보지 않는다. 2) 뽑기 — 아라비아 숫자(부호·쉼표·소수 포함), 뒤의 %·%p, 단위 글자(시간·h·hours, 일·d·days, 개·건·명·번·곳·단계·회, 배·x, 달러·$), 아라비아 숫자 + 만·천(1.2만 = 12000, "1만 2천" = 12000), k(1.2k = 1200). 작은 한글 수사(하나·한, 둘·두, 셋·세, 넷·네, 다섯~열)는 바로 뒤에 세는 말이 올 때만, 영어 one~ten은 낱말일 때만 숫자다. 한자어 수사(십이), 범위(3~5)의 각 끝은 뽑는다(대개 맞지 않아 버려짐 — 지시문이 쓰지 말라고 함). "15일"은 앞에 "N월"이 없으면 기간(일)이다. 3) 후보 — 근거 사실의 숫자 값 v마다 v 자체, unit cents이면 v/100(달러), ratio이면 v×100(%), hours이면 v/24(일), days이면 v×24(시간). 4) 맞추기 — 문장 숫자 n의 절댓값과 후보의 절댓값을 n의 소수 자릿수로 반올림(0.5는 0에서 먼 쪽)해 같으면 맞음. %는 pct 값과 ratio×100 후보만, %p는 pp 값만 맞출 수 있다. 하나라도 맞지 않으면 그 문장을 버린다. 숫자가 없는 문장은 근거 id만 본다. 지시문에 "숫자는 아라비아 숫자로, 근거 값을 그대로 또는 반올림해서만 쓰고 범위·한자어 수사를 쓰지 않는다"를 둔다.
    violation: 단위 시험(functional-spec.md 4.6절 표의 모든 줄, 2026-11-15 변경 표 포함)
    source: FR3.3, AC3.2.1, AC3.2.2
    change: 2026-11-15 U33 코드 검토 Major 2건 — 빗금 날짜(11/15)는 가리지 않고 N/M의 두 수를 맞춘다. NFKC 정규화, 아스키가 아닌 십진 숫자가 있으면 버림, 고유어 열하나~아흔아홉, 한자어 백·천, 세는 말 배, 영어 eleven~ninety·hundred·dozen, one의 대명사 쓰임 제외, 만큼·천천히는 단위 아님. 표는 functional-spec.md 4.6절 끝의 변경 메모.
  - id: BR333.3
    statement: 검증은 근거 id가 있는지와 숫자가 맞는지만 보장한다. 방향·대상 같은 질적 주장과 상태 판정은 보장하지 않고, 화면의 "AI 생성" 설명에 그 한계를 적는다.
    category: policy
    applies_to: 화면 문구
    trigger: 카드를 그릴 때
    logic: 설명 문구는 frontend-components.md 5절.
    violation: 화면 시험(배지 설명 글자)
    source: FR3.3, AC3.2.3
  - id: BR333.4
    statement: 응답 검증 파일은 순수 파일이고 경로 목표 95% 이상이다.
    category: constraint
    applies_to: verifier·숫자 뽑기 파일
    trigger: 시험
    logic: 파일 시스템·네트워크·시계를 가져오지 않는다.
    violation: 커버리지, ESLint
    source: FR3.3, AC3.2.4

  # BR334 — 결과 만들기 (FR3.3, US3.3)
  - id: BR334.1
    statement: 버린 문장 수를 세어 결과에 담는다. 남은 안건이 3개 미만이어도 남은 것만 보인다.
    category: calculation
    applies_to: VerifiedBriefing.droppedCount
    trigger: 검증 뒤
    logic: droppedCount = 다섯 항목에서 버린 문장 수의 합. items는 남은 것만(최대 5).
    violation: 단위 시험(표본 셋 → 3), 화면 시험(안건 2개 + 버린 수)
    source: FR3.3, AC3.2.1, AC3.3.1
  - id: BR334.2
    statement: 한 줄 요약이 버려지면 summary는 null이고 화면은 빈 자리를 숨기지 않는다.
    category: policy
    applies_to: VerifiedBriefing.summary
    trigger: 요약 문장을 버렸을 때
    logic: 화면 문구는 "요약 문장이 근거와 맞지 않아 버렸습니다"(frontend-components.md 5절).
    violation: 단위 시험, 화면 시험
    source: AC3.3.3
  - id: BR334.3
    statement: 모든 문장이 버려지면 allDropped true이고, 화면은 브리핑 대신 특이점 목록과 "만들지 못함 — 버린 문장 N개"를 보인다. 판정 배지도 숨긴다.
    category: policy
    applies_to: VerifiedBriefing.allDropped
    trigger: 남은 문장이 0개일 때
    logic: 이 결과도 캐시한다(생성은 성공했고 검증이 다 버린 것). 다시 만들기는 이때 허용한다(BR335.5).
    violation: 단위 시험, 화면 시험
    source: AC3.3.2

  # BR335 — 생성 흐름 (FR3.4·FR3.7, US3.1)
  - id: BR335.1
    statement: 사용자가 "만들기"를 누를 때만 생성한다. 자동 주기 생성은 없다.
    category: policy
    applies_to: BriefingService, 화면
    trigger: 늘
    logic: 생성은 POST에서만 시작한다. GET·자동 다시 읽기·화면 열기는 생성하지 않는다.
    violation: 서버 시험(GET 여러 번·다시 읽기 → 가짜 호출 0), e2e(화면을 열어 두기만 → 호출 0)
    source: FR3.4, AC3.1.2
  - id: BR335.2
    statement: 상태는 off·ready·generating·done·failed다(C50). U33에서는 시험 전용 설정이 켜진 샘플 모드에서만 off가 아니다(Q3 A).
    category: policy
    applies_to: BriefingState.state
    trigger: GET·POST
    logic: off — 브리핑이 켜져 있지 않음(U33 기본 실행 전부). ready — 켜짐이고 지금 키의 브리핑 없음. generating — 같은 범위·언어의 작업이 도는 중(키가 달라도, BR335.4). done — 지금 키 또는 같은 범위·언어의 지난 브리핑이 있음(dataChanged로 구분). failed — 지금 키의 마지막 작업이 실패(메모리). blocked는 U36이 더한다. 계약 C50은 off를 실제 모드에만 두지만, U36이 샘플 고정 브리핑을 더하기 전까지는 샘플 모드도 off다(C50 변경 메모).
    violation: 서버 시험(상태 다섯의 조건)
    source: FR3.1, AC3.1.1
  - id: BR335.3
    statement: POST의 검사 순서는 정해진 표대로다(functional-spec.md 4.2절). C52의 동의·횟수·토큰 상한 자리는 U36이 채운다.
    category: policy
    applies_to: POST /api/v1/briefings
    trigger: 생성 요청
    logic: 1) 입력 검사(400, BR338.1) → 2) 범위 키(404) → 3) 꺼짐이면 200 + off → 4) 같은 범위·언어의 도는 작업이 있으면 합류해 202 + generating(regenerate여도 합류) → 5) 요청 packHash ≠ 지금 해시면 409 pack-changed → 6) regenerate이면 지금 키의 브리핑이 쓸 수 있는 것(allDropped 아님)일 때 409 regenerate-not-needed, 아니면(없음·allDropped·failed) 8로 → 7) regenerate가 아니고 지금 키의 캐시가 있으면 200 + done → 8) 작업 시작, 202 + generating.
    violation: 서버 시험(각 갈래 → 응답 코드·상태, 가짜 호출 수)
    source: FR3.5, AC3.4.1, AC3.4.3
  - id: BR335.4
    statement: 같은 범위·언어로 도는 작업은 하나뿐이다. 그동안 온 요청(같은 키든, 데이터가 바뀌어 다른 키든)은 그 작업에 합류한다.
    category: constraint
    applies_to: BriefingJob
    trigger: 같은 (범위, 언어)의 작업이 도는 중인 GET·POST
    logic: 도는 작업 색인은 (범위, 언어)다. GET은 generating을 돌려주고, POST는 새 호출을 시작하지 않는다. 작업이 끝나면 그 작업의 키로 저장되고, 지금 묶음이 다르면 다음 GET이 done + dataChanged를 보인다. 같은 키 동시 요청 둘은 가짜 호출 1이다.
    violation: 서버 시험(같은 키 POST 둘 → 호출 1, 작업 중 데이터가 바뀐 뒤 GET → generating·POST → 호출 1 그대로)
    source: FR3.5, AC3.4.4
  - id: BR335.5
    statement: 다시 만들기(regenerate)는 지금 키의 브리핑이 모두 버려진 것(allDropped)이거나 없을 때만 새 작업을 시작한다. GET은 regenerateAllowed를 그 조건으로 채운다.
    category: policy
    applies_to: POST regenerate, BriefingState.regenerateAllowed
    trigger: regenerate true, GET
    logic: regenerateAllowed = (지금 키의 브리핑이 allDropped) 그리고 도는 작업 없음. 허용되면 캐시를 쓰지 않고 새 작업을 시작한다(성공하면 그 키의 캐시를 덮음).
    violation: 서버 시험
    source: C52
  - id: BR335.6
    statement: 실패는 캐시하지 않는다. 실패한 작업은 끝난 뒤 15분 또는 같은 키의 다음 POST까지만 메모리에 failed로 남는다. 서비스는 포트 호출을 감시 시간으로 끊는다.
    category: policy
    applies_to: BriefingJob
    trigger: 작업 실패(refusal·timeout·credentials·invalid-output·service-error), 포트 무응답
    logic: 감시 시간 = 포트에 넘기는 timeoutMs + 5초. 넘으면 그 작업을 failed(timeout)로 끝내고 늦게 온 응답은 버린다. 만료된 failed 항목은 조회·요청 때 지운다(게으른 정리). 다음 POST는 다시 시도한다. 결과 코드만 남기고 메시지는 남기지 않는다.
    violation: 서버 시험(실패 뒤 같은 키 POST → 다시 호출, 응답 없는 가짜 → 감시 시간 뒤 failed timeout, 15분 뒤 ready)
    source: FR3.5, AC3.4.6
  - id: BR335.7
    statement: 브리핑은 화면 언어(ko·en)로 만들고 언어마다 따로 캐시한다.
    category: constraint
    applies_to: BriefingKey.lang, 지시문
    trigger: 생성
    logic: lang은 키에 들어가고 지시문에 "이 언어로 쓴다"가 들어간다.
    violation: 서버 시험(ko·en 두 키, 각 한 번 호출)
    source: FR3.7, AC3.1.3
  - id: BR335.8
    statement: 지시문은 고정 글이고 판 번호(promptVersion)를 가진다. 사실 묶음은 데이터 영역에만 싣는다.
    category: constraint
    applies_to: BriefingModelPort.generate 입력
    trigger: 생성
    logic: instructions(고정, promptVersion u33-1)와 pack(JSON)을 따로 넘긴다. 묶음 안 글자가 지시문을 바꾸지 않는다(AC2.2.4의 구조는 여기서, 표본 시험은 U34).
    violation: 서버 시험(가짜가 받은 instructions가 묶음과 상관없이 같음)
    source: FR3.1, C54

  # BR336 — 캐시 (FR3.5, US3.4, ADR-004·005)
  - id: BR336.1
    statement: 캐시 키는 범위 + 언어 + 묶음 해시 + 모델 + 지시문 판이고 snapshotId는 넣지 않는다(ADR-005, 요청서와 다른 점).
    category: constraint
    applies_to: BriefingKey
    trigger: 캐시 찾기·쓰기
    logic: keyId = SHA-256(JSON 배열 [scopeKind, scopeKey, lang, packHash, modelId, promptVersion])의 앞 32자(구분자 충돌 없음). 5분 자동 다시 읽기로 snapshotId만 바뀌고 같은 정시 안이면(BR331.4) 같은 키라 다시 부르지 않는다. 요청서는 snapshotId + 해시였다. snapshotId는 내용이 같아도 바뀌어 통과 조건(AC3.4.2)을 깨므로 뺐다.
    violation: 서버 시험(같은 정시 안 다시 읽기 → 호출 0, 사실 하나 바꿈 → 호출 1)
    source: FR3.5, AC3.4.2, AC3.4.3
  - id: BR336.2
    statement: 실제 모드에서는 성공한 결과를 앱 데이터 폴더 `briefings/`에 항목마다 파일 하나로 저장한다. 샘플 모드(시험 전용 설정)는 메모리에만 둔다.
    category: constraint
    applies_to: BriefingCacheEntry
    trigger: 작업 성공, 앱 시작
    logic: 파일 이름은 keyId + .json, 폴더 0700, 파일 0600, 원자 쓰기(app-settings, 임시 `*.json.tmp-*`). 출처 폴더에는 쓰지 않는다. 앱을 켜면 폴더의 임시 파일을 지우고, 항목 파일을 하나씩 읽어 버전·모양을 검사한 뒤 색인(keyId → 항목, (범위, 언어) → 가장 최근 keyId)에 올린다. 깨졌거나 버전이 다른 파일은 지우고 로그에 이유 이름만 남긴다. 캐시 적중은 메모리 색인으로 찾는다. 보관 기간·크기 상한은 NFR Design이다.
    violation: 서버 시험(실제 모드 파일 위치·권한, 샘플 모드 폴더 없음, 깨진 파일·임시 파일 → 지워짐, 다시 켠 뒤 적중)
    source: FR3.5, AC3.4.5
  - id: BR336.3
    statement: 캐시 적중 응답은 바깥 호출 없이 나온다. 300ms 한도는 NFR Design이 잰다.
    category: policy
    applies_to: GET·POST 캐시 적중
    trigger: 같은 키
    logic: 적중 판정에 묶음을 만들어 해시를 내야 한다(ADR-005 결과).
    violation: 서버 시험(적중 → 가짜 호출 0), perf(NFR)
    source: AC3.4.1
  - id: BR336.4
    statement: 같은 범위·언어의 지난 브리핑이 있으면 묶음이 바뀌어도 done + dataChanged로 보인다.
    category: policy
    applies_to: GET
    trigger: 지금 키의 캐시가 없고 같은 범위·언어의 지난 항목이 있을 때
    logic: (범위, 언어) → 가장 최근 keyId 색인을 쓴다. dataChanged true면 화면은 "데이터가 바뀌었습니다" 줄과 [만들기]를 함께 보인다.
    violation: 서버 시험, 화면 시험
    source: C50
  - id: BR336.5
    statement: 옛 버전은 `briefings/` 폴더를 모르고 무시한다(되돌리기 안전).
    category: constraint
    applies_to: 앱 데이터 폴더
    trigger: 되돌리기
    logic: 지금 prepareDataDir는 하위 폴더를 보지 않는다(U31 확인). 시험 하나로 고정한다.
    violation: 서버 시험(지금 prepareDataDir에 briefings/ 폴더 → 남음)
    source: AC3.4.5

  # BR337 — 모델 포트와 가짜 (C54, US4.6)
  - id: BR337.1
    statement: BriefingService는 BriefingModelPort만 안다. U33은 포트와 가짜 구현을 만들고, 실제 구현은 U35가 만든다.
    category: constraint
    applies_to: u11-briefing 서버
    trigger: 늘
    logic: 가짜는 두 방식이다. 시험용은 시험이 정한 출력·지연·실패 코드·무응답을 돌려주고 호출 수를 센다. e2e용(시험 전용 설정)은 받은 묶음에서 출력을 결정적으로 만든다(앞쪽 사실을 인용하고 그 값을 그대로 씀). 둘 다 modelId는 "fake"이고, 메시지 원문은 넘기지 않는다(errorName만).
    violation: 서버 시험(e2e용 가짜 출력이 검증을 모두 통과, 카드의 모델 표기 fake)
    source: C54
  - id: BR337.2
    statement: 가짜를 실행 중인 앱에서 켜는 것은 시험 전용 환경 변수뿐이고, 샘플 모드에서만 듣는다(Q3 A).
    category: authorization
    applies_to: server-entry
    trigger: 앱 시작
    logic: ATLAS_E2E_FAKE_BRIEFING=1이고 데이터 모드가 sample일 때만 브리핑을 켜고 e2e용 가짜 포트를 붙인다. 시작 때 한 번 읽고, 시작 로그에 경고 한 줄을 남긴다. 실제 모드나 변수가 없으면 off다. 값은 playwright.config.ts의 webServer 환경에만 넣는다. 카드의 모델 표기는 fake다.
    violation: 서버 시험(변수 없음 → off, 실제 모드 + 변수 → off, 샘플 + 변수 → ready), 화면 시험(모델 fake 표기)
    source: C52, AC3.1.1
  - id: BR337.3
    statement: Bedrock 클라이언트 패키지는 `src/server/u11-briefing/briefing/bedrock-client.ts` 한 파일에서만 가져올 수 있고, 진입 묶음에 그 글자가 없다. U33은 이 경계를 미리 만든다.
    category: constraint
    applies_to: eslint.config.js, scripts/check-bundle.mjs
    trigger: 린트·묶음 검사
    logic: @aws-sdk/client-bedrock-runtime·@anthropic-ai/bedrock-sdk(그 하위 경로 포함)의 정적 가져오기는 no-restricted-imports로, 동적 import()·require는 no-restricted-syntax로 그 파일 밖에서 막는다. 패키지가 아직 없으므로 경계 시험은 ESLint API에 가짜 파일 글자를 넘겨 확인한다. checkEntryTexts에 두 패키지 이름을 더한다.
    violation: ESLint 경계 시험(밖의 정적·동적 가져오기 → 오류, 허용 파일 → 통과), check-bundle 시험
    source: FR4.8, AC4.6.3, AC4.6.4

  # BR338 — 경로 (C50·C52, US4.6)
  - id: BR338.1
    statement: 생성은 POST /api/v1/briefings로만 받고 기존 Host·Origin 검사가 그대로 걸린다. 다른 Origin은 403이다. 입력 검사는 정해진 표대로다.
    category: authorization
    applies_to: POST /api/v1/briefings
    trigger: 요청
    logic: 앱 훅(registerGuards)이 먼저 403을 낸다. 그 뒤 본문 검사 → 400(모르는 필드, spaceKey·intentKey 둘 다 또는 둘 다 없음, lang 없음·모르는 값, packHash가 64자 16진이 아님, regenerate가 boolean이 아님) → 범위 키 → 404. 그다음은 BR335.3.
    violation: 서버 시험(다른 Origin 403, 400 여섯, 404)
    source: FR4.8, AC4.6.1, AC4.6.2
  - id: BR338.2
    statement: 상태 조회는 GET /api/v1/briefings?spaceKey=|intentKey=&lang= 이고 응답은 C50 BriefingState다. 모든 응답에 no-store를 단다.
    category: policy
    applies_to: GET /api/v1/briefings
    trigger: 요청
    logic: 입력 검사 → 400(모르는 질의, 두 키 다 또는 둘 다 없음, lang 없음·모르는 값) → 404. 도는 작업이 있으면 묶음을 만들기 전에 generating을 돌려줄지는 NFR Design이 잰다. 화면은 generating 동안 1초마다 다시 조회한다(Q1 A). 스냅샷이 계산 중 바뀌면 U30 헬퍼가 다시 시도하고, 다섯 번 모두 바뀌면 409 READ_IN_PROGRESS다.
    violation: 서버 시험(400 셋, 404, no-store)
    source: C50, AC3.1.4
  - id: BR338.3
    statement: 바깥 호출은 서버에서만 하고 브라우저 CSP connect-src는 바꾸지 않는다.
    category: constraint
    applies_to: 웹·CSP
    trigger: 늘
    logic: 화면은 /api/v1만 부른다.
    violation: 기존 CSP 시험 녹색
    source: FR4.8, AC4.6.4

  # BR339 — 브리핑 카드 (FR3.1, US3.1·US3.3)
  - id: BR339.1
    statement: 브리핑 자리(팀 상세, 인텐트 요약 탭)는 상태가 off면 지금의 특이점 목록이고, 아니면 브리핑 카드다.
    category: policy
    applies_to: web-u11 BriefingSlot
    trigger: 자리를 그릴 때
    logic: 대시보드 리드 영역의 특이점 개수 자리는 그대로다.
    violation: 화면 시험
    source: AC3.1.1
  - id: BR339.2
    statement: 카드는 판정 배지, 한 줄 요약, 주요 안건, 특이점 설명, 다음 결정, 문장마다 근거 펼침, 버린 수, 생성 시각·모델, "AI 생성" 배지를 보인다.
    category: policy
    applies_to: BriefingCard
    trigger: state done
    logic: 판정은 순조(성공)·주의(경고)·위험(위험)·판단 어려움(중립) 배지다. 근거 펼침은 사실의 이름·값·단위·출처를 보인다. 글자는 React 글자 자식뿐이다.
    violation: 화면 시험, e2e axe
    source: FR3.1, FR3.2, AC3.1.1
  - id: BR339.3
    statement: 만드는 중에는 그 자리에 진행 표시가 보이고 화면의 나머지는 막히지 않는다. 실패는 결과 코드별 한 줄과 [다시 시도]다.
    category: policy
    applies_to: BriefingSlot
    trigger: state generating·failed
    logic: generating이면 1초마다 GET. failed 문구는 코드 다섯(refusal·timeout·credentials·invalid-output·service-error)마다 하나.
    violation: 화면 시험, e2e
    source: AC3.1.4, FR3.8(모양, 실패 경로는 U35)
```

## 규칙 요약

| 묶음 | 규칙 | 한 줄 |
|---|---|---|
| 사실 묶음 | BR331.1~331.7 | 일곱 출처, 범위별 사실과 상한, 정시 기준 다시 계산, 결정적 id·해시, 원문·사람 없음, 순수 |
| 출력 모양 | BR332.1·332.2 | 다섯 항목, 판정 넷, 안건 3~5, 문장 200자·근거 6개, 모양이 다르면 invalid-output |
| 문장 검증 | BR333.1~333.4 | 근거 id, 가리기·뽑기·후보·반올림 맞추기, 보장 범위(판정 포함) 설명, 순수 |
| 결과 | BR334.1~334.3 | 버린 수, 요약 null, 모두 버림(판정 숨김) |
| 생성 흐름 | BR335.1~335.8 | 누를 때만, 상태 다섯, 검사 순서표, (범위, 언어) 작업 하나, 다시 만들기, 실패·감시 시간, 언어, 고정 지시문 |
| 캐시 | BR336.1~336.5 | snapshotId 없는 키(JSON 직렬화), 실제 모드 디스크·시작 색인·깨진 파일 삭제, 적중, dataChanged, 되돌리기 |
| 포트 | BR337.1~337.3 | 포트와 두 가짜, 시험 전용 환경 변수, Bedrock 가져오기 경계(파일 확정, 동적 포함) |
| 경로 | BR338.1~338.3 | POST 검사표·Origin, GET 검사표·no-store, CSP 그대로 |
| 카드 | BR339.1~339.3 | 꺼짐은 특이점 목록, 카드 구성, 진행·실패 |
