## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR16.6 와 functional-spec.md > 9. 오류와 가장자리 경우 (새 관리자 조직 "Platform" 행) | BR16.6은 같은 이름의 조직이 둘 이상이면 자동 조직은 'name (host)', 관리자 조직은 'name (관리자)'로 정한다. 그런데 가장자리 경우 표는 같은 이름의 자동 조직을 "platform"(host 없음)으로 보인다고 적었다. 같은 입력에서 규칙대로 구현하면 "platform (github.com)"이 되어 둘이 서로 다르다. 시험 기대값을 정할 수 없다. 대소문자만 다른 이름("Platform" vs "platform")이 같은 이름인지도 BR16.6 본문(대소문자 무시)과 예시가 어긋난다. | 한 가지로 정한다. 같은 이름 충돌에 걸린 모든 조직을 구분할지, 관리자 조직만 구분할지 정하고 BR16.6 logic, entities.md의 Org.displayName 설명, 가장자리 경우 표를 모두 같은 결과로 맞춘다. 정한 규칙의 입력과 기대 출력 예를 둘 이상 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR18.1 (3)·BR18.5, functional-spec.md > 3. 클론의 연결 근거 표 ("Git 이력 없음(<이유>)") | 근거 글자와 AC2.8.3 시험이 "저장소 아님, 얕은 복제, 미커밋, 시간 초과" 같은 이유를 요구한다. 그런데 U3이 읽는 스냅샷(C9 `auditFiles`, U2 `AuditFileRecord`)에는 `firstCommitAuthor: {name,email} \| null`만 있고 null의 이유가 없다. U2 BR12.5는 "null과 이유를 남기고"라고 하지만 노출되는 필드가 없다(`record-reader/index.ts`도 `found?.author ?? null`만 채운다). 이 숨은 의존이 어디에도 적혀 있지 않고, 구현자는 이유 글자를 만들 수 없다. C9는 동시 개발 중 고정되는 계약이라 U2 쪽 변경 절차도 필요하다. | 둘 중 하나로 정한다. (a) C9 `auditFiles`에 선택 필드(예: `firstCommitAuthorMissing`)를 더하는 변경으로 spec의 "계약에 더하는 것" 목록과 U2 쪽 후속 작업에 적는다. (b) 이유를 빼고 근거를 "Git 이력 없음"으로 고정한다. 어느 쪽이든 BR18.5·evidence 예시·AC2.8.3 시험 기대 글자를 맞춘다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/functional-spec.md > 4. API (마지막 문단, `/org-assignments` 행), rules.md > BR16.3 | (1) spec은 PUT 요청에 "`orgName`을 더함"이라고 하지만 C4의 요청 본문은 이미 `[projectKey, orgName]` 필수이고 실제로 더하는 것은 선택 `orgKey`다. (2) `orgKey`와 `orgName`이 함께 오면 어느 쪽이 이기는지, 기존 자동 조직을 고를 때 필수인 `orgName`에 무엇을 저장하는지(entities의 OrgAssignment.orgName은 필수 1~100자) 정해져 있지 않다. 같은 slug의 관리자 조직에 서로 다른 표기("Platform"/"PLATFORM")가 올 때 어느 이름을 화면에 쓰는지도 없다. (3) "계약에 더하는 것은 모두" 목록에서 빠진 더하기가 있다: C16 `org-assignments.json` 항목의 `orgName`, `DashboardCounts.unassignedProjectCount`, CloneAttribution의 `projectKey·displayName·evidence·gitAuthors`, Person의 `origin`. C16·C4는 이 단위가 소유해 바꿀 수 있으나 목록이 기준이라 누락되면 다른 단위가 모른다. | BR16.3에 요청 모양을 표로 고정한다: `orgKey`가 있으면 `orgName`은 무시하는지 필수인지, 저장되는 `orgName` 값, 같은 slug의 표기가 다를 때 이름 우선순위. spec 4절 마지막 문단을 실제 더하는 항목 전체(위 누락분 포함)로 고쳐 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/traceability.json > AC2.1.2 → BR19.1 | AC2.1.2는 "3초 안에 다 보인다"인데 대응 규칙 BR19.1에는 시간 기준이 없다(spec 1절에만 "3초 안"). 규칙으로는 시험 가능하지 않다. | 시간 기준을 BR19.1에 넣거나(측정 조건: 데모 규모, 콜드 스타트 포함 여부) 추적에서 "NFR Design에서 정량화"로 명시하고 그 단계 입력으로 넘긴다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR18.1(1)·BR18.6, entities.md > PeopleMapping.cloneLinks | 매핑표 연결은 `cloneId`만으로 찾고(`cloneLinks: {cloneId, personId}`), 결과는 `(projectKey, cloneId)`로 키가 잡힌다. 같은 cloneId가 다른 프로젝트에도 나오면 연결이 모두 적용되는지 정해져 있지 않다. | "cloneId는 클론 단위로 전역에서 유일하고 연결은 모든 프로젝트에 적용된다"를 명시하거나 `cloneLinks`에 projectKey를 더한다(후자는 C4·C16 변경). 데모 매핑표 시험에 같은 cloneId를 둔 두 프로젝트 사례를 하나 넣는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR16.8, BR18.8 | "현재 모드"가 설정의 모드(`settingsDataMode`)인지 스냅샷의 `meta.dataMode`인지 정해져 있지 않다. 모드 전환 중에는 두 값이 다르고(U2), 그때 지정·매핑표 저장이 엉뚱한 구역에 쓰일 수 있다. | 구역 선택에 스냅샷의 `dataMode`를 쓴다고 정하고, 전환 중 PUT·DELETE는 409 `CONFLICT`로 거부할지 정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR18.6 (PUT /people/mapping) | 매핑표 전체를 통째로 바꾸므로 탭 두 개나 느린 응답에서 나중 저장이 앞 저장을 조용히 덮는다(updatedAt은 있으나 비교하지 않음). C1은 `CONFLICT` 코드를 이미 갖고 있다. | 요청에 기준 `updatedAt`을 받아 다르면 409 `CONFLICT`로 돌리거나, 마지막 저장이 이긴다고 명시적으로 기록한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR17.1, entities.md > RepoBundle, functional-spec.md > W11 | (1) BR17.1은 repos 항목에 `branch?`를, entities는 `remote?`를 적는다. (2) W11은 스냅샷의 `project.remote`·`project.repositories`를 읽는데 C9 `WorkspaceRecord`에는 `remotes`(정규화 전)와 `repositories`가 있다. (3) BR17.1은 record-reader가 주소를 정규화한다고 하지만 U1 BR2.3·BR2.4는 정규화를 SourceRegistry 일로 둔다. 현재 코드는 `repositories`를 채우지 않는다. | 필드 이름을 C9 기준으로 통일하고, 정규화 책임이 어디인지(`repositories`가 정규화된 값인지) 한 곳에 정해 BR16.1과 BR17.1이 같은 입력을 쓰게 한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/functional-spec.md > 5. 화면 ("대시보드가 첫 화면(`/`)이 되고 U1의 탐색 화면은 `/explore`로 옮긴다") | 경로 이동으로 U1·U2의 기존 Playwright 시험(`tests/e2e/u2-ingestion/ingestion.spec.ts`가 `page.goto('/')` 여러 곳)과 기록된 검증 명령 `npm run verify`가 영향을 받는다. spec에 깨지는 시험을 고친다는 약속이나 범위가 없다. | spec 10절(다른 단위와의 연결)에 갱신해야 할 기존 시험 목록과 책임을 더한다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR23.2, BR18.4, BR21.1, 머리말 | (1) 세 번 안 도달: 조직 탐색 트리의 항목이 팀 상세·인텐트 상세로 바로 가는 링크인지 없다. (2) 매핑표 연결(basis = mapping)인 클론의 `isBot` 값이 없다. (3) `page`가 마지막 쪽을 넘을 때 빈 결과인지 400인지 없다. (4) 머리말이 "BR16~BR24"라고 쓰지만 BR25가 있다. (5) 팀이 0개인 프로젝트의 상세 규칙이 없다(BR20.2는 하나뿐일 때만). | 각각 한 줄로 정한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (단계 정의에 검증 도구 없음) | 실행 안 함 | 계약·U1·U2 산출물과 현재 소스(`record-reader`, `app-settings/sections.ts`)를 손으로 대조했다. 구역 이름은 `^[a-z][a-z0-9-]*$`라서 `org-assignments-demo`·`people-mapping-demo` 추가에 U2 코드 변경은 필요 없다. |

### Summary

AC 대부분은 시험 가능한 규칙으로 덮였고 BR 번호·계약 소유(C2 인수, C10 구역, C13 자리, C11 창구)도 일관된다. 그러나 Major 셋이 남았다: 같은 이름 조직의 화면 이름 규칙이 가장자리 경우 표와 어긋나고, 클론 근거 글자에 필요한 "이력 없음 이유"가 C9 스냅샷에 없는 숨은 의존이며, 조직 지정 PUT 모양과 "계약에 더하는 것" 목록이 불완전하다. 이 셋을 고친 뒤 다시 검토하면 구현 가능한 상태로 보인다.

NOT-READY
