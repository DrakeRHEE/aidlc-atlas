# 코드 요약 — U17 간트 플러그인 단계·페이즈 묶음

> 승인된 `code-generation-plan.md` Step 1~15를 순서대로 수행했다. 방법은 test-after(각 층 구현 → 같은 작업 단위 안에서 그 층 시험 작성·실행)다.
>
> 단위 시작 커밋 sha: **a2df356cf41ac224aa233ae099ee07a546cc1271** (`a2df356`, u16-plugin-adoption).

## 1. 구현 요지

### 서버 (귀속, C35 선택 필드 둘)

- **새 순수 파일 `src/server/u4-decisions-time/timeline/plugin-attribution.ts`**: 인텐트당 슬러그 → 귀속 `Map`을 **한 번** 만든다(같은 슬러그는 **첫 노드 승**, 빈 슬러그 노드는 단계를 가리킬 수 없어 제외). 조회는 `Map.get`으로 **실행 수 + 체크리스트 수**만 일어나고 노드 수에 비례하지 않는다. `enabledNow`는 `node.enabled !== false`(필드가 없으면 켜짐 — C30 규칙). `meta.pluginStages`는 **그 인텐트의 실행·체크리스트 슬러그와 일치하는 노드만** 그래프 파일 순서로 싣는다(NFR1.177). 총함수: 노드 없음·필드 없음·빈 목록·중복·빈 값에서 던지지 않고 귀속 0을 낸다.
- **배관**: `intentsOf()`가 이미 쥔 워크스페이스의 `.claude` 하니스 기록(`harnessDir === CLAUDE_HARNESS_DIR`)에서 `pluginStageNodes`를 꺼내 `TimelineIntent.pluginNodes`로 싣는다(`.kiro` 등 다른 하니스는 보지 않는다). `buildTimeline`이 귀속을 **1회** 계산해 `Timeline.pluginStages`(자기 필드)와 각 `StageRun.pluginAttribution`에 담아 기존 `IndexSlot.timelines` 캐시에 함께 들어간다 — 새 캐시 슬롯·새 요청·새 파일 읽기 없음.
- **응답**: `/intents/:intentKey/stages`만 그 자리에서 `meta.pluginStages`를 붙인다. `/events`(`...timeline.meta` 전개)와 `/outputs`는 **불변**이고, `DECISIONS_REQUIRED_FIELDS`도 **불변**(두 필드 모두 선택).
- 귀속이 하나도 없으면 `runs` 배열을 복사하지 않고 `buildRuns`의 배열을 그대로 쓴다(귀속 없는 인텐트의 비용 0).

### 화면 (페이즈 묶음, 한 줄 행, 플러그인 배지)

- **새 순수 파일 `src/web/u4-decisions-time/timeline/gantt-groups.ts`**: 다섯 페이즈 고정 순서 + 끝 `other` 하나. 행의 묶음 페이즈는 `row.attribution?.phase ?? row.phase`를 `trim().toLowerCase()`로 비교하므로 `Operation`·`  Operation `도 오퍼레이션으로 간다. `null`·빈 값·낯선 값(여러 개여도)은 모두 끝의 한 묶음으로 간다. `stageCount`·`elapsedHours`는 `stage`·`head` 행만 센다(머리 막대가 단위 막대를 이미 덮으므로 이중 합산 없음). 빈 묶음은 만들지 않는다. 라벨은 기존 VisualKit 문구 키를 그대로 쓴다(새 문구 키·새 색 없음).
- **`gantt-rows.ts`**: `GanttRow.attribution?` 선택 필드 하나, `GanttModel.groups` 추가, 네 번째 인자 `pluginStages: readonly PluginAttribution[] = []` — **기본값이 있어 기존 세 인자 호출이 그대로 통한다**(`gantt-rows.test.ts`·`gantt-perf.test.ts`·`StageTimeline.tsx` 무변경). `!entry` 자리에서 **귀속이 있는 체크리스트 전용 단계만** `bars: []`·`kind: 'stage'`·그 행의 `status`로 되살린다. `axisOf`와 나머지 필드는 그대로다.
- **`GanttTimeline.tsx`**: 묶음 머리를 **왼쪽 머리 열과 오른쪽 목록 양쪽에 같은 높이 줄**(오른쪽은 빈 줄)로 넣어 정렬을 유지하고, `rows`에는 넣지 않으므로 `barMover`와 `placed.rowIndex`는 손대지 않았다. 보이는 행 필터에 묶음 접힘을 **더해** 접힌 행의 막대가 `placed`에서 빠진다(키보드 순서에서도 빠진다). 머리는 `<button>`이라 클릭·Enter·Space가 모두 통하고 `aria-expanded`와 `aria-controls`(그 묶음의 막대 구역 id, 접혀도 빈 채로 문서에 남아 참조가 항상 풀린다)를 갖는다. `[모두 접기]`/`[모두 펼치기]` 버튼 하나, 묶음 접힘 상태는 단계 머리 `expanded`와 **독립**이다. 행마다 있던 페이즈 칩·페이즈 이름을 없애 한 줄 행이 되었고, 귀속 행은 플러그인 색 테두리 + `PluginStageBadge`(⬢ + 글자), 꺼진 플러그인은 배지에 `(지금 꺼짐)`, 막대 없는 계획된 행은 `예정`을 함께 보인다. 막대·대기 빗금·표로 보기·툴팁·시연 선택자 `u4-timeline`은 그대로다.
- **입력 경로**: `/stages`의 `meta.pluginStages`가 `DetailData.pluginStages`(선택 필드)로 들어와 `buildGanttRows`의 네 번째 인자가 된다. 요청 종류는 늘지 않았다(NFR1.174).

