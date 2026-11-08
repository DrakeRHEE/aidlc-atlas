**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

U17 NFR 설계(간트 플러그인 단계·페이즈 묶음)를 코드 현실과 대조해 검토했다. 열린 항목 5개는 모두 해소됐고 PATH_TARGETS 29 → 31, 진입 한도 709,610B(678,890 + 30,720), 서버 배관 경로는 코드와 맞는다. 다만 막대 없는 계획된 행과 플러그인 색 토큰, 두 곳은 설계가 "기존 체계가 자동으로 받쳐 준다"고 적은 것보다 손댈 곳이 많다. 구현자가 추측해야 하는 지점이라 Major로 올린다.

### Major

**M-1. 행이 플러그인 귀속과 묶음 기준 페이즈를 어떻게 들고 가는지, 막대 없는 계획된 행을 어떻게 되살리는지가 설계에 없다.**
- 파일: `nfr-design/logical-components.md`("간트 모델" 행, "`GanttRow` 필드 불변"), `nfr-design/performance-design.md` 2절.
- 근거: `src/web/u4-decisions-time/timeline/gantt-rows.ts`의 `GanttRow`에는 귀속·플러그인 이름·`enabledNow`를 담을 자리가 없다. `phase`는 "기록에 적힌 페이즈"이고 `meaning`은 `phaseMeaning(phase)`로 만든다. 그런데 설계는 `GanttRow` 필드를 바꾸지 않는다고 하면서 행마다 ⬢·배지·`(지금 꺼짐)`를 그리고, 귀속이 있는 행은 노드의 `phase`로 묶어야 한다(BR129.4). 막대 없는 행에는 이어 받을 `StageRun`도 없다. 그러면 화면은 슬러그로 `meta.pluginStages`를 다시 찾아야 하는지, `GanttRow`에 선택 필드를 더하는지 정해지지 않는다. 같은 파일 `buildGanttRows(runs, checklist, now)`는 입력이 셋뿐이고, 계획된 행을 되살리려면 `groupRuns`가 만든 `entry`가 없을 때 건너뛰는 `if (!entry) continue`(141행 부근)를 고쳐야 한다. 이 지점은 FD의 BR130.6에만 있고 NFR 설계에는 세 번째 입력(`pluginStages`)의 모양도, `continue` 분기 처리도, `buildTimelineRows`가 주는 `units`·`status`와 어떻게 맞물리는지도 없다. 이렇게 두면 `GanttRow` 불변 주장과 구현이 어긋난다.
- 요구 조치: (a) 귀속과 묶음용 페이즈를 `GanttRow`의 선택 필드로 더할지, 별도 슬러그 조회로 둘지 하나로 정하고 "필드 불변" 문구를 그에 맞게 고친다. (b) `buildGanttRows`의 세 번째 입력 시그니처, `!entry` 분기에서 "귀속 있는 체크리스트 전용 단계만 `bars: []` 행으로 낸다"는 처리, 그 행의 `id`·`kind`·`status` 출처를 적는다. (c) 이 변경은 U11 소유인 `gantt-rows.ts`를 건드리므로, 기존 호출 두 인자 버전이 계속 통하게 기본값을 두는지 적는다(기존 `gantt-rows.test.ts`·`gantt-perf.test.ts` 호출 불변).

**M-2. 플러그인 색 토큰 "표에 한 줄 추가하면 기존 시험이 자동 적용"이라는 설명이 실제 시험 체계와 맞지 않는다.**
- 파일: `nfr-design/observability-design.md`(색 대비 행), `nfr-design/logical-components.md`("시각 부품" 행), 열린 항목 5.
- 근거: `tests/u10-visual-kit/server/semantic-colors.test.ts`는 의미 개수를 `toBe(27)`로 고정하고, `semantic-colors.css`가 `ALL_THEME_VALUES`와 같은 순서·같은 값을 갖는지 비교한다(`:root`와 `body.awsui-dark-mode` 두 블록). 또 "각 그래픽 토큰은 한 범위에서만 쓰고 중성 토큰만 예외"를 단언하므로 새 의미는 기존 페이즈·모델 색과 다른 Cloudscape 토큰이어야 하고 `ColorRange` 유니온(`'phase' | 'status' | …`)에 새 범위가 필요하다. 라벨 키(`u10.visual.meaning.*`)는 ko·en 값이 `SHELL_MESSAGES`에 있어야 한다. 설계는 이 중 `colors.ts` 한 줄과 "기존 색과 다름 단언 1건"만 적었고, `semantic-colors.css`·개수 27 → 28·`ColorRange`·글리프(⬢)·텍스트 토큰 값은 말하지 않는다. "다름 단언"은 이미 있는 "한 범위 한 토큰" 단언과 겹치기도 한다.
- 요구 조치: 새 의미를 더할 때 함께 고칠 목록을 설계에 못 박는다: `colors.ts`(의미·범위·그래픽·텍스트 토큰·글리프·라벨 키), `semantic-colors.css`(라이트·다크 두 블록), `visual/messages.ts` ko·en 이름, `semantic-colors.test.ts`의 개수 단언(27 → 28), 필요하면 `ColorRange` 확장. 어느 Cloudscape 토큰을 쓰는지(기존 Categorical 7~10·16~20 모델 색, 페이즈 색과 겹치지 않는 값)도 코드 요약 전에 확정한다. 개수 단언 수정은 "값만 바꿈"으로 코드 요약에 적는다.

