**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: `construction/u16-plugin-adoption/functional-design/`의 functional-spec.md, rules.md(BR125~BR128), entities.md, functional-design-questions.md(Q1 A·Q2 A), traceability.json. 대조한 것은 FR4·FR5·FR9·FR13, 스토리 AC4.1.1~AC13.1.4, 시안 4·5절, C32·C33·C34, unit-of-work U16과 지금 코드(`src/shared/contracts/governance.ts`·`records.ts`, `src/server/u6-governance/`, `src/web/u6-governance/`, `src/server/u8-reports-analytics/calc/org-comparison.ts`, `tests/`)와 `demo/` 샘플이다. 검증 도구는 이 단계에 정의되어 있지 않았다. 아래 근거는 파일을 직접 읽어 확인한 것이다.

### 확인된 것 (문제 없음)

- **FR5.3 여섯 줄 판정**: BR126.1의 순서·조건이 요구사항 표와 같다. 입력(`composeStamps`, `pluginSelection.state` = absent-file/no-key/list/unreadable, `pluginStageNodes[].enabled`, `PluginFolderRecord.plugins[]`)은 U15의 `records.ts`에 모두 있다. U16이 새 파일을 읽을 필요가 없다는 가정이 성립한다.
- **비 Claude 하니스 감지**: 지금 코드가 이미 `HarnessChoice.harness`(`isKnownHarness`, `!== 'claude'`)로 가른다. `harnessLines()`의 방식을 재사용하면 된다. 다만 명세에 적혀 있지 않다(Minor 참고).
- **하니스당 한 줄**: 지금 `PluginStatusRow.cells`는 `PluginCellLine[][]`(칸마다 하니스당 한 줄)이고 `StatusCell.tsx`가 줄마다 `u6-cell-line`을 그린다. C33의 "하니스당 한 줄"과 구조가 맞는다.
- **샘플 7상태 주장(AC13.1.1)**: `demo/`를 직접 확인했다. orders = `harness.json`에 plugins 키 없음, prd-doc 0.1.0(저작 0.2.0이라 버전 다름)과 design-handoff(overlays형) = 켜짐 두 개(plugins 키 없음, 버전 다름, 오버레이형 동시 충족). studio = plugins 배열에 prd-doc, 켜짐(배열), design-handoff 도장 없음이라 미합성. insights = plugins `["aidlc"]`에 prd-doc 도장이 있어 합성됨·꺼짐. billing은 `.kiro`만 있어 비 Claude, sandbox는 하니스 폴더가 없어 확인 불가. 일곱 상태가 모두 U15 샘플로 이미 성립한다. "U16은 샘플을 바꾸지 않는다"는 가정이 맞다.
- **카탈로그 쪽 Q1 A**: 같은 이름 카드 둘 다 표시(BR125.1), 열은 이름당 하나, `versionMark = unknown`(BR126.2)이 서로 맞는다.
- **traceability.json**: 스토리에서 뽑은 AC 35개(AC4.1.1~AC13.1.4)와 `upstream_ids`가 정확히 일치한다. 누락·고아가 없다. AC13.1.3을 U17에 넘기는 것(간트 배지는 U17 책임)은 unit-of-work와 맞아 타당하다.

### Critical

없음.

### Major

1. **[functional-spec.md 4절 열거 영향 목록 / entities.md PluginState 항목] 닫힌 열거 소비처 목록이 틀렸고 빠진 곳이 있다.**
   - 4절은 "`status-meaning.ts`(웹 상태 글자·기호)"를 고칠 파일로 적는다. 그러나 `src/web/u6-governance/status-meaning.ts`는 없다. 같은 이름의 파일은 `src/web/u9-traceability/status-meaning.ts`이고 추적 상태 표기용이라 플러그인 상태와 무관하다(U9 소유). 그대로 구현하면 엉뚱한 파일이나 다른 단위의 파일을 건드린다.
   - 진짜 소비처는 `src/web/u6-governance/format.ts`다. `STATE_ICONS: Record<PluginState, string>`, `stateText`, `lineText`, `stateByCode`/`reasonByCode`가 `PLUGIN_STATES`·`STATE_CODES`·`REASON_CODES`로 만들어진다. `Record<PluginState, …>` 타입은 값을 더하면 컴파일이 깨진다.
   - 빠진 곳: `src/server/u6-governance/index.ts`의 `emptyReasons()`, `PLUGIN_STATES[states[at]]` 읽기 세 곳. `src/server/u8-reports-analytics/calc/org-comparison.ts`(`PLUGIN_STATES`를 도는 코드, C33이 명시한 소비처). 시험 쪽 `tests/u8-reports-analytics/server/analytics.test.ts:344`(`PLUGIN_STATE_INDEX`)와 `tests/u6-governance/web/helpers.ts`의 `unknownByReason` 가짜 값.
   - 필요한 조치: 목록을 실제 파일로 고쳐 쓰고(`format.ts`, `index.ts`, `org-comparison.ts`, 위 시험들), U9 파일은 대상이 아님을 적는다. 다른 단위(u8) 파일을 건드릴 때의 경계 처리(값 추가만, 단언 유지)도 정한다.

