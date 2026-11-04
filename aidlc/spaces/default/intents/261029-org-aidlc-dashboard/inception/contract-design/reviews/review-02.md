## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T09:09:27Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C14 files > audit/<host>-<cloneId>.md read 목록 ("Timestamp, Event, Stage는 필수. 없으면 broken-line") | 이 저장소의 실제 감사 기록(audit/842f57d10c7d-09802b48e168.md)은 항목 903개 중 Stage 필드가 있는 것이 약 189개뿐이다. HUMAN_TURN(70), HOST_TURN(14), SENSOR_FIRED/PASSED(약 275), ARTIFACT_CREATED/UPDATED(약 200), PHASE_*, WORKFLOW_STARTED, PRACTICES_*, SESSION_COMPACTED, QUESTION_REPLIED(102)에는 Stage가 없다. 계약대로면 정상 항목 대부분이 broken-line이 되어 `unreadableLines`(C1 ReadStatus)가 크게 부풀고 `ReadIssue`가 폭증한다. 또 질문 원문과 선택지가 담긴 QUESTION_REPLIED(Question, Reply, Options)는 주요 사건 목록에 없고 Stage도 없어 버려지므로, DecisionEvent의 `questionText`·`options`를 DECISION_RECORDED/QUESTION_ANSWERED만으로 채워야 하는데 질문 문장은 그쪽에 없다(QUESTION_ANSWERED는 Details와 Person Reply만 있음). | 필수 필드를 Timestamp와 Event 둘로 줄이고 Stage는 그것을 쓰는 사건 종류(STAGE_*, GATE_*, REVIEW_*, DECISION_RECORDED, QUESTION_ANSWERED 등)에만 요구하도록 고친다. 목록에 없는 사건(HUMAN_TURN, SENSOR_*, ARTIFACT_*, PHASE_*)은 broken-line이 아니라 "무시"로 센다고 명시한다. 질문 원문의 출처(QUESTION_REPLIED의 Question/Options 또는 질문 파일)를 정하고 C14 목록에 넣는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C4 CloneAttribution.cloneId, C9 AuditEntry.cloneId, C14 audit 경로 | `cloneId`의 정의가 세 곳에서 다르다. C4는 "파일 이름의 기기-클론 부분", C14는 `<host>-<cloneId>`로 둘로 나누고, C9는 "파일 이름에서"라고만 한다. 실제 파일 이름은 `842f57d10c7d-09802b48e168.md`처럼 12자리 16진수 둘이고(`aidlc/.aidlc-clone-id`도 두 값을 담고 있음), 계약만 보고는 어느 쪽이 키인지 알 수 없다. cloneId는 사람 매핑표(`cloneLinks`)와 `personId` 해석의 키이고 `people-mapping.json`에 영구 저장되므로, 구현마다 다르게 자르면 저장된 매핑이 깨진다. | cloneId를 "파일 이름 전체(확장자 제외)"로 할지 뒤쪽 조각으로 할지 한 가지로 정하고, 실제 파일 이름 예시와 함께 C4, C9, C14에 같은 문장으로 적는다. 매핑표 저장 형식(C16)의 키도 같은 정의로 맞춘다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C13 registration 마지막 항목 ("API 경로는 위 C2~C8의 소유 단위만 등록한다") vs 계약 목록 C2 / C2 본문 | C2의 소유 단위는 U3인데 본문은 U1이 `/orgs`, `/projects`, `/spaces`, `/intents` 경로를 먼저 구현한다고 한다. C13 규칙대로면 U1은 U3 소유 경로를 등록할 수 없다. U3이 U1 코드를 이어받는 시점의 소유 이전 규칙도 없다. | C13에 "U1이 걷는 뼈대 동안 C2의 기본 경로를 임시 소유하고 U3 시작 시 소유를 넘긴다"는 예외를 적거나, C2 소유를 U1(기본)과 U3(확장)으로 나눠 표에 쓴다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C14 files의 `<phase>/<stage>/reviews/review-NN.md` 와 `<phase>/<stage>/*` | Construction 단계 산출물은 단위별 폴더 아래에 놓이므로(`construction/<unit>/<stage>/`, 기능 설계 단계 정의의 per-unit record dir) `<phase>/<stage>` 패턴만으로는 리뷰 사본과 산출물 목록을 찾지 못한다. 현재 `construction/`은 비어 있어 이 저장소로는 확인되지 않는다. | 경로 패턴에 `construction/<unit>/<stage>/` 형태를 추가하고, `StageRun.outputs`와 `reviewCopies`에 단위 이름을 담을지 정한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C5 DecisionEvent.actorKind, C9 AuditEntry | `actorKind`(human / ai-reviewer / agent)를 어떤 필드로 판정하는지 계약에 없다. AuditEntry에는 cloneId와 fields만 있고, 같은 클론 파일 안에 사람 입력(Person Reply)과 에이전트 활동이 섞여 있다. FR7.1의 AI 회색 레인이 이 값에 달려 있다. | 사건 종류와 필드에서 actorKind를 정하는 규칙을 적는다(예: Person Reply가 있으면 human, REVIEW_COMPLETED의 Reviewer가 있으면 ai-reviewer, 그 외 agent). 해석 책임이 U4라면 그렇게 명시한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C12, C8 /reports/summary, 열린 질문 C12 | C8은 서버가 `elapsedHours`·`waitHours`를 계산해 주는 구조인데, C12 모듈이 서버에서 쓸 수 있는지는 기술 스택 결정에 달려 있다. 열린 질문에 대안(화면에서 계산)이 있어 막히지는 않지만, 그 경우 C8 PeriodSummary의 응답 모양이 바뀌어 U8 계약이 깨지는 변경이 된다. | NFR Design 이전에 "같은 언어 불가 시 C8 `metrics`에서 시간 필드를 빼고 화면이 계산"이라는 대안 계약을 미리 한 문단 적어 두고, 결정 시점을 NFR Design로 못 박는다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C3 POST /sources (location, tokenEnvVar), C15 auth | `tokenEnvVar`가 형식만 맞으면 어떤 환경 변수 이름이든 허용되고, `location`에 임의 주소를 넣을 수 있다. 사용자가 실수로(또는 화면 조작으로) 무관한 변수(예: AWS 자격 증명)를 등록하면 그 값이 입력한 호스트로 전송될 수 있다. 토큰을 명령줄·저장 파일에 남기지 않는 방법(예: 환경 변수나 임시 헤더로 전달)도 계약에 없다. | `location`은 https 스킴만 허용하고 `file://`·ssh 형식은 거부한다고 INVALID_INPUT 사유(`invalid-url`)에 명시한다. 토큰 전달 방식을 한 문장으로 정하고, 토큰이 든 변수 이름은 등록 때 화면에서 확인받는 흐름을 Functional Design에서 다루도록 남긴다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C5 DecisionEvent.questionText·options, C14 audit 읽기 목록 | 실제 감사 기록에서 QUESTION_REPLIED의 Question은 대개 '질문 8개를 ...파일에 만들었습니다. 어떻게 답하시겠어요?' 같은 답변 방식 안내이고 Reply는 'Guide me' 같은 값이다. 실제 질문별 답은 QUESTION_ANSWERED의 Details('Q1: ...')에 질문 번호와 함께 들어 있다. 현재 계약은 questionText를 QUESTION_REPLIED에서 가져오라고만 하므로, 피드나 그래프에서 '질문'은 안내문이고 '답'은 'Guide me'로 보이며 실제 의사결정 내용(Q1~Qn 답)은 질문 없이 답변만 남을 수 있다. | QUESTION_REPLIED의 Question이 답변 방식 안내인 경우와 QUESTION_ANSWERED의 Details(질문 번호 접두사)를 어떻게 DecisionEvent로 묶을지 C5·C14에 한 문장으로 정한다. 질문 원문은 질문 파일에 있어 이번에 읽지 않으니, 질문 번호만 보여 주는 것으로 한계를 명시해도 된다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C14 audit 읽기 목록 (Options 필드) | QUESTION_REPLIED의 Options는 JSON 배열 문자열(`["Guide me","I'll edit the file","Chat"]`)이고 DECISION_RECORDED의 Options는 쉼표로 이어진 문자열(`Guide me,I'll edit the file,Chat`)이다. 쉼표가 든 선택지가 있으면 쉼표 분리가 틀어진다. 계약은 둘 다 `options: string[]`로 합친다고만 한다. | 두 필드의 분해 규칙(JSON 배열 우선, 쉼표 문자열은 분리하되 실패하면 한 덩어리로)을 C14에 적는다. | New |

