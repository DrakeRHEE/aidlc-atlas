**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

대상: `construction/u20-trace-chain/functional-design/{functional-design-questions,entities,rules,functional-spec}.md`, `traceability.json`. 위 산출물을 `stories.md`(US7.x), `mockups.md` 8절, `contract-summary.md` C38, `requirements.md` FR7·NFR7, `unit-of-work.md` U20, 그리고 지금 코드(`src/server/u9-traceability/index.ts`, `src/server/record-reader/trace.ts`, `src/shared/contracts/trace.ts`, `src/web/u9-traceability/*`, `tests/u9-traceability/**`, `demo/workspaces/**`)와 대조했다. 검증 도구는 이 단계에 정의돼 있지 않아 돌리지 않았다. 아래 판단은 모두 파일을 열어 확인한 근거에 기반한다.

### 전체 판단

판정표 자체(none / not-yet / traced)는 FR7.3·C38과 일치하고 입력 전 범위를 빠짐없이 나눈다. 다만 (a) 판정 입력이 서버 어디에 있는지에 대한 설계 주장이 코드와 다르고, (b) 응답 모양 시험이 "그대로 통과"한다는 주장이 틀리며, (c) 줄 선택 동작이 기존 AC1.4.2와 충돌하고, (d) `not-yet`의 "끊김 숨김" 범위가 AC7.3.1을 만족하려면 모자란다. 이 넷은 개발자가 추측으로 메워야 하는 지점이라 Major로 본다.

### Critical

없음.

### Major

**M1. 판정 입력 `hasCodeGenTraceability`는 "인덱스가 이미 보유한" 값이 아니고, 이를 실을 자리가 설계에 없다** (`entities.md` TraceStateInput 및 Assumptions, `rules.md` BR123.1, `functional-spec.md` 1절 흐름도)
- 코드 사실: `index.ts`의 `readSummary`·`readChain`은 `IntentTraceRecords`(여기에 `files[].stage`가 있다)를 읽고 곧바로 `summarizeChain`/`buildChain`의 결과만 남긴다. 목록 쪽 `IntentTraceSummary`(`summaryOf`)와 상세 캐시 `CachedChain`, 재사용 항목 `reuse`는 모두 `TraceChain`/`ChainSummary`에서 만들어지는데, 이 둘에는 단계별 파일 목록도 코드 생성 여부도 없다. `chain/**`을 못 바꾸므로(BR123.3) 그 반환형에 실을 수도 없다.
- 그래서 "새 파일 읽기 없음"은 가능하지만, `index.ts`(chain 밖)에서 최소 네 경로에 불리언 하나를 들고 다니게 고쳐야 한다: 목록 읽기(`readSummary`), 상세 읽기(`readChain` → `CachedChain`), 캐시 적중 시 `summaryOf(hit)`, 서명 재사용 적중 시 `previous.summary`. 여기에 `routes.ts`의 C15 응답 조립(필드를 명시해 만든다)과 `completed`(스냅샷의 인텐트 상태)를 상세 경로에 넘기는 일도 필요하다. 이 배관이 기능 명세에 없어서 상세(`TraceView`)와 목록(`TraceListRow`)이 같은 값을 보장하는 방법이 비어 있다.
- 입력 정의도 흔들린다. 명세는 "stage='code-generation' 항목 존재"로 적었지만 `record-reader/trace.ts`는 `stage: isText(value.stage) ? value.stage : folderStage`라서, 파일 안의 `stage` 문자열이 폴더 이름을 덮어쓴다. FR7.3의 조건은 **경로** `construction/<unit>/code-generation/traceability.json`이므로, 파일 경로(`relativePath`)와 `unit !== null`로 판정해야 일치한다. 또 200개 상한(`MAX_TRACE_FILES`)으로 코드 생성 파일이 잘려 나가거나 읽기 오류로 `files`에서 빠지면 실제로는 있는데도 `not-yet`이 된다. 이 두 경계를 규칙에 적어야 한다.
- 필요한 조치: BR123.1 또는 새 규칙에 (1) 불리언을 실을 자리(`IntentTraceSummary`, `CachedChain`, `reuse`)와 상세·목록이 같은 함수로 같은 입력을 쓴다는 점, (2) 판정 기준을 경로 기반으로 정한다는 점, (3) 200개 상한·읽기 실패 때의 동작을 적는다.

