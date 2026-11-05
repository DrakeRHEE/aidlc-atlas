## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/domain-design/components.md > component DirectoryQuery (behaviour, 바뀌지 않음) 및 component TraceIndex depends_on DirectoryQuery, Assumptions & Open Questions 첫 항목 | 가정이 현재 코드와 맞지 않는다. src/server/u3-hierarchy-people/directory.ts의 DirectoryQuery는 intentContext가 키 네 개(intentKey, spaceKey, projectKey, orgKey)만 돌려주고, listIntents의 IntentSummary에도 기록 폴더 위치나 단계 체크리스트가 없다. 단계 체크리스트(stageChecklist)는 record-reader의 IntentRecord에 있는 스냅샷 필드이지 DirectoryQuery 문이 아니다. 인텐트가 어느 출처(로컬 폴더인지 Git 복제본인지 샘플인지)·워크스페이스·스페이스·폴더에서 왔는지도 문으로 나오지 않는다. 그래서 readIntentTrace(intentLocation)가 받을 값과 읽기용 fs를 누가 어디서 만드는지 정해지지 않았다. 또 DirectoryQuery를 "바뀌지 않는다"고 적어 두었는데 TraceIndex가 실제로 이 문을 넓혀야 하니 서술이 서로 모순된다. 의존도 TraceIndex가 스냅샷 저장소를 직접 쓰는지 DirectoryQuery를 거치는지 모호하다. | DirectoryQuery를 "바뀜"으로 고치고 새 문(인텐트의 출처·기록 폴더 위치와 단계 체크리스트)을 책임에 적는다. 또는 TraceIndex가 스냅샷 저장소와 출처 fs 만드는 곳을 명시적 의존으로 둔다. Git 출처는 읽기 전용 Git fs로 읽는다는 점, 위치는 요청 입력이 아니라 서버가 스냅샷에서 얻는다는 점(ADR-004 보안 문장)도 같이 적는다. 가정 항목은 닫는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/inception/domain-design/components.md > component IntentDetailScreens, DashboardScreens, AppShell(숫자 자리 서술); decisions.md > ADR-002, ADR-005 | 숫자 자리 목록은 AppShell이 아니라 U3 화면 폴더의 src/web/u3-hierarchy-people/slots.tsx에 있다. SLOT_OWNERS는 닫힌 타입 표(SlotId = keyof typeof SLOT_OWNERS)여서, dashboard.hero, intentDetail.trace, intentDetail.traceSummary를 쓰려면 그 표를 고쳐야 한다. 구성 요소 목록은 이 표를 가진 구성 요소를 바꿔야 한다고 어디에도 쓰지 않는다. IntentDetailScreens가 U3의 useFilledSlots, NumberSlot을 쓴다는 의존도 빠져 있다. 기존 이름 규칙은 intent.detail.timeline처럼 점으로 나뉘는데 새 이름 intentDetail.trace는 그 규칙과 다르다. ADR-005는 "기존 확장점만 쓴다"고 하지만 실제로는 U3 코드 변경이 필요하다. | DashboardScreens(U3)의 책임에 "숫자 자리 표(SLOT_OWNERS)에 hero, trace, traceSummary 자리를 더한다"를 적고 IntentDetailScreens depends_on에 DashboardScreens(자리 도우미)를 더한다(대칭 맞추기). 자리 이름은 기존 규칙(intent.detail.trace 등)에 맞추거나 다른 이름을 쓰는 이유를 적는다. 위 ADR 두 곳의 "앱 틀은 고치지 않음" 표현도 맞게 고친다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/domain-design/components.md > component RecordReader entities ReadIssue, 엔티티 소유 표 | ReadIssue는 이미 src/server/record-reader/types.ts에 있고 모양이 다르다(sourceId, filePath, line, reason). 여기서는 issueKey, relativePath, reasonCode, lineNumber로 새로 정의해 같은 이름의 엔티티가 두 모양이 된다. 또 TraceIndex가 "알 수 없음" 판정을 읽기 문제로 센다고 하는데, 그 이유 값이 닫힌 enum(ReadIssueReason)에 없다. 판단은 TraceIndex이고 읽기 문제 소유는 RecordReader라서 경계가 흐리다. | 기존 ReadIssue를 확장하는 것으로 적고(새 reason: 크기 초과, 깨진 JSON, 표 열 수 불일치), TraceIndex가 세는 "알 수 없음"은 ReadIssue가 아니라 TraceChain.readIssueCount의 별도 구성(예: 알 수 없음 수)이라고 구분한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/domain-design/decisions.md > ADR-004 Consequences; components.md > component TraceIndex behaviour(목록 요약) | 목록 요약은 인텐트마다 게이지(FR 비율, NFR Met 비율, 끊김 수)가 필요해서 첫 목록 요청이 인텐트 2,000개의 추적 파일을 모두 읽는 셈이다. 요구사항 시험 규모로는 약 2만 번의 파일 읽기이고, 기존 reader 한도는 출처당 동시에 2개(MAX_READS_PER_SOURCE=2)와 출처당 10초(SOURCE_TIMEOUT_MS)다. NFR1 목표(캐시 없음 2초, 앞 항목)는 달성 근거가 없다. 요구사항 7절이 NFR 설계로 미룬 항목이긴 하나, readIntentTrace가 이 한도 안에서 도는지 따로 도는지도 정해져 있지 않다. | 미리 만들기 대 첫 요청 때 만들기의 결정을 NFR Design의 필수 항목으로 Assumptions & Open Questions에 올리고, readIntentTrace가 reader의 읽기 한도·시간 한도를 같은 방식으로 받는지 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/domain-design/decisions.md > ADR-006, ADR-007, ADR-003 Alternatives Rejected | 단계 규칙(Architecture Standards)은 대안을 둘 이상 검토하라고 하는데, ADR마다 버린 대안이 하나뿐이다. ADR-005와 ADR-007의 "화면에서 계산" 대 "서버가 축척별 묶음 계산"만 있고, 서버 응답에 묶음 정보를 미리 싣는 중간안 등은 검토되지 않았다. | 대안을 하나씩 더 적거나, 대안이 하나뿐인 이유를 ADR에 한 줄 남긴다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/domain-design/components.md > component VisualKit와 AppShell, decisions.md > ADR-003 | VisualKit은 앱 틀 폴더 안에 두면서 AppShell에 depends_on(언어·테마·문구)을 갖고, AppShell은 VisualKit을 공개한다. 같은 폴더 안 양방향 import가 되기 쉽다. ADR은 "VisualKit은 라우터·등록을 가져오지 않는다"는 ESLint 규칙을 코드 생성 때 만든다고만 한다. 방향은 맞다(AppShell → VisualKit은 파일 재공개일 뿐이고 VisualKit → AppShell은 messages, shell-context 값만 읽음). 하지만 구성 요소 표는 AppShell dependents에 VisualKit을 두고 있어 그림의 화살표 방향과 읽는 방향이 헷갈린다. | 한 줄 설명을 더한다: AppShell은 VisualKit을 호출하지 않고 폴더 입구(index)에서 다시 내보내기만 하며, VisualKit은 messages와 shell-context만 읽는다. 위 ESLint 규칙을 Functional Design의 검증 목록에 올린다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| YAML 규칙 수작업 점검 (components.md) | 이름 16개 모두 고유, depends_on과 dependents가 모두 대칭, 엔티티 소유자 하나씩(TraceNode 참조 두 개는 owned_by 선언됨), 순환 없음(그림 포함) | 구조는 통과한다. 의미 문제는 위 Major 두 건이다 |
| traceability.json 대 stories.md | 스토리 US1.1~US8.4 27개가 모두 coverage에 있고 stories.md에 없는 ID도 없다. 대상 구성 요소 이름은 모두 components.md에 존재 | 통과 |
| ESLint 경계 대 설계 | 서버 쪽은 TraceIndex가 record-reader/index.ts와 u3 directory.ts만 쓰면 규칙을 지킨다. U8의 U4·U5 문 사용은 기존 규칙 안이다 | 통과. 단 Major 1(DirectoryQuery 확장)과 Major 2(U3 숫자 자리 표 변경)는 코드 생성 때 해당 단위 파일을 건드린다 |
| ADR 필수 항목 | ADR-001~007 모두 Context, Decision, Consequences, Alternatives Rejected, 보안 문장이 있음 | 통과(대안 수는 Minor) |
| 요구사항·시안 모순 | NFR1(느슨한 읽기, 60MB), NFR2(한도 1MB, 2MB, 200개), NFR7(기존 응답 뜻 유지)과 직접 충돌하는 서술은 없다. 시안의 메뉴 "추적", 탭 다섯, ?tab=trace는 일치 | 통과 |

### Summary

구조(대칭, 순환, 소유, 스토리 추적)는 건전하고 ADR도 형식을 갖췄다. 다만 TraceIndex가 기대는 DirectoryQuery 문과 숫자 자리 표(U3)가 지금 코드에 없고, 설계가 "바뀌지 않음"과 "기존 확장점만"이라고 적은 점은 고쳐야 한다. 이 둘은 Major 2건이라 기준에 따라 READY지만 사람이 승인 전에 반영 여부를 판단하길 권한다.