### Minor

1. **묶음 머리와 두 열 배치.** `GanttTimeline.tsx`는 왼쪽 `u4-gantt-heads` 열과 오른쪽 `u4-gantt-track` 목록에 같은 `rows`를 따로 그려 높이를 맞춘다. 묶음 머리는 행이 아니라 `groups`라서, 두 열 모두에 같은 높이의 머리 줄(또는 오른쪽 빈 줄)을 넣어야 정렬이 깨지지 않는다. 설계는 "접힌 행은 보이는 행 필터에서 빠진다"만 적었다. 또 `placed.rowIndex`는 필터된 `rows` 기준이라 머리 줄이 끼어도 `barMover`가 같은 인덱스를 쓰는지(머리 줄을 `rows`에 넣지 않는 방식) 한 줄 적는 편이 안전하다. 묶음 접힘 상태와 기존 `expanded`(단계 머리)가 독립이라는 FD 문장은 NFR 설계에도 옮겨 두면 좋다.
2. **귀속 결과의 보관 자리.** 설계는 `buildTimeline`이 귀속을 한 번 계산해 `IndexSlot.timelines`에 담는다고 하지만 `Timeline`에 어떤 필드가 더해지는지 적지 않았다. `TimelineMeta`에 넣으면 `/intents/:key/events` 응답의 `meta`(`...timeline.meta` 전개, routes.ts)까지 `pluginStages`가 새어 나간다. `/stages` 라우트(195행 부근)는 `meta`를 따로 조립하므로 `Timeline`의 별도 필드(예: `pluginStages`)로 두고 그 자리에서 붙이도록 적는다. NFR7.171(다른 C5 경로 불변)과 직결된다.
3. **FD와 NFR 설계 문구 불일치.** FD의 BR129.2는 `meta.pluginStages`가 "그 인텐트 하니스의 모든 노드"라고 적는데 NFR1.177과 설계는 "체크리스트·실행 슬러그와 일치하는 노드만"이다. 설계가 더 좁고 맞지만 FD 쪽 문장이 그대로이므로, 코드 요약이나 FD 정정 메모에 어느 쪽이 기준인지 남긴다.
4. **추적표 누락.** `traceability.json`의 `upstream_ids` 17개에 상류 NFR3.171~173·NFR6.175·NFR7.171~173·NFR8.171·NFR9.171~172·NFR10.172·NFR11.172가 없다. 대부분은 본문에서 다뤄졌다(NFR3.171·3.173·6.175·8.171은 observability-design, NFR7.172·9.171은 logical-components 시험 구성, NFR11.172는 logical-components). 다뤄지지 않은 것은 NFR10.172(새 실행 의존 없음, `package.json` diff 비어 있음)와 NFR3.172(묶음 머리 ARIA·키보드 — 부품 지도 한 줄만 있음)다. 두 항목을 본문에 한 줄씩 더하고 추적표에 올린다.
5. **U17 시험만으로 95% 덮기.** 두 새 파일은 순수 함수라 규모상 가능하다. 다만 `plugin-attribution.ts`의 경계 시험(중복 슬러그·빈 문자열·`enabled` 생략·`pluginStageNodes` 없음)과 `gantt-groups.ts`의 분기(공백·대소문자·`null`·낯선 값·빈 묶음 생략)를 U17 소유 시험에서 직접 호출해야 하므로, `buildGanttRows`를 거친 U11 시험에 기대지 말고 두 파일을 직접 가져오는 시험을 둔다고 적는다.

### 확인된 사항