**M2. "응답 모양 시험은 그대로 통과"라는 주장이 코드와 모순된다** (`functional-spec.md` 4절 첫 행, `rules.md` BR123.2)
- `tests/u9-traceability/server/routes.test.ts` 67행은 `expect(Object.keys(data)).toEqual(TRACE_REQUIRED_FIELDS.TraceView)`, 126행은 `expect(Object.keys(none)).toEqual(TRACE_LIST_REQUIRED_FIELDS)`로 **키 목록 전체 일치**를 본다. `traceState`를 응답에 항상 실으면(C38은 선택 필드지만 서버가 모든 응답에 채우는 것이 자연스럽다) 두 단언이 실패한다. 특히 추적 없는 행(`none`)에도 `traceState: 'none'`을 싣는지가 이 시험을 가른다.
- NFR7은 "`*_REQUIRED_FIELDS` 시험은 계속 통과해야 한다"고 하고, team.md는 단언을 약하게 하지 말라고 한다. 설계가 이 충돌을 모르고 "통과해야 함"으로만 적어 두면 코드 생성 단계에서 시험을 고칠지 응답을 바꿀지 임의 결정하게 된다.
- 필요한 조치: 선택 필드를 (a) 항상 싣고 해당 두 단언을 "필수 필드 접두 일치 + 선택 필드 `traceState` 허용"으로 고치되 확인 내용(키 순서·필수 필드)은 유지한다고 시험 이동표에 이유와 함께 적거나, (b) `none`일 때 필드를 생략한다는 규칙을 BR123.2에 넣는다. 어느 쪽이든 명세에 결정을 적어야 한다.

**M3. 줄 선택(펼침)이 기존 "줄 클릭 → 추적 탭 이동"과 충돌하는데 어느 쪽이 남는지 정하지 않았다** (`rules.md` BR124.1, `functional-spec.md` 2절·4절)
- 지금 `TraceListPage.tsx`는 `onRowClick`과 인텐트 링크가 모두 `/intents/<key>?tab=trace`로 이동하고, `trace-list.test.tsx` 92행 시험(AC1.4.2)이 줄 클릭 이동을 확인한다. 명세는 "표는 지금 그대로"이면서 "줄 선택 시 펼침"이라고만 해서, 같은 제스처(줄 클릭)에 두 동작이 겹친다.
- 4절은 "표 단언 유지"라고 하지만, 줄 클릭 이동 단언은 유지할 수 없다. team.md 규칙대로 단언 수를 줄이지 않고 옮기려면 "이동은 링크(와 펼침 영역의 전체 보기 링크)로만 남는다"는 새 배치를 명세에 적고 시험 이동표에 그 행을 넣어야 한다.
- 필요한 조치: (1) 줄 클릭=펼침, 링크=이동으로 분리하고 키보드(Enter/Space)·선택 표시(`aria-expanded` 또는 선택 상태)·포커스 위치를 정한다. (2) AC1.4.2 단언의 이동 대상을 시험 이동표에 적는다. (3) 펼침 영역에 "전체 상세 보기" 링크를 둘지 정한다.

**M4. `not-yet`에서 "끊김 수를 보이지 않는다"의 범위가 AC7.3.1을 만족하기에 모자라고 BR124.4와 BR124.5가 서로 어긋난다** (`rules.md` BR124.4·BR124.5, `functional-spec.md` 2절 표)
- BR124.4는 `/trace`에서 게이지 자리를 문구로 바꾸고 끊김 수를 숨긴다. 그러나 목록의 상위 FR·하위 FR·NFR 비율 열(`topFr`/`subFr`/`nfrMet` → "0/8" 같은 값)을 어떻게 할지 적지 않았다. 이 값이 바로 FR7.3이 "실패처럼 읽힌다"고 한 "상위 FR 0/8"이다.
- BR124.5는 TraceTab에 대해 "값, 게이지 계산, 다른 상태는 지금 그대로"라고 하는데, `TraceTab`은 게이지 3개(`Gauges`)와 `Badges` 줄(`u9.badge.broken`, `inProgress` 등), 트리 노드의 `broken` 상태·롤업을 한 화면에 모두 그린다. `not-yet`일 때 게이지를 문구로 바꾸는지, 배지 줄의 "끊김 n"과 트리의 끊김 표시까지 숨기는지가 명세에 없다. 숨기지 않으면 "끊김 수는 보이지 않는다"가 지켜지지 않고, 숨기면 BR124.5의 "값 불변"과 충돌한다. 함수 `summaryText`(TraceSummaryLine)도 끊김 항을 뺀 변형이 필요하다.
- 필요한 조치: 표면(목록 열, 펼침 게이지, 펼침 트리, TraceTab 게이지·배지·트리, TraceSummaryLine)별로 `not-yet`일 때 보이는 것/숨는 것을 한 표로 정한다.

