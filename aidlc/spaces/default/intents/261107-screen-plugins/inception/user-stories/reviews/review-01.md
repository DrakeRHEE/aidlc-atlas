## Review

**Verdict:** READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-11-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > US1.1 (AC1.1.2), US1.2 (AC1.2.1) | FR1.2는 조직·프로젝트·팀·인텐트 네 종류의 상세를 요구하는데 인수 기준은 프로젝트 하나만 시험한다. 페르소나 P3(팀 → 인텐트 탐색)의 핵심 경로인 팀·인텐트 상세 패널에 기준이 없다. "핵심 숫자·목록 요약"도 어떤 숫자인지 적히지 않았다. 아무것도 고르지 않은 처음 상태, 주소의 키가 없는 대상을 가리킬 때(AC1.2.1은 정상 키만 다룸)도 기준이 없다. | 조직·팀·인텐트 각각에 대해 패널에 보일 항목을 한 줄씩 적는 인수 기준을 더한다(예: 인텐트면 상태·경과·비용 등 지난 상세 화면의 어느 숫자). 선택이 없을 때의 안내와, 존재하지 않는 `projectKey` 등으로 열었을 때의 동작(오류 없이 선택 없음 상태 등)을 Given/When/Then으로 추가한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > US4.1 / US4.3 / US5.1 (플러그인 폴더·합성 기록이 없는 경우) | requirements.md 5절은 실제 모드에서 합성된 플러그인이 없는 것이 정상이고 "합성된 플러그인 없음" 빈 상태를 보이는 것이라고 가정했지만, 이 빈 상태와 관련한 인수 기준이 하나도 없다. 플러그인 폴더를 등록했지만 플러그인이 0개인 경우, 폴더 경로가 사라졌거나 읽을 수 없는 경우, 출처 중 플러그인 폴더가 하나도 없는 경우의 카탈로그·적용 현황 화면이 정해지지 않았다. 지금 실제 환경이 바로 이 상태이므로 개발자가 추측해야 한다. | 빈 카탈로그(등록 폴더 없음 / 폴더는 있으나 플러그인 0개 / 폴더 읽기 실패)와 합성 기록이 하나도 없는 적용 현황의 화면 문구·상태를 정하는 인수 기준을 US4.1~US5.1에 더한다. 읽기 실패는 읽기 문제로 하나 세고 나머지 화면은 유지한다는 점도 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > AC1.3.2, AC1.4.1 | "정해진 키", "정해진 우선 규칙"은 지금은 시험할 수 없는 기준이다. Functional Design에서 정한다는 근거는 있지만, 기준 자체는 QA가 쓸 수 없다. | Functional Design에서 값이 정해지면 이 두 기준을 구체 키·구체 규칙으로 갱신하라는 후속 표시를 Assumptions에 더하거나, 그때까지 시험할 수 있는 최소 결과(포커스가 패널로 이동한다 / 한쪽만 보이고 다시 여는 수단이 보인다)를 기준 문장에 직접 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > AC2.3.1, AC2.1.1, AC2.2.2 | AC2.3.1의 "…(비용 합계, 의사결정·AI 리뷰 수, 진행 중·미분류 등)"은 "등"으로 끝나 어떤 숫자가 몇 개인지 닫혀 있지 않다. AC2.1.1의 "화면 위쪽 중심", AC2.2.2의 "조직 1·인텐트 몇 개인 데이터"도 시험 입력과 합격선이 모호하다. | "자세한 숫자"에 들어갈 숫자 목록을 지난 대시보드 카드 기준으로 전부 나열하고, 샘플 데이터 규모(조직 수·인텐트 수)를 구체값으로 쓴다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > US5.1 (FR5.3 표 3번 줄, FR5.7) | 합성 도장도 없고 플러그인 폴더에도 없는 경우("칸 없음, 그 프로젝트와 무관")와, `not-offered` 값이 그대로 남는다는 것(FR5.7)은 인수 기준이 없다. FR5.4의 "둘 다"(stages와 overlays 모두 가진 매니페스트) 유형도 AC5.3.1/5.3.2에 어느 쪽으로 표시되는지 적혀 있지 않다. | AC5.1.x에 "칸 없음"과 `not-offered` 유지를, AC5.3.x에 "둘 다" 유형의 표시를 한 줄씩 더한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > US10.1 (AC10.1.1) | 채택률의 분모가 0인 경우(그 조직의 프로젝트가 전부 확인 불가)와, "플러그인별" 채택률인지 조직 전체 합산인지가 기준에 드러나지 않는다. | 분모 0일 때의 표시(예: "—"와 "확인 불가 n")를 인수 기준으로 더하고, 플러그인마다 하나씩 보이는지 명시한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > US6.1 / US6.2 | 간트가 읽는 `stage-graph.json`이 없거나 깨졌을 때의 동작이 기준에 없다(NFR6은 Deferred). 이때 모든 행이 일반 단계로 그려지고 읽기 문제가 하나 세는지 정해야 한다. | 그래프 파일 읽기 실패 시 플러그인 배지 없이 일반 단계로 그리고 읽기 문제로 센다는 기준을 US6.2에 더한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > AC5.4.2, AC3.1.3, AC14.1.3, US1.4 | AC5.4.2의 "`aidlc` 명령을 실행한 흔적이 없다"는 관찰 방법이 없고, AC3.1.3은 사용자가 보는 결과가 아니라 코드 구조 기준이다. AC14.1.3은 AC1.4.2와 같은 내용이다. US1.4는 "서로 망가뜨리지 않기를"이라는 부정형 목표라 가치 문장이 약하다. | AC5.4.2는 "프로세스 생성 호출 없음(정적 검사나 시험 더블)"처럼 확인 수단을 적고, AC3.1.3은 린트·검사 규칙으로 옮겨 NFR 쪽 기준으로 삼는다. AC14.1.3은 AC1.4.2를 가리키는 한 줄로 줄이고, US1.4의 목표를 "시연 중에도 탐색 상세를 보여준다"처럼 긍정형으로 고친다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/user-stories/stories.md > Assumptions & Open Questions | requirements.md 5절의 "같은 이름 플러그인이 두 폴더에 있을 때"와 FR5.3의 `source-changed` 판정 여부는 요구사항의 열린 질문인데, 스토리 쪽 Assumptions에는 옮겨 적지 않았다. 플러그인 이름 중복 시의 카탈로그 표시도 기준이 없다. | 두 질문을 Functional Design으로 미룬다고 Assumptions & Open Questions에 적고, 중복 이름 카탈로그 표시 기준은 설계 확정 뒤 추가하기로 명시한다. | New |

### Summary

FR1~FR14의 모든 하위 요구사항이 존재하는 US 아이디로 이어지고(추적 OK 행 확인), ID 규칙(US{g}.{s}/AC{g}.{s}.{c})·Given/When/Then 형식·우선순위(Must/Should/Could)·페르소나(P1~P6)가 요구사항과 일치하며 요구사항에 없는 기능을 새로 만든 흔적도 없다. 역할 상자 주장도 `src/web/u7-demo/role.ts`의 `ROLE_HOMES`(첫 화면 이동만 하고 메뉴·데이터 접근은 바꾸지 않음)로 확인되어 FR14는 근거가 맞다. 다만 탐색 상세 패널의 비프로젝트 대상과 예외 입력, 그리고 지금 실제 환경의 상태인 플러그인 빈 상태에 인수 기준이 없는 Major 2건이 남아 있고, 이는 기준을 몇 줄 더하면 풀리므로 엔지니어링이 시작하는 데는 막히지 않는다고 본다(READY, 어드바이저리).
