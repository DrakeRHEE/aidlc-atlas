## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### 종합 판단

1회차의 Major 둘(클론 처리, harness.json plugins 오용)은 모두 해소됐다. BR46.0이 대표 클론 선택·clonesDiffer·ReadIssue 연결·인텐트 추정의 워크스페이스를 정했고, BR46.1은 selectedPlugins를 판정에 쓰지 않으며 Claude Code 밖 하니스를 unknown(harness-unsupported)로 둔다. 파일 전체에서 selectedPlugins 기반 판정이나 harness-data-unreadable 이유는 남아 있지 않다(문구 'harness-data-unreadable는 뺌'만 변경 기록으로 있음). 엔터티·규칙·명세·계약(C7/C9/C11)의 reason 열거값과 clonesDiffer·stampUnreadable·droppedEntries·listProjects가 서로 맞는다. 남은 것은 Minor 3건(규칙 문장끼리의 모순 1, 로컬 판별 기준 1, 표기 빈칸 1)이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.1, BR46.2, BR48.1~BR48.3, BR49.1, BR51.1 (그리고 functional-spec.md > W27·W28) | 프로젝트와 워크스페이스(클론·소스)의 관계가 비어 있다. 실제 코드에서 `HarnessRecord`는 `WorkspaceRecord.harnesses`에 붙고, 프로젝트 key는 정규화한 원격 주소(ADR-005)라 한 프로젝트가 클론 여럿(로컬 + Git 호스팅 등)으로 읽힐 수 있다(U3도 cloneId로 이를 다룬다). 그런데 규칙은 "프로젝트의 하니스마다 한 줄", "프로젝트 × 하니스의 현재 버전", "스냅샷 ReadIssue 중 그 프로젝트의 파일"이라고만 쓴다. 클론마다 settings.json·stamp 값이 다르면 어느 것을 쓰는지, 같은 하니스가 두 클론에 있으면 줄이 둘인지 하나인지, ReadIssue(sourceId, filePath)를 프로젝트에 어떻게 잇는지, installedHere가 클론마다 다를 때(로컬 null/비null) 어떻게 하는지 정해져 있지 않다. 버전 분포의 프로젝트 수(BR48.3)와 인텐트 추정(BR49.1은 인텐트가 속한 클론의 stampHistory를 써야 하는지)도 같은 이유로 비결정적이다. | 프로젝트 → 워크스페이스 선택·병합 규칙을 BR46 앞에 하나 더한다. 예: 같은 하니스는 프로젝트당 한 줄로 하고, 클론이 여럿이면 (a) 로컬 출처를 우선하고 (b) 같은 우선순위 안에서는 sourceId 순으로 첫 것을 쓴다고 정한다. 아니면 클론 간 값이 다를 때 'conflict'로 보이게 한다. ReadIssue는 sourceId로 그 워크스페이스에 잇는다고 쓰고, 인텐트 추정은 인텐트가 읽힌 워크스페이스의 stampHistory를 쓴다고 정한다. 클론 둘의 값이 다른 고정 입력 시험 케이스를 AC에 더한다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.1 (4)와 마지막 문장, "Assumptions & Open Questions" | 하니스 데이터 `tools/data/harness.json`의 `plugins`를 "선택됨/켜짐"의 근거로 쓰는데, 코드(.claude/tools/aidlc-plugin.ts `selectedPlugins`)에서 이 목록은 그 프로젝트에 합성된 **AI-DLC 자신의 플러그인**을 가리킨다. 사내 도구 카탈로그(지라·피그마 등)의 호스트 플러그인은 여기에 오지 않는다. 그래서 (1) Claude Code에서 'selectedPlugins에 있고 enabledPlugins에 없으면 installed-disabled'는 사내 플러그인에는 사실상 발생하지 않거나 AI-DLC 플러그인과 이름이 겹칠 때만 오판을 낸다. (2) Kiro·Codex·Cursor·opencode는 사내 플러그인이 실제로 켜져 있어도 늘 '○ 미적용'으로 표시되어 사실과 다른 판정을 만든다(확인 불가가 정직한 값이다). 가정으로 적혀 있지만 상태 값이 잘못된 사실로 읽힌다. | Claude Code 밖 하니스는 '미적용'이 아니라 근거가 없다는 뜻의 상태로 둔다(예: unknown + reason `harness-unsupported`, 또는 칸에 '이 하니스는 판정하지 않음'). selectedPlugins는 "AI-DLC 플러그인 선택" 의미일 때만 enabled/installed-disabled로 쓰고, 사내 카탈로그와 이름이 맞는다는 증거(실제 harness.json 예)를 설계에 인용한다. 증거를 못 대면 4번 조건을 지우고 5개 상태 정의를 고친다. R-05의 '설치됨·꺼짐' 정의(선택은 됐지만 꺼짐)와 어떻게 맞는지 한 줄로 설명한다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR44.3 | 확인(baseUpdatedAt 비교)과 쓰기(updateSection)가 따로 있어, 같은 프로세스에서 요청 둘이 같은 baseUpdatedAt으로 동시에 오면 둘 다 확인을 통과해 뒤 것이 앞 것을 덮을 수 있다(await 사이 끼어듦). 또 `DELETE /catalog?scope=demo-section`을 실제 모드에서 보냈을 때 응답이 없다. | 카탈로그 구역 단위 직렬화(프로세스 안 뮤텍스)로 읽기-비교-쓰기를 한 덩어리로 묶는다고 쓴다. 동시 요청 시험 케이스를 더하고, 실제 모드의 demo-section 삭제는 400 또는 404로 정한다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.1 (1)·(2), BR51.1 | 하니스가 'unknown'(하니스 폴더 없음)인 줄에서 순서 (1) `harnessAvailability['unknown']` 조회가 정의되지 않았다. 또 BR51.1의 m(하나라도 제공하는 항목 수)은 하니스 폴더가 없는 프로젝트에서 0이 되어 '플러그인 켜짐 0/0'이 되고, 같은 프로젝트의 적용 현황은 '확인 불가'라 서로 어긋난다. | (1)은 harness가 알려진 하니스일 때만 적용한다고 쓴다. 하니스 폴더가 없는 프로젝트의 켜짐 수 칸은 '확인 불가'(이유 포함)로 정한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.2 | 읽기 실패 판정이 ReadIssue에만 의존해서, JSON은 파싱되지만 `enabledPlugins`가 객체·배열이 아닌 경우(예: 문자열)는 '미적용'이 된다. 코드(aidlc-plugin.ts)는 이를 '설정을 읽을 수 없음'으로 본다. 반대로 `aidlc-stamp.json`이 깨진 경우는 확인 불가 이유가 없고 '버전 정보 없음'으로 합쳐진다. | `enabledPlugins`가 모양이 틀리면 settings-unreadable로 본다고 쓰거나(U2에서 ReadIssue를 더하는 BR52.1과 함께) 의도적 단순화임을 적는다. stamp 파일이 깨진 경우의 표시 문구('버전 정보 없음' 대 '버전 표식을 읽을 수 없음')를 정한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.3 | installedHere를 '맞는 설정 항목'이 있을 때만 계산한다. 이 컴퓨터에는 설치돼 있지만 프로젝트 설정에는 없는 플러그인(state = not-applied)은 installedHere = false로 나와, 설치됨을 놓친다. | 설치 목록은 설정 항목과 상관없이 같은 BR45.1 맞추기 규칙으로 따로 찾는다고 정하고, 시험 입력에 '설치됨·미적용' 케이스를 더한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR44.1, BR45.1, BR48.2, BR49.1 | 가장자리 값이 빠져 있다. (a) `pluginIds[h]`가 빈 문자열일 때 '값이 있으면'에 들어가는지, 제공 안 함(false)인 하니스의 pluginIds는 저장하는지; (b) 버전 조각 수가 다를 때(`2.11` 대 `2.11.0`)와 앞자리 0, 아주 큰 숫자(정밀도) 비교; (c) 인텐트 시작·끝 시각이 파싱되지 않을 때와 끝이 첫 이력보다 이를 때 versionAtEnd; (d) 카탈로그 파일이 사람이 손으로 고친 값(`javascript:` docLink 등)일 때 읽기 시 다시 검사하는지(화면은 http(s)만 링크로 그리지만 서버 응답은 그대로 내보냄). | 각 항목을 규칙에 한 줄씩 더하고(예: 빈 값은 없는 것으로 취급, 부족한 조각은 0으로 채움, 시각 파싱 실패는 current-only/none, 읽을 때도 docLink를 http(s)만 남김) 테스트 케이스로 옮긴다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/traceability.json > reverse, 그리고 functional-spec.md > Assumptions & Open Questions | reverse 항목이 BR48~BR49·BR53만 있고 BR44, BR45, BR46.x, BR47, BR50~BR52가 coverage 대상 칸에만 간접으로 나타난다(역방향 누락은 아님). 또 C19-1~4를 reverse의 BR48/49 줄에서 이름으로만 가리킨다. mockups C19는 S1 분포 카드와 S4 버전 열·필터도 표시 위치로 들었는데, 설계는 버전 탭으로 대신한다고 가정으로만 적었다. | reverse에 BR44.x·BR45.1·BR46.x·BR47.1·BR50.x·BR51.1·BR52.1 행을 AC 대상과 함께 더해 모든 규칙이 역추적되게 한다. S1·S4 이월 결정은 게이트에서 요청자가 확인하도록 질문으로 올린다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR47.1 logic 예시, BR46.1 순서 (1)(2) | BR47.1의 칸 예시에 '○ 미적용 (Kiro)'와 '— 제공 안 함 (Kiro)'가 있는데, 새 BR46.1/46.2에서는 Kiro가 늘 unknown(harness-unsupported)이라 둘 다 나올 수 없다(순서 (1)이 (2)보다 앞이라 카탈로그가 Kiro 제공을 안 해도 not-offered가 아니라 unknown). 시험을 이 예시에서 만들면 규칙과 어긋난다. Claude Code에서 settings.json이 깨졌고 항목이 Claude 제공 안 함인 경우도 '제공 안 함'보다 '확인 불가'가 앞서 불필요하게 이유를 보인다 | BR47.1 예시를 '● 켜짐 (Claude Code)', '? 확인 불가 (Kiro)', '— 제공 안 함 (Claude Code)'처럼 새 규칙에 맞게 고친다. 제공 안 함 판정을 (1)보다 앞에 두거나, 지금 순서가 의도라면 BR46.1에 한 줄 적고 시험 케이스(Kiro + 제공 false → unknown)로 고정한다 | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/rules.md > BR46.0 (a) '로컬 출처(installedHere가 null이 아님)' | 실제 코드(src/server/record-reader/index.ts 178~187)에서 installedHere는 Claude 하니스에서만 채워지고 `installed_plugins.json`이 없거나 깨지면 로컬 출처여도 null이다. 그래서 Kiro 등 다른 하니스의 대표 선택, 그리고 설치 목록 파일이 없는 로컬 클론의 Claude 선택에서 로컬이 Git 호스팅 클론과 구별되지 않고 sourceId 순으로만 정해져, 'BR46.0이 로컬 우선'이라는 결정성이 깨진다 | 로컬 여부는 installedHere가 아니라 스냅샷 출처 종류(SourceRecord의 로컬/Git 구분)로 판정한다고 쓰고, C11 listProjects()의 sourceIds와 함께 출처 종류를 받는 방법을 정한다. 시험 입력에 '로컬 클론에 installed_plugins.json 없음' 케이스를 더한다 | New |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u6-governance/functional-design/entities.md > VersionGroup.harness, rules.md > BR48.1·BR48.3 | 하니스 폴더가 없는 프로젝트를 분포의 '버전 정보 없음 · 하니스 모름' 줄에 센다고 했으나, VersionGroup.harness(필수 string)에 그 줄이 어떤 값인지('unknown' 등)와 projectCount의 단위(프로젝트별 1건)가 적혀 있지 않다. 데모 기대값('버전 정보 없음 · 하니스 모름 · 2')은 이 값에 달려 있다 | VersionGroup.harness에 'unknown'을 허용값으로 적고, 한 프로젝트가 하니스 둘이면 두 묶음에 각각 센다는 점(BR48.3)과 함께 시험 입력에 넣는다 | New |