2. **[functional-spec.md 1절·BR127.1 / entities.md PluginState] "쿼리 없음은 바이트 동일"과 `UnknownReason` 추가가 서로 부딪히고, 명세가 이를 풀지 않았다.**
   - 지금 `buildJudgement`는 `emptyReasons()`를 `UNKNOWN_REASONS` 전체로 만들고 그 객체를 그대로 `meta.unknownByReason`으로 내보낸다(`index.ts:167`, `:497`, `routes.ts:193`). `record-unreadable`을 `UNKNOWN_REASONS`에 붙이면 쿼리 없는 응답에 `"record-unreadable":0` 키가 생겨 바이트가 달라진다. 이를 막지 않으면 BR127.1의 회귀 시험이 첫 실행에서 실패한다.
   - C33 본문도 같은 모순을 안고 있다. "한 글자도 다르지 않다"와 열거 값 영향 목록의 "`unknownByReason`의 키 하나 추가"가 함께 적혀 있다. U16이 이 둘 중 하나를 골라야 하는데 명세가 고르지 않는다.
   - 필요한 조치: 쿼리 없는 경로의 `unknownByReason`은 지금 네 키만 내보내고, `record-unreadable` 키는 `kind=aidlc` 응답에서만 낸다고 정한다. 또는 키 추가를 인정하고 "바이트 동일"을 "기존 단언 불변"으로 좁힌다. 어느 쪽이든 byte-identity 시험의 비교 기준(캡처한 고정 응답 대비)을 적는다.

3. **[functional-spec.md 2절·4절, BR128.1·BR128.4] 탭 재구성에서 지난 사내 도구 적용 표와 그 시험의 행방이 정해져 있지 않고, "같은 단언" 약속이 성립하지 않는다.**
   - 시안 4.2는 `not-offered`("해당 없음")가 "사내 도구 탭의 지난 적용 표"에 남는다고 쓰고, 4.3은 사내 도구 탭을 "지난 카탈로그 탭 이름만 바꿔 그대로"라고 쓴다. 명세는 4.3을 따라 사내 도구 탭을 폼으로만 적었으므로, 지금 `/plugin-status`(쿼리 없음)를 그리는 `StatusTab`(사내 도구 × 프로젝트 표, `u6-status-unknown-summary`, 복제본 다름, `not-offered`)이 어느 탭에도 배정되지 않는다. 시안의 두 문장 중 어느 쪽이 맞는지 명세가 정해야 한다.
   - 4절은 e2e `governance.spec.ts`와 장면 7이 "적용 현황 탭의 표에서 같은 단언"을 한다고 쓴다. 그러나 `governance.spec.ts:127~`은 `u6-status-table`의 orders 줄에서 '○ 미적용 (Claude Code)', '◐ 설치됨·꺼짐' 같은 사내 도구 값을 단언한다. 이 값은 AI-DLC 표에 나올 수 없다(AC5.1.6·AC5.4.3, `installed-disabled` 금지). 즉 값만 바꾸는 이동이 아니라 내용이 달라지는 이동이라, team.md의 "확인하는 내용을 옮겨 계속 확인" 규칙을 어떻게 지킬지 정해야 한다.
   - 같은 이유로 `u6-status-table`을 적용 현황 표로 옮기면 지난 표의 같은 test id와 겹친다. 어느 탭이 어느 표를 갖는지 정해야 한다.
   - 탭 id도 비어 있다. `paths.ts`의 `PluginsTab = 'catalog' | 'status' | 'versions'`, 기본 탭 `catalog`, `ProjectPlugins` 슬롯의 `pluginsHref({tab:'status', projectKey})`, 시연 장면 7의 `pluginsHref({tab:'status'})`가 새 네 탭 id에서 무엇을 뜻하는지, 옛 북마크(`?tab=catalog`, `?tab=status`)를 어디로 보내는지(unit-of-work가 말한 "옛 탭 값을 연결한다") 명세에 없다.
   - 필요한 조치: 새 탭 id 표(옛 값 매핑 포함)와 지난 사내 도구 적용 표의 배치를 정하고, 4절 이동표에 "내용이 달라지는" 시험(`governance.spec.ts` 상태 단언, `status.test.tsx`, `slots.test.tsx`)을 따로 적는다.

