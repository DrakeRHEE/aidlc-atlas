## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-10-31T08:55:02Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/requirements-analysis/requirements.md > FR9, FR10, FR11, FR12, FR13 (모두 Must) | 이 다섯 개 Must 요구사항에는 Given/When/Then 인수 기준이 아예 없거나 일부만 있다. FR9는 CRUD(등록·수정·삭제·삭제 확인)에 대한 기준이 없고, FR10(문서 목록·빈 상태), FR11(데모 샘플이 조직 3개 이상·미분류·미확인 사례를 포함한다는 것), FR12(3막 8장면 이동·강조), FR13(한/영 전환, 원문 미번역)은 QA가 합격/불합격을 판정할 기준이 없다. 이 프로젝트의 inception 규칙은 모든 요구사항에 명확한 pass/fail 기준을 요구한다. | FR9.1, FR10, FR11.1, FR12.1~12.3, FR13.1에 각각 Given/When/Then 기준을 추가한다. 예: 카탈로그 항목 삭제 시 확인 대화상자 후에만 삭제됨, 데모 모드에서 세 이야기 각각이 끝까지 재생됨, 언어 전환 시 라벨만 바뀌고 질문·답변 원문은 그대로임. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/requirements-analysis/requirements.md > FR2.1~FR2.5, FR3.2, NFR3 | 프로젝트와 클론의 식별 기준이 정해져 있지 않다. (1) 같은 저장소를 두 폴더에 등록하거나 로컬 폴더와 Git 호스팅 양쪽으로 등록하면 같은 프로젝트·인텐트가 두 번 집계되는지(FR2.5의 "합계가 맞는다"와 충돌할 수 있음) 말이 없다. (2) 관리자의 조직 지정·사람 매핑표를 어떤 키(경로, 원격 URL, 클론 ID)로 저장하는지 없어서, 폴더 이동·저장소 이름 변경 후 NFR3의 "앱을 다시 켜도 유지"가 지켜지는지 판정할 수 없다. (3) 원격이 없거나 해석할 수 없는 로컬 프로젝트, 같은 Git 조직 이름이 서로 다른 호스트에 있는 경우를 FR2.2~2.3이 다루지 않는다. 이는 R-15 요청(다중 조직 매핑)의 남은 모서리다. | 프로젝트 동일성 규칙(중복 등록 시 하나로 합치거나 거부), 관리 정보의 저장 키와 키가 바뀌었을 때의 동작, 원격 없음/해석 불가 시 "미분류" 처리, 호스트까지 포함한 조직 식별을 요구사항 또는 근거 있는 가정으로 명시하고 인수 기준을 하나씩 붙인다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/requirements-analysis/requirements.md > FR3.1, FR3.3, FR3.4 및 FR7.6 | 참여자 식별의 핵심 경로가 단일 경우만 정의되어 있다. 감사 기록 파일의 커밋 작성자가 여럿이거나(수정 이력), 봇·스쿼시 병합 계정이거나, 같은 사람이 여러 이메일을 쓰거나, Git 호스팅에서 얕은 복제(shallow clone)로 이력이 없는 경우 어떤 사람으로 보여줄지 정해져 있지 않다. 이 결과가 결정자 표시, 레인 수(FR7.6의 "상위 8명" 기준 포함), 의사결정 찾기에 모두 영향을 주는데 "상위 8명"의 정렬 기준도 없다. 두 시연 이야기(추적·거버넌스)의 신뢰도를 좌우한다. | 작성자가 여럿/봇/이력 없음일 때의 선택 규칙(예: 최초 작성자, 매핑표 우선, 아니면 "미확인"), 한 사람의 여러 이메일을 한 사람으로 합치는 방법, 8명 초과 시 정렬 기준(이벤트 수 등)을 정하고 FR3 인수 기준에 추가한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/requirements-analysis/requirements.md > FR2.4, FR9.1, FR3.2, FR15.1 | "관리자"가 누구인지 정의되어 있지 않다. 이번 인텐트는 로컬 단일 사용자에 권한 구분이 없고(FR15.1 "모두 열람", RQ4에서 권한 기반 수정은 이후로 미룸) 설정 화면이 누구에게나 열려 있으므로, 관리자는 사실상 앱 사용자 본인인지 불분명하다. | 용어 절에 "이번 버전에서 관리자 = 이 앱을 실행하는 사용자, 권한 구분 없음"을 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/requirements-analysis/requirements.md > FR1.3, NFR6 | 다시 읽기가 이미 진행 중일 때 버튼·주기 실행이 겹치면 어떻게 되는지, AI-DLC가 기록을 쓰는 도중(끝이 잘린 줄) 읽으면 어떻게 되는지가 없다. NFR6의 Git 호스팅 "시간 제한"도 값이 없어 측정할 수 없다. | 겹침은 건너뛰거나 합치고, 끝이 잘린 마지막 줄은 다음 읽기에서 다시 처리한다는 규칙과 제한 시간(예: 30초)을 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/requirements-analysis/requirements.md > FR8.5, FR14.1~FR14.2, FR1.2 | 일부 문구가 판정 불가하다. FR8.5 "차이를 표시한다"는 형식이 없고, FR14의 PDF·PNG 내보내기와 FR1.2 Git 호스팅 수집(대상 호스트, 인증 실패 시 동작)에는 인수 기준이 없다. Should/선택 기능이라 막지는 않는다. | FR8.5에 표시 형식 예를 넣고, FR14와 FR1.2에 최소 한 개씩 Given/When/Then을 추가하거나 대상 호스트·내보내기 범위를 제한한다. | New |

### Summary

R-14(검색·의사결정 찾기의 프로젝트 필터)는 FR4.5·FR4.6·FR6.3에, R-15(다중 조직 프로젝트의 미분류 처리와 관리자 지정)는 FR2.3~2.5에 들어와 있고, 요구사항 ID 목록(`traceability.json`)도 `requirements.md`와 일치하며 출처 추적도 좋다. 다만 여러 Must 요구사항에 인수 기준이 없고, 프로젝트·클론·참여자 식별 규칙이 비어 있어 이 상태로는 설계와 QA가 추측해야 한다. 위 세 Major를 보완하면 READY로 볼 수 있다.