> R-01 Reviewer note: BR46.0 추가, C11 listProjects()가 sourceIds를 반환, BR48.1·BR49.1이 대표 클론·인텐트 워크스페이스를 사용, 시험 입력(로컬·Git 값이 다른 두 클론)이 규칙에 있음. 로컬 판별 기준의 허점은 아래 새 지적 2로 따로 올림

> R-02 Reviewer note: BR46.1에서 selectedPlugins를 판정에서 뺐다. installed-disabled는 enabledPlugins false만으로 정의, 비 Claude 하니스는 unknown + harness-unsupported. 다만 BR47.1 예시 문구가 남아 있음(아래 새 지적 1)

> R-03 Reviewer note: BR44.3: 구역별 프로세스 내 잠금으로 읽기-비교-쓰기를 묶고, 동시 요청 둘 중 뒤는 409, 실제 모드 demo-section 삭제는 400 not-demo-mode. 명세 9절 가장자리 경우에도 있음

> R-04 Reviewer note: BR46.1(2)가 알려진 하니스에만 적용되고(1)이 먼저 판정. BR51.1은 판정 가능한 하니스가 없으면 '플러그인 확인 불가'로 '0/0'을 막음

> R-05 Reviewer note: BR52.1이 enabledPlugins 모양 오류에 ReadIssue를 더하고 BR46.2가 settings-unreadable로 연결. 표식 파일 깨짐은 stampUnreadable(BR48.1)로 구분. 코드(`readJsonFile`/`pluginNames`)와 대조해 BR52.1의 추가 지점이 실제로 맞음