4. **[functional-spec.md 1절 흐름도, BR127.2 / entities.md AidlcAdoptionSummary] "같은 캐시 슬롯"의 설계가 비어 있어, 그대로 구현하면 u8의 조직 비교 숫자가 오염될 수 있다.**
   - 지금 슬롯 `Judgement`는 사내 도구 항목 기준의 평평한 `states: Uint8Array`와 `entries`·`projects[].base`를 가지고, `org-comparison.ts`가 이를 `PLUGIN_STATES[judgement.states[i]]`로 도는 `JudgementLines`로 읽는다. 키는 `snapshotId|카탈로그 updatedAt|mode`다.
   - AI-DLC 열(이름 합집합, 하니스당 줄)을 같은 `states` 배열에 얹으면 `composed-disabled` 등 새 값이 org-comparison의 사내 도구 집계에 섞인다. 별도 배열을 같은 슬롯 객체의 필드로 두는지, 슬롯 키에 무엇을 더하는지(카탈로그 `updatedAt`이 아닌 플러그인 폴더 기록은 `snapshotId`로 이미 덮이는지), `ProjectPlugins`와 `aidlcAdoption(snapshotId)`가 어떤 읽기 경로를 쓰는지 명세에 없다. 계약 요약도 "같은 슬롯에 둘지 따로 둘지"를 U16에 넘겼다(C33 열린 질문).
   - 필요한 조치: AI-DLC 판정 결과를 슬롯 안의 별도 필드로 둔다고(사내 도구 `states`·`reasons`·`installed`는 불변) 못 박고, 슬롯 키 영향과 메모리 상한(NFR1.58 "옛 슬롯 통째로 버림"을 AI-DLC 필드에도 적용)을 한 줄로 적는다.

### Minor

1. **[BR126.1·BR126.2 / entities.md] 확인 불가의 이유 값 대응이 없다.** FR5.3 1행의 원인(하니스 폴더 없음 / 비 Claude 하니스 / 도장·`harness.json` 읽기 실패)이 각각 `no-harness-folder` / `harness-unsupported`(또는 `unknown-harness`) / `record-unreadable` 중 무엇인지, `reasonFile`에 무엇을 싣는지(C33: 읽지 못한 파일의 하니스 기준 경로)가 BR126에 없다. 시안의 "Claude Code가 아닌 하니스" 문구와 `unknownByReason` 집계가 이에 달렸다. `harnessLines()`의 판정 순서를 재사용한다고 쓰면 된다.
2. **[BR126.1] `harness.json` 상태 네 가지의 처리가 일부만 적혀 있다.** 규칙은 "plugins 키 없음 → 켜짐"만 말하지만 `pluginSelection.state`는 `absent-file`/`no-key`/`list`(빈 배열 포함)/`unreadable`이다. 계약은 `absent-file`도 켜짐, `unreadable`은 하니스 전체 `unknown + record-unreadable`, 도장 하나라도 못 읽으면 하니스 전체 확인 불가라고 정했다. BR126.1에 이 세 줄을 옮겨 적고 `list`가 빈 배열일 때 전부 합성됨·꺼짐인 시험 항목을 더한다.
3. **[BR126.1 records-disagree] 어긋남의 정의가 없다.** "그래프 노드가 어긋남"이 `enabled=false`인 노드가 있는데 `harness.json`이 켜짐인 경우만인지, 그 반대(노드 true, plugins 배열에 없음)도 세는지, 플러그인 노드가 여럿일 때와 대표 클론·여러 하니스에서 "프로젝트 × 플러그인당 1회"를 어떻게 세는지 정해져 있지 않다. 판정표 시험의 입력이 되므로 한 줄 정의가 필요하다. 같은 이유로 `plugins` 선택이 없는(no-key) 하니스에서 노드가 false인 경우도 적는다.
4. **[BR126.2·entities.md] Q1 A 조건 문구가 좁다.** "두 폴더 이상"이라고 쓰지만 같은 폴더 안 두 하위 폴더가 같은 매니페스트 이름을 가질 수도 있다(`PluginFolderRecord.plugins[]`는 이름 유일성을 보장하지 않는다). 조건을 "카탈로그 항목이 둘 이상"으로 쓴다. 또 C33이 약속한 `catalogPluginDir`(Q1 A에서는 null)와 `authoredVersion`(null)을 BR127.1에 적어 둔다. 도장 이름과 매니페스트 이름의 일치가 정확 일치인지(지금 사내 도구 쪽은 NFKC 소문자 정규화)도 적는다.
5. **[BR127.1·BR127.2] C33이 요구한 나머지 응답 규칙이 빠져 있다.** `kind` 값이 `aidlc`가 아니면 400 `INVALID_INPUT`, `kind`와 id 종류가 어긋나면 404 `NOT_FOUND`, 두 쿼리 스키마(`additionalProperties:false`)에 `kind`를 더하는 일, `PluginStatusRow.summary`와 `clonesDiffer`(대표 클론 대비 도장 이름·버전·선택 차이)의 값 규칙이 BR127에 없다. 계약에 있으니 BR에서 가리키기만 해도 된다.
6. **[BR125.1] 글자 길이 상한 자르기가 규칙에 없다.** entities.md는 `truncated` 필드를 두지만 BR125.1은 응답 층에서 이름 200자·버전 64자·설명 1,000자·작성자 200자·단계 이름 200자로 자르고 `truncated: true`를 달며, 비교·판정은 자르기 전 값으로 한다는 C30·C32의 약속을 적지 않았다.
7. **[BR127.2 FR9 문구] 저작 버전 모름 때의 프로젝트 칸 문구가 없다.** FR9.2는 "버전 다름"만 말한다. Q1 A로 `versionMark = unknown`이 흔해지므로, 프로젝트 칸에서 "이름 버전"만 두는지 "ⓘ 저작 버전 모름"을 붙이는지 정해야 한다(시안 6절은 둘 다 말하지 않는다). 또 BR127.2와 명세 2절은 "U18이 남긴 자리 부품"이라 쓰지만 실제로는 U6의 `GovernanceSlots.tsx`의 `ProjectPlugins`(`fetchStatus({projectKey})`로 쿼리 없는 응답을 읽음)다. 이 슬롯이 `kind=aidlc`로 바뀌고 기존 문구('플러그인 켜짐 n/m', '카탈로그 없음')와 `slots.test.tsx` 단언이 어떻게 되는지 4절에 더한다.
8. **[traceability.json AC5.4.2] 상태 표기가 일관되지 않다.** AC13.1.3은 `Deferred`로 적고 AC5.4.2(파일 해시 불변·`child_process` 부재)는 "NFR5로 한정, 기존 린트와 NFR 시험 계획으로 확인"인데 상태가 `OK`다. 이 단계의 규칙(BR128.1)은 버튼·경로 부재만 다루므로, 해시 비교 시험과 린트 규칙의 책임을 NFR 단계로 넘긴다는 의미로 `Deferred`로 적는 편이 정직하다. 내용은 타당하다(읽기 전용 판정은 스냅샷 파생이라 U16 서버에 파일 쓰기 경로가 없다).
9. **[functional-spec.md 2절 시험 이동 / 경로 기준] `rules/` 신규 파일의 95% 기준 소유 여부를 안 적었다.** unit-of-work가 "U16의 시험만으로 경로 전체를 덮으면 U16을 소유자로 더한다"고 남겼다. 새 순수 판정 파일(예: `rules/adoption.ts`)은 U16 시험만으로 덮이므로 경로 기준 추가를 NFR 단계 항목으로 명시해 두면 좋다.

