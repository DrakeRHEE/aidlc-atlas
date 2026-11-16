# 업무 규칙 — U34 u34-briefing-privacy

> 입력: `functional-design-questions.md`(Q1~Q5 모두 A), `entities.md`, `inception/units-generation/unit-of-work.md`(U34 정의), `inception/user-stories/stories.md`(US2.2 AC2.2.1~AC2.2.4, US2.3 AC2.3.1~AC2.3.5, US2.4 AC2.4.1~AC2.4.2), `inception/requirements-analysis/requirements.md`(FR2.2~FR2.4, NFR2), `inception/domain-design/components.md`(FactPackBuilder·BriefingService·BriefingVerifier), `decisions.md`(ADR-005·006·008), `inception/contract-design/contract-summary.md`(C50·C51·C54·C55), 지금 코드(U33 `fact-pack.ts`·`materials.ts`·`numbers.ts`·`verify.ts`·`prompt.ts`·`service.ts`, U31 `snapshot/freshness.ts`, U32 `anomalies/service.ts`의 `staleAsOfByProject`, U3 `people/resolve.ts`의 `PeopleIndex`).
>
> 이 단위는 바깥으로 나가는 사실 묶음의 모양을 좁히고(원문 0건, 실명 0건), 사람 사실과 오래됨을 더하며, 화면에 보낼 때만 실명으로 되돌린다. 숫자의 값·뜻·계산과 기존 API 응답 모양은 바꾸지 않고 더하기만 한다(NFR5). U33 규칙(BR331~BR339)은 그대로이고, 아래는 그 위에 더하거나 좁힌다.