- 열린 항목 5개: logical-components.md 끝의 목록과 본문 설계(두 파일 이름·경계, 첫 노드 승, 체크리스트·실행 슬러그 한정, 스냅샷 → `intentsOf()` → `TimelineIntent.pluginNodes`, 색 토큰)가 일치한다. 색 토큰 항목은 위 M-2의 보완이 필요하다.
- 서버 배관: `intentsOf()`는 `ws`(`WorkspaceRecord`)를 쥐고 있고 `harnesses?: HarnessRecord[]`에 `harnessDir`·`pluginStageNodes?`가 있다. `CLAUDE_HARNESS_DIR = '.claude'`가 export되어 있어 `harnessDir === '.claude'` 선택이 성립한다. `TimelineIntent`에 선택 필드를 더하는 설계는 성립한다. `IndexSlot.timeline()`은 캐시 미스일 때만 `builds`를 올리므로 NFR1.172 시험도 가능하다.
- `buildTimeline`은 `record.stageChecklist`와 `buildRuns`를 한 곳에서 다루므로 귀속 호출을 끼울 자리가 있다.
- 코드 수치: `PATH_TARGETS`는 현재 29곳이고 `vitest-config.test.ts`가 `toHaveLength(29)`와 이력 주석을 갖고 있어 29 → 31 동기화가 필요한 것이 맞다. `check-bundle.mjs`의 `ENTRY_GZIP_LIMIT`는 678,890 + 30,720 = 709,610이고 설계의 701,877B·여유 7,733B와 산술이 맞는다.
- `gantt-perf.test.ts`는 `buildGanttRows(runs, checklist, now)`를 직접 부르고 체크리스트를 `row(...)`로 만들므로, 귀속 있는 체크리스트 200줄과 세 번째 입력을 더한 케이스는 현실적이며 같은 한도로 잴 수 있다. 다만 M-1의 시그니처가 먼저 정해져야 한다.
- 보안·신뢰성·확장 문서는 상류 NFR2.171~173·NFR5.171·NFR6.171~174·NFR1.173·1.175~177과 일치하고, 새 파일 읽기·요청·의존이 없다는 주장이 코드 구조와 맞다.
- 이 검토에서는 검증 도구나 시험을 실행하지 않았다(NFR 설계는 코드가 없는 단계이고 정적 대조만 했다).

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-design/logical-components.md > 간트 모델 행 및 performance-design.md > 2절 | `GanttRow` 필드를 바꾸지 않는다면서 행마다 귀속 배지·묶음 기준 페이즈를 그려야 하고, 막대 없는 계획된 행을 되살릴 `buildGanttRows` 세 번째 입력과 `if (!entry) continue` 분기 처리가 NFR 설계에 없다 | 귀속·묶음 페이즈를 행에 싣는 방식(선택 필드 또는 별도 조회)을 정하고, 세 번째 입력 시그니처와 `!entry` 분기 처리, 기존 두 인자 호출 호환을 적는다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-design/observability-design.md > 색 대비 행 및 logical-components.md > 시각 부품 행 | 색 표에 한 줄만 더하면 기존 시험이 자동 적용된다고 했지만, 실제로는 의미 개수 단언(27), `semantic-colors.css` 두 블록, 한 범위 한 토큰 단언, `ColorRange`, 라벨 키 ko·en이 함께 바뀌어야 한다 | 새 의미를 더할 때 고칠 파일·단언 목록과 쓸 Cloudscape 토큰을 설계에 확정하고 개수 단언 수정을 "값만 이동"으로 코드 요약에 적는다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-design/logical-components.md > 간트 화면 행 | 묶음 머리가 왼쪽 머리 열과 오른쪽 목록 두 곳에서 높이를 맞추는 방식, `placed.rowIndex`와 머리 줄의 관계가 적혀 있지 않다 | 머리 줄을 `rows`에 넣지 않고 두 열에 같은 높이로 그린다는 식으로 한 줄 확정한다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-design/performance-design.md > 1절 | 귀속 결과를 `Timeline`의 어느 필드에 담는지 없고, `TimelineMeta`에 넣으면 `/events` 응답 `meta`로 새 나간다 | `Timeline`에 별도 필드를 두고 `/stages` 라우트에서만 `meta.pluginStages`로 붙이도록 적는다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/rules.md > BR129.2 | FD는 `meta.pluginStages`가 모든 노드라고 적고 NFR 설계는 일치하는 노드만이라 두 문서가 어긋난다 | 코드 요약이나 FD 정정 메모에 NFR1.177의 좁은 범위가 기준임을 남긴다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-design/traceability.json | 상류 NFR3.172·NFR10.172 등이 추적표에 없고 NFR10.172는 본문에도 없다 | NFR10.172(의존 추가 없음)와 NFR3.172(ARIA·키보드)를 본문에 한 줄씩 더하고 추적표에 올린다 | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/nfr-design/logical-components.md > 시험 구성 | 두 새 파일의 95%를 U17 시험만으로 채우려면 두 파일을 직접 호출하는 시험이 필요한데 명시가 없다 | U17 시험이 두 파일을 직접 가져와 분기를 덮는다고 적는다 | New |
