# 보안·접근성 설계 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/nfr-requirements/{security-requirements,tech-stack-decisions}.md`(검토 반영판), `functional-design/{rules,frontend-components}.md`, `nfr-design/performance-design.md`, 지금 코드(`app-shell/LazyPlace.tsx`, `u4-decisions-time/timeline/GanttTimeline.tsx`, `u9-traceability/TraceSummaryLine.tsx`, `u10-value-insights/boundary.tsx`, `u1-walking-skeleton/IntentDetailHeader.tsx`), 확정 팀 관행(React 글자 자식, 토큰만, axe 등급 상관없이 0건).

## 1. 통제

| 요구 | 통제 |
|---|---|
| NFR2.401 | 단계 띠는 `phaseStripModel`이 돌려준 다섯 고정 id(`initialization`·`ideation`·`inception`·`construction`·`operation`)만 그린다. 화면 글자는 `u10.visual.meaning.phase.<id>` 문구에서 온다. 기록 이름 글자는 DOM에 들어가지 않는다. 상태는 `Pending`·`Active`·`Verified`·`Skipped` 넷만 받고, 그 밖은 `Pending`으로 그린다. 새 문구의 자리 채움은 숫자 값만이다(`{count}` 등). 모든 글자는 React 글자 자식이다. |
| NFR2.402 | 서버·API·CSP·바인딩은 그대로다. `gantt` 청크는 vite가 만든 같은 출처 파일이고, `import()` 경로는 소스에 고정된 문자열 하나다(사용자 값으로 경로를 만들지 않음). 새 브라우저 저장소 키가 없다. |
| NFR2.403 | 새 CSS(`timeline/gantt.css`로 옮긴 규칙, 단계 띠, 피드 머리 grid, KPI metric 변형)는 `var(--atlas-*)`·`var(--u4-*)`만 쓴다. 페이즈 점은 `var(--atlas-g-phase-<id>)`, 기타는 `var(--atlas-g-neutral)`, 라벨 줄 눈금은 지금 그래프가 쓰는 중립 토큰이다. U37 정적 스타일 시험은 `src/web` 아래 CSS·TS를 모두 훑으므로 새 파일도 대상이다. 허용 목록은 빈 배열 그대로다. |
| NFR2.404 | 간트 자리 `errorLog`는 `u4-gantt-failed`다. `LazyPlace`의 `PlaceBoundary`가 자리 이름과 오류 `name`만 콘솔에 쓴다(U30 규칙, 기록 글자 없음). 지렛대·추적 칸의 실패도 지금 단위 규칙(U10 `FailedInPlace`, U9 `u9.failed`) 그대로다. |
| NFR2.405 | 시험 표본은 데모 기록과 `page.route` 가짜 응답(404·500·늦은 응답)만 쓴다. |

## 2. 접근성 통제

