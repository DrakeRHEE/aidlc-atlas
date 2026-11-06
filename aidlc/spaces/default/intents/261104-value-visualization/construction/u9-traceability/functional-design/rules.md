# 업무 규칙 — U9 요구사항 추적

> 입력: `inception/user-stories/stories.md`(US1.1~US1.5, AC5.1.2), `inception/requirements-analysis/requirements.md`(FR1.1~FR1.9, NFR1·NFR2·NFR6), `inception/refined-mockups/{mockups.md 2.5·3절, interaction-spec.md TraceGauge·TraceTree, design-system-mapping.md 2절}`, `inception/domain-design/{components.md, decisions.md ADR-001·004·005}`, `inception/contract-design/contract-summary.md`(C15~C18, C25~C27), 이 단계의 `functional-design-questions.md`(Q1 A, Q2 A), 실제 기록 모양(지난 인텐트 `261029-org-aidlc-dashboard` — requirements-analysis `ids[].kind`는 functional·non-functional, coverage `target`은 쉼표로 나눈 글자, 판정 표 7칸), 지금 코드 `src/shared/contracts/records.ts`(StageChecklistItem), `src/server/record-reader/{index.ts, safe-fs.ts, state.ts}`.

```yaml
rules:
  - id: BR90.1
    statement: 읽는 파일과 순서
    category: policy
    applies_to: RecordReader.readIntentTrace
    trigger: TraceIndex가 인텐트 하나의 사슬을 처음 만들 때
    logic: >
      인텐트 기록 폴더 아래 정해진 경로만 읽는다: inception/{requirements-analysis,user-stories,domain-design,units-generation}/traceability.json,
      construction/<unit>/{functional-design,nfr-requirements,nfr-design,infrastructure-design,code-generation}/traceability.json,
      construction/build-and-test/build-and-test-summary.md. <unit>은 construction/ 아래 폴더 중 이름이 단계 이름(build-and-test, ci-pipeline, functional-design, nfr-requirements, nfr-design, infrastructure-design, code-generation 등 — 단계 목록과 같은 이름)이 아니고
      다섯 단위 단계 폴더 중 하나 이상을 가진 것(이름순)이며 그 목록을 unitFolders로 돌려준다(C18에 더하는 필드, 계약 요약에 적음 — 리뷰 R-03).
      traceability.json은 경로순으로 앞 200개만 읽고, 넘으면 too-many-files 하나. 없는 파일은 문제가 아니다(그 단계 기록 없음).
      앱 시작·다시 읽기 때는 부르지 않는다(ADR-004)
    violation: 읽기 시험 실패(정해진 경로만, 200개 한도, 없는 파일 무시, unitFolders)
    source: FR1.1, C18
  - id: BR90.2
    statement: 안전과 한도
    category: validation
    applies_to: RecordReader.readIntentTrace
    trigger: 파일 하나 열 때
    logic: >
      지난 안전 fs(출처 루트 밖 실제 경로 → unsafe-path, 읽기 전용)를 쓴다. traceability.json 하나 1MB, 요약 파일 하나 2MB를 넘으면 그 파일만 빼고 too-large.
      열지 못하면 unreadable-file. 문제는 던지지 않고 issues에 담는다. signal이 끊기면 AbortError
    violation: 읽기 시험 실패(심볼릭 링크 밖 경로, 크기 넘음, 읽기 실패, 중단)
    source: NFR2, NFR6, C18
  - id: BR90.3
    statement: traceability.json 해석
    category: validation
    applies_to: RecordReader.readIntentTrace
    trigger: JSON 파일 읽음
    logic: >
      JSON이 아니거나 최상위가 객체가 아니면 invalid-json(그 파일만 뺌). stage는 글자면 그 값, 아니면 폴더 이름. unit은 경로의 construction/<unit>.
      ids[]는 requirements-analysis 파일에서만 읽는다(id·kind 글자, of 글자면 그 값). upstream_ids[]는 글자만.
      coverage[]는 id·status·target이 모두 글자인 항목만 받고, 아닌 항목은 빼고 broken-line 하나(줄 번호 없음). 모르는 필드는 버린다. 값은 글자 그대로(해석 없음).
      같은 파일 안 같은 id의 coverage가 둘 이상이면 모두 돌려주고(해석은 TraceIndex), ids[]의 같은 id는 처음 것만 쓴다
    violation: 읽기 시험 실패(깨진 JSON, 글자 아닌 항목, 모르는 필드, 중복 id)
    source: FR1.1, NFR6, AC1.3.8
  - id: BR90.4
    statement: 판정 표 해석
    category: validation
    applies_to: RecordReader.readIntentTrace
    trigger: build-and-test-summary.md 읽음
    logic: >
      줄 첫머리가 정확히 "## Target Verification Matrix"인 제목 뒤 처음 나오는 Markdown 표를 읽는다(다음 "## " 제목 전까지). 첫 줄은 머리, 둘째 줄은 구분선.
      칸 나누기: 앞뒤 '|'를 떼고 '\|'가 아닌 '|'로 나눈 뒤 앞뒤 공백을 지운다. 칸 수가 머리와 다르면 그 줄만 빼고 matrix-row-shape(line = 파일 줄 번호).
      칸은 순서대로 targetId, source, expected, actual, evidence, owningStage, verdict(머리 글자 이름이 아니라 순서로 — 지난 형식). 표나 제목이 없으면 rows 빈 목록(문제 아님).
      머리 칸 수가 7이 아니면 표 전체를 빼고 matrix-row-shape 하나(머리 줄 번호). 표는 '|'로 시작하지 않는 첫 줄(빈 줄 포함)에서 끝나고, 그 뒤 다른 표는 읽지 않는다
    violation: 읽기 시험 실패(AC1.1.6 칸 수 다른 줄 하나 → 그 줄만 빠짐·문제 1, 이스케이프된 '|', 제목 없음)
    source: FR1.1, AC1.1.6
  - id: BR91.1
    statement: 단계 상태(다음 단계 기록이 없을 때)
    category: calculation
    applies_to: TraceIndex
    trigger: 고리를 이을 다음 단계 기록이 없을 때
    logic: >
      다음 단계 파일이 있으면 그 파일이 판단 기준이다(파일이 있는데 그 ID 줄이 없으면 끊김). 파일이 없으면 인텐트 진행 기록(스냅샷의 stageChecklist)에서 그 단계 줄을 본다:
      mode SKIP 또는 mark S(점프로 건너뜀) → skipped("이 계획에는 <단계> 단계가 없음", cannot-judge),
      진행 기록은 읽혔는데 그 단계 줄이 없음 → skipped(그 계획에 없는 단계 — 샘플·옛 기록의 짧은 계획, 리뷰 R-02),
      mark가 공백·-·?·R → pending("아직 만들어지지 않은 단계: <단계>", in-progress),
      x·모르는 mark·진행 기록을 읽지 못함(체크리스트가 비었음) → done("끊김: <단계>에 기록 없음", broken).
      단위별 단계(functional-design, code-generation 등)도 같은 단계 이름의 줄로 판단한다(체크리스트는 단계 단위)
    violation: 사슬 시험 실패(AC1.3.1 끊김, AC1.3.2 건너뜀·S·줄 없음, AC1.3.3 진행 중, AC1.3.7 진행 기록 없음 → 끊김, 파일 있음이 줄보다 먼저)
    source: FR1.5, AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.7
  - id: BR91.2
    statement: 고리 상태 값
    category: calculation
    applies_to: TraceIndex
    trigger: coverage 줄 하나를 고리로 만들 때
    logic: >
      status 글자(앞뒤 공백 지움, 대소문자 그대로 비교) OK → 이어짐(target을 쉼표로 나눠 다음 줄들), N/A → not-applicable(statusDetail = target), Deferred → deferred(statusDetail = target),
      그 밖 → unknown(statusDetail = 원래 값, unknownValueCount 하나). target의 빈 조각은 버린다. OK인데 남는 조각이 없으면 unknown(statusDetail "OK, target 없음", unknownValueCount 하나).
      같은 파일·같은 단위에서 같은 id의 줄이 둘 이상이면 BR91.6의 합치기 규칙으로 하나로 본다(OK와 N/A가 함께면 OK 쪽 자식 + 나쁜 쪽 상태). reverse 필드는 쓰지 않는다
    violation: 사슬 시험 실패(AC1.3.5 알 수 없는 상태, AC1.3.6 미룸·해당 없음 글자, 빈 target, 같은 id 두 줄)
    source: FR1.5, AC1.3.5, AC1.3.6
  - id: BR91.3
    statement: 요구사항 → 스토리 → 구성 요소·작업 단위
    category: calculation
    applies_to: TraceIndex
    trigger: 사슬 만들기
    logic: >
      requirements-analysis ids[]에서 kind functional·of 없음 = 상위 FR, of 있음 = 하위 FR(of의 상위 아래), kind non-functional·of 없음 = 상위 NFR. 같은 id는 처음 것만. of가 없는 상위를 가리키는 하위 FR은 상위 FR 하나로 본다(자기 자신이 하위).
      하위가 없는 상위 FR은 자기 자신을 하위 하나로 본다(트리에서는 상위 줄 바로 아래 스토리).
      하위 FR → 스토리: user-stories 파일의 coverage(id = 하위 FR). 스토리 → 구성 요소: domain-design coverage, 스토리 → 작업 단위: units-generation coverage — 둘은 스토리 아래 나란한 두 가지이고 서로 잇지 않는다.
      작업 단위 target 조각이 U{n}이면 unitFolders 중 'u{n}-'로 시작하는 폴더가 정확히 하나일 때 그 폴더, 조각이 unitFolders의 이름 그대로면 그 폴더. 없거나 둘 이상이면 unit-not-found("단위 폴더를 찾지 못함"), 그 아래 고리 없음
    violation: 사슬 시험 실패(AC1.2.2 나란한 두 가지, AC1.2.6 단위 폴더 없음·둘, 하위 없는 상위 FR, 고아 하위 FR, 중복 id)
    source: FR1.2, AC1.2.2, AC1.2.6
  - id: BR91.4
    statement: 스토리 → 인수 기준 → 업무 규칙·파일, 인수 기준 줄 상태
    category: calculation
    applies_to: TraceIndex
    trigger: 사슬 만들기
    logic: >
      인수 기준 ID 모음 = 모든 단위의 functional-design·code-generation 파일의 upstream_ids·coverage id 중 'AC'로 시작하는 것. 'AC{a}.{b}.{c}'(정수 셋)는 스토리 US{a}.{b} 아래,
      규칙에 안 맞는 AC는 "스토리를 알 수 없는 인수 기준" 묶음으로. AC 줄은 그 AC가 나온 단위마다 하나(@unit, 단위 이름 표시, AC1.2.8).
      AC 줄의 자식(형제로 나란히, 시안 2.5): (1) 업무 규칙 줄 — 그 단위 functional-design coverage(id = AC)의 고리(OK면 target 조각마다 BR 줄, N/A·Deferred·알 수 없음이면 그 상태 줄),
      (2) 파일 줄 — 그 단위 code-generation coverage(id = AC)의 OK target 조각(경로). BR 줄의 자식은 그 단위 code-generation coverage(id = BR)의 파일 줄(같은 파일이 AC 아래와 BR 아래 둘 다 보일 수 있음).
      code-generation 파일이 그 단위에 있는데 AC·BR 줄이 없으면 끊김, 파일이 없으면 BR91.1. 파일 종류: 'src/'로 시작하면 code, 'tests/'면 test, 그 밖 other.
      AC가 "코드·시험에 닿음" = AC 자신 또는 그 AC의 BR 중 하나의 code-generation 고리가 OK로 code·test 파일에 닿음. AC 줄 상태는 BR91.6 올리기로 정하되,
      functional-design 고리가 N/A여도 code-generation 고리가 OK면 그 업무 규칙 가지만 해당 없음이고 AC는 이어짐이다(지난 인텐트 기록에 19개).
      스토리의 작업 단위(BR91.3)가 있고 그 단위의 functional-design 파일에 그 스토리의 AC가 하나도 없으면 그 자리에 끊김 한 줄(파일이 없으면 BR91.1). 일부 AC만 빠진 경우는 기록만으로 알 수 없다(알려진 한계 — functional-spec 가정)
    violation: 사슬 시험 실패(AC1.2.2 코드·시험·기타 파일, AC1.2.7 묶음, AC1.2.8 두 단위, 기능 설계 N/A·코드 생성 OK → 이어짐, 기능 설계 OK·코드 생성 없음 → BR91.1)
    source: FR1.2, AC1.2.2, AC1.2.7, AC1.2.8
  - id: BR91.5
    statement: NFR → 상세 NFR → 파일·판정 (Q2 A)
    category: calculation
    applies_to: TraceIndex
    trigger: 사슬 만들기
    logic: >
      상위 NFR → 상세 NFR: 단위별 nfr-requirements coverage(id = 상위 NFR)의 OK target 조각(NFRx.y), 단위마다 따로(@unit). 상세 NFR 아래에는 그 단위 code-generation coverage(id = 상세 NFR)의 파일과,
      판정 표의 targetId = 상세 NFR인 줄(판정 줄)만 보인다(NFR 설계·인프라 설계 글은 보이지 않음, Q2 A). 판정 표의 targetId가 상위 NFR ID 그대로면 그 상위 NFR 바로 아래 판정 줄로 둔다(nfr-requirements가 없는 짧은 계획).
      판정 값: Met → met, Not Met → not-met, Unverified → unverified, N/A → not-applicable, 그 밖 → unknown("알 수 없는 판정: <값>", unknownValueCount 하나).
      어느 상위 NFR 아래에도 닿지 않은 판정 줄은 targetId가 'T'로 시작하면 "팀·계약 목표", 아니면 "상위 NFR을 찾지 못한 상세 NFR" 묶음으로. 끝 묶음 셋은 비어도 늘 roots 끝에 있다(수 0)
    violation: 사슬 시험 실패(AC1.2.9 두 묶음, AC1.3.5 알 수 없는 판정, AC1.3.6 판정 글자, 상위 NFR ID 판정 줄, 빈 묶음)
    source: FR1.2, FR1.3, AC1.2.9, AC1.3.5, AC1.3.6
  - id: BR91.6
    statement: 줄 합치기, 상태 올리기, 끊김 수
    category: calculation
    applies_to: TraceIndex
    trigger: 사슬 만들기
    logic: >
      같은 부모 아래 같은 kind·id·unit 줄은 하나로 합친다(자식 합집합, 상태는 나쁜 쪽: broken > unit-not-found > unknown > in-progress > deferred > linked — C16).
      줄 상태: 상위 FR·하위 FR 줄은 BR91.7의 판정값을 쓴다. 그 밖 줄(스토리, AC, BR, 상세 NFR, 묶음)은 자식에서 올린다 — not-applicable·cannot-judge 자식은 빼고, 남은 자식이 모두 linked면 linked,
      linked가 하나 이상이고 아닌 것이 섞이면 partial, linked가 없으면 가장 나쁜 자식 상태, 남은 자식이 없으면 자식들의 값(전부 해당 없음이면 not-applicable, 아니면 cannot-judge). 끝 줄(파일, 판정, 끊김·건너뜀·진행 중 표시 줄)은 자기 값.
      끊긴 고리 수(brokenCount) = 서로 다른 끊긴 기록 고리 수 — 고리 키 (빠진 단계, ID, 단위)로 한 번만 센다(같은 스토리가 여러 하위 FR 아래 나와도 한 번). unit-not-found 줄도 고리 키 (units-generation, 짧은 이름, null)로 센다
    violation: 사슬 시험 실패(합치기, 상태 올리기, 같은 스토리가 하위 FR 셋에 걸린 끊김 → 1, 단위 폴더 없음 셈)
    source: FR1.4, FR1.5, C16
  - id: BR91.7
    statement: 하위 FR·상위 FR 판정, FR 게이지, rollup
    category: calculation
    applies_to: TraceIndex 게이지
    trigger: 사슬을 다 만든 뒤
    logic: >
      하위 FR은 다음 순서에서 처음 맞는 하나: not-applicable(스토리 고리가 N/A이거나, 이어진 스토리의 AC가 code-generation에서 모두 N/A), cannot-judge(경로에 건너뛴 단계가 있고 코드·시험에 닿은 AC가 없음 — 단, 코드로 이어지지 않는 옆 가지 단계 domain-design·units-generation이 건너뛰어진 것은 세지 않는다: 그 하위 FR은 분모에 남는다. 코드 생성 중 정하고 리뷰가 확인함(게이지를 부풀리지 않는 쪽), 지난 인텐트 261029 대조값 그대로),
      broken(아래에 broken 또는 unit-not-found 줄이 있음), linked(코드·시험에 닿은 AC가 하나 이상), in-progress(아래에 진행 중 줄이 있음), deferred(아래에 미룸 줄이 있음), unknown(그 밖 — 알 수 없는 상태 줄이나 이어진 것이 없음).
      하위 FR 게이지: numerator = linked, denominator = 전체 − not-applicable − cannot-judge, broken·inProgress·notApplicable·cannotJudge 수(deferred·unknown은 분모에 들고 연결 안 됨, 따로 세지 않음 — 트리에서 보임).
      상위 FR 판정 표: 하위가 모두 not-applicable → not-applicable, 모두 not-applicable·cannot-judge(cannot-judge 하나 이상) → cannot-judge(둘 다 상위 분모에서 뺌),
      나머지 하위가 모두 linked → linked, 하위에 broken이 있음 → broken, in-progress가 있음 → in-progress, 그 밖 → 하위 중 가장 나쁜 값. 트리 줄에는 linked가 아니고 linked 하위가 하나 이상이면 partial로 보인다(상위 게이지 판정은 위 표).
      rollup: 상위 FR = linked 하위 / 하위 분모, 하위 FR = 코드·시험에 닿은 AC / (AC 전체 − 해당 없음), 스토리 = 같은 AC 셈, 상위 NFR·상세 NFR·팀 목표 묶음 = 아래 판정 줄 met / 전체, 그 밖 줄은 null.
      FR 쪽 글자는 "코드·시험 연결"(시험 통과가 아님)
    violation: 게이지 시험 실패(AC1.1.2, AC1.1.3, AC1.1.4 상위 2/3·하위 4/5·해당 없음 2·끊김 1, AC1.1.5 진행 중 1·판정할 수 없음 1, 미룸 하위 → 분모에 듦, 지난 인텐트 하위 FR linked 66·broken 1·N/A 1)
    source: FR1.3, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5
  - id: BR91.8
    statement: NFR 게이지
    category: calculation
    applies_to: TraceIndex 게이지
    trigger: 사슬을 다 만든 뒤
    logic: >
      판정 표의 모든 판정 줄(묶음 포함, 읽은 줄 전체) 기준: numerator = met, denominator = 전체(not-applicable·unknown 포함), notMet·unverified·notApplicable·unknown 수.
      판정 표가 없거나 줄이 0이면 0/0. 상위 NFR 줄의 rollup은 그 아래 판정 줄 met/전체
    violation: 게이지 시험 실패(AC1.1.1 지난 인텐트 272/274·N/A 2, AC1.3.6 Not Met·Unverified 수)
    source: FR1.3, AC1.1.1, AC1.3.6
  - id: BR91.9
    statement: 추적 정보 없음
    category: policy
    applies_to: TraceIndex
    trigger: 사슬 만들기
    logic: >
      읽은 traceability.json이 하나도 없고 판정 줄도 없으면 hasTrace false, 게이지 수 0, roots 빈 목록(오류 아님). 읽기 문제만 있어도 hasTrace false이고 readIssues는 실린다.
      일부 단계만 있으면 BR91.1대로 보인다
    violation: 사슬 시험 실패(AC1.3.4)
    source: FR1.7, AC1.3.4
  - id: BR91.10
    statement: nodePath와 자식 나누기
    category: calculation
    applies_to: TraceIndex, C15·C16
    trigger: 응답 만들기
    logic: >
      nodePath = 부모 nodePath + '/' + kind ':' pct(id) [ '@' pct(unit) ] (C16 문법, 단위 파일에서 나온 줄은 늘 @unit). 묶음 id는 team-targets, orphan-nfr-detail, unknown-story-ac.
      512자를 넘으면 'h:' + base64url(SHA-256(긴 글자))이고 둘 다 색인한다. 자식 경로는 늘 부모의 긴 글자(해시 전)에 마디를 더해 만들고, 그 결과로 다시 512자를 비교한다(h: 뒤에 '/'를 붙이지 않음 — C16 정규식, 리뷰 R-05).
      자식이 200개 이하면 전부, 넘으면 offset부터 100개와 nextOffset. 응답 줄의 childCount·nextOffset·truncated는 응답 만들 때 계산한다.
      글자 상한: label 500, upstreamId 200, statusDetail 300 — 넘으면 자르고 truncated true
    violation: 계약 시험 실패(문법 벡터, 같은 내용 같은 nodePath, h: 형식, 긴 부모 아래 자식 경로, 200/100 나누기, 자르기)
    source: FR1.4, AC1.2.3, AC1.2.5, C15, C16
  - id: BR92.1
    statement: 캐시와 처음 읽기
    category: policy
    applies_to: TraceIndex
    trigger: 추적 API 요청
    logic: >
      스냅샷마다 캐시 슬롯 하나. 인텐트 사슬은 그 인텐트를 처음 요청할 때 읽어 만들고 슬롯에 둔다(최근 연 인텐트 몇 개까지 둘지는 NFR 설계). 목록 요약은 인텐트마다 게이지·끊김 수만 든다.
      스냅샷이 바뀌면 슬롯을 버리고, 진행 중인 읽기는 signal로 끊는다. 한 스냅샷 읽기는 지난 순서(id → await → 같은지 비교, 5번 넘으면 409)
    violation: 캐시 시험 실패(두 번째 요청은 다시 안 읽음, 스냅샷 바뀌면 다시, 409)
    source: NFR1, ADR-004, C15, C17
  - id: BR92.2
    statement: 추적 API 입력
    category: validation
    applies_to: GET /intents/:intentKey/trace, /trace/nodes, /trace/intents
    trigger: 요청
    logic: >
      intentKey는 지금 스냅샷에 있어야 한다(없으면 404). nodes의 path는 C16 정규식·512자·정해진 kind에 맞아야 하고(아니면 400 INVALID_INPUT), 사슬에 없으면 404. offset은 0 이상 정수(아니면 400).
      모르는 쿼리 이름은 400(details.fields만, 값 되돌리지 않음). nodePath는 사슬 안 조회 키로만 쓰고 파일 경로로 쓰지 않는다. 응답은 cache-control no-store, readIssues의 filePath는 인텐트 폴더 기준 상대 경로
    violation: 경로 시험 실패(400·404·409·no-store·상대 경로)
    source: C15, C16, C17, NFR2
  - id: BR92.3
    statement: 목록 요약
    category: calculation
    applies_to: GET /trace/intents
    trigger: 메뉴 "추적" 열기
    logic: >
      지금 데이터 모드의 모든 인텐트 한 줄씩: label·조직·프로젝트·팀(스페이스) 이름(DirectoryQuery), hasTrace, completed(공통 정의 status-group complete), 게이지 셋, brokenCount.
      추적 기록이 없는 인텐트도 hasTrace false 줄로 든다. 정렬: brokenCount 많은 순, 같으면 label 순
    violation: 경로 시험 실패(AC1.4.1 줄 모양·추적 정보 없음 줄, 정렬)
    source: FR1.6, AC1.4.1, C17
  - id: BR93.1
    statement: 추적 탭
    category: policy
    applies_to: TraceTab(intent.detail.trace 자리)
    trigger: 인텐트 상세 ?tab=trace
    logic: >
      위에서부터: 반원 게이지 셋(상위 FR·하위 FR "코드·시험 연결", NFR "Met n / m" "시험 판정" — U10 TraceGauge), 배지 줄(FR 쪽 해당 없음·진행 중·판정할 수 없음은 하위 FR 게이지(subFr)의 수, 끊김은 brokenCount; NFR 쪽 충족 안 됨·확인 안 됨·해당 없음은 NFR 게이지의 수; 공통 읽기 문제 = readIssueCount + unknownValueCount),
      분모가 0인 게이지는 U10 TraceGauge의 빈 상태("판정 대상 없음", 막대 없음),
      읽기 문제가 1 이상이면 Alert(warning) + 자세히(파일 상대 경로 + 정해진 이유 문구만), 트리. hasTrace false면 게이지·트리 대신 "추적 정보 없음 — 이 인텐트에는 단계별 추적 기록이 아직 없습니다"(오류 알림 없음).
      상태 배지는 C15 대응표대로 trace.* 또는 verdict.* 공통 색 + 기호 + 글자(ko·en), 원래 값(Met 등)은 게이지와 툴팁에만
    violation: 화면 시험 실패(AC1.1.1, AC1.1.3, AC1.3.4, AC1.3.6, 읽기 문제 상자)
    source: FR1.3, FR1.7, AC1.1.1, AC1.1.3, AC1.3.4, AC1.3.6
  - id: BR93.2
    statement: 추적 트리 조작
    category: policy
    applies_to: TraceTree
    trigger: 트리 열기·키보드·누르기
    logic: >
      처음에는 roots만, 모두 접힘. role tree, Tab 정지 하나(roving), ↑↓ 보이는 줄 이동, → 접힌 줄 펼침·펼친 줄 첫 자식, ← 펼친 줄 접음·자식이면 부모, Home·End 처음·끝, Enter·Space 펼침/접음.
      펼칠 때 C15에서 받은 children이 있으면 그것, 없으면 C16을 부른다. nextOffset이 있으면 [더 보기]가 그 줄 자식 끝에 있고 누를 때마다 100개 더, 다 받으면 사라짐. [모두 접기].
      스냅샷이 바뀌면(dataVersion) C15를 다시 부르고 펼쳐 둔 nodePath를 다시 펼치며 404 난 줄만 접는다. 줄 글자는 글자로만 그린다
    violation: 화면 시험 실패(AC1.2.1, AC1.2.3, AC1.2.4, AC1.2.5, 다시 읽기 뒤 펼침 유지)
    source: FR1.4, NFR3, AC1.2.1, AC1.2.3, AC1.2.4, AC1.2.5
  - id: BR93.3
    statement: 요약 탭 추적 요약 줄
    category: policy
    applies_to: TraceSummary(intent.detail.traceSummary 자리)
    trigger: 인텐트 상세 요약 탭
    logic: >
      C15 응답의 게이지 셋을 한 줄 글자로("상위 FR 6/7 · 하위 FR 21/24 · NFR Met 40/44 · 끊김 2")와 [추적 탭에서 보기](?tab=trace). hasTrace false면 "추적 정보 없음". 실패하면 그 칸만 "불러오지 못함"
    violation: 화면 시험 실패(AC5.1.2의 추적 요약 줄)
    source: FR5.1, AC5.1.2
  - id: BR93.4
    statement: 메뉴 "추적" 목록
    category: policy
    applies_to: TraceListPage(/trace)
    trigger: 메뉴 "추적"
    logic: >
      Cloudscape 표, 칸: 인텐트(완료면 "✓ 완료"), 조직·프로젝트·팀, 상위 FR, 하위 FR, NFR Met(숫자 + ProgressBar), 끊김 수. hasTrace false 줄은 숫자 칸 대신 "추적 정보 없음".
      한 쪽 50줄(화면에서 나눔), 정렬은 서버 순서. 줄을 누르면(Enter 포함) /intents/<key>?tab=trace(C27)
    violation: 화면 시험·끝-끝 실패(AC1.4.1, AC1.4.2)
    source: FR1.6, AC1.4.1, AC1.4.2
  - id: BR94.1
    statement: 샘플 추적 기록 (Q1 A)
    category: policy
    applies_to: DemoData
    trigger: 샘플 데이터 만들기
    logic: >
      샘플 인텐트 셋에 지어낸 단계별 traceability.json과 판정 표를 넣는다. (가) 끝난 인텐트 하나(orders 260902-order-history-export)에 끝까지 이어진 요구사항, 끊긴 요구사항, 미룸·해당 없음·알 수 없는 상태 하나씩, 판정 Met·Not Met·Unverified·N/A, 팀 목표 줄.
      (나) 끝난 인텐트 하나(insights 260810-usage-metrics-pipeline)는 거의 다 이어짐. (다) Construction 중인 인텐트 하나(payments 261020-refund-automation)는 다음 단계가 진행 중이라 진행 중 고리. 나머지 여섯은 추적 기록 없음.
      상태 파일(aidlc-state.md)과 감사 기록(audit)은 바꾸지 않는다 — 단계 진행·결정·비용 화면 숫자 그대로. 그래서 기록 파일은 그 인텐트 체크리스트에 있는 단계에만 만들고, 체크리스트에 없는 단계(domain-design, units-generation, (가)(나)의 nfr-requirements)는
      BR91.1의 "줄 없음 → 이 계획에 없음"으로 보인다. 만드는 파일(단위 폴더는 지어낸 이름):
      (가) inception/{requirements-analysis,user-stories}/traceability.json, construction/u1-export-api/{functional-design,code-generation}/traceability.json, construction/u2-export-ui/functional-design/traceability.json(code-generation 없음 → 체크리스트 x → 끊김),
      construction/build-and-test/build-and-test-summary.md(판정 표: 상위 NFR ID 줄 Met·Not Met·Unverified·N/A 각 하나 이상 + T 팀 목표 둘). 하위 FR 중 하나는 스토리 N/A, 하나는 AC가 Deferred, 하나는 알 수 없는 상태 값. 기대 게이지는 코드 생성 시험 데이터에 적어 둔다(대략 상위 2/3, 하위 4/6).
      (나) 같은 모양으로 단위 하나, 하위 FR 모두 이어짐 + 하나 끊김(대략 하위 5/6). (다) inception 둘 + construction/u1-refund-rules/{functional-design,nfr-requirements}/traceability.json, code-generation 파일 없음(체크리스트 '-' → 진행 중), build-and-test 없음.
      판정 표의 상위 NFR ID 줄은 BR91.5 규칙으로 상위 NFR 아래에 붙는다. 새 파일은 U4 산출물 목록에도 보이므로(그 단계 산출물로) 코드 생성에서 그 화면의 샘플 수 시험을 확인한다.
      사람 이름·이메일·주소는 지어낸 값만이고 저장소 검사 시험이 확인한다
    violation: 끝-끝·저장소 검사 시험 실패(AC1.5.1, AC1.5.2, 지난 샘플 숫자 그대로)
    source: FR1.8, AC1.5.1, AC1.5.2
  - id: BR94.2
    statement: 미룬 항목 처리 표시
    category: policy
    applies_to: aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md
    trigger: 이 인텐트가 끝날 때(Build and Test 이후)
    logic: >
      "요구사항 구현 추적 트리" 항목에 처리됨과 이 인텐트 이름·날짜를 적는다. U9 코드 생성에서는 하지 않고 인텐트 마무리 때 한다(기록에 남김)
    violation: 인텐트 마무리 확인 목록에서 빠짐
    source: FR1.9, AC1.5.3
```