### 검토 초점별 요약

| 초점 | 결과 |
|---|---|
| (1) FR5.3 판정 재현 | 줄 순서·입력 일치. 이유 값·`harness.json` 상태·어긋남 정의가 비어 있음(Minor 1~3) |
| (2) Q1 A 통합 | 카탈로그·판정·화면 문구 일관. FR9 문구와 조건 표현 보강 필요(Minor 4, 7) |
| (3) C33 적합성 | 50줄/쪽, 하니스당 한 줄, `catalogId` 파생은 맞음. 오류 코드·`summary`·`clonesDiffer` 누락(Minor 5), 캐시 슬롯 설계 비어 있음(Major 4) |
| (4) 바이트 동일 약속 | 현재 서술로는 `unknownByReason` 키 때문에 깨짐(Major 2) |
| (5) 화면·시험 이동 | 소비처 목록 오류(Major 1), 탭 id·지난 적용 표 행방·"같은 단언" 불성립(Major 3) |
| (6) 샘플 7상태 | 실제 `demo/` 기록으로 성립함을 확인 |
| (7) 추적표 | 35개 일치. AC13.1.3 이월 타당, AC5.4.2 상태 표기만 조정(Minor 8) |

### 요약

판정 로직(BR126)과 샘플 7상태, 추적표 범위는 견고하다. 다만 구현자가 추측해야 하는 곳이 네 군데 있다. 열거 소비처 목록의 파일 오류와 누락(Major 1), 바이트 동일 약속과 `unknownByReason` 키의 충돌(Major 2), 지난 사내 도구 표·탭 id·시험 이동의 불성립(Major 3), 캐시 슬롯 공유 설계 부재(Major 4)다. Major가 둘을 넘으므로 준비되지 않음으로 판정하며, 이 검토는 자문 성격이라 승인 게이트에서 위 항목을 보고 결정하면 된다.

**Verdict:** NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
