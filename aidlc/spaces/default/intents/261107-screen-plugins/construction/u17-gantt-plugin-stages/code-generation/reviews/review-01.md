**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### Major

없음. 기능 설계의 BR129·BR130과 어긋나는 구현, 깨진 경계, 약해진 시험은 찾지 못했다.

### Minor

1. 엔터티 문서와의 작은 차이: `TimelineIntent.pluginNodes`가 선택 필드(`pluginNodes?`)로 구현됐다(`src/server/u4-decisions-time/timeline/types.ts`). `intentsOf()`가 항상 값을 채우므로 동작 차이는 없고 코드 요약 Assumptions에 적혀 있다. 엔터티 문서(entities.md)도 같은 표현으로 맞추면 읽는 사람이 헷갈리지 않는다.
2. 대비 5.00 / 6.23은 이번 검토에서 직접 다시 계산하지 않았다. 설치된 테마와의 값 일치(BR80.3)와 3:1 이상 대비는 `semantic-colors.test.ts`가 검사하고 통과한다(실행 확인). 숫자 자체는 코드 요약의 주장으로 두었다.
3. 단언 수는 `expect(` 줄 수로 센 근사치다. 다섯 파일 모두 전후 수가 코드 요약 2절 표와 같았다(gantt.test.tsx 34→34, gantt-rows.test.ts 22→22, gantt-perf.test.ts 4→8, semantic-colors.test.ts 34→36, vitest-config.test.ts 49→49).

### 확인된 사항

- BR129.2 네 경우가 코드와 1:1이다. `plugin-attribution.ts`는 슬러그 일치 실행에 귀속을 붙이고, 체크리스트 전용 슬러그는 `pluginStages`에만 실리며, 그래프에 없는 슬러그는 귀속이 없다. `gantt-rows.ts`의 `!entry` 분기는 귀속이 있는 경우에만 막대 없는 `stage` 행을 되살린다. 꺼진 플러그인은 `enabledNow:false`일 뿐 막대는 그대로다.
- `enabledNow = node.enabled !== false`는 U15의 `harness-plugins.ts:155`(`enabled: node.enabled !== false`)와 같다. C30 규칙과 맞다. 빈 슬러그 노드 제외는 어느 단계도 가리킬 수 없으므로 타당하고, 같은 슬러그는 첫 노드가 이긴다.
- `meta.pluginStages`는 실행·체크리스트 슬러그와 일치한 노드만, 그래프 파일 순서로 싣는다(NFR1.177). 계획된 행은 이 범위 안에서 찾아진다(`buildGanttRows`가 `pluginStages`의 슬러그 맵으로 조회).
- `/events`·`/outputs`는 불변이다. `pluginStages`는 `timeline.meta`가 아닌 `Timeline`의 자기 필드이고 `routes.ts`의 `/stages`만 붙인다. `DECISIONS_REQUIRED_FIELDS`는 diff에 없고 두 필드는 모두 선택이다.
- `buildGanttRows` 네 번째 인자는 기본값 `[]`이다. 기존 세 인자 호출(`gantt-rows.test.ts`, `gantt-perf.test.ts` 기존 케이스)은 손대지 않았다. `StageTimeline.tsx`는 `buildGanttRows`를 호출하지 않으며 diff에도 없다. 실제 호출은 `GanttTimeline.tsx:469` 한 곳이다.
- 색 토큰: `colorChartsPaletteCategorical10`이 `MODEL_AGENT_COLORS`에 이미 쓰이고 있다는 정정이 사실이다(`colors.ts` 90행과 201행). 대체 토큰 `colorChartsPaletteCategorical25`(`#bc4d01`/`#f27c36`)는 설치된 테마 표와의 일치 검사를 통과한다(`semantic-colors.test.ts`).
- 시험이 약해지지 않았다. `detail-tabs.spec.ts`는 diff가 없고 페이즈 칩을 읽는 줄이 없다. `gantt-perf.test.ts`는 추가만 있고(32줄 추가, 삭제 0) 기존 단언 4건이 그대로다. 실행: `semantic-colors`, `tests/u17-gantt-plugin-stages`, `tests/u11-intent-detail`을 합쳐 22개 파일 153개 시험이 통과했다.
- 접힘: 보이는 행 필터에 접힘 조건을 더해 접힌 행의 막대가 `placed`에서 빠진다. `barMover`와 축 계산(`axisOf`)은 diff에 없다. `aria-controls`는 접혀도 문서에 남는 막대 구역 id를 가리킨다. 묶음 머리는 `<button>`이다.
- 보안·경계: 새 두 순수 파일과 배지에 `child_process`, 파일 읽기, U6 가져오기가 없다. `demo/`, `package.json`, `.github`는 변경 목록에 없다. `.claude` 하니스 노드만 쓰고 다른 하니스는 보지 않는다.
- 커버리지·한도: `vitest.config.ts`의 `PATH_TARGETS` 두 줄 추가는 U17 단독 소유이고, 시험 포함 경로(`include`)도 추가했다. 진입 묶음 702,963B(+1,086B)와 `gantt-perf` 측정값(약 1.9ms, 한도 20ms)은 코드 요약의 보고를 근거로 삼았고 이번에 `npm run verify` 전체는 돌리지 않았다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u17-gantt-plugin-stages/functional-design/entities.md > TimelineIntent.pluginNodes | 구현은 `pluginNodes`를 선택 필드로 두었는데 엔터티 문서는 필수처럼 읽힌다. 동작 차이는 없다. | 엔터티 문서에 "선택 필드, `intentsOf()`가 항상 채움"을 한 줄 더하거나 코드 요약의 가정으로 남겨 둔다. 필수 조치는 아니다. | New |