## 요약

| ID | 규칙 | 종류 |
|---|---|---|
| BR90.1 | 정해진 경로만, traceability.json 200개, unitFolders | 정책 |
| BR90.2 | 안전 fs, 1MB·2MB, 던지지 않고 issues | 검증 |
| BR90.3 | traceability.json 해석(글자만, 모르는 필드 버림) | 검증 |
| BR90.4 | 판정 표 해석(7칸 순서, 칸 수 다르면 그 줄만) | 검증 |
| BR91.1 | 다음 단계 기록 없을 때 건너뜀·진행 중·끝남 | 계산 |
| BR91.2 | OK·N/A·Deferred·알 수 없음 | 계산 |
| BR91.3 | 요구사항 → 스토리 → 구성 요소·작업 단위(나란히), U{n} 폴더 | 계산 |
| BR91.4 | 스토리 → AC(이름 규칙) → BR → 파일(코드·시험·기타), 단위마다 | 계산 |
| BR91.5 | NFR → 상세 NFR → 파일·판정, 묶음 둘 | 계산 |
| BR91.6 | 합치기, 상태 올리기, 끊김 수 | 계산 |
| BR91.7 | 하위·상위 FR 판정과 게이지 | 계산 |
| BR91.8 | NFR 게이지(N/A·알 수 없음 분모에 듦) | 계산 |
| BR91.9 | 추적 정보 없음 | 정책 |
| BR91.10 | nodePath, 200/100 나누기, 글자 상한 | 계산 |
| BR92.1 | 스냅샷 캐시, 처음 요청 때 읽기, 409 | 정책 |
| BR92.2 | 경로 입력 검사, no-store, 상대 경로 | 검증 |
| BR92.3 | 목록 요약과 정렬 | 계산 |
| BR93.1 | 추적 탭(게이지·배지·읽기 문제·없음 상태) | 정책 |
| BR93.2 | 트리 키보드·펼침·더 보기·다시 읽기 | 정책 |
| BR93.3 | 요약 탭 추적 요약 줄 | 정책 |
| BR93.4 | 메뉴 "추적" 목록 | 정책 |
| BR94.1 | 샘플 추적 기록 셋 | 정책 |
| BR94.2 | 미룬 항목 처리 표시(인텐트 마무리 때) | 정책 |