## 2. 시험 이동 표 — 파일별 전후 단언 수

| 파일 | 전 | 후 | 무엇을 어떻게 |
|---|---|---|---|
| `tests/u11-intent-detail/web/gantt.test.tsx` | 34 | **34** | 행마다의 `u4-gantt-phase` 칩 라벨을 읽던 단언 1건을 **묶음 머리 라벨**(`u4-gantt-group-head` → `▾ 아이디어 (1)` / `▾ 기타 (1)`)로 옮겼다. 선택자·값만, 단언 수 유지. 이유: 페이즈가 행에서 묶음 머리로 옮겨갔다(BR130.4·BR130.5). |
| `tests/u11-intent-detail/server/gantt-rows.test.ts` | 22 | **22** | 행 없음 케이스의 `toEqual({rows,start,end})`에 `groups: []`를 더했다(값만). |
| `tests/u11-intent-detail/server/gantt-perf.test.ts` | 4 | **8** | 기존 500 실행 측정은 **무변경**(단언 4건 그대로). 계획대로 **계획된 행 200개 + 묶기 포함** 케이스를 새로 더해 +4건. 한도는 그대로(로컬 20ms·CI 40ms). |
| `tests/e2e/u11-intent-detail/detail-tabs.spec.ts` | 39 | **39** | **무변경**(파일 diff 없음). 이 명세는 막대·단위 토글·axe만 읽고 간트 행의 페이즈 칩을 읽지 않아 값 이동이 필요 없었다. 묶음 머리가 생긴 뒤에도 그대로 통과한다(Tab 탐색 보조가 대상 test id까지 돌기 때문). |
| `tests/e2e/u4-decisions-time/decisions.spec.ts` | 44 | **44** | **불변 확인**(diff 없음, 통과). |
| `tests/e2e/u7-demo/demo.spec.ts` | 37 | **37** | **불변 확인**(diff 없음, 통과 — 장면 8개·선택자 `u4-timeline` 그대로). |
| `tests/u10-visual-kit/server/semantic-colors.test.ts` | 34 | **36** | 의미 개수 `toBe(27)` → `toBe(28)`은 **값만**. 여기에 NFR3.173의 **토큰 구별 단언**을 새 시험 1건(단언 2줄)으로 **추가**했다 — 플러그인 그래픽 값이 페이즈·모델/에이전트 값과 라이트·다크 모두에서 다르다. 값 변경과 추가를 이렇게 구분한다(인프라 검토 m3). |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 49 | **49** | 개수 `toHaveLength(29)` → `31`, 시험 이름 `twenty-nine` → `thirty-one`, 단위별 개수 주석 줄 추가. 순서 단언은 `PATH_TARGETS` 자기 참조라 손댈 것이 없었다(m2). |

새로 더한 시험: `tests/u17-gantt-plugin-stages/server/plugin-attribution.test.ts`(12), `.../server/stages-route.test.ts`(9), `.../web/gantt-groups.test.ts`(9), `.../web/gantt-plugin-stages.test.tsx`(13), `tests/e2e/u17-gantt-plugin-stages/gantt.spec.ts`(4 — axe 라이트·다크 × 3 접힘 상태 포함).

