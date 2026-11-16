# 성능 설계 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/nfr-requirements/{performance-requirements,security-requirements,tech-stack-decisions}.md`(검토 반영판, Q1 A), `functional-design/functional-spec.md`(고친 판), 지금 코드(`vite.config.ts` 청크 규칙, `scripts/check-bundle.mjs` `CHART_CHUNKS`, `app-shell/LazyPlace.tsx`, `u4-decisions-time/{register.ts,timeline/GanttTimeline.tsx,u4.css,SummaryTab.tsx}`, `graph/{layout.ts,DecisionGraph.tsx}`, `app-shell/visual/{MetricCard.tsx,visual-kit.css}`, `u9-traceability/TraceSummaryLine.tsx`, `u10-value-insights/{LeverageLine.tsx,boundary.tsx}`).

## 1. 간트 지연 청크 (NFR8.402, NFR8.406, NFR1.401)

간트를 **머리(진입)와 몸통(청크)** 으로 나눈다. U37 그래프는 자리 전체를 청크로 뺐지만, 간트는 머리를 진입에 남긴다. 그래야 불러오는 중에도 h2와 선택 안내가 그대로다(NFR3.407, 보안 설계 2절).

| 파일 | 자리 | 담는 것 |
|---|---|---|
| `timeline/GanttTimeline.tsx` | 진입(지금 파일, 줄어듦) | `data-testid="u4-timeline"`, Container, Header(h2 `u4-gantt-title`, 선택 안내, [선택 해제], `TableViewToggle`), 보기 상태 `'chart' \| 'table'`, 몸통 지연 자리(`LazyPlace`) |
| `timeline/GanttBody.tsx` (새) | 청크 `gantt` | `buildGanttRows` 모델, 빈 상태(`LazyEmptyState intent.gantt`), 차트(지금 `GanttChart`와 그 도우미를 이 파일로 옮김), 범례, 표 보기(`StageTimeline embedded`) |
| `timeline/{gantt-rows,gantt-groups,rows}.ts`, `StageTimeline.tsx` | 청크 `gantt` | 그대로 |
| `timeline/gantt.css` (새) | 청크 `gantt` | 간트 전용 규칙과 변수 둘 |

- **vite 규칙**: `isGanttModule(id)` = `/src/web/u4-decisions-time/timeline/` 안이고 `/timeline/GanttTimeline.tsx`가 아닌 모듈. 이름 `gantt`, `priority: -2`, `includeDependenciesRecursively: false`(그래프 규칙과 같은 모양). `GanttTimeline.tsx`는 `import('./GanttBody.tsx')` 고정 경로 하나로만 몸통을 부른다.
- **check-bundle**: `GANTT_CHUNK = 'gantt'`, `GANTT_LIMIT_BYTES = 16_384`를 `CHART_CHUNKS`에 더한다. 지금 `checkChartChunks`가 "진입이 정적으로 가져오면 실패"와 "진입의 `import()`로만 닿음"을 이미 검사한다.
- **CSS 나누기(NFR8.406)**: `gantt.css`로 옮기는 것은 `--u4-gantt-end-label-width`, `--u4-gantt-tooltip-room`과 `.u4-gantt`, `-defs`, `-legend*`, `-scroll`, `-grid*`, `-toolbar`, `-group-head`, `-group-gap`, `-group-toggle*`, `-axis*`, `-head*`, `-planned`, `-name`, `-toggle`, `-list`, `-lane`, `-bar*`, `-waits`, `-open*`다. `u4.css`에 남는 것은 `.u4-gantt-tooltip`, `.u4-gantt-tooltip-end`(그래프가 씀), `.u4-feed-group`, `.u4-feed-group-rows`, 새 `.u4-feed-group-toggle`이다. 피드는 `FeedGroupRow`의 `className="u4-gantt-group-toggle"`을 `u4-feed-group-toggle`로 바꾼다. 새 규칙은 지금 `.u4-gantt-group-toggle`의 규칙 전체(폭, 안쪽 여백, 테두리, 바탕, 글꼴, 커서, `:focus-visible` 윤곽선)를 옮겨 쓰되 굵기만 normal이다(BR404.5).
- **빈 간트**: 빈 판정은 모델(`buildGanttRows`)이 있어야 하므로 몸통(청크)에서 한다. 그래서 빈 간트는 `gantt` 청크를 받은 뒤 `empty-states` 청크를 한 번 더 받는다(로컬이라 짧음). 간트 청크를 받지 못하면 빈 상태 문장 대신 실패 글자와 [다시 시도]가 보인다. 머리에서 대충 빈 판정을 따로 하면 모델과 어긋날 수 있어 하지 않는다.
- **차트와 표 전환**: 표 보기일 때 차트는 언마운트하지 않고 `hidden`으로 숨긴다. 그래서 묶음 접힘·펼침과 고른 막대 상태가 남는다. 표(`StageTimeline embedded`)는 표 보기일 때만 그린다. 두 보기가 함께 보이지 않는다(SG-30). `TableViewToggle`의 `controls`는 머리에 늘 있는 몸통 감싸개 `div#u4-gantt-body`다.
- **시간(NFR1.401)**: 청크는 127.0.0.1의 같은 출처 정적 파일이다. 어림 5~7KB gzip이라 받는 데 수 ms다. 탭 누름부터 첫 막대까지의 e2e는 `performance.now()`가 아니라 Playwright `expect(...).toBeVisible({ timeout: 2_000 })`로 판정한다(CI ×2 = 2초). 두 번째부터는 `LazyPlace`의 `lazy()` 값이 남아 다시 받지 않는다. 탭을 떠났다가 오면 부품이 다시 그려지지만 모듈은 캐시에 있다.

