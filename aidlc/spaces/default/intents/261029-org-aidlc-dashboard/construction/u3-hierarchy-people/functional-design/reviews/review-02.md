## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR16.6 와 functional-spec.md > 9. 오류와 가장자리 경우 (새 관리자 조직 "Platform" 행) | BR16.6은 같은 이름의 조직이 둘 이상이면 자동 조직은 'name (host)', 관리자 조직은 'name (관리자)'로 정한다. 그런데 가장자리 경우 표는 같은 이름의 자동 조직을 "platform"(host 없음)으로 보인다고 적었다. 같은 입력에서 규칙대로 구현하면 "platform (github.com)"이 되어 둘이 서로 다르다. 시험 기대값을 정할 수 없다. 대소문자만 다른 이름("Platform" vs "platform")이 같은 이름인지도 BR16.6 본문(대소문자 무시)과 예시가 어긋난다. | 한 가지로 정한다. 같은 이름 충돌에 걸린 모든 조직을 구분할지, 관리자 조직만 구분할지 정하고 BR16.6 logic, entities.md의 Org.displayName 설명, 가장자리 경우 표를 모두 같은 결과로 맞춘다. 정한 규칙의 입력과 기대 출력 예를 둘 이상 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR18.1 (3)·BR18.5, functional-spec.md > 3. 클론의 연결 근거 표 ("Git 이력 없음(<이유>)") | 근거 글자와 AC2.8.3 시험이 "저장소 아님, 얕은 복제, 미커밋, 시간 초과" 같은 이유를 요구한다. 그런데 U3이 읽는 스냅샷(C9 `auditFiles`, U2 `AuditFileRecord`)에는 `firstCommitAuthor: {name,email} \| null`만 있고 null의 이유가 없다. U2 BR12.5는 "null과 이유를 남기고"라고 하지만 노출되는 필드가 없다(`record-reader/index.ts`도 `found?.author ?? null`만 채운다). 이 숨은 의존이 어디에도 적혀 있지 않고, 구현자는 이유 글자를 만들 수 없다. C9는 동시 개발 중 고정되는 계약이라 U2 쪽 변경 절차도 필요하다. | 둘 중 하나로 정한다. (a) C9 `auditFiles`에 선택 필드(예: `firstCommitAuthorMissing`)를 더하는 변경으로 spec의 "계약에 더하는 것" 목록과 U2 쪽 후속 작업에 적는다. (b) 이유를 빼고 근거를 "Git 이력 없음"으로 고정한다. 어느 쪽이든 BR18.5·evidence 예시·AC2.8.3 시험 기대 글자를 맞춘다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/functional-spec.md > 4. API (마지막 문단, `/org-assignments` 행), rules.md > BR16.3 | (1) spec은 PUT 요청에 "`orgName`을 더함"이라고 하지만 C4의 요청 본문은 이미 `[projectKey, orgName]` 필수이고 실제로 더하는 것은 선택 `orgKey`다. (2) `orgKey`와 `orgName`이 함께 오면 어느 쪽이 이기는지, 기존 자동 조직을 고를 때 필수인 `orgName`에 무엇을 저장하는지(entities의 OrgAssignment.orgName은 필수 1~100자) 정해져 있지 않다. 같은 slug의 관리자 조직에 서로 다른 표기("Platform"/"PLATFORM")가 올 때 어느 이름을 화면에 쓰는지도 없다. (3) "계약에 더하는 것은 모두" 목록에서 빠진 더하기가 있다: C16 `org-assignments.json` 항목의 `orgName`, `DashboardCounts.unassignedProjectCount`, CloneAttribution의 `projectKey·displayName·evidence·gitAuthors`, Person의 `origin`. C16·C4는 이 단위가 소유해 바꿀 수 있으나 목록이 기준이라 누락되면 다른 단위가 모른다. | BR16.3에 요청 모양을 표로 고정한다: `orgKey`가 있으면 `orgName`은 무시하는지 필수인지, 저장되는 `orgName` 값, 같은 slug의 표기가 다를 때 이름 우선순위. spec 4절 마지막 문단을 실제 더하는 항목 전체(위 누락분 포함)로 고쳐 적는다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/traceability.json > AC2.1.2 → BR19.1 | AC2.1.2는 "3초 안에 다 보인다"인데 대응 규칙 BR19.1에는 시간 기준이 없다(spec 1절에만 "3초 안"). 규칙으로는 시험 가능하지 않다. | 시간 기준을 BR19.1에 넣거나(측정 조건: 데모 규모, 콜드 스타트 포함 여부) 추적에서 "NFR Design에서 정량화"로 명시하고 그 단계 입력으로 넘긴다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR18.1(1)·BR18.6, entities.md > PeopleMapping.cloneLinks | 매핑표 연결은 `cloneId`만으로 찾고(`cloneLinks: {cloneId, personId}`), 결과는 `(projectKey, cloneId)`로 키가 잡힌다. 같은 cloneId가 다른 프로젝트에도 나오면 연결이 모두 적용되는지 정해져 있지 않다. | "cloneId는 클론 단위로 전역에서 유일하고 연결은 모든 프로젝트에 적용된다"를 명시하거나 `cloneLinks`에 projectKey를 더한다(후자는 C4·C16 변경). 데모 매핑표 시험에 같은 cloneId를 둔 두 프로젝트 사례를 하나 넣는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR16.8, BR18.8 | "현재 모드"가 설정의 모드(`settingsDataMode`)인지 스냅샷의 `meta.dataMode`인지 정해져 있지 않다. 모드 전환 중에는 두 값이 다르고(U2), 그때 지정·매핑표 저장이 엉뚱한 구역에 쓰일 수 있다. | 구역 선택에 스냅샷의 `dataMode`를 쓴다고 정하고, 전환 중 PUT·DELETE는 409 `CONFLICT`로 거부할지 정한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR18.6 (PUT /people/mapping) | 매핑표 전체를 통째로 바꾸므로 탭 두 개나 느린 응답에서 나중 저장이 앞 저장을 조용히 덮는다(updatedAt은 있으나 비교하지 않음). C1은 `CONFLICT` 코드를 이미 갖고 있다. | 요청에 기준 `updatedAt`을 받아 다르면 409 `CONFLICT`로 돌리거나, 마지막 저장이 이긴다고 명시적으로 기록한다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR17.1, entities.md > RepoBundle, functional-spec.md > W11 | (1) BR17.1은 repos 항목에 `branch?`를, entities는 `remote?`를 적는다. (2) W11은 스냅샷의 `project.remote`·`project.repositories`를 읽는데 C9 `WorkspaceRecord`에는 `remotes`(정규화 전)와 `repositories`가 있다. (3) BR17.1은 record-reader가 주소를 정규화한다고 하지만 U1 BR2.3·BR2.4는 정규화를 SourceRegistry 일로 둔다. 현재 코드는 `repositories`를 채우지 않는다. | 필드 이름을 C9 기준으로 통일하고, 정규화 책임이 어디인지(`repositories`가 정규화된 값인지) 한 곳에 정해 BR16.1과 BR17.1이 같은 입력을 쓰게 한다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/functional-spec.md > 5. 화면 ("대시보드가 첫 화면(`/`)이 되고 U1의 탐색 화면은 `/explore`로 옮긴다") | 경로 이동으로 U1·U2의 기존 Playwright 시험(`tests/e2e/u2-ingestion/ingestion.spec.ts`가 `page.goto('/')` 여러 곳)과 기록된 검증 명령 `npm run verify`가 영향을 받는다. spec에 깨지는 시험을 고친다는 약속이나 범위가 없다. | spec 10절(다른 단위와의 연결)에 갱신해야 할 기존 시험 목록과 책임을 더한다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/rules.md > BR23.2, BR18.4, BR21.1, 머리말 | (1) 세 번 안 도달: 조직 탐색 트리의 항목이 팀 상세·인텐트 상세로 바로 가는 링크인지 없다. (2) 매핑표 연결(basis = mapping)인 클론의 `isBot` 값이 없다. (3) `page`가 마지막 쪽을 넘을 때 빈 결과인지 400인지 없다. (4) 머리말이 "BR16~BR24"라고 쓰지만 BR25가 있다. (5) 팀이 0개인 프로젝트의 상세 규칙이 없다(BR20.2는 하나뿐일 때만). | 각각 한 줄로 정한다. | Resolved (reviewer) |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/functional-design/functional-spec.md > 4. 계약에 더하는 것 (C9 행) | C9 `WorkspaceRecord.repositories`는 contract-summary.md에는 있지만 현재 `src/shared/contracts/records.ts`와 record-reader에는 없다. spec은 "이미 있는 필드"라고 적었는데 코드 기준으로는 새로 더하는 필드다. 구현 때 오해할 수 있으나 설계는 U3이 채운다고 분명히 적었으므로 막는 문제는 아니다. | 코드 생성 때 `records.ts`의 `WorkspaceRecord`에 필드를 더하는 일을 U3 작업 목록에 포함하고, "이미 있는 필드" 표현을 "계약에는 있고 코드에는 아직 없는 필드"로 고친다. | New |

