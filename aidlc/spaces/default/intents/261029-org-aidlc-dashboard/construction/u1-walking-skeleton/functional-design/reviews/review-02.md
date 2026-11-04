## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T11:52:01Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/functional-spec.md > 2. 흐름 > W5 API 요청 처리 (마지막 문단) | 명세는 `/intents`(목록), `/health`, `/status`를 "C13 예외에 따라 U1이 등록하고 U3가 넘겨받는다"고 쓴다. 그러나 contract-summary.md의 C13 예외는 `/orgs`, `/orgs/{orgKey}/projects`, `/projects/{projectKey}/spaces`, `/spaces/{spaceKey}/intents`, `/intents/{intentKey}` 다섯 개뿐이고, C2 첫 문단의 U1 구현 목록에도 `/intents`가 없다. `/intents`는 첫 화면(W4.1 "전체 인텐트 목록")이 쓰는 핵심 경로인데, 계약상으로는 U3 소유라 U1이 등록하면 소유 규칙을 어기고, U3가 시작할 때 무엇을 옮길지도 모호하다. C2는 `/intents`를 20개씩 쪽 나누기(`meta.page`)로 정의하지만 명세에는 쪽 나누기도 서버 쪽 정렬 기준도 없다(BR5.2는 화면 정렬만 말한다). 이대로면 U3가 쪽 나누기를 더할 때 응답 모양이 깨진다. | `/intents`를 U1이 여는 근거를 정하고 계약과 맞춘다. 방법은 둘 중 하나다. (a) 이 경로를 C13 예외와 C2 U1 목록에 더하는 계약 변경 요청을 명시한다. (b) 첫 화면이 `/spaces/{spaceKey}/intents`와 `/orgs` 계열만 쓰도록 흐름을 바꾼다. 어느 쪽이든 U1에서 `/intents`의 쪽 나누기 여부(전부 반환인지 20개씩인지)와 서버 쪽 정렬 순서(시작일 최신순, 같은 시각일 때의 두 번째 기준)를 적는다. 거르기 매개변수에 없는 키를 넣었을 때 404인지 빈 목록인지도 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/rules.md > BR5.6, BR1.3 및 entities.md > IntentRecord.status | 인텐트 `status`는 "목록의 값 그대로"라고만 하고, 화면 규칙 BR5.6은 "진행 중·완료·기타"마다 아이콘과 글자를 쓴다고 하면서 어떤 값이 어느 쪽인지 정하지 않았다. 실제 AI-DLC 엔진(`.claude/tools/aidlc-lib.ts`)은 `in-flight`, `complete`, `archived` 세 값을 쓴다. 고정 데모에 "완료" 인텐트가 있어야 하는데(spec 5절) 데모 값이 `complete`여야 한다는 것도 어디에도 없다. `archived`를 목록과 조직별 인텐트 수에 넣을지도 정해져 있지 않다(수 합계 불변식 W3.4와 직결). 개발자가 `completed` 같은 값을 추측해 쓰면 실제 기록에서 아이콘이 "기타"로 떨어진다. | 상태 값 표를 추가한다. `in-flight`는 진행 중, `complete`는 완료, `archived`는 기타(또는 목록에서 제외)로 정하고, 모르는 값은 기타로 보인다고 적는다. 보관된 인텐트를 인텐트 수에 포함할지 정한다. 고정 데모 기록의 `intents.json`이 쓸 상태 값도 이 표와 맞춰 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/entities.md > WorkspaceRecord.projectKey, functional-spec.md > W2.3 / W3.1, rules.md > BR2 머리말 | 프로젝트 키를 누가 만드는지가 세 곳에서 다르다. `components.md`와 ADR-005는 원격 주소 정규화와 프로젝트 키 계산을 SourceRegistry의 책임으로 둔다. entities.md는 `WorkspaceRecord.projectKey`를 필수 값으로 RecordReader 소유에 두고, 원격 주소 결정(표식 파일, Git origin)도 RecordReader(W2.3)가 한다. W3.1은 "OrgDirectory가 프로젝트 키를 정규화한다"고 쓰고, `DataSource`에는 `projectKey`가 아예 없다. 같은 값이 두 번 만들어지거나 RecordReader가 SourceRegistry보다 먼저 정규화 로직을 갖게 되어, U2가 SourceRegistry를 완성할 때(R-03 주 출처/대기 출처 규칙이 키에 의존) 코드를 다시 옮겨야 한다. | 프로젝트 키 계산의 소유 구성 요소를 하나로 정한다(계약과 맞추려면 SourceRegistry). 그에 맞춰 `WorkspaceRecord.projectKey`를 누가 채우는지, W2.3과 W3.1의 단계를 고치고 BR2.1~BR2.3의 `applies_to`와 머리말 소유 표기를 한 곳으로 모은다. RecordReader가 원격 주소를 읽기만 하고 키는 SourceRegistry가 계산하는 식으로 경계를 적는다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/rules.md > BR3.4 및 functional-spec.md > 5. 고정 데모 기록 | BR3.4는 "팀 4개"라고 하지만 spec 5절 표는 orders(default, payments), insights(default), sandbox(default, experiments)로 팀이 5개다. 인텐트 6개와 인텐트 없는 팀 1개는 일치한다. 시험이 BR3.4 숫자를 기준으로 쓰면 고정 데모와 어긋난다. | BR3.4의 팀 수와 표를 맞춘다(5개로 고치고 Q1 답변과의 차이는 표에 한 줄 적는다). | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/rules.md > BR1.3, functional-spec.md > W2.7 | BR1.3은 `dirName`이 없는 항목을 읽기 문제로 건너뛴다. 그러나 실제 엔진 `recordDirMatches`(`aidlc-lib.ts`)는 `dirName`이 없는 오래된 행을 `slug-` 뒤 id 접미사로 찾아 준다. 그런 기록이 있으면 인텐트가 통째로 사라지고 원인이 "unreadable-file"로만 보인다. | 지원 범위를 정한다. `dirName`이 없는 행을 지원하지 않는다면 그 사실과 이유를 BR1.3에 적고 읽기 문제 이유를 구분해 보이게 한다. 지원한다면 slug와 uuid 접미사로 폴더를 찾는 규칙을 더한다. 한 `intents.json` 안에 같은 `dirName`이 두 번 나오면 `intentKey`가 겹치므로 그 처리도 적는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/rules.md > BR2.1, BR2.3 및 entities.md > WorkspaceRecord.remote | Git origin의 형태 중 `https://`와 `git@host:owner/repo`만 다룬다. `ssh://git@host/...`, `http://`, `git://`, 로컬 경로나 `file://` origin이면 키와 조직 매핑이 어떻게 되는지 규칙이 없다. 또 `WorkspaceRecord.remote`는 "정규화 전 원래 주소"를 그대로 들고 있는데, origin에 `https://user:token@host/...`처럼 자격 증명이 들어 있으면 이 값이 메모리와 이후 단위(C9 `remotes`, ProjectDetail의 원래 주소 목록)로 흘러간다. BR2.3은 키에서만 사용자 정보를 지운다. | 지원하지 않는 origin 형태는 "원격 없음"으로 보고 읽기 문제로 센다고 적는다. 보관·표시하는 원래 주소에서도 사용자 정보를 지운다고 BR2.3에 명시하고, 이를 확인하는 시험 항목을 더한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/rules.md > BR3.1, BR3.3 | "앱 저장소 루트"와 `demo/workspaces/`를 무엇을 기준으로 찾는지(실행 위치인지 앱 코드 위치인지) 정해져 있지 않다. 시험에서 저장소 자신 출처를 "끄거나 임시 폴더로 바꾼다"고 했지만 그 수단(환경 변수, 설정 값 등)이 없어 시험 코드가 추측해야 한다. 또 `path:`로 시작하는 미분류 프로젝트 키는 컴퓨터마다 달라지므로 sandbox의 `spaceKey`·`intentKey`를 시험에서 고정값으로 비교할 수 없다. | 데모 위치의 기준(앱 코드의 위치를 기준으로 고정)을 적고, 저장소 자신 출처와 데모 폴더 위치를 바꾸는 설정 수단을 하나 정한다. sandbox 키는 시험에서 경로 부분을 치환해 비교한다는 점을 적는다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/entities.md > ReadIssue.reason | U1의 `ReadIssue.reason`(`invalid-marker`, `unsafe-path`, `duplicate-project`)은 C9 `ReadIssue.reason`(`broken-line`, `unsupported-format`, `unreadable-file`)에 없는 값이다. spec 9절은 "스냅샷 모양은 C9로 바뀐다"고만 말하고, 이 값들이 C9에 더해져야 하는지(소유는 U2) 쓰지 않았다. `/status`의 `unreadableLines`가 무엇을 센 값인지도 없다. | U2에 요청할 계약 추가 항목으로 새 이유 값을 적고, `unreadableLines`를 ReadIssue 개수로 쓰는지 정한다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/rules.md > BR1.3, BR5.6 (및 entities.md > IntentRecord.scope) | BR1.3은 `intents.json` 항목에 slug·scope·status가 모두 있어야 인텐트로 보고 하나라도 없으면 건너뛴다. 그런데 엔진의 `IntentRegistryEntry`는 `scope?`를 선택값으로 두고(`aidlc-lib.ts` 4988행), 마이그레이션이 `scope: undefined`로 항목을 만든다(9379행). 이런 실제 인텐트가 목록에서 빠지고 엔진이 보는 수와 어긋난다. 또 엔진은 status를 앞뒤 공백 제거 + 소문자로 비교하는데(`isArchivedIntent`, 5019행), BR5.6은 정확한 문자열 일치만 말해 `Archived ` 같은 값이 '기타'로 표시된다. | scope가 없는 항목도 인텐트로 읽고(scope는 상태 파일의 Scope로 채우거나 비움 허용) `IntentRecord.scope`를 선택값으로 바꾼다. status 묶음 비교는 엔진처럼 trim + 소문자로 한다고 BR5.6에 적는다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/entities.md > WorkspaceMarker.remote | 표식의 `remote` 제약이 "https:// 또는 ssh(git@host:owner/repo) 형식"이라고만 적혀 있다. BR2.2는 표식의 remote가 BR2.3의 받는 형식(http, ssh://, scp 포함)인지로 판정한다. 두 문서가 허용 범위가 달라 `ssh://`나 `http://` 표식을 구현자가 받아야 하는지 알 수 없다. | entities.md의 제약을 "BR2.3의 받는 원격 형식, 2048자 이하"로 맞춘다. | New |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/functional-design/functional-spec.md > §5 고정 데모 기록 (134행) | 합계 문장 뒤에 표의 행(`DrakeRHEE \| aidlc-atlas (저장소 자신) …`)이 표 밖에 떨어져 있어 마크다운 표가 깨져 읽힌다. 고정 데모 합계 밖이라는 설명과 시각적으로도 섞인다. | 저장소 자신은 별도의 짧은 표나 문장으로 분리하고 고정 데모 표에는 넣지 않는다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C1 ReadStatus.unreadableLines 설명 vs rules.md > BR4.4 | 계약은 `unreadableLines`를 "읽지 못한 기록 줄 수"로 설명하지만 U1은 줄 번호 없는 ReadIssue(`duplicate-project`, `unsafe-path` 등) 전체 개수를 준다. 값의 뜻이 U2 이후 줄 단위 값과 달라진다. | 계약 설명을 "읽기 문제 개수"로 고치거나, U1이 줄 단위 문제만 센다고 BR4.4에 한정한다. | New |

