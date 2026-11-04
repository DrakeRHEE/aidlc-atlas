## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U6 기능 설계는 전반적으로 촘촘하다. 카탈로그 입력 검사(BR44.1)·데모 구역 방식(BR44.2, U3 매핑표와 같은 패턴)·baseUpdatedAt 409(BR44.3)·삭제 확인(BR44.4)·상태 판정 순서(BR46.1)·버전 비교(BR48.2)·문서 매핑(BR50.1)·읽기만 하는 원칙(BR46.4)은 개발자가 추측 없이 구현할 수 있을 만큼 구체적이다. 실제 코드와 대조한 결과도 대체로 맞다: `pluginNames`가 `false` 값을 버린다는 점(BR52.1이 필요한 이유), `parseDocumentIndex`가 `removed_at` 문서를 이미 제외한다는 점, `ReadIssue.filePath`가 워크스페이스 상대 경로라는 점, `IntentRecord.uuid`·`startedAt`이 nullable이라는 점, `HarnessRecord`에 `disabledPlugins`가 없어 더하기 변경이 맞다는 점, `DirectoryQuery`에 `listProjects()`가 없어 C11 추가가 순수한 더하기라는 점이 확인됐다. 데모 조각(orders의 `.claude` 폴더와 stamp 존재, insights·sandbox의 하니스 폴더 없음)도 6절 기대 표와 맞는다. 다만 한 프로젝트가 여러 워크스페이스(클론)로 읽히는 경우의 처리가 비어 있어 BR46·BR48·BR49의 결과가 정해지지 않는다. 이것이 막는 문제(Major)다. 하니스 데이터의 `plugins`를 켜짐 근거로 쓰는 가정도 의미가 다를 수 있어 고쳐야 한다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.1, BR46.2, BR48.1~BR48.3, BR49.1, BR51.1 (그리고 functional-spec.md > W27·W28) | 프로젝트와 워크스페이스(클론·소스)의 관계가 비어 있다. 실제 코드에서 `HarnessRecord`는 `WorkspaceRecord.harnesses`에 붙고, 프로젝트 key는 정규화한 원격 주소(ADR-005)라 한 프로젝트가 클론 여럿(로컬 + Git 호스팅 등)으로 읽힐 수 있다(U3도 cloneId로 이를 다룬다). 그런데 규칙은 "프로젝트의 하니스마다 한 줄", "프로젝트 × 하니스의 현재 버전", "스냅샷 ReadIssue 중 그 프로젝트의 파일"이라고만 쓴다. 클론마다 settings.json·stamp 값이 다르면 어느 것을 쓰는지, 같은 하니스가 두 클론에 있으면 줄이 둘인지 하나인지, ReadIssue(sourceId, filePath)를 프로젝트에 어떻게 잇는지, installedHere가 클론마다 다를 때(로컬 null/비null) 어떻게 하는지 정해져 있지 않다. 버전 분포의 프로젝트 수(BR48.3)와 인텐트 추정(BR49.1은 인텐트가 속한 클론의 stampHistory를 써야 하는지)도 같은 이유로 비결정적이다. | 프로젝트 → 워크스페이스 선택·병합 규칙을 BR46 앞에 하나 더한다. 예: 같은 하니스는 프로젝트당 한 줄로 하고, 클론이 여럿이면 (a) 로컬 출처를 우선하고 (b) 같은 우선순위 안에서는 sourceId 순으로 첫 것을 쓴다고 정한다. 아니면 클론 간 값이 다를 때 'conflict'로 보이게 한다. ReadIssue는 sourceId로 그 워크스페이스에 잇는다고 쓰고, 인텐트 추정은 인텐트가 읽힌 워크스페이스의 stampHistory를 쓴다고 정한다. 클론 둘의 값이 다른 고정 입력 시험 케이스를 AC에 더한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.1 (4)와 마지막 문장, "Assumptions & Open Questions" | 하니스 데이터 `tools/data/harness.json`의 `plugins`를 "선택됨/켜짐"의 근거로 쓰는데, 코드(.claude/tools/aidlc-plugin.ts `selectedPlugins`)에서 이 목록은 그 프로젝트에 합성된 **AI-DLC 자신의 플러그인**을 가리킨다. 사내 도구 카탈로그(지라·피그마 등)의 호스트 플러그인은 여기에 오지 않는다. 그래서 (1) Claude Code에서 'selectedPlugins에 있고 enabledPlugins에 없으면 installed-disabled'는 사내 플러그인에는 사실상 발생하지 않거나 AI-DLC 플러그인과 이름이 겹칠 때만 오판을 낸다. (2) Kiro·Codex·Cursor·opencode는 사내 플러그인이 실제로 켜져 있어도 늘 '○ 미적용'으로 표시되어 사실과 다른 판정을 만든다(확인 불가가 정직한 값이다). 가정으로 적혀 있지만 상태 값이 잘못된 사실로 읽힌다. | Claude Code 밖 하니스는 '미적용'이 아니라 근거가 없다는 뜻의 상태로 둔다(예: unknown + reason `harness-unsupported`, 또는 칸에 '이 하니스는 판정하지 않음'). selectedPlugins는 "AI-DLC 플러그인 선택" 의미일 때만 enabled/installed-disabled로 쓰고, 사내 카탈로그와 이름이 맞는다는 증거(실제 harness.json 예)를 설계에 인용한다. 증거를 못 대면 4번 조건을 지우고 5개 상태 정의를 고친다. R-05의 '설치됨·꺼짐' 정의(선택은 됐지만 꺼짐)와 어떻게 맞는지 한 줄로 설명한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR44.3 | 확인(baseUpdatedAt 비교)과 쓰기(updateSection)가 따로 있어, 같은 프로세스에서 요청 둘이 같은 baseUpdatedAt으로 동시에 오면 둘 다 확인을 통과해 뒤 것이 앞 것을 덮을 수 있다(await 사이 끼어듦). 또 `DELETE /catalog?scope=demo-section`을 실제 모드에서 보냈을 때 응답이 없다. | 카탈로그 구역 단위 직렬화(프로세스 안 뮤텍스)로 읽기-비교-쓰기를 한 덩어리로 묶는다고 쓴다. 동시 요청 시험 케이스를 더하고, 실제 모드의 demo-section 삭제는 400 또는 404로 정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.1 (1)·(2), BR51.1 | 하니스가 'unknown'(하니스 폴더 없음)인 줄에서 순서 (1) `harnessAvailability['unknown']` 조회가 정의되지 않았다. 또 BR51.1의 m(하나라도 제공하는 항목 수)은 하니스 폴더가 없는 프로젝트에서 0이 되어 '플러그인 켜짐 0/0'이 되고, 같은 프로젝트의 적용 현황은 '확인 불가'라 서로 어긋난다. | (1)은 harness가 알려진 하니스일 때만 적용한다고 쓴다. 하니스 폴더가 없는 프로젝트의 켜짐 수 칸은 '확인 불가'(이유 포함)로 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.2 | 읽기 실패 판정이 ReadIssue에만 의존해서, JSON은 파싱되지만 `enabledPlugins`가 객체·배열이 아닌 경우(예: 문자열)는 '미적용'이 된다. 코드(aidlc-plugin.ts)는 이를 '설정을 읽을 수 없음'으로 본다. 반대로 `aidlc-stamp.json`이 깨진 경우는 확인 불가 이유가 없고 '버전 정보 없음'으로 합쳐진다. | `enabledPlugins`가 모양이 틀리면 settings-unreadable로 본다고 쓰거나(U2에서 ReadIssue를 더하는 BR52.1과 함께) 의도적 단순화임을 적는다. stamp 파일이 깨진 경우의 표시 문구('버전 정보 없음' 대 '버전 표식을 읽을 수 없음')를 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.3 | installedHere를 '맞는 설정 항목'이 있을 때만 계산한다. 이 컴퓨터에는 설치돼 있지만 프로젝트 설정에는 없는 플러그인(state = not-applied)은 installedHere = false로 나와, 설치됨을 놓친다. | 설치 목록은 설정 항목과 상관없이 같은 BR45.1 맞추기 규칙으로 따로 찾는다고 정하고, 시험 입력에 '설치됨·미적용' 케이스를 더한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR44.1, BR45.1, BR48.2, BR49.1 | 가장자리 값이 빠져 있다. (a) `pluginIds[h]`가 빈 문자열일 때 '값이 있으면'에 들어가는지, 제공 안 함(false)인 하니스의 pluginIds는 저장하는지; (b) 버전 조각 수가 다를 때(`2.11` 대 `2.11.0`)와 앞자리 0, 아주 큰 숫자(정밀도) 비교; (c) 인텐트 시작·끝 시각이 파싱되지 않을 때와 끝이 첫 이력보다 이를 때 versionAtEnd; (d) 카탈로그 파일이 사람이 손으로 고친 값(`javascript:` docLink 등)일 때 읽기 시 다시 검사하는지(화면은 http(s)만 링크로 그리지만 서버 응답은 그대로 내보냄). | 각 항목을 규칙에 한 줄씩 더하고(예: 빈 값은 없는 것으로 취급, 부족한 조각은 0으로 채움, 시각 파싱 실패는 current-only/none, 읽을 때도 docLink를 http(s)만 남김) 테스트 케이스로 옮긴다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/traceability.json > reverse, 그리고 functional-spec.md > Assumptions & Open Questions | reverse 항목이 BR48~BR49·BR53만 있고 BR44, BR45, BR46.x, BR47, BR50~BR52가 coverage 대상 칸에만 간접으로 나타난다(역방향 누락은 아님). 또 C19-1~4를 reverse의 BR48/49 줄에서 이름으로만 가리킨다. mockups C19는 S1 분포 카드와 S4 버전 열·필터도 표시 위치로 들었는데, 설계는 버전 탭으로 대신한다고 가정으로만 적었다. | reverse에 BR44.x·BR45.1·BR46.x·BR47.1·BR50.x·BR51.1·BR52.1 행을 AC 대상과 함께 더해 모든 규칙이 역추적되게 한다. S1·S4 이월 결정은 게이트에서 요청자가 확인하도록 질문으로 올린다. | New |

