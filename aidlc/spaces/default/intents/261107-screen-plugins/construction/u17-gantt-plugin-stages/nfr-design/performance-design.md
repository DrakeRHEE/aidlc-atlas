# 성능 설계 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: `nfr-requirements/performance-requirements.md`(NFR1.171~NFR1.174·NFR1.177·NFR10.171), `scalability-requirements.md`(NFR1.175~176), `functional-design/`(BR129~BR130), 지금 코드 `src/server/u4-decisions-time/{index.ts,timeline/build.ts}`·`src/web/u4-decisions-time/timeline/gantt-rows.ts`.

## 1. 귀속 계산 (NFR1.172~1.173, NFR1.177)

- **입력 경로**: `intentsOf(snapshot)`이 이미 쥔 `ws`에서 `.claude` 하니스 기록(`harnessDir === '.claude'`)의 `pluginStageNodes`를 꺼내 `TimelineIntent.pluginNodes`로 싣는다. 없으면 빈 배열(귀속 없음, BR129.1). 새 파일 읽기·새 요청 없음.
- **계산 지점**: `buildTimeline` 안의 새 순수 파일 `src/server/u4-decisions-time/timeline/plugin-attribution.ts`가 한 번 돈다. 그래서 결과가 기존 `IndexSlot.timelines` 맵에 함께 담기고, 같은 intentKey 두 번째 요청은 `IndexSlot.builds`가 늘지 않는다(NFR1.172).
- **보관 자리**(검토 R-4): 결과는 `Timeline`의 **자기 필드 `pluginStages`**로 둔다 — `TimelineMeta`에 넣으면 `routes.ts`가 `...timeline.meta`를 전개하는 `/intents/:key/events` 응답으로 새어 나가 NFR7.171(다른 C5 경로 불변)을 깬다. `/stages` 라우트는 `meta`를 따로 조립하므로 그 자리에서 `meta.pluginStages`로 붙인다. 실행별 귀속은 `StageRun.pluginAttribution`에 실린다.
- **자료 구조**: 슬러그 → 노드 `Map`을 인텐트당 **한 번** 만든다. 같은 슬러그가 둘 이상이면 **첫 노드**가 이긴다(`Map.set`을 건너뛰어 고정 — 열린 항목 2, NFR6.171). 조회 수는 실행 수 + 체크리스트 수이고 노드 수에 비례하지 않는다 — 시간 한도 대신 **조회 호출 횟수**로 확인한다(NFR1.173).
- **`meta.pluginStages` 범위**(NFR1.177): 노드 전부가 아니라 **그 인텐트의 체크리스트 슬러그 또는 실행 슬러그와 일치하는 노드만** 싣는다. 항목 수가 그 인텐트의 단계 수로 묶이므로 2 MiB 그래프에서도 응답이 커지지 않는다. 간트가 필요한 돈 행·계획된 행은 모두 이 범위 안이다.

## 2. 묶기 (NFR1.171, NFR1.175~1.176)

- 묶기는 새 순수 파일 `src/web/u4-decisions-time/timeline/gantt-groups.ts`에 둔다. `buildGanttRows`가 행을 다 만든 뒤 **한 번 더 도는 O(R) 패스** 하나를 호출해 `groups`를 만든다(차수 불변 — 기존 한도 로컬 20ms·CI 40ms 그대로).
- 묶음은 최대 6개(다섯 + "기타")로 입력 규모와 무관하다(NFR1.176). 페이즈 비교는 `trim().toLowerCase()` 뒤 다섯 값과 맞춘다.
- 계획된 플러그인 행은 체크리스트 길이만큼만 는다 — 규모 케이스는 **계획된 행 200개**다(NFR1.175, 노드 수가 아니라 행 수가 비용).
- **`GanttRow`에 더하는 것**(검토 M-1 — 앞서 "필드 불변"이라 적은 것을 정정): 선택 필드 **`attribution?: PluginAttribution`** 하나만 더한다. 묶음 기준 페이즈는 따로 두지 않고 `row.attribution?.phase ?? row.phase`로 그 자리에서 고른다(BR129.4). 화면이 슬러그로 `meta.pluginStages`를 다시 찾는 일은 없다. `axisOf`와 나머지 `GanttRow` 필드는 그대로다 — 축은 전체 행 기준이라 접어도 변하지 않는다.
- **`buildGanttRows` 시그니처**(검토 M-1): `buildGanttRows(runs, checklist, now, pluginStages: readonly PluginAttribution[] = [])` — 네 번째 인자에 **기본값 `[]`**을 두어 기존 세 인자 호출(`gantt-rows.test.ts`·`gantt-perf.test.ts`·`StageTimeline.tsx`)이 그대로 통한다.
- **막대 없는 계획된 행**(검토 M-1, BR130.6): 지금 `if (!entry) continue`(141행 부근) 자리에서, `entry`가 없고 **그 슬러그에 귀속이 있을 때만** 행 하나를 낸다 — `id: 'stage:<슬러그>'`, `kind: 'stage'`, `unit: null`, `status`는 `buildTimelineRows`가 준 그 행의 `status`(체크 안 된 줄이면 `planned`), `bars: []`, `unitRowIds: []`, `parentId: null`, `attribution` 채움. 귀속이 없으면 지금처럼 건너뛴다. `entry`가 없으면 `units`도 없으므로 단위 행 분기와 섞이지 않는다.
- **묶음 머리와 두 열 정렬**(검토 R-3): 묶음 머리는 `rows`에 넣지 않는다 — 왼쪽 `u4-gantt-heads` 열과 오른쪽 `u4-gantt-track` 목록 **양쪽에 같은 높이의 머리 줄**(오른쪽은 빈 줄)을 넣어 정렬을 유지한다. `placed.rowIndex`는 걸러낸 `rows` 기준 그대로이므로 `barMover`는 손대지 않는다. 접힌 묶음의 행은 보이는 행 필터(`r.parentId === null || expanded.has(r.parentId)`)에 묶음 조건을 **더해** 빠지고, 그래서 그 막대는 `placed`에서도 빠진다. 묶음 접힘 상태는 단계 머리의 `expanded`와 **독립**이다(BR130.3).

## 3. 묶음 (NFR10.171)

- 진입 한도 709,610B 그대로. **U17 시작 시점 재실측: 701,877B(여유 7,733B)** — 목표 순증가 +1,500B 이하(강제 기준은 한도). 새 지연 청크를 만들지 않는다(고치는 파일이 모두 기존 경계 안).
- 중간 실측 1회(`npm run build && node scripts/check-bundle.mjs`)를 새 문구 키와 배지 부품 추가 직후에 한다.

## Assumptions & Open Questions

- 없음.