## 2. 진입 묶음 (NFR8.401, NFR8.403, NFR8.404)

| 단계 | 하는 일 | 기록 |
|---|---|---|
| 0 | 고치기 전 `npm run build` + `node scripts/check-bundle.mjs`(Node 26) + `npx -y node@22`·`node@24` | 기준(707,177B 예상) |
| 1 | 간트만 머리/몸통으로 나눈 빌드(모양 변경 없음) | 진입 감소 바이트, `gantt` 청크 바이트. 감소가 2,000B보다 작으면 원인(남은 공유 모듈, 문구)을 재서 요청자에게 알림 |
| 2 | 나머지 변경 뒤 빌드 | 순변화(기준 대비) ≤ +500B 확인. 넘으면 NFR8.403 순서로 줄임 |

- **진입에 남는 것**: 간트 문구(`U4_MESSAGES`), `GanttTimeline` 머리, `LazyPlace` 호출 한 번. `LazyPlace`·`u4.loading`·`u4.slotFailed`는 이미 진입에 있다.
- **진입에 더해지는 것**(어림 +1,000~1,300B): `PhaseStrip`과 `phase-progress.ts`(약 450B), 새 문구 약 9쌍(약 250B), KPI 칸 상태(약 300B), MetricCard `numberSize`·피드 머리·범례(약 150B), CSS(약 150B), 지우는 키(약 −150B). 지렛대 칸의 몸통(`LeverageLine.tsx`)은 지금처럼 `value-insights` 청크이고, 진입에는 칸 모양 스켈레톤·실패 자리만 더해진다.
- **남는 여유(NFR8.404)**: 순변화가 −2,000B 안팎이면 여유는 약 4,400B다. 뒤 단위 몫 표(U36 400, U41 400, U42 500, U43 400, U44 128, U45 0)는 그대로 두고, 나머지는 공용 여유로 코드 요약에 적는다.

## 3. 지연 청크 경로 (NFR8.405)

| 청크 | 바뀜 | 한도 |
|---|---|---|
| `gantt`(새) | 간트 몸통 전부 | 16,384B |
| `decision-graph` | 눈금 셋·꼴, 라벨 줄 눈금, `TableViewToggle`, 새 순수 파일 `axis-ticks.ts` | 30,720B(지금 약 9.3KB) |
| `value-insights` | `LeverageLine`을 지렛대 칸(숫자·시간 보조 줄, 상태 넷)과 규모 줄 둘로 나눔(Q1 A) | 30,720B |

## 4. KPI 줄의 높이·칸 수 (NFR1.402)

판정은 **응답 전/후 KPI 줄 높이 차이 0**이다(NFR1.402 그대로, 기준을 풀지 않음). 이를 위해 칸 높이를 내용과 상관없이 고정한다.