> R-01 Reviewer note: contract-summary.md C13 예외 목록에 `/intents(orgKey·projectKey·spaceKey·page 매개변수만)`가 들어갔고 C2 `/intents` 경로와 일치한다. BR4.6이 정렬(시작일 최신순, 없음은 뒤, intentKey 오름차순 동점 처리), 20개씩 쪽 나눔과 `meta.page`, 모르는 매개변수 무시, 잘못된 page는 400, 범위를 넘은 page는 빈 목록을 정했다.

> R-02 Reviewer note: BR5.6이 in-flight/complete/archived/기타 표시 표를 정했고, 보관됨도 목록과 수에 포함해 미분류 포함 합이 전체와 같다고 못박았다. 데모 값은 BR3.4에서 in-flight·complete만 쓴다. spec §5의 인텐트 수(6개: in-flight 4, complete 2)도 맞다.

> R-03 Reviewer note: 프로젝트 키 소유가 SourceRegistry(`DataSource.projectKey`, BR2.3, ADR-005)로 하나가 됐다. `WorkspaceRecord`는 정규화 전 원격과 `remoteSource`만 갖는다. spec W2 / W2-1 / W3과 entities 요약이 서로 맞는다.

> R-04 Reviewer note: BR3.4와 spec §5 모두 팀 5개로 맞는다(orders 2 + insights 1 + sandbox 2).