> R-01 Reviewer note: BR16.6은 이제 이름이 겹치는 묶음의 모든 조직에 꼬리를 붙인다(자동 'name (host)', 관리자 'name (관리자)'). 입력과 출력 예가 셋이고, 가장자리 경우 표("Platform (관리자)" / "platform (github.com)")와 entities.md의 Org.displayName 설명이 같은 결과다. 대소문자 비교(NFKC + 소문자)도 본문과 예가 맞는다.

> R-02 Reviewer note: 방안 (a)로 정했다. C9 `auditFiles[].authorUnknownReason`을 spec 4절 "계약에 더하는 것"에 적었다. 실제 코드에 이미 있다: `src/shared/contracts/records.ts`의 `AuditFile.authorUnknownReason?: GitLookupReason`, `record-reader/index.ts` 107행에서 채움. BR18.5의 이유 여섯 개(no-git, shallow, worktree, not-committed, git-timeout, git-unreadable)가 `GitLookupReason`과 정확히 일치한다.

> R-03 Reviewer note: BR16.3이 요청 모양을 정했다: orgKey가 이기고 orgName은 무시, 기존 조직에 합칠 때 저장하는 orgName(자동은 owner, 관리자는 저장된 이름), 같은 slug의 표기가 다르면 가장 먼저 지정된 이름. spec 4절에 C2·C4·C9·C10·C11·C16별 "더하는 것" 표가 생겼고 지적한 누락분(`unassignedProjectCount`, `OrgAssignment.orgName`, `CloneAttribution` 필드, `Person.origin`, C16 `orgName`)이 들어 있다.