> R-01 Reviewer note: C14가 필수 필드를 Timestamp·Event 둘로 줄였고, Stage는 '단계가 있는 사건' 목록에만 필수로 바꿨다. QUESTION_REPLIED 등은 직전 STAGE_STARTED로 단계를 정하고, HUMAN_TURN·SENSOR_*·ARTIFACT_* 등 목록 밖 사건은 '무시'로 센다. 실제 감사 기록(HUMAN_TURN 71건, SENSOR_* 283건, ARTIFACT_* 215건)이 broken-line이 되지 않는다. 질문 원문 출처도 C5와 C14에 적혔다.

> R-02 Reviewer note: cloneId를 '감사 기록 파일 이름에서 .md만 뺀 전체'로 통일했고, C4, C9, C14, C16에 같은 정의와 예시가 있다. 실제 파일 `842f57d10c7d-09802b48e168.md`와 일치한다.

> R-03 Reviewer note: C13에 U1이 C2 기본 경로를 먼저 등록하고, U3 시작 때 등록과 코드를 U3 폴더로 옮겨 소유를 넘기는 예외가 적혔다. C2의 소유 설명과도 맞다.

> R-04 Reviewer note: C14 경로에 `construction/<unit>/<stage>/` 형태가 들어갔고, 산출물 목록에 단위 이름을 담는다. `reviewCopies`에도 `unit` 필드가 있다.

> R-05 Reviewer note: C5에 actorKind 판정 규칙(human, ai-reviewer, agent)이 사건 종류와 필드 기준으로 적혔고 소유 단위는 U4다.

> R-06 Reviewer note: C12에 같은 언어가 아닐 때의 '대안 계약'(화면 쪽 모듈만 사용, `/reports/summary`가 StageRun과 DecisionEvent를 함께 반환)과 결정 시점(NFR Design)이 적혔다.

> R-07 Reviewer note: git-hosting은 https만 받고 사용자 정보가 든 주소는 invalid-url이다. tokenEnvVar는 `AIDLC_ATLAS_` 접두사 패턴으로 제한됐고, C15에 토큰 전달 방식(프로세스 환경 변수와 credential helper, 같은 호스트에만 전송)이 적혔다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (이 단계에 정해진 도구 없음) | 해당 없음 | 실제 기록 파일(`audit/842f57d10c7d-09802b48e168.md`)의 사건 종류와 필드 모양을 직접 대조했다. 사건 이름, 항목 경계, cloneId 정의는 계약과 일치한다. |

### Summary

이전 지적 R-01~R-07은 모두 반영됐고 실제 감사 기록과도 맞는다. 남은 것은 질문 원문 출처와 Options 분해 규칙 두 가지 Minor뿐이라 구현 전에 정해 두면 충분하다.