> R-05 Reviewer note: BR1.3이 dirName 없는 이전 형식 항목을 엔진의 `recordDirMatches` 규칙(slug 접두 + 16진수 + uuid 끝부분)으로 푼다. `aidlc-lib.ts` 5004~5009행과 일치한다. 같은 폴더를 가리키는 중복 항목은 첫 것만 쓰고 `duplicate-intent`로 센다.

> R-06 Reviewer note: BR2.3이 https·http·ssh://·scp 형식을 정규화하고 호스트 없는 원격은 원격 없음으로 본다. BR2.8이 사용자 정보를 읽는 즉시 지워 저장·화면·로그·응답에 남지 않게 했다.

> R-07 Reviewer note: BR3.1이 앱 루트를 앱의 설치 위치로 정하고(실행한 현재 폴더와 무관), `ATLAS_DEMO_SELF=off` 스위치를 뒀다. BR3.3이 시험에서 `path:` 키를 그 폴더의 실제 경로로 구하게 했다.

> R-08 Reviewer note: contract-summary.md C9 `ReadIssue.reason`에 `invalid-marker`·`unsafe-path`·`duplicate-project`·`duplicate-intent`가 더해졌고 entities.md와 일치한다. `/status.unreadableLines`는 BR4.4가 "스냅샷의 ReadIssue 개수"로 정했다. 아래 새 지적의 설명 문구 차이는 별개의 사소한 사항이다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage functional-design | PASS: `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | 추적성 틈, 고아, 잘못된 대상이 없다. |

### Summary

이전 지적 R-01~R-08이 모두 해소됐고 계약(C9, C13, C14)과 엔진 규칙(`recordDirMatches`)에 맞는다. 새로 찾은 것은 Critical·Major 없이 Minor 4건뿐이라 구현자가 설계자에게 묻지 않고 만들 수 있다. READY로 판단한다.