> R-04 Reviewer note: BR19.1에 시연 규모(인텐트 100개), 측정 조건(U1 NFR1.2와 같음), 3초 기준이 들어갔고 `/dashboard` 응답 목표는 NFR Design으로 넘겼다.

> R-05 Reviewer note: BR18.1이 cloneId는 전역에서 하나로 보고 매핑표 연결은 모든 프로젝트에 적용한다고 적었다. (구현 시 같은 cloneId를 둔 두 프로젝트 사례를 시험에 넣으면 더 좋지만 막을 일은 아니다.)

> R-06 Reviewer note: BR16.8이 현재 모드 = 스냅샷 `meta.dataMode`로 정하고, 모드 전환 중 PUT·DELETE는 409 CONFLICT로 거부한다. spec 4절·9절과 일치한다.

> R-07 Reviewer note: BR18.6이 `baseUpdatedAt` 비교와 409 CONFLICT를 정했고 spec 4절·9절(두 탭 저장)과 일치한다.

> R-08 Reviewer note: BR17.1이 필드를 `branch?`로 통일하고 `repositories`는 정규화 전 원래 주소(사용자 정보만 제거)로 정했다. 정규화는 OrgDirectory가 source-registry 함수로 한다(U1 BR2.4 책임 그대로). W11, entities.md RepoBundle·Project.repositories와 일치한다. C9의 `repositories` 필드는 contract-summary.md에 있고 현재 코드는 아직 채우지 않으며, spec이 U3이 채운다고 적었다.

> R-09 Reviewer note: spec 10절에 고칠 기존 시험(U1 `skeleton.spec.ts`, U2 `ingestion.spec.ts`, 첫 화면·경로를 가정한 U1 화면 시험)과 책임, 인수 기준을 줄이지 않는다는 조건이 적혔다.

> R-10 Reviewer note: (1) BR23.2에 트리 요약의 [프로젝트 상세]·[팀 상세] 링크와 인텐트 줄 이동이 있다. (2) entities.md `isBot`이 basis = mapping이면 false다. (3) BR21.1이 마지막 쪽 초과를 200 + 빈 data로 정했다. (4) 머리말이 BR16~BR25다. (5) BR20.1이 팀이 없을 때 문구를 정했다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine review-brief context | 열린 지적 R-01~R-10 확인 | 모두 재확인했고 전부 해결됨 |
| 코드 대조 (records.ts, record-reader/index.ts) | `authorUnknownReason`, `GitLookupReason` 값 일치. `WorkspaceRecord.repositories`는 코드에 아직 없음 | R-02 해결 근거. 새 Minor 지적 하나 |

### Summary

이전 지적 10건이 모두 규칙, 엔터티, spec 표에서 서로 맞게 고쳐졌고, 새로 생긴 Critical·Major 문제는 없다. 개발자가 추가 질문 없이 구현할 수 있다.

READY
