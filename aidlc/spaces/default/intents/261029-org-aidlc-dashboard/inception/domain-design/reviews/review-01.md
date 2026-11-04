## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-10-31T12:28:51Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/domain-design/decisions.md > ADR-002 Consequences; components.md > ReportExporter, WebUI | ADR-002는 경과·대기 시간 규칙을 "화면 쪽 공용 모듈"에 두고 ReportExporter가 같은 정의를 따르게 한다고 한다. 그러나 ReportExporter의 depends_on은 OrgDirectory, CostLedger, DecisionTimeline뿐이고 WebUI는 ReportExporter에 의존한다(WebUI → ReportExporter). ReportExporter가 WebUI의 모듈을 쓰면 순환이 생기고, 쓰지 않으면 같은 규칙이 두 곳에 중복되어 대시보드(FR4.1)·인텐트 요약(FR5.3)의 경과 시간 합계와 보고 화면의 합계(FR14.1)가 어긋날 수 있다. 또 FR14.2의 PDF/PNG는 "화면 내용"을 담아야 하는데 ReportExporter가 화면을 어떻게 얻는지 의존 방향에 나타나 있지 않다. | 시간 계산 규칙(참여 구간, 대기, 합계)을 WebUI에서 분리해 WebUI와 ReportExporter가 모두 의존하는 독립 구성 요소(또는 DecisionTimeline의 순수 계산 함수)로 두고 depends_on/dependents를 대칭으로 갱신하거나, 합계는 한 곳에서만 계산한다고 명시한다. PDF/PNG 내보내기가 화면 렌더링에 의존하는지 여부와 그 방향도 기록한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/domain-design/components.md > RecordReader (behaviour, entities FileCursor/ReadIssue); decisions.md > ADR-003 | 바뀐 파일만 다시 읽는다고 하지만, 읽지 않은 파일에서 나온 해석 결과(원시 기록)를 어디에 보관하는지 정의가 없다. RecordReader의 엔터티는 FileCursor와 ReadIssue뿐이다. 변경된 파일을 다시 읽을 때 이전에 만든 이벤트·비용 항목을 교체하는지 덧붙이는지(이벤트 ID가 안정적인지), 파일이 줄어들어 처음부터 읽을 때 기존 파생 데이터를 어떻게 지우는지, OrgDirectory·DecisionTimeline·CostLedger가 다시 읽기 후 언제 갱신되는지(밀기/당기기), 다시 읽는 도중 화면이 어떤 일관된 스냅샷을 보는지가 모두 비어 있다. NFR1(다시 읽기 10초, 찾기 1초, 이벤트 2만 건)을 만족시키는 메모리·디스크 모델도 없어 구현자가 추측해야 한다. | RecordReader가 해석 결과를 보유하는 방식(메모리 상주 또는 앱 전용 폴더 캐시)과 안정적 레코드 식별자를 정한다. 변경·삭제·되감김 시 파생 데이터 갱신 규칙과 하위 구성 요소로의 갱신 전달 방식, 읽는 중 조회의 일관성(예: 완료 시점 스냅샷 교체)을 components.md 또는 ADR-003에 명시한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/domain-design/components.md > SourceRegistry (DataSource), RecordReader; decisions.md > ADR-005 | ADR-005는 "두 번째 등록 거부" 대안을 버리면서 같은 프로젝트를 로컬과 Git 호스팅으로 함께 등록하는 경우를 허용한다. 그 경우 DataSource 두 개가 같은 projectKey를 갖고 RecordReader가 둘 다 읽는데, 같은 인텐트·감사 이벤트·비용 항목이 두 번 들어온다. "합친다"는 프로젝트 키 수준이고 레코드 수준의 중복 제거 규칙(어느 출처가 우선인지, intentKey/eventId/costEntryId를 어떻게 출처 간 같게 만드는지)이 어느 구성 요소에도 없다. US1.6의 "한 번만 집계"를 보장하는 책임 소유자가 불분명하고, 합계가 부풀 위험이 그대로 남는다. FileCursor 식별자가 filePath뿐인 점도 출처가 둘일 때 충돌 여지가 있다. | 같은 projectKey의 복수 출처 처리 규칙(우선순위, 레코드 중복 제거 키)과 그 책임 구성 요소를 정하고, FileCursor 식별자에 sourceId를 포함시킨다. 이 규칙의 수락 기준을 Functional Design으로 넘긴다고 명시해도 되지만 소유자는 지금 정해야 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/domain-design/components.md > Assumptions & Open Questions (두 번째 항목) | "C18은 요구사항 문서에 없다"고 되어 있으나 requirements.md에는 이미 FR7(참여자별 의사결정 그래프, C18)이 있다. 실제로 요구사항에 없는 것은 C19(버전 표시)뿐이고, C19에는 FR/US 식별자가 없어 traceability.json에도 나타나지 않는다. | 가정에서 C18을 FR7로 정정하고, C19에는 임시 요구 식별자 또는 출처(mockups.md)를 traceability.json에 남겨 인수 기준 확정 대상으로 추적되게 한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/domain-design/components.md > GovernanceCatalog (PluginStatus.state), decisions.md > ADR-004 | 요구사항 FR9.2의 상태 값은 "켜짐 / 설치됨·꺼짐 / 미적용 / 확인 불가"인데 설계는 "켜짐 / 선택됨·꺼짐 / 미적용"에 installedHere를 덧붙이는 다른 모델이다. 값 집합이 달라져 구현·시험 기준이 갈린다. | FR9.2를 갱신하거나 설계의 상태 값을 FR9.2와 맞춘다. 상태 값 목록(확인 불가 포함)과 installedHere의 의미를 PluginStatus에 열거한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/domain-design/components.md > DecisionEvent, AppSettings | DecisionEvent에는 행위자 종류(사람/AI 리뷰어/에이전트)를 구분하는 속성이 없어 FR7.1의 "AI 레인은 회색" 판정 근거가 불분명하다. 또 AppSettings는 다른 구성 요소의 관리 정보를 저장하는 창구라고 하면서 Preference 키-값만 엔터티로 가진다. DataSource의 status/lastReadAt처럼 저장되는 값과 읽기에서 파생되는 값이 한 엔터티에 섞여 있다. | DecisionEvent에 actorKind 같은 속성을 추가하고, 영속 대상(등록 정보)과 파생 상태(읽기 상태)를 구분해 어느 것이 AppSettings에 저장되는지 한 줄씩 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 검토: 구성 요소 이름 유일성 | PASS | 12개 이름 모두 고유하다. |
| 직접 검토: depends_on/dependents 대칭성 | PASS | 모든 의존 쌍이 양쪽에 선언되어 있다. |
| 직접 검토: 자기 의존, 순환 | PASS(선언 범위) | 선언된 그래프는 비순환이다. 단, ADR-002의 공용 모듈 제안은 선언 밖에서 WebUI ↔ ReportExporter 순환을 만든다(첫 번째 Major). |
| 직접 검토: 엔터티 단일 소유와 식별자 | PASS | 21개 엔터티 모두 한 구성 요소가 소유하고 식별자가 있다. 외부 참조는 소유자 아래에 선언되어 있다. |
| 직접 검토: ADR 필수 항목 | PASS | ADR-001~008에 Context, Decision, Consequences, Alternatives Rejected가 있다. |
| aidlc engine sensor-traceability | 실행하지 않음 | 읽기 전용 여부를 확인하지 않아 traceability.json을 직접 검토했다. US 37건 중 35건 OK, US5.8/US5.9는 Deferred. 요구사항(FR/NFR) 단위 추적은 포함되지 않는다. |

### Summary

선언된 구성 요소 그래프는 비순환이고 대칭이며 소유권과 ADR 형식도 갖춰져 있지만, 시간 계산 규칙의 위치(ADR-002), 바뀐 파일만 읽는 모델의 상태 보관·갱신 규칙(ADR-003), 같은 프로젝트의 복수 출처 중복 제거(ADR-005)는 구현자가 추측해야 하는 Major 공백이다. 이 셋 때문에 NOT-READY로 판정하며, 자문 단계이므로 요청자가 승인 게이트에서 변경 요청 여부를 판단하면 된다.