```yaml
rules:
  # BR341 — 바깥으로 나가는 문자열 (US2.2, FR2.2)
  - id: BR341.1
    statement: 사실 묶음 JSON의 문자열은 정해진 자리에만 있고, 자리마다 형식이 정해져 있다.
    category: validation
    applies_to: FactPackBuilder (사실 묶음), 시험
    trigger: 사실 묶음을 만들 때마다
    logic: |
      문자열이 있어도 되는 자리는 아래 표뿐이다. 표 밖 자리의 문자열, 또는 형식에 맞지 않는 문자열은 0건이어야 한다.
      | 자리 | 형식 |
      |---|---|
      | `scope.kind` | `space` · `intent` |
      | `scope.label` | 이름 글(BR342 정리, BR346 치환을 거친 글) — 스페이스 이름 또는 인텐트 라벨 |
      | `asOf`, `staleAsOf` | ISO 시각(`YYYY-MM-DDTHH:MM:SS.sssZ`) |
      | `facts[].id` | `f-<n>` |
      | `facts[].kind` | C55 사실 종류 열 가지 |
      | `facts[].subject.kind` | `space` · `intent` · `stage` · `person` |
      | `facts[].subject.label` | 이름 글(스페이스 이름, 인텐트 라벨, 단계 이름, 특이점 대상 라벨 — `decision-pending`이면 결정 필요 행 제목), 또는 `person`이면 가명 "사람 N"만 |
      | `facts[].value`(문자열일 때) | 열거 값 `^[a-z][a-z0-9-]{0,39}$`(U33 그대로) |
      | `facts[].unit` | C55 단위 열 가지 |
      | `facts[].source` | 출처 표(U33 BR331.2 + BR344.2의 하나) |
      | `facts[].termId` | U43이 더한다(지금은 없음) |
      U33 FactPackBuilder는 이미 출처·열거 값 밖의 값을 코딩 오류로 막는다(`FactPackError`). 이 규칙은 그 위에 "JSON 전체를 훑어 표 밖 문자열 0건"을 시험으로 못박는다.
    violation: 순수 시험(사실 묶음 JSON의 모든 문자열을 자리와 형식으로 훑기, 샘플 스페이스·인텐트 범위 모두)
    source: AC2.2.2, FR2.2
  - id: BR341.2
    statement: 기록 원문은 사실 묶음 어디에도 없다.
    category: constraint
    applies_to: FactPackBuilder 입력 형, BriefingService 재료 모음
    trigger: 늘
    logic: |
      사실 묶음 입력 형에는 질문·답변·문서 본문, 결정 내용 글, deferred-backlog 메모, 사람 표시 이름·이메일·사람 키를 담는 필드가 없다(U33 BR331.6 그대로). U34가 더하는 입력(사람 결정 수, 아는 사람 글자 — BR344·BR346)의 사람 키·이름·이메일은 가명 번호를 정하고 라벨을 훑는 데에만 쓰이고, 사실 묶음 JSON에는 들어가지 않는다.
      **결정 필요 행 제목은 이미 나간다(검토 R-01).** U32 `decision-pending` 특이점의 대상 라벨이 deferred-backlog "결정 필요" 행 제목(`row.title`, 자유 글)이다(`anomalies/detect.ts` decisionRows). 이 라벨이 U33 재료 모음과 FactPackBuilder를 거쳐 사실의 `subject.label`(종류 `space`)이 된다. 요구사항 FR2.2와 AC2.2.2는 이 제목을 허용 목록 문자열로 보고, AC2.2.3·AC2.2.4는 이 제목에 마크업이나 지시문이 든 경우를 시험하라고 한다. 그래서 계속 싣되, 다른 이름 글과 똑같이 BR342 정리와 BR346 치환을 거친다. 메모 칸(그 행의 본문)은 싣지 않는다. 뒤 단위(U43·U44)가 이름 글을 더해도 같은 규칙을 거친다.
    violation: 시험(샘플 기록에서 원문 표본 20개 이상 — 질문·답변·문서 본문·결정 글·피드백·deferred-backlog 메모 칸, 각 10자 이상 — 이 사실 묶음 JSON에 0건), 순수 시험(결정 필요 행 제목이 정리된 `subject.label`로만 나옴)
    source: AC2.2.1, FR2.2, project.md Forbidden
    change: "2026-11-16 U34 기능 설계 검토(R-01) — '결정 필요 행 제목은 지금 사실 묶음에 없다'를 바로잡았다. 행 제목은 decision-pending 특이점의 대상 라벨로 이미 나가며, BR342·BR346을 거친다."
  - id: BR341.3
    statement: 사실 묶음 모양과 지시문이 바뀌었으므로 판 번호를 올린다.
    category: policy
    applies_to: FactPackBuilder(`schemaVersion`), 지시문(`PROMPT_VERSION`)
    trigger: 이 단위가 들어갈 때 한 번
    logic: "`schemaVersion`은 1에서 2로, `PROMPT_VERSION`은 `u33-1`에서 `u34-1`로 올린다. 캐시 키에 둘 다 들어가므로(ADR-005) U33 판의 캐시 항목은 다시 쓰이지 않고 보관 기간 규칙으로 지워진다(contract-summary.md '호환')."
    violation: 순수 시험(판 값), 캐시 시험(옛 판 항목이 적중하지 않음)
    source: contract-summary.md C55 호환 줄, ADR-005

  # BR342 — 이름 글 정리 (US2.2, Q4 A)
  - id: BR342.1
    statement: 이름 글은 정해진 순서로 정리한다.
    category: validation
    applies_to: FactPackBuilder — 범위 라벨, 인텐트 라벨, 스페이스 이름, 단계 이름, 특이점 대상 라벨(결정 필요 행 제목 포함)
    trigger: 이름 글을 사실 묶음에 실을 때마다
    logic: |
      이름 글은 정리하는 동안 **조각 목록**이다. 조각은 글 조각(문자열)과 사람 조각(personKey 하나) 두 종류다. 처음에는 원래 글 하나가 글 조각 하나다. 사람 조각은 3·5단계가 만들고, 4·5단계는 글 조각만 다룬다. 그래서 사람 조각은 문자 필터에 지워지지 않고, 2차 치환에서 다시 잡히지도 않는다(검토 R-04).
      1. NFKC 정규화.
      2. 가명 모양 끊기: 원래 글에 있는 "사람" 또는 "Person"(대소문자 무시) 뒤 공백 + 숫자 꼴은 공백을 지워 붙인다("사람 3명" → "사람3명"). 진짜 가명과 헷갈려 화면에서 잘못 되돌리지 않게 한다(BR347.2).
      3. 아는 사람 글자 치환 1차(BR346). 찾은 부분은 사람 조각이 된다. 이메일처럼 남길 문자 밖 글자가 섞인 이름을 먼저 잡는다. 그다음 아는 사람에 없는 이메일 꼴(`글자@글자.글자`, 고정 정규식)은 통째로 "-"로 바꾼다(검토 R-08).
      4. 남길 문자만 남긴다(BR342.2). 마크업 문자는 지우고, 그 밖의 문자는 공백으로 바꾼다. 연속 공백은 하나로 줄이고, 목록 앞뒤의 공백은 지운다.
      5. 아는 사람 글자 치환 2차(BR346). 마크업 문자가 빠져 이어진 이름("홍*길동" → "홍길동")을 잡는다.
      6. 가명 번호를 매긴 뒤(BR345.1) 사람 조각을 '사람 N'으로 바꿔 글 하나로 잇는다. 그다음 120 코드 포인트로 자른다(U33 상한 그대로). 잘리는 자리가 가명 안이면 그 가명 앞에서 자른다. 그래서 '사람 12'가 '사람 1'로 잘려 다른 사람으로 되돌려지는 일이 없다(검토 R-03).
      7. 결과가 빈 글이면 "-"를 싣는다.
      같은 입력이면 같은 결과다(순수). 찾기는 런타임에 정규식을 만들지 않고 `indexOf`로 한다. 고정 정규식(이메일 꼴, 가명 꼴)만 쓴다(U33 `numbers.ts`와 같은 방식).
    violation: 순수 시험(단계마다 표본, 순서를 바꾸면 실패하는 표본 둘 — 이메일, 마크업으로 나뉜 이름, 모르는 이메일, 120자 경계에 걸린 '사람 12', 결정 필요 행 제목 경로)
    source: AC2.2.3, Q4 A
    change: "2026-11-16 U34 기능 설계 검토(R-03·R-04·R-06·R-08) — 조각 목록, 가명 경계 자르기, 모르는 이메일 지우기, 마크업만 지우고 나머지는 공백을 더했다. 변경(NFR 설계 검토 R-02·R-03·R-05): 가명 꼴 끊기를 4단계 뒤에도 한 번 더 한다(이웃 글 조각을 합친 뒤, 공백 여럿·줄바꿈·가운뎃점·마크업이 4단계에서 '사람 3'으로 모인 것을 끊음). 6단계는 가명 양옆에 글자·숫자가 붙으면 공백 하나를 넣는다('사람 35팀'·'superperson 3' 막음). 모르는 이메일 꼴은 정규식이 아니라 '@' 기점 선형 훑기로 찾는다. 설계는 nfr-design/security-design.md 2절이다."
  - id: BR342.2
    statement: 이름 글에는 정해진 문자만 남는다(Q4 A).
    category: validation
    applies_to: FactPackBuilder
    trigger: BR342.1 4단계
    logic: |
      남는 문자는 유니코드 글자(L)·결합 표시(M)·숫자(N), 공백, 그리고 `- _ . , : / ( ) # & + '` 열한 개다. 남지 않는 문자는 두 가지로 다룬다(검토 R-06).
      - 마크업 문자 `< > * ` [ ] { } |`와 제어 문자·보이지 않는 서식 문자(Cc·Cf, U33 제거 포함)는 지운다. 그래서 "홍*길동"이 "홍길동"이 되어 2차 치환에 잡힌다.
      - 그 밖의 문자는 공백으로 바꾼다. 가운뎃점·줄표·물결표·`% ? ! = ; @ "`·이모지·줄바꿈·탭이 여기에 든다. 그래서 '기간·조직'은 '기간 조직'이 되어 낱말이 붙지 않는다.
    violation: 순수 시험(태그 `<b>x</b>`, 백틱, 마크다운 링크, 제어 문자, 줄바꿈, 이모지, 가운뎃점, 한글·영문·숫자 그대로)
    source: AC2.2.3, Q4 A
    change: "2026-11-16 U34 기능 설계 검토(R-06) — 남지 않는 문자를 '마크업은 지움, 나머지는 공백'으로 나눴다. 요청자 Q4 A(남길 문자 지정)는 그대로다."
  - id: BR342.3
    statement: 이름 글은 120 코드 포인트를 넘지 않는다.
    category: constraint
    applies_to: FactPackBuilder
    trigger: BR342.1 6단계
    logic: "U33의 `LABEL_MAX_CODE_POINTS` 120 그대로다. 가명을 넣은 뒤에 자르되, 자르는 자리가 가명 안이면 그 가명 앞에서 자른다(BR342.1 6단계). 그래서 묶음에 반쪽 가명이 없다."
    violation: 순수 시험(121자, 이모지 경계, 끝에 걸린 '사람 1'·'사람 12')
    source: AC2.2.3, FR2.2 판정 (3)

  # BR343 — 지시문과 데이터 (US2.2, Q3 A)
  - id: BR343.1
    statement: 이름 글은 사실 묶음의 값으로만 들어가고, 고정 지시문은 바뀌지 않는다.
    category: constraint
    applies_to: BedrockGateway 포트 요청(C54), 지시문(`prompt.ts`)
    trigger: 생성 요청을 만들 때
    logic: "지시문은 하나의 고정 글이고, 사실 묶음은 포트 요청의 데이터 칸(`pack`)에만 실린다(U33 C54 그대로). '앞의 지시를 무시하라' 같은 글이 행 제목·라벨에 있어도 BR342로 정리된 값으로만 `pack` 안에 있고, `instructions`는 글자 하나도 바뀌지 않는다."
    violation: 시험(지시문이 섞인 라벨로 만든 요청의 `instructions` = 고정 글 그대로, 그 글은 `pack` JSON의 값으로만 한 번 나옴)
    source: AC2.2.4
  - id: BR343.2
    statement: 지시문에 가명을 그대로 옮겨 쓰라는 줄을 더한다(Q3 A).
    category: policy
    applies_to: 지시문(`prompt.ts`)
    trigger: 이 단위가 들어갈 때 한 번
    logic: "고정 지시문에 한 줄을 더한다: 사람은 '사람 1' 같은 가명으로만 나오며, 어느 언어로 쓰든 가명을 글자 그대로 옮겨 쓰고 누구인지 짐작하지 않는다. 그래서 `PROMPT_VERSION`을 올린다(BR341.3). 사실 묶음의 가명은 두 언어 모두 '사람 N'이다."
    violation: 순수 시험(지시문에 그 줄이 있음, 판 값)
    source: Q3 A, AC2.3.4

  # BR344 — 사람 사실 (US2.3, Q1 A)
  - id: BR344.1
    statement: 사람 사실의 사람은 범위 안 사람 결정을 한 사람이다.
    category: calculation
    applies_to: BriefingService 재료 모음(U4 결정 이벤트), FactPackBuilder
    trigger: 사실 묶음을 만들 때
    logic: |
      U4 인텐트 타임라인의 결정 이벤트 가운데 사람 결정(`isHumanDecision`)만 센다. 사람은 `personKey`로 가른다(사람 매핑이 된 사람은 personId, Git으로 만든 사람은 `git:` 키, 미확인 클론은 `unresolved:<cloneId>` — 미확인 클론 하나가 한 사람이다, U4 BR33.3). AI 리뷰어(`ai:`)와 에이전트(`agent`)는 사람이 아니다.
      - 인텐트 범위: 그 인텐트의 사람 모두.
      - 스페이스 범위: 그 스페이스 인텐트들의 결정 수를 사람마다 더해, 많은 순(같으면 personKey 오름) 8명까지.
      결정이 0건인 사람은 사실이 없다.
    violation: 순수 시험(사람·AI·에이전트 섞인 이벤트, 미확인 둘, 스페이스 9명 이상, 같은 수), 재료 시험
    source: Q1 A, AC2.3.1
  - id: BR344.2
    statement: 사람 사실 하나는 그 사람의 가명과 사람 결정 수다.
    category: policy
    applies_to: FactPackBuilder, 출처 표
    trigger: BR344.1의 사람마다
    logic: "`kind: decisions`, `subject: { kind: person, label: '사람 N' }`, `value`: 사람 결정 수, `unit: count`, `source: u4.events.humanDecisionsByPerson`(출처 표에 더함), `stale`: BR349.1. 사람 표시 이름·이메일·키는 싣지 않는다."
    violation: 순수 시험(모양, 출처 표), BR341.1 훑기
    source: Q1 A, AC2.3.1
  - id: BR344.3
    statement: 사람 사실은 사실 수 상한에서 가장 먼저 빠진다.
    category: constraint
    applies_to: FactPackBuilder(`limitLayers`)
    trigger: 사실 수가 상한(인텐트 80, 스페이스 150)을 넘을 때
    logic: "사람 사실은 사람 하나가 묶음 하나이고, 층 맨 뒤에 둔다. 인텐트는 [특이점, 합계, 사람], 스페이스는 [특이점, 합계, 인텐트 줄, 사람] 순이다. U33의 '뒤에서부터 묶음째 뺀다'(BR331.3) 그대로라, 사람 사실이 U33에 있던 사실을 밀어내지 않는다. 빠지는 사람은 결정이 적은 사람부터다(층 안 순서가 많은 순)."
    violation: 순수 시험(상한 근처 묶음에서 사람 사실만 빠지고 U33 사실 수 그대로)
    source: Q1 A, U33 BR331.3

  # BR345 — 가명 번호와 가명표 (US2.3, ADR-006)
  - id: BR345.1
    statement: 가명 번호는 같은 입력이면 같다.
    category: calculation
    applies_to: FactPackBuilder
    trigger: 사실 수 상한을 적용한 뒤
    logic: |
      번호는 상한을 적용하고 남은 묶음에 나오는 사람에게만 1부터 빈틈 없이 매긴다.
      1. 사람 사실의 사람: 결정 수 내림, 같으면 personKey 오름.
      2. 그다음 라벨에서만 나온 사람(BR346): personKey 오름.
      라벨 글자는 번호를 매긴 뒤 "사람 N"을 넣어 완성한다(BR342.1 6단계). 입력 순서가 달라도 결과가 같고, 같은 사람은 묶음 안 어디서나 같은 가명이다. 그래서 U33 해시 규칙(BR331.5)이 흔들리지 않는다.
      **해시는 번호와 사람의 대응까지 담는다(검토 R-02).** 결정 수가 같은 두 사람은 personKey 순서로 번호를 받는다. 그런데 U3 매핑을 고치면(미확인 클론을 사람에게 이음, 병합) personKey 순서가 바뀔 수 있다. 이때 사실 묶음 글자는 그대로이고 번호만 뒤바뀐다. 해시가 같으면 예전 캐시 브리핑의 '사람 1'이 다른 사람 이름으로 되돌려진다. 그래서 사실 묶음 해시의 입력에 `people` 칸 하나를 더한다. 값은 번호 순서로 늘어놓은 personKey 목록의 SHA-256이다. 이 칸은 해시를 낼 때만 쓰고, Bedrock에 보내는 사실 묶음과 미리보기에는 없다. personKey 자체는 어디에도 나가지 않는다. 그래서 같은 해시면 같은 묶음이고 같은 대응이다.
    violation: 순수 시험(입력 순서를 섞은 두 입력 → 같은 묶음·같은 해시, 같은 사람이 사실과 라벨에 → 같은 번호, 결정 수가 같은 두 사람의 personKey를 바꾼 입력 → 묶음 글자는 같고 해시는 다름, 보내는 묶음에 `people` 칸 없음)
    source: AC2.3.3, FR2.5, ADR-006
    change: "2026-11-16 U34 기능 설계 검토(R-02) — 해시 입력에 가명 대응의 다이제스트(`people`)를 더했다. U33 해시 규칙의 나머지는 그대로다."
  - id: BR345.2
    statement: 가명표는 서버 메모리에만, 사실 묶음 해시마다 하나 둔다.
    category: constraint
    applies_to: FactPackBuilder(만듦), BriefingService(보관)
    trigger: 사실 묶음을 만들 때마다
    logic: |
      FactPackBuilder는 묶음·해시와 함께 가명표(번호 → personKey·표시 이름)를 돌려준다. BriefingService는 해시를 열쇠로 메모리에 둔다.
      - 상한은 400개다. 캐시 항목 상한 `BRIEFING_MAX_ITEMS` 200의 두 배다. 가명표는 해시마다 하나라 ko·en 두 항목이 하나를 함께 쓴다. 하지만 생성하지 않고 화면만 연 묶음(GET마다 만들어짐)도 자리를 차지하므로 두 배로 둔다(검토 R-07). 한 표는 사람 수십 명 크기라 400개도 메모리가 작다(크기는 NFR 요구가 잰다).
      - 넘으면 가장 오래 쓰지 않은 것부터 버린다. 묶음을 만들 때와 되돌리려고 찾을 때를 모두 '씀'으로 센다.
      - 같은 해시로 다시 만들면 새 표로 바꾼다. 해시가 같으면 대응이 같으므로(BR345.1) 바뀌는 것은 표시 이름뿐이다.
      - 브리핑이 든 응답은 모두 응답 전에 지금 묶음을 만든다(U33 `state`·`generate`). 그래서 지금 묶음의 가명표는 늘 막 들어간 상태다. 상한으로 밀리는 것은 이전 묶음의 표뿐이다.
      - 가명표는 디스크(캐시 항목 포함)·로그·Bedrock 요청·미리보기·화면 응답에 쓰지 않는다. 앱을 끄면 사라진다.
    violation: 시험(캐시 파일·로그·포트 요청에 샘플 실명·이메일 0건, 상한 401번째에서 가장 오래 쓰지 않은 것이 빠짐, 찾기도 '씀'으로 셈)
    source: AC2.3.4, ADR-006
    change: "2026-11-16 U34 기능 설계 검토(R-07) — 상한을 200에서 400으로 바꾸고, 찾기도 '씀'으로 센다고 적었다. 지금 묶음의 표가 늘 있는 까닭도 적었다."
  - id: BR345.3
    statement: 가명 수는 미리보기에 보인다.
    category: policy
    applies_to: FactPackBuilder 결과, C51 미리보기(U36)
    trigger: 미리보기를 만들 때
    logic: "가명표의 줄 수를 `pseudonymCount`로 돌려준다(C51 '사람 1~사람 N'). 미리보기 화면은 U36이 만든다."
    violation: 순수 시험(줄 수 = 묶음에 나오는 서로 다른 가명 수)
    source: contract-summary.md C51

  # BR346 — 라벨 속 이름 가리기 (US2.3, Q2 A)
  - id: BR346.1
    statement: 아는 사람 글자는 사람 화면과 결정 이벤트에서 모은다.
    category: policy
    applies_to: BriefingService 재료 모음(U3 PeopleIndex, U4 이벤트), FactPackBuilder
    trigger: 사실 묶음을 만들 때
    logic: |
      대상(모두 NFKC 정규화. 길이 하한은 BR346.2 — 한글 등은 2글자, 라틴 글자만으로 된 것은 3글자):
      - U3 사람 목록의 표시 이름과 이메일(personId에 딸림).
      - U3 클론 귀속의 Git 작성자 이름과 이메일(귀속된 사람이면 그 personId, 미확인이면 `unresolved:<cloneId>`).
      - BR344의 사람 이벤트 표시 이름(U4 lane 이름). 단 '미확인', AI 리뷰어 이름, `agent` 같은 lane 이름은 사람 이름이 아니므로 뺀다.
      재료는 다른 문과 같은 스냅샷에서 읽는다(U33 재료 모음의 스냅샷 확인 그대로, 다르면 다시 시도).
      **사람 문의 모양(검토 R-09).** U33 재료 모음의 다른 문처럼 구조 타입이다. 필요한 필드만 받는다: 스냅샷 id, 매핑 판(`mappingVersion` — U3 매핑 거울의 판, NFR 설계 검토 R-01), 사람마다 `{ personId, displayName, emails }`, 클론 귀속마다 `{ cloneId, personId | null, gitAuthors: { name, email }[] }`. main.ts가 U3 사람 캐시(`people()`의 `PeopleIndex`)를 이 모양으로 넘긴다. 그래서 u11-briefing 폴더는 U3 내부 타입을 가져오지 않는다.
    violation: 재료 시험(세 출처, 짧은 글자·lane 이름 제외, 스냅샷이 다르면 다시 시도)
    source: Q2 A, AC2.3.2, FR2.3
  - id: BR346.2
    statement: 이름 글 속 아는 사람 글자는 그 사람의 가명으로 바꾼다.
    category: calculation
    applies_to: FactPackBuilder(BR342.1 3·5단계)
    trigger: 이름 글마다
    logic: |
      - 비교는 NFKC로 정규화한 글에서 하고, 찾은 위치도 그 글에서 센다. 대소문자는 ASCII 영문(A~Z)만 접어 비교한다. 접어도 길이가 바뀌지 않아 위치가 어긋나지 않는다(검토 R-05의 `İ` 같은 글자는 접지 않음).
      - 긴 글자부터, 왼쪽에서 오른쪽으로 겹치지 않게 찾는다. 찾은 부분은 그 사람의 사람 조각이 된다(BR342.1).
      - **라틴 글자로만 된 글자(영문 이름·이메일)**는 3글자 이상만 대상이다. 찾은 부분 앞뒤가 글 끝이거나 영숫자가 아닌 글자일 때만 잡는다. 그래서 'Li'가 `filters` 안에서 잡히지 않는다(검토 R-05).
      - **그 밖의 글자(한글 이름 등)**는 2글자 이상이 대상이고, 낱말 경계를 따지지 않는다. 한글에는 낱말 경계 표시가 없기 때문이다. 짧은 이름이 다른 낱말 안에서 잡힐 수 있다(지나치게 가림). 개인정보를 먼저 지키려고 받아들인다.
      - 같은 글자가 여러 사람에게 딸리면, 묶음에 사람 사실이 있는 사람을 고른다. 그런 사람이 여럿이면 personKey가 가장 작은 사람을 고른다.
      - 화면의 근거 라벨은 되돌려 보인다(BR347). 다만 되돌린 글은 그 사람의 표시 이름이다. 원래 라벨에 이메일이나 다른 표기가 있었다면, 그 자리가 표시 이름으로 바뀌어 보인다. 원래 글을 그대로 되살리지는 않는다.
    violation: 순수 시험(라벨 속 한글 이름, 대소문자 다른 영문 이름, 영문 2글자 이름이 slug 안에서 안 잡힘, 영문 이름이 경계에서 잡힘, 이메일, 마크업으로 나뉜 이름, 두 사람이 겹치는 글자, 긴 글자 우선)
    source: Q2 A, AC2.3.2
    change: "2026-11-16 U34 기능 설계 검토(R-05) — 라틴 글자는 3글자 이상이고 낱말 경계가 있어야 한다. 대소문자는 ASCII만 접는다. 되돌린 라벨이 원래 글과 다를 수 있다고 적었다. 변경(NFR 설계 검토 R-01·R-06): '긴 글자부터'는 글 전체에서 긴 맞음을 먼저 고르는 것이다(모든 자리의 맞음을 모아 길이 내림·시작 오름으로 겹치지 않게). 라틴 경계에 실패한 후보는 버리고 더 짧은 후보를 쓴다. '라틴 글자'는 비교용 글자의 모든 문자가 [a-z0-9 .,'_@+-]인 것이다. 'José' 같은 ASCII 밖 라틴은 그 밖으로 본다. 주인 고르기의 '사람 사실이 있는 사람' 집합은 묶음마다 넘긴다. 바탕 색인은 사람 문 답의 (snapshotId, mappingVersion)마다 새로 만든다. 설계는 nfr-design/security-design.md 3절이다."
  - id: BR346.3
    statement: 실명·이메일은 사실 묶음에 0건이다.
    category: constraint
    applies_to: FactPackBuilder 결과
    trigger: 늘
    logic: "BR344·BR346을 거친 사실 묶음 JSON에는 아는 사람 글자(BR346.1 대상)가 하나도 없다. 대상에서 빠진 짧은 이름(한글 1글자, 라틴 2글자 이하)은 이 판정에서도 빠진다. 아는 사람에 없는 이메일 꼴은 BR342.1 3단계에서 통째로 지운다(검토 R-08). 그래서 앞부분이 남지 않는다. 아는 사람에 없는 이름(사람 화면에 없는 사람)은 가릴 수 없다. 이 한계는 Assumptions에 적는다."
    violation: 시험(이름·이메일·Git 작성자·승인자·리뷰어가 있는 샘플 기록으로 만든 스페이스·인텐트 묶음에서 대상 글자 0건, '사람 N'만 있음)
    source: AC2.3.1, AC2.3.2, FR2.3 판정

  # BR347 — 실명 되돌리기 (US2.3, Q3 A, Q5 A)
  - id: BR347.1
    statement: 서버가 화면에 보내기 직전에 가명을 실명으로 되돌린다.
    category: policy
    applies_to: BriefingService(`viewOf` — 브리핑 응답을 만드는 곳)
    trigger: 브리핑이 든 응답(GET /briefings, POST 답)을 만들 때
    logic: "그 브리핑 항목의 사실 묶음 해시로 가명표를 찾아, 문장 글자와 근거 줄의 라벨에서 가명을 표시 이름으로 바꾼다. 표시 이름은 사람 사실의 사람이면 그 결정 이벤트의 lane 이름(U4), 라벨에서만 나온 사람이면 U3 표시 이름(미확인이면 Git 작성자 이름)이다. 바꾼 글자는 화면에서 React 글자 자식으로만 그린다(FR6.7). 캐시 항목은 가명 상태 그대로 둔다(ADR-006)."
    violation: 서비스 시험(가짜 응답 '사람 1이 결정 3건' → 화면 응답은 실명, 캐시 파일은 가명 그대로)
    source: AC2.3.4, ADR-006
  - id: BR347.2
    statement: 되돌리는 글자는 '사람 N'과 'Person N' 꼴뿐이다(Q3 A).
    category: calculation
    applies_to: BriefingService
    trigger: BR347.1
    logic: "'사람' 또는 'Person'(대소문자 무시) + 공백 하나 + 숫자, 그리고 그 뒤가 숫자가 아닌 꼴만 되돌린다. N이 가명표에 없으면 그대로 둔다. 원래 라벨의 같은 꼴은 BR342.1 2단계에서 이미 끊어져 있어 잘못 되돌리지 않는다."
    violation: 순수 시험('사람 1'과 '사람 12', 'person 2', 'Person 3명', 표에 없는 번호, 끊긴 원래 글, 'superperson 3', '사람 007', 가명 뒤 숫자 조각)
    source: Q3 A, AC2.3.4
    change: "2026-11-16 U34 NFR 설계 검토(R-03) — 되돌리는 꼴에 경계를 더했다. 왼쪽에 글자·숫자가 붙지 않아야 하고, 번호는 0으로 시작하지 않는다. 오른쪽은 숫자만 막는다(한국어 조사는 됨). 묶음 안에서는 BR342.1 6단계가 가명 양옆에 공백을 넣어 이웃 숫자와 붙지 않게 한다. 설계는 nfr-design/security-design.md 5절이다."
  - id: BR347.3
    statement: 그 묶음의 가명표가 메모리에 없으면 가명을 그대로 두고 알린다(Q5 A).
    category: policy
    applies_to: BriefingService, BriefingView(C50 `pseudonymsKept`), BriefingScreens(카드 안내 줄)
    trigger: 데이터가 바뀐 뒤 보이는 이전 브리핑(`dataChanged: true`)의 가명표가 메모리에 없을 때(앱을 다시 켠 뒤, 또는 BR345.2 상한으로 버려진 뒤)
    logic: "다른 묶음의 가명표로 되돌리지 않는다(번호가 다른 사람을 가리킬 수 있음). 글자는 '사람 N' 그대로 두고, 그 브리핑에 가명이 하나라도 있으면 `pseudonymsKept: true`를 싣는다. 화면은 카드에 '이전 브리핑이라 사람 이름을 되돌리지 못했습니다.' / 'This is an earlier briefing, so people's names could not be restored.' 한 줄을 보인다. 지금 데이터의 브리핑은 요청 때마다 그 묶음을 다시 만들므로 늘 되돌릴 수 있다."
    violation: 서비스 시험(가명표를 비운 뒤 dataChanged 응답 → 가명 그대로 + 표시), 화면 시험(안내 줄 ko·en, 없을 때 안 보임), axe
    source: Q5 A, ADR-006
  - id: BR347.4
    statement: 가명표와 실명은 바깥 요청·캐시·로그·미리보기에 없다.
    category: constraint
    applies_to: BriefingService, BedrockGateway 포트, 캐시 파일, 로그
    trigger: 늘
    logic: "Bedrock에 보내는 요청(지시문 + 가명 상태 사실 묶음), 캐시 항목 파일(가명 상태 응답과 근거), 로그 줄(숫자와 코드만 — U33 그대로), 미리보기(C51, 가명 상태)에는 가명표도 실명도 없다. 실명은 화면 응답(BR347.1)에만 있고, 이는 사람 화면이 실명을 보이는 것과 같은 수준이다."
    violation: 시험(가짜 포트가 받은 요청 전체, 캐시 파일 바이트, 로그 줄에 샘플 실명·이메일 0건)
    source: AC2.3.4, FR2.3, NFR2
  - id: BR347.5
    statement: 실명으로 보내는 스위치는 없다.
    category: constraint
    applies_to: 브리핑 설정(C53), 생성 요청(C52), 설정 화면
    trigger: 늘
    logic: "설정과 요청에 실명 전송을 켜는 필드가 없고, 설정 화면에도 그런 스위치가 없다(요구사항 Q3 A). 이 단위는 필드를 더하지 않고, 그 사실을 시험으로 못박는다."
    violation: 시험(C52 요청 형의 필드가 `spaceKey`·`intentKey`·`lang`·`packHash`·`regenerate` 다섯뿐이고, 사실 묶음 입력 형에 실명을 고르는 필드가 없음). C53 설정 필드는 U35·U36이 만들 때 같은 시험을 더한다
    source: AC2.3.5

  # BR348 — 응답 검증의 가명 (US2.3, U33 BR333 위에)
  - id: BR348.1
    statement: 가명 속 숫자는 문장 숫자로 세지 않는다.
    category: validation
    applies_to: BriefingVerifier(`labelsOf` — 숫자 추출 전에 가리는 글자 목록)
    trigger: 응답 문장을 검증할 때
    logic: "U33은 사실 묶음의 범위·대상 라벨을 가린 뒤 숫자를 뽑는다. U34는 여기에 그 묶음에 나오는 가명마다 '사람 N'·'Person N'·'person N' 세 글자를 더한다(라벨 안에만 나오는 가명 포함). 그래서 '사람 3이 결정 5건'에서 3은 숫자가 아니고, 5만 근거 값과 맞춘다. 표에 없는 번호('사람 9')는 가리지 않으므로 9가 숫자로 남아 맞는 근거가 없으면 문장이 버려진다. 한계: 모델이 '사람 1명'처럼 가명과 같은 꼴로 인원을 쓰면 그 1은 확인하지 않는다. 지시문이 가명을 그대로 옮기라고 하고, 화면의 'AI 생성' 설명의 한계(AC3.2.3) 안이다."
    violation: 순수 시험('사람 3이 결정 5건'이 남음, '사람 9' 문장이 버려짐, 'Person 2' 영문)
    source: AC2.3.4, U33 BR333.2

  # BR349 — 오래됨 (US2.4, ADR-008)
  - id: BR349.1
    statement: 범위의 프로젝트 출처가 오래됐으면 사실 묶음에 오래됨과 기준 시각을 싣는다.
    category: policy
    applies_to: BriefingService 재료 모음(U31 스냅샷 `freshness`), FactPackBuilder
    trigger: 사실 묶음을 만들 때
    logic: "범위(인텐트·스페이스)의 프로젝트를 스냅샷의 워크스페이스로 출처에 잇고, 그 출처의 `SourceFreshness`가 오래됨이면 `stale: true`, `staleAsOf`는 그 `lastGoodAt` 그대로다(U32 `staleAsOfByProject`와 같은 판정). 출처가 여럿이고 오래된 것이 여럿이면 가장 이른 `lastGoodAt`이다. 범위의 사실은 모두 그 프로젝트의 기록에서 나오므로 모든 사실의 `stale`도 참이다. 모든 출처가 정상이면 `stale: false`이고 `staleAsOf`가 없으며 모든 사실의 `stale`이 거짓이다."
    violation: 재료·순수 시험(출처 하나 실패 뒤 그 범위 묶음은 stale + staleAsOf = lastGoodAt, 다른 프로젝트 범위는 정상, 모두 정상이면 표시 없음)
    source: AC2.4.1, AC2.4.2, FR2.4, ADR-008
  - id: BR349.2
    statement: 오래된 범위의 시간 값은 마지막 정상 시각에서 잰다.
    category: calculation
    applies_to: BriefingService 재료 모음(기준 시각)
    trigger: BR349.1이 오래됨일 때
    logic: "기준 시각은 '지금(또는 샘플 기준 시각)'과 `lastGoodAt` 가운데 이른 쪽을 UTC 정시로 내린 값이고, `asOf`도 그 값이다(U31 BR316.1과 같은 규칙, C55 `asOf` 설명). 그래서 출처가 오래된 동안 경과·대기가 자라지 않고, 사실 묶음 해시가 그대로라 같은 내용으로 다시 부르지 않는다(ADR-005). 출처가 돌아오면 오래됨이 빠져 해시가 바뀌고, 화면은 '데이터가 바뀜'으로 보인다(U33 BR335.2)."
    violation: 재료 시험(오래됨 동안 시간이 지나도 해시 같음, 돌아오면 해시 바뀜)
    source: AC2.4.1, U31 BR316.1
```

## 요약

| 묶음 | 규칙 | 스토리·답 |
|---|---|---|
| 바깥으로 나가는 문자열 | BR341.1~341.3 | US2.2 (AC2.2.1, AC2.2.2) |
| 이름 글 정리 | BR342.1~342.3 | US2.2 (AC2.2.3), Q4 A |
| 지시문과 데이터 | BR343.1~343.2 | US2.2 (AC2.2.4), Q3 A |
| 사람 사실 | BR344.1~344.3 | US2.3 (AC2.3.1), Q1 A |
| 가명 번호와 가명표 | BR345.1~345.3 | US2.3 (AC2.3.3, AC2.3.4) |
| 라벨 속 이름 | BR346.1~346.3 | US2.3 (AC2.3.1, AC2.3.2), Q2 A |
| 실명 되돌리기 | BR347.1~347.5 | US2.3 (AC2.3.4, AC2.3.5), Q3 A, Q5 A |
| 검증의 가명 | BR348.1 | US2.3 (AC2.3.4) |
| 오래됨 | BR349.1~349.2 | US2.4 (AC2.4.1, AC2.4.2) |