> R-06 Reviewer note: BR46.3이 설치 목록을 BR45.1 규칙으로 설정 항목과 따로 찾고 '설치됨·미적용' 시험 입력과 명세 9절 행이 있음

> R-07 Reviewer note: (a) 빈 pluginIds, (b) 조각 수·앞자리 0·9자리 초과, (c) 시각 해석 실패·끝이 첫 이력보다 이름, (d) 읽을 때 BR44.1 재검사와 docLink 비움이 모두 규칙과 명세 9절에 있음

> R-08 Reviewer note: traceability reverse와 coverage를 합치면 BR44.1~BR53.1 전부가 한 번 이상 역추적됨(스크립트로 확인: coverage에 없는 BR48.x·BR49.1·BR53.1은 reverse에 있음). S1·S4 이월은 요청자 결정으로 명세 Assumptions에 기록됨

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine review-brief context` | R-01~R-08 열림, 결정된 지적 없음 | 위 Prior findings 표로 모두 재확인 |
| 규칙 ID 역추적 대조 (traceability.json coverage + reverse 대 rules.md) | 누락 없음 | R-08 해소 근거 |
| selectedPlugins / harness-data-unreadable 잔존 검색 | 판정 규칙에는 없음 | 설계 문서 간 불일치 없음(계약 문단의 reason 열거값도 일치) |
| 데모 기대값 점검 (명세 6절) | orders 세 칸·켜짐 1/4·확인 불가 둘은 새 규칙과 일치. 단 `demo/workspaces/orders/.claude/settings.json` 등 데모 조각은 아직 저장소에 없음(U6이 코드 생성에서 더하기로 한 것) | 설계상 문제 아님. 코드 생성 때 추가 필요 |

### 요약

1회차 Major 둘이 구체적이고 시험 가능한 규칙으로 해소됐고 문서 간 용어도 일관된다. 새로 남은 것은 BR47.1 예시 모순, 로컬 판별 기준, VersionGroup의 '하니스 모름' 값 표기라는 Minor 세 건뿐이라 구현을 막지 않는다.

### Assumptions & Open Questions

None.
