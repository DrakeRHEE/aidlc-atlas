# 업무 규칙 — U44 u44-org-briefing

> 입력:
> - `functional-design-questions.md`(Q1~Q4 모두 A)
> - `inception/user-stories/stories.md`: US3.8 AC3.8.1~3.8.3
> - `inception/requirements-analysis/requirements.md`: FR3.10, FR1.3, FR2.1, FR2.2
> - `inception/domain-design/components.md`: FactPackBuilder·BriefingService(조직 범위), BriefingScreens(OrgBriefingLine)
> - 계약 C50~C56, C59
> - 앞 단위 규칙: U33(BR331~), U34(가명·허용 목록), U36(BR361~BR369 — 켜짐·동의·미리보기·장부·샘플), U43(BR431 팀 상황·막힘)
>
> 조직 범위는 새 규칙을 만들기보다 기존 규칙을 org로 넓힌다. 아래 "같다"는 그 규칙을 바꾸지 않고 org에도 쓴다는 뜻이다.

```yaml
rules:
  # BR441 — 범위와 API
  - id: BR441.1
    statement: 조직 범위는 질의 `scope=org`(GET 조회·미리보기)와 본문 `scope: "org"`(POST)로 부른다.
    category: validation
    applies_to: briefing/routes.ts (GET /briefings, GET /briefings/preview, POST /briefings)
    trigger: 브리핑 요청
    logic: "scope는 'org' 하나만 받는다. scope와 spaceKey·intentKey를 함께 보내면 400 INVALID_INPUT(field scope). scope 값이 'org'가 아니면 400(field scope). 셋 다 없으면 지금처럼 400(field scope). 닫힌 질의·본문 이름 목록에 scope를 더한다. 조직 범위는 늘 있으므로 404가 없다."
    violation: "400 INVALID_INPUT, details.fields[].field = scope"
    source: FR2.1, FR3.10, AC3.8.2

  - id: BR441.2
    statement: 응답의 범위는 { kind: org, label: 'organization' }이고 key가 없다.
    category: constraint
    applies_to: C50 BriefingState.scope, C51, C52 응답
    trigger: 조직 범위 응답
    logic: "label은 고정 글자 'organization'이다. 화면은 이 글자를 보이지 않고 언어별 문구('조직 전체' / 'Whole organization')로 그린다."
    violation: "계약 시험: org 응답에 key 없음, label 'organization'"
    source: FR2.1, C50

  - id: BR441.3
    statement: 조직 범위의 캐시·작업 키는 scopeKind 'org', scopeKey 'org'다.
    category: constraint
    applies_to: briefing/key.ts, cache-codec.ts
    trigger: 키를 만들 때
    logic: "keyIdOf·scopeLangKeyOf에 ('org', 'org', lang)를 넣는다. 캐시 형식은 scopeKind에 org를 받는다. scopeKey는 빈 글자를 받지 않으므로 고정 글자를 쓴다. 캐시 항목 판(2)은 그대로다."
    violation: "같은 언어의 조직 요청은 같은 키, 다른 언어는 다른 키(AC3.1.3과 같음)"
    source: AC3.8.2, FR3.5

  - id: BR441.4
    statement: 조직 범위의 검사 순서·작업·장부·동의·미리보기는 스페이스·인텐트와 같다.
    category: policy
    applies_to: briefing/service.ts
    trigger: 조직 범위 GET·미리보기·POST
    logic: "U36 POST 14단계, 미리보기 검사 순서(BR364.1), 같은 (범위, 언어)의 작업 하나(AC3.4.4), 기간 생성 횟수 장부 하나(조직 호출도 같은 장부에 셈), 입력 토큰 상한 40,000을 그대로 쓴다. 동의는 범위와 상관없이 받는 곳·묶음 판에 묶인 기존 동의 하나다(Q4 A). 실패는 메모리에 15분, 캐시하지 않는다."
    violation: "U33·U36 서버 시험의 표를 org 줄로 한 번씩 더 돌린다"
    source: AC3.8.2, FR3.10

  # BR442 — 조직 사실 묶음 (Q1 A, Q3 A, Q4 A)
  - id: BR442.1
    statement: 조직 사실 묶음은 층 셋이다 — 조직 합계, 조직 특이점, 스페이스 요약.
    category: calculation
    applies_to: briefing/fact-pack.ts, materials.ts
    trigger: 조직 범위 묶음 만들기
    logic: "층 순서는 [조직 합계, 조직 특이점, 스페이스 요약]이다. 상한(BR442.5)을 넘으면 지금 자르기 규칙(`limitLayers`)처럼 마지막 층의 끝 묶음부터 통째로 뺀다. 그래서 덜 급한 스페이스 요약이 먼저 빠지고, 그다음 낮은 특이점이 빠진다. 스페이스 묶음의 인텐트 줄(15줄)은 조직 묶음에 없다. **합계 보호(검토 R-09):** `limitLayers`는 층 1(합계)의 사실을 빼지 않도록 조직 범위에서 층 1을 자르기 대상에서 뺀다. 그리고 크기를 고정한다. 합계 사실은 18개 이하다(상태 둘, 경과, 대기, 결정 셋, 비용 둘, 추적 상태 최대 여섯, 거버넌스 하나, 여유 둘). 특이점 묶음은 하나에 5개 이하다(종류, 심각도, 시간 아닌 근거 최대 셋). 그래서 층 1+2의 최대치는 18 + 20×5 = 118로 150보다 작다. 시험이 이 세 숫자를 고정한다."
    violation: "묶음 시험: 층 순서, 넘칠 때 빠지는 순서, 층 1+2 최대 118, 스페이스 0개 남아도 합계 그대로"
    source: AC3.8.2, FR2.1, Q1 A

  - id: BR442.2
    statement: 조직 합계 사실은 기존 스페이스 합계와 같은 종류·source를 조직 전체로 계산한 것이다.
    category: calculation
    applies_to: fact-pack.ts (조직 합계)
    trigger: 조직 범위 묶음 만들기
    logic: "subject는 { kind: org, label }이다. 사실은 진행 중·완료 수(intent-status), 경과·대기(hours), 결정 사실 셋, 비용 합계와 hasUnpriced, 추적 상태마다 하나, 거버넌스 미해결 링크다. 값의 뜻이 같으므로 source 이름도 스페이스 합계의 이름을 그대로 쓴다. 입력은 디렉터리의 모든 인텐트다. **진행 중·완료 구분(검토 R-08):** 지금 스페이스 합계의 두 사실은 kind·subject·source가 같고 값만 달라 모델이 둘을 가리지 못한다. 조직 묶음은 추적 상태 사실과 같은 방식으로 label에 상태를 붙인다. 합계는 'organization:in-progress'·'organization:complete', 추적은 'organization:<state>'다. 스페이스 합계의 같은 문제는 이 단위 밖이라 deferred-backlog에 남긴다."
    violation: "데모 데이터의 조직 합계 = 모든 스페이스 합계의 합(시험)"
    source: AC3.8.2, FR1.3

  - id: BR442.3
    statement: 스페이스 요약은 스페이스마다 사실 다섯 개 이하다.
    category: calculation
    applies_to: fact-pack.ts (스페이스 요약), materials.ts, BriefingAnomalyDoor(새 메서드), anomalies/service.ts·space-status.ts
    trigger: 조직 범위 묶음 만들기
    logic: "subject는 { kind: space, label }이다. 사실은 진행 중 수, 완료 수, 막힘 수(U43 BR431 정의 그대로), 가장 긴 대기(진행 중 인텐트의 wait 최댓값, hours, 진행 중이 없으면 이 사실 없음), 비용 합계(모르면 기존 noInfo 규칙)다. 진행 중·완료는 label에 ':in-progress'·':complete'를 붙인다(BR442.2와 같은 방식). 막힘 수와 가장 긴 대기는 새 source 이름 둘을 닫힌 목록에 더한다. 나머지는 기존 이름이다. **입력(검토 R-02):** (1) 진행 중·완료·막힘 수와 스페이스 순서는 특이점 문의 새 메서드 `spaceStatuses({ asOf })`가 준다. 이 메서드는 U43 `/anomalies/spaces`와 같은 계산(`space-status.ts`)을 쓰되, 기준 시각이 층 2와 같은 정시다. 계산은 자르기 전의 특이점 색인 전체로 한다. 층 2의 20개 자르기(`anomaliesOf`)는 층 2에만 쓴다. (2) 가장 긴 대기는 재료 모으기가 이미 읽는 인텐트 타임라인(스페이스 줄을 만드는 그 값)에서 스페이스마다 진행 중 인텐트의 최댓값을 잡는다. (3) 두 입력은 재료 모으기의 같은 스냅샷 일관성 검사(`snapshotId` 비교와 다시 시도) 안에서 읽는다."
    violation: "데모 스페이스 하나의 요약 값 = 그 스페이스 팀 상황 카드 값(시험)"
    source: AC3.8.2, Q1 A

  - id: BR442.4
    statement: 같은 이름의 스페이스는 '<프로젝트 이름>/<스페이스 이름>'으로 가린다.
    category: constraint
    applies_to: fact-pack.ts (스페이스 요약 label)
    trigger: 조직 안에 같은 이름의 스페이스가 둘 이상
    logic: "U43 팀 상황 카드의 링크 이름 규칙과 같은 기준이다. 같음은 정리(`cleanLabel`)를 지난 뒤의 글자로 판정한다(검토 R-08). 정리 뒤 글자가 'organization'과 같아도 프로젝트 이름을 붙인다(예약어). 프로젝트 이름을 붙여도 같으면 키 순서로 '#2'·'#3'을 붙인다. 바꾼 label도 기존 정리·120자 상한을 지난다."
    violation: "시험: 이름이 같은 두 스페이스(정리 뒤 기준), 'organization'이라는 스페이스, 프로젝트까지 같은 두 스페이스의 label이 모두 서로 다름"
    source: AC3.8.2

  - id: BR442.5
    statement: 조직 묶음의 사실 상한은 150개이고, 스페이스 순서는 팀 상황과 같다.
    category: constraint
    applies_to: shared FACT_LIMITS, fact-pack.ts
    trigger: 조직 범위 묶음 만들기
    logic: "FACT_LIMITS에 org: 150을 더한다(space 150과 같음). 스페이스 요약은 U43 팀 상황 순서(가장 급한 것 먼저, 같으면 키)로 놓는다. 조직 특이점은 지금 묶음과 같이 높은 순 20개다."
    violation: "시험: 스페이스 40개 세계에서 150개 이하, 남는 스페이스가 급한 순 앞쪽"
    source: AC3.8.2, Q1 A

  - id: BR442.6
    statement: 조직 묶음에는 사람 사실이 없다. 라벨에 섞인 이름은 지금처럼 가명이 된다.
    category: policy
    applies_to: fact-pack.ts, privacy.ts
    trigger: 조직 범위 묶음 만들기
    logic: "사람 층을 만들지 않는다. 특이점의 사람 대상은 지금처럼 인텐트 대상으로 바뀐다. **라벨 가명(검토 R-01):** 인텐트·스페이스·프로젝트 라벨 안에서 알려진 사람 이름이 나오면 지금 규칙(`nameTableOf`)대로 '사람 N'이 된다. 그래서 조직 묶음의 가명표는 라벨에서 나온 사람만 담는다. 미리보기의 pseudonymCount도 그 수다. 표는 지금처럼 서버 메모리에만 있고, 응답을 되돌릴 때 쓴다. 이름 대조기는 조직 전체 인텐트를 입력으로 만든다. 그 비용은 NFR 요구에서 잰다."
    violation: "시험: subject.kind person 0건. 라벨에 데모 사람 이름이 든 경우 pseudonymCount = 라벨 가명 수이고 묶음에 실명 0건, 든 것이 없는 경우 pseudonymCount 0"
    source: FR2.3, Q3 A

  - id: BR442.7
    statement: 묶음 판은 3 그대로이고, 조직 묶음은 지금 동의가 보인 사실 종류·필드만 쓴다.
    category: policy
    applies_to: fact-pack.ts FACT_PACK_SCHEMA_VERSION, 공유 FACT_SUBJECT_KINDS
    trigger: 늘
    logic: "FACT_SUBJECT_KINDS에 org를 더한다. 사실 종류(kind)와 필드는 늘지 않는다. 새 source 이름 둘(BR442.3)은 source 필드의 값이다. 판을 올리지 않으므로 기존 동의·캐시·샘플 해시는 그대로다(Q4 A)."
    violation: "시험: 판 3, 기존 샘플 여섯 편의 해시 그대로"
    source: FR4.2, Q4 A

  - id: BR442.8
    statement: 조직 묶음의 기준 시각과 오래됨은 지금 규칙을 조직 전체로 넓힌다.
    category: calculation
    applies_to: materials.ts (scopeStaleAsOf)
    trigger: 조직 범위 묶음 만들기
    logic: "오래된 출처가 하나라도 있으면 stale true이고, staleAsOf는 그 출처들의 마지막 정상 읽기 시각 가운데 가장 이른 것이다. asOf는 지금처럼 정시로 내리고, 오래됨이면 staleAsOf와 견줘 이른 쪽이다. 샘플 모드는 데모 기준 시각이다."
    violation: "시험: 출처 하나가 오래됨이면 stale true"
    source: FR2.4

  - id: BR442.9
    statement: 기록 원문은 조직 묶음에도 없다.
    category: policy
    applies_to: fact-pack.ts
    trigger: 늘
    logic: "문자열 필드 허용 목록(scope.label, subject.label, 열거 값)과 정리·길이 규칙(U34)을 그대로 쓴다. 조직 묶음도 같은 '원문 0건' 시험을 지난다."
    violation: "시험: 데모 원문 표본 글자 0건"
    source: FR2.2

  # BR443 — 지시문
  - id: BR443.1
    statement: 조직 범위는 지시문 판 'u44-1'을 쓰고, 스페이스·인텐트는 'u34-1' 그대로다.
    category: policy
    applies_to: briefing/prompt.ts
    trigger: 조직 범위 요청을 만들 때
    logic: "조직 지시문은 지금 지시문과 같고, 두 곳만 다르다. 읽는 사람이 조직장이라는 점과, 스페이스 subject가 팀이라는 점이다. 출력 모양(C56)·길이 상한·검증은 같다. **고르는 곳(검토 R-07):** `prompt.ts`에 범위 종류를 받아 { 판, 지시문 }을 돌려주는 함수 하나를 둔다. 지금 상수 `PROMPT_VERSION`('u34-1')과 `BRIEFING_INSTRUCTIONS`는 이름과 값을 그대로 두고 space·intent가 쓴다. 조직은 새 상수 둘(판 'u44-1', 조직 지시문)을 쓴다. 서비스의 키 만들기, 요청 만들기, 토큰 어림이 모두 이 함수를 거친다. 키에 범위 종류가 이미 들어 있어 판을 나누지 않아도 캐시가 섞이지는 않는다. 그래도 판을 나누는 것은 조직 지시문을 바꿀 때 조직 캐시만 새로 만들게 하려는 것이다."
    violation: "시험: org 키의 promptVersion u44-1, space·intent 키 u34-1, 기존 PROMPT_VERSION 가져오는 시험 녹색 그대로, 조직 요청의 지시문이 조직 지시문"
    source: AC3.8.2

  # BR444 — 샘플
  - id: BR444.1
    statement: 샘플 파일에 조직 범위 ko·en 두 편을 더한다.
    category: policy
    applies_to: demo/briefing-samples.json, sample-briefings.ts
    trigger: 샘플 모드
    logic: "샘플 읽기가 kind org(key 'org')를 받는다. 두 편은 데모 기준 시각의 데모 조직 묶음 사실로 쓰고 packHash를 적는다. 같은 검증기를 지나 버린 문장이 0이다. 사람은 나오지 않는다(BR442.6). 샘플 모드의 조직 브리핑은 바깥 호출·동의·횟수가 없다(US3.7과 같음)."
    violation: "시험: 여덟 편 모두 지금 데모 묶음 해시 = 파일 packHash, 버린 수 0"
    source: AC3.8.2, AC3.7.1~3.7.5

  # BR445 — 되돌리기
  - id: BR445.1
    statement: 조직 캐시 항목은 기존 캐시 폴더에 항목마다 파일 하나로 둔다.
    category: constraint
    applies_to: cache-codec.ts, 앱 데이터 폴더
    trigger: 조직 브리핑을 캐시할 때
    logic: "새 파일 종류나 폴더는 없다. U36·U43·U42 판은 org 항목 파일을 형식 오류(corrupt)로 판정하고 **그 파일을 지운다**(서비스 `loadOne` → `discard`, 로그 `briefing-cache-discarded`). 다른 항목은 그대로 읽는다(항목마다 파일). v0.4.0에는 브리핑이 없다. 그래서 되돌려 띄워도 앱이 뜬다. 다시 올리면 지워진 조직 브리핑은 캐시에 없다. 사람이 [만들기]를 누를 때만 새로 만들며, 실제 모드라면 바깥 호출 한 번과 장부 한 건이 든다(검토 R-06). 자동으로 다시 만들지는 않는다."
    violation: "시험: U36 판 형식 사본(고정)이 org 파일을 corrupt로 판정, 서비스 경로에서 그 파일이 지워지고 space 파일은 읽힘"
    source: AC3.4.5, team.md Deployment(되돌리기)

  # BR446 — 대시보드 한 줄 (Q2 A)
  - id: BR446.1
    statement: 조직 브리핑 한 줄은 대시보드 리드 문장 바로 아래, 조직 특이점 개수 위에 있다.
    category: policy
    applies_to: web u3 Dashboard·SLOT_OWNERS, u11 register.ts
    trigger: 대시보드
    logic: "자리 dashboard.org-briefing을 SLOT_OWNERS와 대시보드 순서(dashboard.lead → dashboard.org-briefing → dashboard.lead-anomalies)에 더하고, u11이 등록한다. 자리 규칙대로 채우는 단위가 없으면 그리지 않는다."
    violation: "e2e: 1440px에서 리드 문장 → 조직 줄 → 특이점 개수 순서(AC9.2.2 그대로)"
    source: AC3.8.1, FR9.2, C59

  - id: BR446.2
    statement: 한 줄의 글자는 조직 브리핑 상태에 따라 정해진다.
    category: policy
    applies_to: OrgBriefingLine
    trigger: 조직 범위 GET 응답
    logic: "functional-spec.md 6.2절 표대로다(엔티티 OrgBriefingLine.state와 일대일). 요점은 넷이다. (1) done이면 '(AI 생성) 조직 브리핑: <요약>'과 [브리핑 보기]다. (2) 켜져 있거나 샘플이 있는데 브리핑이 없으면 '조직 브리핑 만들기'와 [브리핑 보기]다. (3) 실제 모드에서 꺼져 있거나 샘플이 없으면 조직 브리핑 글자는 없다. (4) 만든 브리핑이 없으면 '팀별 브리핑 보기' 링크가 늘 함께 있다(AC3.8.3)."
    violation: "화면 시험: 상태마다 글자와 링크"
    source: AC3.8.1, AC3.8.3, Q2 A

  - id: BR446.3
    statement: '팀별 브리핑 보기'는 같은 화면의 팀 상황 줄로 간다.
    category: policy
    applies_to: OrgBriefingLine, TeamStatus
    trigger: 링크를 누름
    logic: "팀 상황 머리(h2 '팀 상황')에 고정 id와 `tabIndex={-1}`을 단다. 링크는 `href=\"#<그 id>\"`인 링크다(역할 link). 누르면 기본 이동을 막고, 누른 그 순간 문서에서 머리를 찾는다(검토 R-05). 머리가 있으면 그리로 스크롤하고 초점을 둔다. 줄임 동작(`prefers-reduced-motion: reduce`)이면 바로 이동하고, 아니면 부드럽게 스크롤한다. 머리가 없으면 `/explore`로 간다. 머리가 없는 경우는 셋이다. 팀 상황 청크가 아직 오지 않음, 팀 상황 조회 실패, 스페이스 0개다. 팀 상황이 불러오는 중이나 실패 상태에서도 머리를 그리는지는 지금 코드 그대로 따른다. 머리가 있으면 그리로 간다."
    violation: "e2e: 링크를 누르면 팀 상황 머리에 초점. 화면 시험: 머리가 없을 때(청크 전·실패·0개) `/explore`, 줄임 동작 갈래"
    source: AC3.8.3, US10.1

  - id: BR446.4
    statement: [브리핑 보기]는 한 줄 바로 아래에 조직 브리핑 카드를 펼치고 접는다.
    category: policy
    applies_to: OrgBriefingLine, BriefingCard
    trigger: 단추를 누름
    logic: "단추는 aria-expanded와 aria-controls(카드 id)를 가진다. 화면을 열 때마다 접힌 채다. 펼친 카드의 머리는 h3다(interaction-spec). 카드 안의 [만들기]·미리보기·보내기·다시 만들기는 스페이스 카드와 같다. 만들기를 누른 뒤 카드는 펼친 채로 남고, 결과가 오면 한 줄도 바뀐다."
    violation: "화면 시험: 펼침·접힘, aria-expanded, 머리 h3"
    source: AC3.8.1, Q2 A
    change: "2026-11-19 코드 생성, 요청자 A: 펼친 카드 머리는 h2다(BR447.1 change 줄). 위의 'h3'은 'h2'로 읽는다"

  - id: BR446.5
    statement: 한 줄과 카드는 같은 조회 하나를 나눠 쓴다.
    category: constraint
    applies_to: OrgBriefingLine, use-briefing.ts, BriefingSlot.tsx(나눔)
    trigger: 대시보드
    logic: "조직 범위 조회는 화면에 하나뿐이다. **구조(검토 R-03):** (1) `use-briefing.ts`의 범위 형에 `{ org: true }` 갈래를 더한다. 조회 경로(`briefingPath`)·미리보기 경로(`previewPath`)·POST 본문·`useResource` 키가 이 갈래에서 `scope=org`를 쓴다. (2) `BriefingSlot.tsx`를 둘로 나눈다. `BriefingSlot`은 지금처럼 훅을 스스로 부르고, 그 결과를 새 부품 `BriefingPanel`에 넘긴다. `BriefingPanel`은 훅 결과(상태, 만들기·보내기·다시 만들기, 미리보기·동의 모달)를 받아 카드와 대체 특이점 목록을 그린다. 스페이스·인텐트 자리의 동작과 시험은 그대로다. (3) 조직 줄은 훅을 한 번 부르고, 펼쳤을 때 같은 결과를 `BriefingPanel`에 넘긴다. generating이면 지금처럼 1초마다 다시 조회하며 타이머는 하나다. 대시보드의 5분 다시 읽기로 브리핑이 생성되지는 않는다(AC3.1.2)."
    violation: "화면 시험: 조직 조회 요청 1회, 펼쳐도 늘지 않음, generating 중 1초 타이머 하나. 기존 BriefingSlot 시험 녹색 그대로"
    source: AC3.1.2, AC3.4.4

  - id: BR446.6
    statement: 한 줄은 대시보드의 나머지를 막지 않는다.
    category: constraint
    applies_to: OrgBriefingLine
    trigger: 불러오는 중·실패
    logic: "불러오는 동안에는 한 줄 높이를 비워 둔다. 그래서 첫 응답 전후로 아래가 한 줄만큼 흔들리지 않는다. 응답 뒤 요약이 두 줄로 줄바꿈하면 높이가 그만큼 는다. 이것은 막지 않는다(검토 R-04). 조회가 실패하면 조직 브리핑 글자 없이 '팀별 브리핑 보기'만 보인다. 이것이 AC3.8.3의 남는 모양과 같다. 콘솔에 오류 이름을 남기지 않는다. 요약 글자는 React 글자 자식이고, 줄바꿈하되 자르지 않는다."
    violation: "화면 시험: 조회 실패 → 팀 링크만. e2e 콘솔 오류 0건"
    source: AC3.8.3, FR6.7, NFR1

  # BR447 — 카드
  - id: BR447.1
    statement: 브리핑 카드는 머리 수준을 속성으로 받고, 조직 카드의 제목은 '조직 브리핑'이다.
    category: policy
    applies_to: BriefingCard, BriefingPanel(BR446.5)
    trigger: 조직 카드
    logic: "headingLevel 속성(기본 2, 조직 3)을 BriefingCard와 BriefingPanel에 더한다. 스페이스·인텐트 카드는 그대로 h2다. 조직 카드가 ready·실패일 때 보이는 특이점 목록은 조직 특이점 목록이다(기존 목록 부품, 범위 org). 조직 카드의 오래됨 표시는 지금 카드 규칙 그대로다. 한 줄에는 오래됨 표시가 없다."
    violation: "화면 시험: 조직 카드 머리 h3, 기존 카드 h2 그대로"
    source: AC3.8.1, interaction-spec BriefingCard
    change: "2026-11-19 코드 생성, 요청자 A: 조직 카드 머리는 h3이 아니라 h2다. 대시보드에서 조직 줄 위의 머리는 h1뿐이라 h3이면 axe heading-order(moderate) 위반이 난다(팀 관행: 등급 무관 0건). headingLevel 속성(기본 2)은 그대로 두고 조직 카드도 2를 쓴다. 위 logic의 '조직 3'과 violation의 'h3'은 'h2'로 읽는다"

  # BR448 — 빼기
  - id: BR448.1
    statement: U44를 빼거나 끄면 대시보드는 AC3.8.3 모양으로 돌아간다.
    category: policy
    applies_to: 대시보드
    trigger: 자리를 채우는 단위가 없음, 또는 실제 모드 꺼짐
    logic: "자리를 등록하지 않으면 한 줄 전체가 없고, 리드 문장·조직 특이점 개수·팀 상황 줄이 그대로 남는다. 등록했지만 꺼져 있으면 '팀별 브리핑 보기'만 남는다."
    violation: "화면 시험: 자리 없음 → 대시보드 나머지 그대로"
    source: AC3.8.3, FR3.10

  # BR449 — 공유 계약의 바뀌는 곳 (검토 R-10)
  - id: BR449.1
    statement: 조직 범위로 바뀌는 공유 형·상수·서비스 자리를 한곳에 모은다.
    category: constraint
    applies_to: src/shared/contracts/briefings.ts, briefing/service.ts, 로그
    trigger: 늘
    logic: "바뀌는 것은 아래다. 모두 선택 필드이거나 열거 값을 하나 더하는 것이다. 그래서 기존 응답 모양과 필수 필드 목록(`*_REQUIRED_FIELDS`)은 그대로다. (1) `BriefingScopeKind`에 org를 더한다. (2) `BriefingScopeRef.key`를 선택으로 바꾼다(org일 때만 없음). (3) `FactPack.scope.kind`에 org를 더한다. (4) `FACT_LIMITS`에 org: 150을 더한다. (5) `FACT_SUBJECT_KINDS`에 org를 더한다. (6) `BriefingRequest`에 선택 필드 `scope: 'org'`를 더한다. (7) 서비스 `placeOf`에 org 갈래를 더한다. 이 갈래는 키를 찾지 않고 label 'organization'을 준다. (8) 로그 줄의 `scopeKind` 필드 값에 org가 생긴다. 필드 목록은 그대로다. (9) 장부 항목은 범위를 담지 않으므로 바뀌지 않는다. C50·C51·C52의 모양 시험은 org 줄을 하나씩 더한다."
    violation: "계약 시험: 필수 필드 목록 그대로, org 응답 모양. 로그 시험: 필드 목록 그대로"
    source: FR2.1, C50, C51, C52, C55
