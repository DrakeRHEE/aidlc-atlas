**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-08

### Major

1. **계획된 플러그인 행(AC6.2.2)이 지금 간트에 없는 행이다 — 구현 방법이 정해지지 않았다.**
   - 위치: `rules.md` BR130.4 마지막 문장("A checklist-only plugin row keeps today's '계획됨' row shape and adds the badge"), BR129.2 (2), `functional-spec.md` 2절.
   - 근거: `src/web/u4-decisions-time/timeline/gantt-rows.ts` `buildGanttRows`는 실행(막대)이 없는 단계를 `if (!entry) continue`로 버린다(파일 머리 주석도 "stages without a drawable run have no bar and are left out"). `src/`에서 "계획됨" 문자열도 찾을 수 없다. `planned` 상태는 `rows.ts`와 표로 보기(`StageTimeline.tsx`)에만 있다. 그런데 시안 7절은 간트 안에 `⬢ prd-doc-review … 계획됨 ┄┄` 행을 그리고, FR8.2는 표로 보기를 바꾸지 않는다고 한다. 즉 계획된 플러그인 행은 (a) 간트에 막대 없는 새 행 종류를 더하거나, (b) 표로 보기에 배지를 달아야 하는데, 설계는 둘 중 무엇인지 말하지 않고 "지금의 모양"이라고만 적었다. (a)라면 `GanttRow`(bars 필수), `stageCount`(BR130.2), `axisOf`, 키보드 이동(막대 기준), `buildGanttRows`의 입력(체크리스트에는 귀속이 없어 `meta.pluginStages`가 필요)이 모두 바뀐다. (b)라면 시안 및 "표로 보기 불변"과 충돌한다.
   - 요구 조치: 계획된 플러그인 행이 간트 안에 그려지는지 표에만 그려지는지 정하고, 간트라면 막대 없는 행의 모델(행 종류·`bars` 빈 값·단계 수 포함 여부·`axisOf`·키보드 순서·`buildGanttRows` 입력 시그니처)을, 표라면 FR8.2 예외를 BR130.3·시안과 맞춰 적는다. 샘플 `prd-doc-review`(체크리스트에만 있음)가 이 경우의 e2e 대상이므로 기대 위치를 함께 적는다.

### Minor

1. **BR130.2 경과 합 정의가 모호해 이중 합산이 가능하다.** `headBar`(gantt-rows.ts 83~103행)는 단계의 자기 막대와 단위 막대를 합쳐 `elapsedHours`를 한 막대에 담는다. 묶음 합을 "group's bars의 합"이라고만 쓰면 head 행과 그 unit 행을 둘 다 더할 수 있다. `stageCount`처럼 "stage·head 행의 막대만 합산, unit 행 제외"라고 명시해야 한다. 묶음 행이 막대를 갖는지(없다면 `axisOf`가 건너뛸 필요 없음, 있다면 `kind === 'head'` 외에 `'phase'`도 건너뛰어야 함)도 한 줄로 못 박아라.
2. **접힌 묶음과 키보드·축.** `GanttTimeline.tsx`는 `model.rows.filter(parentId …)`로 보이는 행을 거른다(184행). 묶음 접기는 이 필터와 막대 키보드 이동(`placed`, 접힌 행 건너뜀), 시간축(접어도 축은 그대로인지)을 함께 바꾼다. BR130.3에 "축은 전체 행 기준으로 접어도 변하지 않는다"와 "접힌 행의 막대는 키보드 순서에서 빠진다"를 적는 편이 안전하다.
3. **그룹 키 대소문자.** `phaseMeaning`은 소문자로 비교하지만 BR130.1은 노드 `phase`의 대소문자 처리를 말하지 않는다. `Operation` 같은 값이 "기타"로 갈지 오퍼레이션으로 갈지 정해 두자(Q2 A는 "다섯 밖"만 말함). 또한 묶음 `phase` 행에 `GanttRow`의 `stage`·`unit`·`status`·`parentId` 같은 필수 필드를 무엇으로 채울지 엔터티에 없다.
4. **바뀌는 시험 표의 e2e 서술이 부정확하다.** `tests/e2e/u4-decisions-time/decisions.spec.ts`(201행)와 `tests/e2e/u7-demo/demo.spec.ts`(62행)는 `u4-timeline` 선택자만 쓰고 간트 행·칩을 읽지 않는다(grep으로 확인). 실제로 간트 행을 읽는 e2e는 `detail-tabs.spec.ts`(gantt 언급 12곳)다. 두 파일을 "값 이동" 대상에서 "불변 확인"으로 고치고, 파일별 전후 단언 수 기록은 `detail-tabs.spec.ts`에 집중하라.
5. **`TimelineIntent` 확장 위치.** `intentsOf()`는 `ws`를 이미 쥐고 있어 `harnesses`를 `TimelineIntent`에 실을 수 있고(`WorkspaceRecord.harnesses?`, types.ts:143), 귀속이 `buildTimeline` 안에서 계산되어 `IndexSlot.timelines` 캐시에 함께 담긴다는 주장은 맞다. 다만 `TimelineIntent`(timeline/types.ts)와 `TimelineMeta`에 필드를 더한다는 문장이 엔터티에 빠져 있다. 코드 계획에서 놓치지 않도록 한 줄 더하라.

### 확인된 사항