| 요구 | 통제 |
|---|---|
| NFR3.401 | e2e axe 11회(performance-design.md 5절 표). 칸 상태는 C40(지렛대)·C15(추적) 응답을 `page.route`로 404·500으로 바꿔 만든다. 간트 불러오는 중은 청크 요청을 `page.route('**/assets/gantt-*.js')`로 잠시 붙잡아 한 번 검사한다. 실패 상태는 화면 시험(실패하는 `load` 주입)으로 확인한다. |
| NFR3.402 | 간트 묶음·단위 펼침은 지금 `button` + `aria-expanded`·`aria-controls`다. 아이콘만 Cloudscape `Icon`(장식, 접근 이름 없음)으로 바꾼다. `TableViewToggle`은 U38 부품 그대로다(포커스는 단추에 남음). 칸의 [다시 시도]는 Cloudscape `Button`(U10 `FailedInPlace`)과 U9의 새 단추다. 포커스는 **다시 시도를 누른 경우에만** 옮긴다. 처음 그릴 때는 옮기지 않는다(탭을 처음 열 때 포커스를 빼앗지 않음). 칸 부품 안에 "다시 시도 눌렀음" 표시(ref)를 두고, 그 표시가 있을 때 값이나 새 상태가 그려진 첫 렌더에서 한 번만 칸의 라벨 요소(`tabIndex={-1}`)로 옮긴 뒤 표시를 지운다. U9는 `useLoad`의 다시 불러오기를 쓰고, 없으면 키에 시도 번호를 붙여 다시 부른다. U10은 요청 실패 재시도(`useValueInsights`의 `retry`)와 청크 실패 재시도(`boundary.tsx`의 자리)가 다른 경로라 둘 다 같은 표시 규칙을 따른다. |
| NFR3.403 | `PhaseStrip`은 `<ul aria-label="단계 진행">`과 페이즈마다 `<li>`이다. `li` 안에는 `aria-hidden="true"`인 보이는 묶음(색 점 `span`, 이름, 아이콘 글자)과 시각적으로 숨긴 글자 "<페이즈>: <상태>"가 있다. 숨김은 앱의 `.atlas-visually-hidden`(`visual-kit.css`, `TableViewToggle`이 쓰는 것)이다. 설치된 Cloudscape `Box`에는 화면 읽기 전용 변형이 없다. 상태 아이콘은 글자 ✓ — ●이다(진입 어림 NFR8.403 (2)를 처음부터 씀). |
| NFR3.404 | 페이즈 색과 중립 색의 3:1은 U28·U37 대비 시험이 이미 덮는다. 라벨 줄 눈금은 지금 세로 점선과 같은 `--atlas-g-neutral`을 쓰므로 새 대비 쌍이 없다. 개수 칩은 U38 `TintedBadge` 중립이다(4.5:1 시험 있음). |
| NFR3.405 | 피드 `RowHeader`를 `<Box fontWeight="normal">`로 감싼다. 안쪽은 `span` 넷(배지, 사람, 단계, 시각)을 grid 열 `auto auto 1fr auto`로 놓는다. 접근 이름은 DOM 순서(배지 → 사람 → 단계 → 시각)다. 화면 시험이 계산 굵기 400과 접근 이름을 확인한다. |
| NFR3.406 | 눈금 `<text>` 안에 `<title>`(전체 날짜·시각)을 둔다. 눈금은 그래프 `svg[role="group"]` 안에서 지금 순서 그대로다. |
| NFR3.407·NFR3.408 | 머리(h2 `u4-gantt-title`)·선택 안내·[선택 해제]·`TableViewToggle`은 진입의 `GanttTimeline`에 남는다(performance-design.md 1절). 그래서 불러오는 중·실패에도 머리가 있고, `aria-labelledby` 대상도 늘 있다. 몸통 자리는 `LazyPlace`다. 문구는 `u4.loading`·`u4.slotFailed`이고, [다시 시도]는 `u4.graph.retry`를 공용 키 `u4.retry`로 이름만 바꿔 그래프와 함께 쓴다(ko "다시 시도", en "Retry", 새 바이트 없음). 시험 id는 `u4-gantt-loading`·`u4-gantt-failed`이고 `errorLog`는 `u4-gantt-failed`다. [다시 시도]가 성공하면 몸통이 그려지고 포커스는 h2 안의 제목 `span`(`tabIndex={-1}`)으로 옮긴다. 첫 불러오기와 다시 시도를 가르려고, 머리가 `LazyPlace`에 넘기는 `load`를 감싸 부른 횟수를 ref에 센다. 몸통은 마운트할 때 그 수가 2 이상인 경우에만 한 번 포커스를 옮긴다. `LazyPlace`(U30)는 바꾸지 않는다. 탭 목록과 머리 카드는 머리가 남으므로 움직이지 않는다. |

## 3. 위협과 대응

| 위협 | 대응 |
|---|---|
| 기록의 페이즈 이름에 지시문·긴 글자·제어 문자가 들어옴 | 띠는 이름을 그리지 않고 고정 id로만 그림(NFR2.401) |
| 청크 경로 조작 | 고정 `import()` 문자열, 같은 출처, CSP `script-src 'self'` 그대로 |
| 청크를 받지 못해 화면이 멈춤 | 몸통 자리만 실패 + [다시 시도]. 머리·다른 탭은 그대로다. 시연 장면 6은 지금 `onMissing` 규칙을 따른다 |
| 공유 CSS가 청크로 옮겨져 다른 화면 스타일이 사라짐 | CSS 규칙 단위 나누기와 정적 시험 + "그래프 먼저" e2e(NFR8.406) |

## 4. 기능 설계와 다른 점

- **추적 칸의 추적 탭 링크는 칸 라벨 "추적"이다.** 기능 설계 BR402.4는 보조 줄 2에 "끊김 · 추적 보기 →" 링크를 두었다. 하지만 약 160px 칸에서 보조 줄이 세 줄을 넘어 KPI 줄 높이 고정(NFR1.402)과 두 줄 규칙(SG-17)을 지킬 수 없다(검토 Major 2). 그래서 보조 줄은 한 글 "하위 FR · NFR Met · 끊김"(두 줄 안)으로 두고, 라벨을 링크로 한다(MetricCard `href` + `onFollow`, U18 카드의 라벨 링크와 같은 모양). 링크 목적지(`?tab=trace`, 제자리 이동)는 그대로다. `u9.summary.link` 문구는 쓰지 않게 되면 지운다.
- **지렛대의 규모 글자는 KPI 줄 아래 한 줄이다(Q1 A).** 기능 설계 BR402.3은 칸 보조 줄에 두었다.
- **간트 머리는 진입에 남는다.** 기능 설계에는 지연 청크가 없었다(Q1 A로 생김). 머리를 남겨 제목 순서와 선택 안내가 불러오는 중에도 그대로다.
- **단계 띠 아이콘은 글자다.** 기능 설계는 "상태 아이콘"이라고만 했다. Cloudscape `Icon`에는 ●·— 모양이 없고, 글자가 진입 바이트도 적다.
- **간트 "표 접기"**: 지금 키 `u4.gantt.tableHide`의 문구는 "표 접기"다(기능 설계의 "표 숨기기"는 잘못 적음). `TableViewToggle`로 바꾸면 쓰지 않게 되어 지운다.