## 3. 플러그인 색 토큰 — 함께 고친 목록

관측 설계의 표대로 한 번에 고쳤다(한 곳만 고치면 기존 시험이 깨진다).

| 고친 곳 | 내용 |
|---|---|
| `src/web/app-shell/visual/colors.ts` | `SEMANTIC_MEANINGS`에 `'plugin.stage'`(`series.value` 뒤, `neutral` 앞), `ColorRange`에 `'plugin'`, `TOKENS`에 `colorChartsPaletteCategorical25`, `row('plugin.stage','plugin','colorChartsPaletteCategorical25','colorTextBodyDefault','⬢')` 한 줄 |
| `src/web/app-shell/visual/semantic-colors.css` | `:root`와 `body.awsui-dark-mode` **두 블록**에 `--atlas-g-plugin-stage`(`#bc4d01` / `#f27c36`)·`--atlas-t-plugin-stage`(`#0f141a` / `#c6c6cd`)를 `ALL_THEME_VALUES`와 같은 자리·같은 값으로 |
| `src/web/app-shell/visual/messages.ts` | `u10.visual.meaning.plugin.stage` ko `플러그인 단계` / en `Plugin stage` |
| `src/web/app-shell/visual/PluginStageBadge.tsx`(새) + `visual-kit.css` + `index.ts` | 배지 부품 1개(⬢ + 글자, 플러그인 색 테두리)와 그 CSS, VisualKit 문 공개 |
| `tests/u10-visual-kit/server/semantic-colors.test.ts` | 개수 27 → 28(값만) + 토큰 구별 단언 추가(위 표) |

**설계에서 벗어난 점(1건, 사실 정정)**: 관측 설계는 그래픽 토큰으로 `colorChartsPaletteCategorical10`을 지정하면서 "지금 쓰이지 않는다"고 적었으나, 그 토큰은 이미 **`MODEL_AGENT_COLORS`의 네 번째 색**(`--atlas-g-model-4`, `#a84401`)이다. 그대로 쓰면 기존 "한 범위 한 토큰" 단언(`semantic-colors.test.ts` 48~63행)이 깨지므로, 설계가 요구한 조건("어느 행도 쓰지 않는 값", 라이트·다크 3:1 이상, 페이즈 색과 구별)을 만족하는 **`colorChartsPaletteCategorical25`**(`#bc4d01` / `#f27c36`, 대비 라이트 5.00·다크 6.23)로 바꿨다. Categorical 1~20은 페이즈 5·값 계열 1·배지 종류 5·모델 9로 전부 쓰이고 있어, 플러그인 범위는 21번대부터 시작한다. 색 계열(주황)은 설계가 고른 Categorical10과 같다.

또 하나의 작은 선택: 배지 부품이 ⬢ + 글자를 함께 담으므로 행에 ⬢를 **따로** 하나 더 그리지 않았다(한 행에 육각형 둘이 보이지 않게). BR130.4가 요구하는 아이콘·테두리·배지 글자는 모두 있다.

## 4. PATH_TARGETS 29 → 31의 근거

새로 더한 두 소유 경로는 **U17 시험만으로 파일 전체가 덮인다**(team.md의 소유 단위 정의). `npx vitest run tests/u17-gantt-plugin-stages --coverage`의 실측:

| 경로 | 소유자 | U17 단독 실행 줄 커버리지 |
|---|---|---|
| `src/server/u4-decisions-time/timeline/plugin-attribution.ts` | `[u17-gantt-plugin-stages]` | **100%** (19/19) |
| `src/web/u4-decisions-time/timeline/gantt-groups.ts` | `[u17-gantt-plugin-stages]` | **100%** (25/25) |

`src/web/u4-decisions-time/timeline/gantt-rows.ts`의 소유자는 **`[u11-intent-detail]` 그대로**다(U17 단독 실행에서는 98.61%로 전체를 덮지 못한다 — 공유 경로의 일부만 건드리는 단위는 소유자가 아니다). 전체 실행에서 31곳 모두 95% 기준을 통과했다.

## 5. gantt-perf 로컬 측정값 (한도 불변)

로컬에서 **4회** 돌렸다. 각 값은 그 실행의 중앙값(예열 2회 + 7회 측정)이다. 한도는 로컬 20ms·CI 40ms로 **그대로**다.