### Minor

**m1. 판정표는 완전하지만 우선순위와 "완료" 범위를 명시하면 좋다** (`rules.md` BR123.1, `entities.md` TraceStateInput)
- 입력 세 불리언으로 `none`(`!hasTrace`) → `not-yet`(`!completed ∧ !cg`) → `traced` 순서로 평가하면 모든 입력이 정확히 하나에 들어간다. `completed ∧ !hasTrace`는 `none`, `completed ∧ hasTrace ∧ !cg`(코드 생성 파일은 없고 다른 추적 파일만 있는 완료 인텐트)는 `traced`로, FR7.3 기준 케이스(완료 인텐트의 "끊김 n")와 일치한다. 다만 BR123.1은 `not-yet` 조건에 `hasTrace`를 쓰지 않고 순서에만 기대므로, 규칙에 "위에서부터 먼저 맞는 줄"로 표를 적는 편이 안전하다.
- `completed`는 상태 그룹 `complete`만이다(`toStatusGroup`). `archived`·`other`(예: 중단된 인텐트)도 "완료 아님"이라 코드 생성이 없으면 "코드 생성이 시작되면 사슬이 채워집니다"가 보인다. FR7.3 문구 그대로라 위반은 아니지만, 보관된 인텐트에 이 문구가 맞는지 요청자에게 확인하거나 가정으로 남기면 좋다.
- `hasTrace`는 매트릭스 행만 있어도 true다(`chain.hasTrace`). 이 경우도 `not-yet`이 될 수 있음을 한 줄 적으면 시험 케이스가 분명해진다.

**m2. Cloudscape `Table`에는 줄 아래 임의 영역을 여는 기본 기능이 없다** (`functional-spec.md` 2절 화면 흐름)
- `expandableRows`는 하위 항목을 표 행으로 그리는 기능이어서 게이지+트리 같은 전폭 영역을 줄 안에 넣기 어렵다. 명세의 "그 줄 아래 펼침 영역"은 (a) 표 아래 별도 패널, (b) 하위 항목 행 한 줄에 전폭 셀을 억지로 넣기 중 하나로 구현해야 하고, 둘 다 mockups 8절과 모양이 다르다. 구현 방식을 정하고 접근성 시험 기준(team.md: axe 위반 0건, 밝은·어두운 테마)을 어떻게 만족할지 적어 두는 것이 좋다.
- 데이터 쪽은 문제가 없다: `TraceTree`는 `roots`와 `loadChildren(path, offset)`만 받고, `fetchTrace(intentKey)`/`fetchTraceNodes(intentKey, ...)`가 이미 `intentKey`로 동작하므로 목록 쪽 재사용은 가능하다. 다만 펼침 영역은 C15를 한 번 더 요청한다(목록 행 값이 아니라 `TraceView`가 게이지·`roots`·`traceState`의 출처). 목록 행의 `traceState`와 C15의 `traceState`가 다른 스냅샷에서 어긋날 때의 표시(예: 펼침이 우선)를 한 줄 적으면 좋다. `useLoad('trace:'+key)`를 같은 키로 쓰면 TraceTab과 적재를 공유할 수 있다.