- **칸 수**: `useFilledSlots`로 정한다. 경과·대기·사람 결정 셋에, 등록된 비용(`intent.detail.cost`)·지렛대(새 자리 `intent.detail.leverage`)·추적(`intent.detail.traceSummary`)을 더한다. 응답 상태와 상관없다.
- **늘 칸을 그림**: 지렛대·추적 자리는 불러오는 중·없음·실패에도 칸(MetricCard)을 그린다. `NumberSlot`이 감싸는 `div[data-testid="slot-…"]`가 `ColumnLayout`의 칸이 된다.
- **고정 높이**: KPI 줄의 모든 칸은 MetricCard에 `numberSize="metric"`과 새 속성 `secondaryLines={2}`를 준다. 보조 줄 자리는 정확히 small 두 줄이다(`min-height`와 `max-height`가 모두 `2 × --atlas-font-small-line-height`, `-webkit-line-clamp: 2`). 보조 줄이 없는 칸도 같은 자리를 비워 둔다. 칸 높이는 라벨 + 숫자(metric 30px) + 두 줄로 늘 같다. 불러오는 중 스켈레톤도 라벨을 보이고, 숫자 자리 스켈레톤과 두 줄 자리를 같은 크기로 둔다.
- **두 줄 안에 드는 내용**(약 160px 폭, ko·en 어림): 경과 보조 줄(지금 `u4.summary.note`), 사람 결정 "참여자 3명"(미확인 포함 꼴도), 지렛대 "사람 1.4h → 5.7h (0.2일) 분량"(약 165px, 두 줄), 추적 "하위 FR 21/24 · NFR Met 40/44 · 끊김 2"(약 206px, 두 줄)다. 이렇게 맞추려고 두 가지를 바꾼다. (1) 지렛대의 규모 글자는 칸에서 빼서 KPI 줄 아래 한 줄로 둔다(Q1 A). 자리 `intent-summary.extra-line`이 그 줄이고, 뜻("숫자 아래 줄")은 그대로다. (2) 추적 칸의 [추적 탭에서 보기] 링크는 보조 줄에서 빼고 칸 라벨 "추적"을 링크로 한다(MetricCard `href` + `onFollow`, U18 카드 규격의 라벨 링크와 같음).
- **자르기가 실제로 일어나지 않음을 시험**: e2e가 1440·900px × ko·en(샘플 데이터)에서 KPI 칸마다 보조 줄 요소의 `scrollHeight ≤ clientHeight`를 확인한다. 자르기는 안전망일 뿐이고, 자른 글자도 DOM에 그대로 있다(화면 읽기는 전부 읽음).
- **응답 전/후 높이 e2e**: 지렛대(C40)·추적(C15) 응답을 `page.route`에서 늦춘 뒤 원래 응답을 돌려준다. 불러오는 중 KPI 줄 상자 높이와 값이 온 뒤 높이의 차이가 0이다.
- `ColumnLayout variant="text-grid" columns={칸 수} minColumnWidth={160}`: Cloudscape는 `minColumnWidth`가 있으면 `columns`를 최대 열 수로 쓰고 폭에 맞춰 줄을 넘긴다(`column-layout/interfaces.d.ts`). `.atlas-metric-box`의 `min-inline-size: 159px`와 맞는다. 줄이 넘어가도 칸 높이는 같다.
- **요청 하나**: 지렛대 칸과 규모 줄은 같은 인텐트의 C40 응답을 함께 쓴다. `useValueInsights(intentKey)`가 같은 키로 요청을 나눠 쓰는지 코드 생성 첫머리에 확인한다. 나눠 쓰지 않으면 같은 키로 묶는다. 화면 시험이 요청 1회를 단언한다.

## 5. e2e·시험 시간 (NFR9.402)

e2e는 `workers: 1`(`playwright.config.ts`)이라 명세를 나눠도 시간이 줄지 않는다. 그래서 상태를 한 화면에 모아 불러오기와 axe 횟수를 줄인다. axe는 묶음마다 라이트·다크 두 번이다.

| 묶음 | 불러오기 | axe | 어림 |
|---|---|---|---|
| B1 머리 + 요약 탭 값(1440×900): 머리 카드 높이, 단계 띠, KPI 한 줄, 자르기 없음(ko) | 1 | 2 | 7초 |
| B2 칸 상태: 지렛대 500(실패 + [다시 시도]) + 추적 없음(`u9.none`) 한 화면 | 1 | 2 | 7초 |
| B3 타임라인: 청크 시간, 막대·범례·키보드 펼침, 표 보기 전환(표 자체의 axe는 U11·U38 명세가 이미 함) | 1 | 2 | 8초 |
| B4 의사결정(간트 청크 전에 먼저 엶): 그래프 툴팁 스타일(NFR8.406), 눈금·세로선 없음, 피드 펼침·칩, 표 보기 전환 | 1 | 2 | 8초 |
| B5 조직 탐색 상세 판 머리(좁은 폭, 단계 띠 줄넘김) | 1 | 2 | 6초 |
| B6 간트 불러오는 중(청크 요청을 잠시 붙잡음) | 1 | 1 | 4초 |
| 재기만: KPI 900px 줄넘김·자르기 없음(en), 응답 지연 높이 | 2 | 0 | 5초 |
| 합 | 8 | 11 | 약 45초 + 키보드 약 4초 = 약 49초(재기 행은 이미 45초에 듦. 검토가 겹침을 짚어 고침) |

- 한 명세 `tests/e2e/u40-screens-intent-detail/intent-detail.spec.ts`, `test.use({ channel: 'chromium' })`, `watchProblems`. 언어·테마는 U39 명세처럼 `GET /settings`를 가짜 응답하고 `PUT /settings`를 가로채 받은 값을 그대로 돌려준다(4781 서버 설정을 바꾸지 않음, `chooseSetting`은 쓰지 않음).
- 404 꼴(지렛대 "정보 없음")과 추적 실패 꼴은 B2와 같은 부품 모양이라 화면 시험으로 확인한다.
- 화면·단위 시험은 약 10~15초 는다(Vitest Duration). CI 두 작업 모두 1분 안이다. 판정은 새 시험 시간 합이다. 실측이 1분을 넘으면 한도를 바꾸지 않고, 겹치는 확인을 화면 시험으로 옮겨 줄이며 요청자에게 알린다.
