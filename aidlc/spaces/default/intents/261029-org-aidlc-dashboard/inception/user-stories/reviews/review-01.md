## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-product-lead-agent
**Date:** 2026-10-31T09:08:25Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > 공통 규칙 "프로젝트 동일성 (Q4)", US1.6 (AC1.6.1~AC1.6.3), US2.3 | 프로젝트 동일성 키가 "원격 주소가 같으면"으로만 적혀 있어 QA가 시험을 쓸 수 없다. ssh와 https 형식, `.git` 접미사, 대소문자, 원격이 여러 개인 저장소(origin과 upstream), `repos.json`으로 묶인 저장소 2개짜리 프로젝트의 키가 무엇인지 정해져 있지 않다. 요구사항 리뷰 R-02(프로젝트·클론 동일성)를 이 단계가 메운다고 했지만 실제로는 절반만 메웠다. 중복 집계 방지(US1.6)와 조직 지정 유지(AC1.6.3)가 모두 이 키에 걸려 있다. | 원격 주소 정규화 규칙(형식 통일, 접미사·대소문자 처리)을 공통 규칙에 쓴다. 원격이 여러 개일 때 어느 것을 쓰는지, 묶음 프로젝트의 키가 무엇인지 정한다. ssh와 https로 같은 저장소를 등록한 경우와 원격 2개인 경우의 인수 기준을 US1.6에 추가한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > US1.2 (AC1.2.1)와 US2.8 (AC2.8.3), 공통 규칙 "사람 식별 (Q5)" | 앱이 직접 내려받은 저장소의 Git 이력 깊이를 정하지 않았다. 얕은 복제를 쓰면 AC2.8.3에 따라 결정자가 전부 "미확인"이 되어 Git 호스팅 출처에서는 US2.8의 핵심 가치(누가 결정했는가)가 사라진다. 두 스토리가 서로의 영향을 모른 채 쓰였다. | US1.2에 "전체 이력을 내려받는다" 같은 조건과 이를 확인하는 인수 기준(Git 호스팅 출처에서도 첫 작성자가 "(git)"으로 보임)을 넣는다. 이력을 제한한다면 그 결과가 "미확인"임을 사용자에게 알리는 화면 조건을 명시한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/traceability.json > NFR8 (Deferred), stories.md > US3.4 AC3.4.1 "이번 달", US5.2 AC5.2.1 "지난주", AC2.12.1 | 시간대 요구(NFR8: 화면은 이 컴퓨터 시간대, 기간 경계도 이 컴퓨터 기준)가 "Deferred, nfr-requirements"로 넘어가 스토리에 시험 기준이 하나도 없다. 그런데 기간 선택(이번 달, 지난주)과 시각·경과 시간 표시가 이 스토리들의 핵심 동작이다. 월 경계에 걸친 이벤트가 어느 기간에 속하는지 시험할 수 없다. NFR1의 "다시 읽기 10초 이내"와 "화면 이동 1초"도 스토리에는 일부만 반영되어 있다(AC2.2.1은 화면 이동만, 다시 읽기 10초는 없음). | 기간 경계와 UTC 보관·로컬 표시에 대한 Given/When/Then을 US3.4, US5.2, US2.12 중 해당 스토리에 추가한다(예: UTC 기준 월말 23:30 이벤트가 로컬 시간대에서 다음 달로 분류됨). 다시 읽기 10초 이내도 US1.3에 인수 기준으로 옮기거나 미룬 이유를 적는다. | New |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > 인수 기준 전반 (예: AC1.2.3, AC1.3.2, AC1.4.1~AC1.4.3, AC1.5.2, AC2.1.1, AC2.12.1~AC2.12.4, AC3.3.2, AC3.4.2, AC4.2.4, AC5.5.1) | 인셉션 단계 규칙은 인수 기준을 Given/When/Then으로 쓰라고 한다. 상당수 항목이 "Given … Then …"으로 When(행위)이 빠져 있고, AC3.3.2는 "Kiro 인텐트의 비용 칸은 "$0.00"이 아니라 "정보 없음"이다"로 Given/Then 구조 자체가 없다. 조건만 있고 시험할 동작이 없어 어떤 시점에 검증하는지 모호하다. | 모든 인수 기준에 When을 명시한다. AC3.3.2는 Given(Kiro 인텐트 존재), When(비용 화면 열기), Then("정보 없음" 표시, "$0.00" 아님)으로 다시 쓴다. | New |
| R-05 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > 공통 규칙 "다시 읽기 (요구사항 리뷰 R-05)" | R-05에서 지적된 세 가지 중 겹치는 요청(AC1.3.3)과 30초 시간 초과(AC1.2.3)만 인수 기준이 있다. "끝이 잘린 마지막 줄은 건너뛰고 다음 읽기에서 다시 처리"는 공통 규칙 문장뿐이어서 시험할 수 없다. 이 줄이 AC1.1.2의 "읽지 못한 기록 N줄"에 세어지는지, 다음 읽기에서 완성된 줄이 실제로 반영되는지도 정해져 있지 않다. 요구사항 리뷰가 요구한 후속 조치가 완전히 이행되지 않았다. | US1.1 또는 US1.3에 인수 기준을 추가한다. 예: 기록 파일 끝줄이 중간에 끊긴 상태에서 읽으면 그 줄은 반영되지 않고 "읽지 못한 기록"에도 세지 않으며, 줄이 완성된 뒤 다시 읽으면 반영된다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > 공통 규칙 "사람 식별 (Q5)", US2.8 | "파일을 처음 커밋한 작성자" 규칙이 리베이스·스쿼시로 이력이 다시 쓰인 경우, 공동 작성자(Co-authored-by), 파일 이름 변경 시 처음 커밋 추적을 다루지 않는다. 봇 계정을 어떻게 판별하는지(이름 패턴, 목록)도 없다. | 봇 판별 기준과 이력이 다시 쓰인 경우의 처리를 한 줄씩 정하거나, 범위 밖으로 명시하고 이유를 적는다. 봇 계정 케이스를 데모 데이터에 넣는 인수 기준(AC1.4.1)도 함께 확인한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > 머리말 "관리자는 P1", US4.1 (P4 확산 담당) | 머리말은 "관리자 = 이 앱을 실행하는 사용자(P1)"로 정의하지만 카탈로그 관리 스토리(US4.1)의 행위자는 P4이다. 관리 기능을 누가 쓰는지 스토리 안에서 어긋난다. 요구사항 리뷰의 "admin 미정의"는 풀렸지만 새 불일치가 생겼다. | US4.1 행위자를 P1(관리자)로 맞추거나, 단일 사용자 앱이므로 P4도 관리자 권한을 가진다고 한 줄 명시한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > US5.3 (AC5.3.1), US5.2 | 내보내기 인수 기준이 "화면과 같은 내용"이라고만 해서 PDF·PNG·Markdown의 일치 여부를 판정할 수 없다. 내보내기 실패(쓰기 권한 없음, 데이터 없음)와 빈 기간 내보내기의 동작이 없다. Should 우선순위라 막는 문제는 아니다. | 포함 항목을 열거(제목, 기간, 지표 이름)해 판정 가능하게 하고, 빈 기간·실패 시 동작 인수 기준을 하나 추가한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/user-stories/stories.md > "스토리 의존 관계", US5.1 AC5.1.1 | US5.1은 8개 화면 스토리가 모두 있어야 끝까지 재생되므로 단독 시험이 어렵다는 점이 문서에도 드러난다. 또 "다음을 7번"처럼 장면 수가 고정되어, 화면이 바뀌면 시험이 깨진다. | 장면 목록(장면 번호, 이동 화면)을 인수 기준이나 표로 고정하거나, 장면 구성을 설정 데이터로 두고 기준을 "장면 N개를 순서대로"로 일반화한다. | New |

### Summary

모든 FR/NFR이 스토리로 이어지고 추적 표(`traceability.json`)도 스토리와 일치하며 시연 데이터 기반의 인수 기준은 대체로 구체적이다. 다만 R-02(프로젝트 동일성)와 R-05(잘린 줄)는 절반만 메워졌고, Git 호스팅 가져오기가 사람 식별을 무력화할 수 있으며, 시간대(NFR8)가 시험 기준 없이 미뤄졌고, 인수 기준 형식이 인셉션 규칙(Given/When/Then)을 지키지 않아 엔지니어링이 되묻지 않고 시작하기에는 Major 4건이 남아 있다. 이 리뷰는 참고용(advisory)이므로 승인 여부는 사람이 이 지적의 비중을 보고 정하면 된다.