| 실행 | NFR1.14 (500 실행) | NFR1.175 (500 실행 + 계획된 행 200개 + 묶기) |
|---|---|---|
| 1 | 1.89 ms | 1.86 ms |
| 2 | 1.78 ms | 1.82 ms |
| 3 | 2.05 ms | 1.86 ms |
| 4 | 1.96 ms | 1.78 ms |
| **중앙값** | **1.93 ms** | **1.84 ms** |
| **최댓값** | **2.05 ms** | **1.86 ms** |

한도의 약 10% 수준이다. CI에서 한 번이라도 넘으면 한도를 올리지 않고 `gantt-perf.test.ts`를 `perf` 그룹으로 옮긴다(별도 `tests:` 커밋 — 인프라 설계 m5).

## 6. 진입 묶음 전후

| 시점 | 진입 묶음(gzip) | 한도 |
|---|---|---|
| 단위 시작(기준 실측) | 701,877 B | 709,610 B |
| 문구 키·배지 부품 추가 뒤(중간 실측) | 702,963 B | 709,610 B |
| **최종(`npm run verify`의 `check:bundle`)** | **702,963 B** | 709,610 B |

순증가 **+1,086 B**(목표 +1,500 B 이하), 여유 6,647 B. 새 지연 청크는 만들지 않았다(고친 파일이 모두 기존 경계 안).

## 7. FD BR129.2 → NFR1.177 범위 정정 메모

기능 설계 `rules.md`의 BR129.2는 처음 "`meta.pluginStages`는 하니스의 **모든 노드**"라고 적었다. 단계 그래프에는 노드 수 상한이 없고 파일 크기 상한(2 MiB)만 있어 응답이 커질 수 있으므로, NFR 요구서 검토 R-2가 이를 **그 인텐트의 체크리스트 또는 실행 슬러그와 일치하는 노드만**으로 좁혔고(NFR1.177) 그 좁은 범위가 기준이다. 구현은 NFR1.177을 따랐다. 간트가 그려야 하는 돈 행·계획된 행은 모두 이 범위 안이므로 화면 기능은 줄지 않는다. 정정 메모는 이미 `functional-design/rules.md`의 BR129.2 본문("CORRECTED by NFR1.177 …")과 `nfr-design/logical-components.md` 열린 항목 3에 적혀 있어 이 단계에서 FD를 다시 고치지 않았다.

## 8. 무변경 확인

- `git status --porcelain demo package.json package-lock.json .github` → **빈 출력**. 샘플 데이터(`demo/`)·실행 의존(`package.json`)·워크플로(`.github`) 모두 **무변경**이다. 새 실행 의존 없이 기존 Cloudscape·VisualKit 부품으로만 만들었다.
- CSP·`127.0.0.1` 바인딩·새 서버 경로 없음·쓰기 없음: `/stages`의 `checkKey`도 그대로다. 요청 전후 샘플 `stage-graph.json`·`harness.json`의 SHA-256이 같음을 시험으로 확인한다.
- 실제 사내 데이터는 어디에도 넣지 않았다. 새 시험의 플러그인 이름·슬러그·페이즈는 모두 지어낸 값(`prd-doc`, `review-kit`, `made-up-phase` 등)이다.

## 9. `npm run verify` 결과 (통과)

| 검사 | 결과 |
|---|---|
| lint (eslint + prettier) | 통과 |
| typecheck (server·web·root) | 통과 |
| demo:audit:check | 통과 |
| test (vitest + coverage) | **시험 파일 299개 / 시험 1,756개 전부 통과**. 전체 줄 커버리지 **96.73%**(기준 80%), 경로별 95% 기준 **31곳** 전부 통과 |
| test:e2e (Playwright chromium) | **126개 전부 통과**(U17 4개 포함 — axe 라이트·다크 × 3 접힘 상태, 등급 무관 0건) |
| check:bundle | 통과(진입 702,963 B / 709,610 B) |

## Assumptions & Open Questions

- [assumption] `TimelineIntent.pluginNodes`는 엔터티 문서의 서술과 달리 **선택 필드**로 두었다. 그 형이 기존 시험 fixture(`intentOf`)에서도 쓰이기 때문이고, 값은 `intentsOf()`가 언제나 채운다(`.claude` 기록이 없으면 빈 배열). 동작 차이는 없다.
- [assumption] `GanttPhaseGroup.label`은 사람이 읽는 글자가 아니라 **기존 문구 키**를 담는다(새 문구 키를 만들지 않기 위해). 화면이 `t(group.label)`로 번역한다.