### 보안·테스트 용이성 확인

- 보안: 쓰기가 앱 데이터 폴더의 고정된 구역 이름(`catalog`, `catalog-demo`)에만 있고, 받은 값을 응답에 되풀이하지 않으며, docLink를 http(s)로 한정하고 이름·설명을 글자로만 그리고, Origin 검사·64KB 상한을 U2와 같게 쓰는 점은 타당하다(위 Minor (d)만 보완).
- 테스트 용이성: BR44~BR53은 모두 입력·출력이 정해진 순수 계산이거나 구역 저장이라 단위 시험이 가능하다. 단 클론 여럿(Major 1)과 가장자리(Minor)가 정해져야 고정 입력 시험을 쓸 수 있다.
- C11 `listProjects()` 추가는 `DirectoryQuery`에 없는 연산을 더하는 변경이라 U4의 `peopleView`와 같은 방식으로 호환된다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 수동 대조(extras.ts, types.ts, records.ts, directory.ts, aidlc-plugin.ts, demo/workspaces/**) | 설계의 필드·경로 주장은 대체로 일치. `disabledPlugins`, `listProjects()`는 현재 없음(설계가 더하겠다고 밝힘). 클론 여럿 처리와 harness.json `plugins`의 의미는 불일치 | Major 두 건의 근거 |
| 자동 검증 도구 | 이 단계 정의에 지정된 도구가 없어 실행하지 않음 | 해당 없음 |

### Summary

사내 도구 카탈로그·버전·문서 규칙은 구현 가능한 수준이지만, 프로젝트가 여러 클론으로 읽힐 때 적용 상태·버전·ReadIssue를 어떻게 하나로 정하는지가 없고, 비 Claude 하니스(와 Claude의 installed-disabled)가 AI-DLC 자신의 플러그인 목록을 근거로 삼아 오판할 수 있다. 이 둘을 고치고 Minor를 규칙·시험 케이스로 옮기면 READY로 볼 수 있다.

### Assumptions & Open Questions

None.