**m3. BR124.5(TraceSummaryLine)는 U18의 MetricCard 전환과 구조적으로는 충돌하지 않는다** (`rules.md` BR124.5)
- 지금 `TraceSummaryLine.tsx`는 `MetricCard`의 `value`에 본문(`summaryText`)을, 자식에 링크를 넣는 형태이고 주석도 "state wording (U20's)"를 남겨 두었다. U20은 `body`만 `not-yet`일 때 문구로 바꾸면 되고 `data-testid` 변경이 필요 없다. 다만 `not-yet`에서 [추적 탭에서 보기] 링크를 남길지는 적어야 한다(현재 `hasTrace`가 true이면 링크가 나온다). `tests/u9-traceability/web/summary-line.test.tsx`와 `tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx` 141행(traced 문구)은 값이 바뀌지 않아 그대로 통과해야 한다는 점을 이동표에 한 줄 적으면 좋다.

**m4. 시험 이동표(4절)에 빠진 행이 있다** (`functional-spec.md` 4절)
- 빠진 시험: `tests/u9-traceability/web/trace-tab.test.tsx`, `summary-line.test.tsx`(BR124.5 영향), `trace-list.test.tsx`의 AC1.4.2 줄 클릭 단언(M3), `routes.test.ts`의 키 일치 단언(M2).
- "샘플 모드 값 — 값 불변, traceState만 새로 보임" 행은 정확하지 않다. 샘플의 `261020-refund-automation`(in-flight, 코드 생성 추적 파일 없음, 다른 추적 파일 있음)은 새 판정으로 `not-yet`이 되어 화면에서 끊김이 사라진다. 이 인텐트의 값을 단언하는 시험이 있으면 값이 아니라 표시가 바뀐다. 단언 수는 줄이지 않고 이유를 코드 요약에 남긴다는 규칙을 이 행에 적용해야 한다.

**m5. Assumptions의 샘플 확인은 지금 닫을 수 있다** (`functional-spec.md` Assumptions)
- `demo/workspaces/orders/aidlc/spaces/payments/intents/261020-refund-automation`은 `intents.json`상 `in-flight`이고 추적 파일은 `functional-design`·`nfr-requirements`·`requirements-analysis`·`user-stories`뿐 `code-generation`이 없다. 즉 `not-yet` 케이스가 샘플에 이미 있다. `261015-checkout-redesign` 등 추적 파일이 없는 샘플은 `none`이고, 코드 생성 파일이 있는 `260810-usage-metrics-pipeline`·`260902-order-history-export`는 `traced` 경로다(후자 두 곳의 완료 여부는 확인하지 않았다). 따라서 "코드 생성에서 확인" 대신 이 사실을 가정으로 적고, 가짜 fixture는 `completed ∧ !cg`·`completed ∧ !hasTrace` 같은 샘플에 없는 조합에만 쓰면 된다.

**m6. traceability.json의 `BR124.5` 역방향 행** (`traceability.json` reverse)
- `BR124.5`는 AC7.x 어디에도 걸리지 않고 N/A로 처리됐다. 이 규칙은 FR7.3("끊김 수는 보이지 않는다")을 다른 두 표면으로 넓히는 요청자 결정 사항이므로, N/A가 아니라 근거와 확인 방법(어느 화면 시험이 검증하는지)을 적는 편이 추적에 좋다. 나머지 AC7.1.1·7.1.2·7.2.1·7.3.1~7.3.4 행은 규칙과 정확히 대응한다. AC7.3.3이 BR123.1에만 매핑된 것은 적절하다(판정이 그대로라는 뜻). 다만 AC7.3.4와 AC7.3.2에 대응하는 화면 시험(BR124.4)이 이동표에 없는 점은 m4에서 다뤘다.

### C38 적합성 요약

- 열거 값 `traced / not-yet / none`, 선택 필드로 추가, 끊김 수·게이지 값은 응답에 그대로 실림, `chain/**` 불변 — 모두 C38·FR7.3·NFR7과 일치한다.
- 어긋나는 곳은 M2(시험의 키 전체 일치)와 M1(판정 입력을 상세·목록에 같은 값으로 싣는 배관)뿐이다.

### 결론

설계 방향과 판정표는 맞다. 다만 서버 입력 배관(M1), 응답 모양 시험 충돌(M2), 줄 클릭 동작 충돌(M3), `not-yet` 표시 범위(M4)를 명세에 정해 두지 않으면 코드 생성에서 추측이 필요하다. 이 단계는 advisory라 위 항목을 승인 게이트에서 판단해 반영 여부를 정하면 된다.

**Verdict:** NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
