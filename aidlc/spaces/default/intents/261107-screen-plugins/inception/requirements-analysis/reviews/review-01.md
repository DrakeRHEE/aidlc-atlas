## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-11-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR5.3, FR5.4, FR5.1 | 상태 판정이 서로 겹치고 빠진 곳이 있어 개발자가 추측해야 한다. (1) "버전 다름"이 "켜짐"·"합성됨·꺼짐"과 배타적인지 겹치는지 정해지지 않았다. 켜져 있으면서 버전이 다르면, 꺼져 있으면서 버전이 다르면 무엇이 보이는가. (2) 하니스 파일의 `plugins` 배열은 켜짐이라고 하는데 그래프 노드는 `enabled:false`인 경우, 어느 쪽이 이기는지 없다. (3) FR5.4는 오버레이형을 "합성됨까지만" 보인다고 하지만 FR5.3은 켜짐/꺼짐을 모든 플러그인에 적용한다. 오버레이형의 켜짐/꺼짐을 보이는지 모호하다. (4) 플러그인 폴더가 없으면 단계 추가형/오버레이형을 구분할 근거가 그래프 노드뿐이다. 노드가 없는 합성 플러그인이 오버레이형인지, 에이전트·센서만 더하는 유형인지 정해지지 않았다. (5) 기존 값 `not-offered`(해당 없음)·`not-applied`·`unknown`이 새 값 중 무엇으로 바뀌는지 대응이 없다. | 상태별 판정 표를 하나 만든다. 입력 조합(합성 도장 유무, 하니스 `plugins`, 그래프 `enabled`, 저작 버전 유무·일치, 하니스 종류)별로 화면에 보이는 값 하나를 적는다. 충돌 시 우선순위와 오버레이형·기타 유형의 표시, 옛 상태 값 대응을 포함한다. 정하기 어려운 칸은 Functional Design으로 미루되 열린 질문 표에 올린다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR6.1, FR6.2, FR6.3 | 간트 행과 플러그인 슬러그를 잇는 방법이 없다. 코드 지식 기반상 간트 행은 상태 파일 체크리스트(번호) 순서에서 오고, 플러그인 자료는 상태 파일에 번호만 있고 번호로 판정하면 안 된다고 한다. 슬러그는 그래프 노드와 감사 기록에만 있다. FR6.1은 "그래프의 슬러그로 판정"이라고 하지만 어떤 행이 어느 노드인지 정하는 방법이 없다. 또 "실제로 돌았는지"를 화면에 어떻게 보이는지(돈 단계만 행으로 나오는지, 안 돈 플러그인 단계도 행으로 나오는지, 꺼진 플러그인의 옛 기록, 나중에 제거된 플러그인의 감사 기록 슬러그)가 요구로 적혀 있지 않다. | 행 식별 방법(감사 기록 슬러그 기준인지 체크리스트 번호와 어떻게 맞추는지)을 요구로 적는다. 돈 단계, 안 돈 단계, 꺼진 플러그인, 그래프에서 사라진 플러그인 네 경우의 화면 표시를 한 줄씩 적는다. 번호로 판정하지 않는다는 제약을 FR6에 명시한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR7.3 | "아직 코드 생성 전인 진행 중 인텐트"를 어떻게 알아보는지 기준이 없어 시험할 수 없다. 단계 진행 위치로 보는지, 상태 값으로 보는지, 사슬의 코드·시험 연결이 0이면 그런지 정해지지 않았다. 또 이 상태를 내려면 응답에 새 값이 필요할 수 있는데 가정(5절)은 "U9 사슬 계산·API 그대로"라고 한다. | "아직 추적 전"의 판정 조건을 한 문장으로 정한다(어떤 입력으로 판정하는지, 어느 계층에서 하는지). 추적 완료와 끊김인 인텐트가 이 상태로 오분류되지 않는 기준 케이스를 함께 적는다. 응답에 값이 더해지는지도 FR이나 가정에 밝힌다. | New |
| R-04 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > NFR7, FR4.1, FR5.2, FR9.1, FR10.1 | "기존 API 응답 모양은 바꾸지 않는다"(NFR7)와 필요한 변경 사이의 경계가 정해지지 않았다. 출처 종류에 "플러그인 폴더" 추가(출처 목록 응답), `/plugin-status` 상태 값 추가(FR5.2), 프로젝트 상세의 이름·버전 목록(FR9.1), 보고 화면의 조직별 채택률(FR10.1)은 모두 응답 필드나 열거 값을 더한다. 더하기만 허용하는지, 어떤 변경은 깨는 변경인지 모호해 시험 기대값 옮기기 규칙과 부딪힌다. | NFR7에 "허용되는 확장은 필드·열거 값 추가만, 기존 필드 이름·뜻·타입 변경과 삭제는 금지"라고 적고, 확장이 일어나는 응답을 FR별로 나열한다(기존 응답 모양 시험이 계속 통과해야 한다는 기준 포함). | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR4.2 | "`.gitignore`가 무시하는 다른 폴더도 읽지 않는다"는 참고 자료에 없는 새 요구다(자료는 `dist/`만 말한다). `.gitignore` 해석(중첩 파일, 부정 규칙)이라는 숨은 범위도 생긴다. | 이 줄을 빼고 `dist/` 제외만 남기거나, 요청자 확인 근거와 해석 범위를 적는다. 하위 폴더 이름과 매니페스트 `name`이 다를 때, 심볼릭 링크일 때의 처리도 한 줄로 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR2.3, FR2.5 | "밀도 있는 한 줄", "빈 공간이 크게 남지 않게"는 합격 기준이 없다. | 측정 가능한 기준으로 바꾼다. 예를 들어 1600x1000에서 첫 화면 안에 핵심 지표 4개와 요약 한 줄이 보이고 카드 높이 상한을 넘지 않는다, 또는 조직 1·인텐트 3 샘플에서 확인한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR9.1, FR10.1 | "적용"의 정의가 없다(켜짐만인지 합성됨·꺼짐도 세는지). FR10.1의 분모(프로젝트 수)에 "확인 불가" 프로젝트를 넣는지도 없다. | "적용 n개"와 채택률의 분자·분모 정의를 한 줄씩 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > FR13.2, FR13.3 | 고정 샘플 플러그인 폴더 3개(단계 추가형, 오버레이형, 버전 다름)로 FR13.3의 5가지 상태를 모두 낼 수 있는지 대응표가 없다. "확인 불가"와 하니스에 `plugins` 키가 없는 경우도 샘플에 없다. 샘플 모드가 샘플 플러그인 폴더를 자동 등록하는지도 정해지지 않았다. | 상태와 샘플 프로젝트·플러그인 폴더의 대응표를 요구에 넣고, 샘플 모드의 출처 등록 방식을 한 줄 적는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/requirements-analysis/requirements.md > NFR1, NFR10, FR1.2 | 규모(플러그인 50개, 프로젝트 2,000개), 진입 묶음 한도 709,610B와 여유 약 1.6KB, 경로별 기준 22곳은 이번에 확인한 참고 자료·코드 지식 기반에서 근거를 찾지 못했다(코드 쪽 근거일 수 있다). 분할 패널의 넓은/좁은 화면 경계 너비도 없다. | 수치마다 출처(파일·행)를 적고, 분할 패널 경계는 Cloudscape 기본값을 따른다고 명시하거나 너비를 적는다. | New |

### Summary

항목 1~12와 샘플 데이터·제약 절이 모두 FR/NFR로 덮였고, 축 검사 기준(team.md의 모든 등급 0건)과 열린 질문 이월도 잘 처리됐으며, traceability.json의 ID(FR1~FR13 하위 항목 전부, NFR1~NFR11)는 requirements.md와 정확히 일치한다. 다만 플러그인 상태 판정의 조합 규칙, 간트 행과 슬러그의 연결, "아직 추적 전"의 판정 기준, API 확장 허용 범위가 비어 있어(Major 4건) 개발자가 추측해야 하므로 NOT-READY이다.
