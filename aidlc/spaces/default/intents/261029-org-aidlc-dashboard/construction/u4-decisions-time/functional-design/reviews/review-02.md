## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR26.1, BR28.1, BR33.2 (and functional-spec.md 3절 이벤트 종류 표, Q1 A) | 설계는 "질문별 답은 모두 QUESTION_REPLIED에 있고 QUESTION_ANSWERED는 겹치는 요약"이라고 전제하고, QUESTION_ANSWERED를 점 없음·세지 않음(answer-record)으로 둔다. 실제 감사 기록(audit/842f57d10c7d-09802b48e168.md, 07:37:53 DECISION_RECORDED Q1 → 07:41:04 QUESTION_ANSWERED)에서는 글로 직접 쓴 답(Q1~Q3 등)이 QUESTION_REPLIED 없이 QUESTION_ANSWERED의 Person Reply에만 남는다(QUESTION_REPLIED 144건, QUESTION_ANSWERED 51건, DECISION_RECORDED 62건). 이런 답은 그래프 점도, 의사결정 수도, 사람의 참여 구간(실선)도 만들지 못해 가장 핵심적인 결정과 걸린 시간이 빠진다. | QUESTION_ANSWERED를 일률적으로 answer-record로 두지 말고, 같은 질문(같은 단계·같은 사람, 직전 DECISION_RECORDED의 Decision 코드 또는 시간 근접)의 QUESTION_REPLIED가 없으면 그 QUESTION_ANSWERED를 answer 이벤트(a, 사람 1, questionText = 직전 DECISION_RECORDED의 Decision·Options)로 올리는 규칙과 QUESTION_REPLIED와 합치는 규칙을 BR26에 추가한다. BR28.1과 BR33.2의 입력과 U4 수치 예시도 함께 고친다. | Resolved (reviewer) |
| R-02 | Critical | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR27.2, BR27.1, BR26.3 (functional-spec.md W17, 3절 상태 전이) | Construction 실행 모델이 실제 기록과 맞지 않는다. 실제 기록에서 code-generation의 UNIT_STARTED(15:00:43)와 UNIT_COMPLETED(15:00:50)는 일이 모두 끝난 뒤 7초 간격으로 찍힌다. 계획 승인(14:05)·REVIEW_COMPLETED(14:57)는 그 창 밖이라 "UNIT_STARTED~UNIT_COMPLETED = 실행" 규칙으로는 code-generation의 경과가 0.002h로 나온다. Construction에는 STAGE_AWAITING_APPROVAL·STAGE_COMPLETED가 없고(승인은 단위 끝의 GATE_APPROVED 하나, Stage=code-generation, Stages 필드에 5단계), 첫 단계(functional-design) 외에는 STAGE_STARTED도 없다. 그래서 BR27.2의 "단계 전체 실행"(STAGE_STARTED…STAGE_COMPLETED)은 닫히지 않은 채 진행 중으로 남고, 단위 실행과 겹쳐 경과가 이중으로 센다. 데모 데이터에는 UNIT_* 사건이 하나도 없어(demo/workspaces/** 확인) 이 결함이 시험에 잡히지 않는다. | 실제 형식에 맞춰 단위 실행의 시작·끝을 다시 정의한다(예: 같은 단위의 이전 UNIT_COMPLETED 또는 단위 첫 사건 → 이 단계의 UNIT_COMPLETED, 단위 마지막 GATE_APPROVED는 Stages 필드의 모든 단계에 걸친 단위 승인으로 처리). "단계 전체 실행"과 단위 실행이 겹쳐 세지지 않는 규칙, STAGE_COMPLETED가 없는 Construction 단계의 끝 판정, 이를 확인하는 시험 입력(실제 형식의 Construction 기록)을 규칙에 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR26.3, BR34.1 | 단계·단위 판정이 실제 기록과 어긋난다. (1) QUESTION_REPLIED는 Stage·Unit이 없고 U2 record-reader는 stage를 "바로 앞 STAGE_STARTED"로 채우는데(src/server/record-reader/audit.ts lastStage), Construction에서는 STAGE_STARTED가 첫 단계에만 있어 nfr-requirements 이후 질문의 단계가 functional-design으로 잘못 붙는다. (2) PLAN_APPROVAL_RECORDED에는 Unit 필드가 없고 `Plan Target: unit:u1-walking-skeleton`만 있으며, 그 UNIT_STARTED(code-generation)보다 먼저 기록되어 "그 시각에 열려 있는 단위 실행"으로도 단위를 못 정한다. BR34.1은 UNIT_*·PLAN_APPROVAL_RECORDED를 읽게만 하고 U2의 stage 채우기(lastStage)는 바꾸지 않는다. | BR26.3과 BR34.1에 (a) UNIT_STARTED/UNIT_COMPLETED가 단계(lastStage)를 갱신하도록 U2 파서 변경을 명시하거나 U4가 UNIT_*로 단계를 다시 계산하는 규칙, (b) PLAN_APPROVAL_RECORDED는 Plan Target에서 단위를 읽는 규칙, (c) 단위 사건 이전에 기록된 질문 답의 단위 배정 규칙을 추가한다. C14에 읽는 필드(Plan Target)를 더한다고 명시한다. | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/entities.md > DecisionEvent.findingDispositions; rules.md > BR26.1, BR30.2; functional-spec.md 9절 "지적 처리 JSON이 깨짐" | 지적 처리 모양이 실제 기록과 다르다. 실제 Review Finding Dispositions는 `{version, dispositions:[{artifact, id, fingerprint, status, decided_at_severity, reviewed_record}]}`이고 status는 "Accepted risk", "Fix requested", "Changed after review", "Approved autonomously"이며 `reason`·`rejected`는 없다(실제 기록 103건 확인). 엔터티의 `{findingId, disposition: accepted-risk\|fix-requested\|rejected, reason}`와 BR30.2의 "수락한 위험/수정 요청/거절 + 이유"를 실제 기록에서는 만들 수 없어 AC2.10.1의 "이유"가 충족되지 않는다. 데모 데이터는 또 다른 모양(`disposition`, `note`)이라 두 형식이 갈린다. 한 승인에 지적 처리가 수십 건 붙어(실제 승인 1건에 최대 수십 건) 같은 시각·같은 레인에 D 점이 겹치고 검색 결과도 D로 넘칠 수 있다. | 엔터티와 BR26.1을 실제 필드(id, status 원문, decided_at_severity, reviewed_record 경로)에 맞춰 고치고, 데모의 `disposition`/`note` 형식도 함께 읽는 규칙을 정한다. "이유"를 어디서 가져올지(리뷰 사본 review-NN.md 읽기 또는 AC2.10.1에서 이유 제외)를 결정해 계약·인수 기준 변경으로 기록한다. 한 승인의 D 점이 많을 때의 묶음 표시(예: D 하나로 접고 "N건")와 검색 대상 제외 여부도 정한다. | Resolved (reviewer) |
| R-05 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR27.3, BR31.1 (functional-spec.md W17 `state.stageProgress`) | 숨은 의존이 선언되지 않았다. (1) 타임라인 줄 순서·SKIP·phase는 상태 파일 Stage Progress 목록을 쓰는데, 현재 record-reader의 상태 해석은 currentStage 하나만 남기고(state.ts) IntentRecord에 stageProgress가 없다. BR34는 감사 기록 읽기만 넓힌다. (2) BR31.1은 units 정의(unit-of-work-dependency.md)와 source-manifest.json의 `writes` 수를 쓰지만, C14는 산출물 "내용은 [열기]로만" 읽는다고 정하고 있다. 또 `writes`는 파일·폴더 경로 목록(예: `src/server/app-settings/`)이라 "코드 변경 수"로 세는 방식이 모호하다. 데모에는 이 두 파일이 없어 숫자가 늘 0이다. | BR34를 "기록 읽기 넓히기"에서 상태 파일 Stage Progress(단계·표식·EXECUTE/SKIP·phase)와 두 산출물 파일 읽기까지 포함하도록 넓히고 C14 변경 목록·U2 소유 작업으로 기록한다. "코드 변경 수"의 정의(경로 수인지, 폴더 확장인지)와 파일이 없을 때의 값을 정하고 데모 데이터에 두 파일을 포함하라고 명시한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR26.2 | 합치기 규칙의 "Person Reply가 여러 줄이면 마지막 줄" 판정이 실제 형식과 어긋난다. 감사 기록 값은 한 줄이고 줄바꿈은 두 글자 `n`이다(예: "ㅇㅇ 이렇게 진행하자nLooks correct", Reply는 "Looks correct"). GATE_REJECTED에는 Person Reply가 없고 Feedback만 있어 비교 대상이 없다. | `n` 두 글자를 줄바꿈으로 나눠 마지막 항목과 비교한다고 적고, GATE_REJECTED의 합치기 기준(Feedback/없음)과 합쳐지지 않은 "Request Changes" 답이 a로 따로 세지는지 여부를 정한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR31.2 | 마크다운 보기 안전 규칙에 빠진 것이 있다: `//host`(프로토콜 상대) 링크, 대소문자 섞은 `JavaScript:`·`data:`, 인코딩된 `..`/역슬래시가 든 상대 링크 정규화, `#anchor` 처리, 이미지 `alt`·표 셀·링크 title 안의 HTML, 응답 `Content-Type`·`nosniff`. Q3 B로 새 마크다운 라이브러리 의존이 생기는데 NFR 단계로 넘길 항목에 적혀 있지 않다. | BR31.2에 허용 목록 방식(http/https만, 그 외는 글자)과 상대 링크 정규화·`#anchor` 규칙, 응답 헤더를 적고, 위 악성 입력을 시험 항목으로 명시한다. 새 의존(원문 HTML 비활성 설정 포함)을 NFR 요구사항 입력으로 넘긴다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/functional-spec.md > 4절 "계약에 더하는 것" | 계약 변경 목록이 불완전하다. 빠진 것: C12 함수 시그니처에 `now` 인자 추가, `personKey`의 미확인 값(`unresolved:`+cloneId, C12는 "unresolved"), `/decisions/search`의 `from`·`to`가 C5에서는 date-time인데 BR32.1은 날짜(이 컴퓨터 시간대)이고 `kind`가 C5 이벤트 종류 대신 점 글자(letter)로 바뀜, C5 findingDispositions 열거(위 Major), C11 `resolveClone`의 `isBot`을 쓰지 않는 이유, C5가 "경과·대기는 계산해 주지 않는다"고 한 것과 `/decisions/totals`의 서버 계산. | 4절 목록에 위 항목을 모두 더하고 contract-summary 반영 대상으로 표시한다. isBot 이벤트의 레인 처리(사람 레인 또는 별도)를 정한다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/functional-spec.md > 6절 데모 데이터로 확인하는 기준 | 시험 근거가 실제 형식을 덮지 못한다. 6절에 Construction(UNIT_*, 계획 승인, 단위 GATE_APPROVED), QUESTION_ANSWERED만 있는 답, 실제 지적 처리 형식, 같은 초 여러 사건의 순서를 확인하는 항목이 없다. 이 저장소 자신의 기록(`demo-self`)에는 모두 들어 있으므로 실제 기록 형식의 작은 고정 입력이 필요하다. AC2.12.1·AC3.1.1은 시험이 만든 기록에 의존하는데, AC2.12.1은 "08:50 답 = 08:50 승인 대기 시작"이 일치하도록 만든 입력에서만 1.2h + 0.9h가 나온다(07:40→08:50 = 1.17h, 08:50→09:45 = 0.92h, 합 2.08h로 "2.1h"는 맞음). | 6절에 위 항목을 추가하고 실제 형식 발췌를 고정 시험 입력으로 쓰도록 명시한다. AC2.12.1의 입력 사건 순서(DECISION_RECORDED 07:40, QUESTION_REPLIED 08:50, STAGE_AWAITING_APPROVAL 08:50, GATE_APPROVED 09:45)를 6절에 적어 둔다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR26.7, BR29.4, BR26.4, BR28 전반 | 가장자리 경우가 비어 있다. (1) 같은 시각 타이브레이크가 recordId 사전순인데 `#10`이 `#9`보다 앞서 같은 초 사건의 순서가 뒤바뀐다(같은 초 QUESTION_REPLIED 4건 등). (2) 클론이 달라 시각이 어긋나면 구간 끝이 시작보다 빨라질 수 있는데 0 이상으로 자르는 규칙이 없다. (3) BR29.4 제목은 "사람마다 고정된 색"인데 색 번호가 "(단계로 거른 뒤의) 레인 순서"라 거르기에 따라 색이 바뀐다. (4) BR26.4의 쉼표 분해는 쉼표가 든 선택지를 빈 항목이 없으면 잘못 쪼갠다. (5) 길이 0인 구간의 표시("0.1h 미만"과 0의 구분). | 타이브레이크를 (파일, 순번 숫자)로 바꾸고, 음수 구간을 0으로 자르는 규칙, 색을 인텐트 전체 기준으로 고정하는 규칙, 선택지 분해에서 "문자 라벨(A. 등)로 시작하지 않는 조각은 앞 항목에 이어 붙임" 같은 보강, 0 구간 표시 규칙을 추가한다. | Resolved (reviewer) |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/functional-spec.md > W17 | W17이 `state.stageProgress`를 쓰는데 BR34.2와 C9 변경 표는 `state.stageChecklist`라고 부른다. 구현자가 서로 다른 필드를 만들 수 있다. | W17의 이름을 `state.stageChecklist`로 통일한다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/functional-design/rules.md > BR26.8 | 질문 창이 바로 앞 DECISION_RECORDED 하나만 보는데, 실제 기록에서는 DECISION_RECORDED가 62건이고 QUESTION_ANSWERED는 51건이라 한 요약이 DECISION_RECORDED 여러 개를 덮을 수 있다. 이 경우 questionText가 마지막 질문 하나만 되고 앞 질문은 답 없이 남는다. | 한 QUESTION_ANSWERED가 앞선 DECISION_RECORDED 여러 개를 덮는 경우 questionText를 어떻게 정할지(예: 모두 이어 붙임 또는 마지막 하나 + 한계를 문서화)를 BR26.8에 한 줄로 적고, 6절 고정 입력에 이 경우를 하나 더한다. 구현을 막지는 않는다. | New |

> R-01 Reviewer note: BR26.8이 QUESTION_ANSWERED의 질문 창에 합쳐지지 않은 QUESTION_REPLIED가 없으면 answer(a, 사람)로 올리고 questionText를 창을 연 DECISION_RECORDED에서 가져온다. BR26.1, spec 3절 표, 6절 시험 입력이 함께 고쳐졌다.

> R-02 Reviewer note: BR27.2가 실제 기록 형식(작업 뒤에 찍힌 UNIT_STARTED, 단위 끝 GATE_APPROVED, Construction의 STAGE_* 미사용)에 맞게 다시 정의됐다. 시작을 같은 단위의 앞 실행 끝으로 보정하고, 이중 집계를 막고, 옛 기록 대체 규칙이 있으며, 6절에 고정 시험 입력이 생겼다. 실제 기록의 UNIT_STARTED/UNIT_COMPLETED가 단계마다 짝으로 나오는 것과도 맞는다.

> R-03 Reviewer note: BR26.3이 가장 가까운 앞 Stage 항목(Unit 또는 Plan Target)에서 단계와 단위를 U4가 다시 계산하도록 정했고, BR34.1이 읽는 필드에 Plan Target을 더했다. spec 4절 C14 행에도 반영됐다.

> R-04 Reviewer note: BR26.9가 실제 형식 `{id,status,decided_at_severity,artifact,reviewed_record}`와 데모 형식 `{disposition,note}`을 모두 읽고, 이유는 리뷰 사본 링크로 연다고 정했다. 인수 기준 해석으로 문서에 기록됐고, 승인마다 D 점 하나에 'D n'을 붙인다.

> R-05 Reviewer note: BR34.2(Stage Progress), BR34.3(source-manifest writes 수)이 record-reader 변경으로 선언됐고 C9/C14 변경 표에 들어갔다. 경로 수의 정의와 파일이 없을 때의 '정보 없음'도 정해졌다.

> R-06 Reviewer note: BR26.2가 두 글자 `n`으로 나눈 마지막 조각을 비교하고, GATE_REJECTED는 'Request Changes' 답에 합치며, 합쳐지지 않은 답은 a로 보인다고 정했다.

> R-07 Reviewer note: BR31.2가 허용 목록 링크, `//host`, 스킴 대소문자, 퍼센트 디코딩과 역슬래시 정규화, `#anchor`, 응답 헤더를 정했고, 마크다운 의존은 NFR 단계로 넘긴다고 적었다.

> R-08 Reviewer note: spec 4절 변경 표가 `now`, 미확인 personKey, search의 날짜와 letter, findingDispositions, isBot, totals 서버 계산 예외를 모두 담는다.

> R-09 Reviewer note: 6절에 Construction, QUESTION_ANSWERED 단독, 실제 지적 처리 형식, 같은 초 사건의 고정 입력이 더해졌고 AC2.12.1의 입력 순서도 적혔다.

> R-10 Reviewer note: BR26.7(파일, 숫자 순번), BR28.5(음수 구간 0, 0과 0.1h 미만 표시), BR29.4(인텐트 전체 기준 색), BR26.4(공백으로 시작하는 조각이면 원문 하나)로 모두 닫혔다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| review-brief context | 이전 지적 R-01~R-10 열림 | 모두 다시 확인했고 Fixed. 실제 감사 기록(UNIT_* 쌍, 지적 처리 JSON)과 개정 규칙이 일치함을 직접 확인했다. |

### Summary

이전 Critical 2건과 Major 3건을 포함해 R-01~R-10이 모두 해결됐고, 실제 감사 기록 형식에 맞는 규칙과 고정 시험 입력이 갖춰졌다. 남은 것은 필드 이름 통일과 한 요약이 여러 질문을 덮는 경우의 한 줄 보강뿐이며 구현을 막지 않는다.

READY