```

## 요약 표

| ID | 규칙 | 근거 |
|---|---|---|
| BR441.1~441.4 | `scope=org`로 부름, 응답 범위 'organization', 키 ('org','org',lang), 검사·작업·장부·동의·미리보기 같음 | FR2.1, FR3.10, AC3.8.2 |
| BR442.1~442.9 | 묶음 층 셋(합계·특이점·스페이스 요약, 합계 보호), 합계는 기존 source + 상태 label, 스페이스 요약 다섯 사실(입력은 특이점 문의 `spaceStatuses`), 같은 이름 가리기, 상한 150·팀 상황 순서, 사람 사실 없음(라벨 가명은 있음, Q3 A), 판 3(Q4 A), 오래됨, 원문 없음 | AC3.8.2, Q1 A |
| BR443.1 | 조직 지시문 판 u44-1, 기존 u34-1 그대로 | AC3.8.2 |
| BR444.1 | 샘플 조직 ko·en 두 편 | AC3.8.2, US3.7 |
| BR445.1 | 캐시 항목 파일 하나씩, 이전 판은 org 파일만 버림 | AC3.4.5 |
| BR446.1~446.6 | 대시보드 한 줄의 자리·글자·팀 링크·펼침·조회 하나·막지 않음 | AC3.8.1, AC3.8.3, Q2 A |
| BR447.1 | 카드 머리 수준 속성, 조직 카드 h3 | AC3.8.1 |
| BR448.1 | 빼거나 끄면 AC3.8.3 모양 | AC3.8.3 |
| BR449.1 | 공유 형·상수·서비스 자리·로그의 바뀌는 곳 | FR2.1, C50~C52, C55 |

검토(NOT-READY, Major 3·Minor 7) 뒤에 고친 곳이 있다(2026-11-19). R-01은 BR442.6, R-02는 BR442.3, R-03은 BR446.5·447.1에 반영했다. R-04는 BR446.2·446.6, R-05는 BR446.3, R-06은 BR445.1, R-07은 BR443.1에 반영했다. R-08은 BR442.2~442.4, R-09는 BR442.1, R-10은 BR449.1에 반영했다.