- **BR129.1 범위**: `.claude` 하니스만 보는 결정은 FR6/C35/unit-of-work("인텐트 기록의 워크스페이스에 있는 `.claude` 그래프 노드")와 일치한다. `CLAUDE_HARNESS_DIR='.claude'`(harness-plugins.ts:32)이고 노드는 `.claude` 그래프에서만 읽는다. 여러 복제본은 인텐트 키(`projectKey/space/dir`)가 이미 자기 워크스페이스에 붙어 있어 숫자가 흔들리지 않는다.
- **BR129.3**: `readPluginStageNodes`는 파일을 못 열거나(`openableFile`) 깨졌을 때 `[]`을 돌려주고, 이슈는 `readJsonRecord`/`ctx.issues`가 한 번 센다. U17이 다시 세지 않는다는 주장이 맞다.
- **BR129.2 네 경우**: FR6.3 표와 1:1이다(실행 있음/체크리스트만/꺼짐/그래프에 없음). 다만 둘째 경우의 표시 방식은 위 Major.
- **BR130.2의 "합" 정의**: `headBar`의 `elapsed += b.elapsedHours`(합, 벽시계 구간 아님)와 같은 정의다.
- **BR130.1 구조**: head/unit 2단 위에 묶음 한 단을 더하는 것은 `buildGanttRows`의 순서(체크리스트 순서)와 충돌하지 않는다. 다만 한 묶음의 행이 체크리스트 순서와 어긋날 수 있음(노드 phase 재분류)은 "묶음 안은 지금 순서"로 이미 정해졌다. `axisOf`는 `kind === 'head'`만 건너뛰므로 막대 없는 묶음 행이면 수정 불필요(Minor 1).
- **메시지 재사용**: `messages.ts:35` `neutral: ['기타','Other']`가 있어 새 키 없이 가능하다.
- **시험 단언 수**: `gantt.test.tsx` 34, `gantt-rows.test.ts` 22, `gantt-perf.test.ts` 4가 실제와 맞다(`expect(` 계수). `vitest.config.ts:50`의 `gantt-rows.ts` 소유자가 `['u11-intent-detail']`이고 소유자 추가 조건도 team.md의 소유 규칙과 맞다.
- **샘플 주장**: studio `261103-prd-pilot`은 OPERATION에 `prd-doc-generate [x]`(감사 기록에 실행 있음)와 `prd-doc-review [ ]`를 갖고, orders·studio 그래프에서 `enabled` 미지정(= 켜짐)이다. insights 노드는 `enabled: false`이고 insights 기록 어디에도 `prd-doc` 실행이 없다(grep 0건). 따라서 AC6.2.3·6.2.4·6.2.5를 fixture로 돌려야 한다는 주장이 맞다.
- **추적표**: 14개 ID가 상류 AC와 풀린다. AC13.1.1·13.1.2·13.1.4의 N/A 위임(U15·U16)은 타당하고 AC13.1.3은 샘플 데이터로 닿는다. 단 AC6.2.2의 OK 판정은 위 Major가 풀려야 성립한다.
- **빠진 요구 점검**: `[모두 접기]`, 처음 모두 펼침, 아이콘+글자(색만 쓰지 않음), 플러그인 색 토큰 3:1, 표로 보기 불변, `DECISIONS_REQUIRED_FIELDS` 불변, 접힘 상태 비영속이 모두 규칙에 있다. 실제 사내 데이터 금지 위반도 없다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/rules.md > BR130.4 last sentence, BR129.2 case 2 | 계획된(체크리스트에만 있는) 플러그인 행이 지금 간트에는 없다. buildGanttRows가 막대 없는 단계를 버리고 "계획됨" 문구도 코드에 없는데, 설계는 "지금의 계획됨 행 모양에 배지"라고만 적어 표시 위치와 모델이 정해져 있지 않다. | 계획된 플러그인 행을 간트에 그릴지 표에만 달지 정하고, 간트라면 막대 없는 행의 모델(행 종류·단계 수·축·키보드·입력 시그니처)을, 표라면 시안·FR8.2와의 정합을 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/rules.md > BR130.2 | 묶음 경과 합이 head 행과 unit 행의 막대를 이중으로 더할 수 있게 적혀 있고, 묶음 행의 막대 보유 여부와 axisOf 처리가 불명확하다. | stage·head 행만 합산한다고 명시하고 묶음 행이 막대를 갖는지, axisOf에서 건너뛸지 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/rules.md > BR130.3 | 묶음을 접을 때 시간축 불변과 접힌 행 막대의 키보드 순서 제외가 정해져 있지 않다. | 두 동작을 규칙에 한 줄씩 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/entities.md > GanttPhaseGroup, BR130.1 | 노드 phase의 대소문자 처리와 묶음 행의 필수 필드(stage·unit·status·parentId) 채움이 없다. | 대소문자 규칙과 필드 값을 엔터티에 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/functional-spec.md > 4절 표(e2e 행) | decisions.spec.ts와 demo.spec.ts는 u4-timeline 선택자만 쓰고 간트 행을 읽지 않는데 "간트 행·칩 읽기"로 적혀 있다. 실제 대상은 detail-tabs.spec.ts다. | 두 파일은 불변 확인으로 고치고 전후 단언 수 기록은 detail-tabs.spec.ts에 둔다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/entities.md > StageRun/StagesMetaExtra | TimelineIntent(workspace의 .claude 노드 전달)와 TimelineMeta 확장이 엔터티에 빠져 있다. | 두 타입에 필드를 더한다는 문장을 추가한다. | New |

### 요약

귀속 범위, 읽기 실패 처리, 추적표, 시험 단언 수 등 대부분은 코드와 상류 문서에 맞다. 다만 계획된 플러그인 행(AC6.2.2)은 지금 간트에 없는 행이라 표시 방식을 정해야 한다. 이 하나가 Major이고 나머지는 Minor이므로 구현에는 막힘이 없다.

**Verdict:** READY
