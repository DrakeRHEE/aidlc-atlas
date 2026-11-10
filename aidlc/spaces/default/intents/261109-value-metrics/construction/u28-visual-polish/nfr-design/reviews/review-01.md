## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T15:10:31Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/performance-design.md > 1절 둘째 글머리("지연 경계는 마운트마다 `lazy()` 하나를 만들지 않고 모듈에 하나만 둔다 … 다음 마운트에 다시 시도") | 모듈에 `lazy()`를 하나만 두면 첫 적재가 실패했을 때 그 실패가 그 `lazy` 부품에 남는다. 그래서 오류 경계가 새로 마운트돼도 다시 적재하지 않고, 새로 고칠 때까지 열한 자리 모두 대체 줄에 머문다. 설계가 따른다고 한 선례도 반대로 되어 있다. U24 `src/web/u10-value-insights/boundary.tsx` 103~104줄에는 "A new lazy component per attempt: React.lazy keeps a failed import."라고 적고 `useState(() => lazy(load))`를 쓴다. U25 `src/web/u8-reports-analytics/HeroSlot.tsx` 244줄도 `useState(() => lazy(loadHeroChip))`로 마운트마다 만든다. 이 설계는 NFR6.281의 "다음 마운트에 다시 적재, U25 칩 선례"와 맞지 않는다. logical-components.md 2절의 실패 영역 설명과도 어긋난다. 실패를 흉내 내는 화면 시험에서도 한 시험의 실패가 같은 파일의 다른 시험으로 번진다 | `LazyEmptyState`가 마운트될 때마다 `useState(() => lazy(loadEmptyStates))`로 lazy 부품을 만들게 바꾼다(U25 모양). `import()` 경로가 하나이므로 브라우저 모듈 캐시 덕에 묶음은 여전히 한 번만 받는다. "열한 자리가 한 번만 적재"라는 근거는 그대로 지켜진다. 1절 문장과 선례 설명을 고친다. NFR6.281 검증에는 "적재 실패 → 대체 줄 → 다시 마운트 → 부품 표시" 화면 시험 한 줄을 더한다 | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/security-design.md > 5절 문구(NFR8.281) | 새 문구 표 키의 접두사 `u1.shell.empty.`는 app-shell 등록 문구(`src/web/app-shell/messages.ts`, 3줄 "start with 'u1.shell.'")와 같은 이름 공간에 있다. 그런데 지연 표는 등록 표의 키 겹침 검사 밖에 있다. U24 방식(`usePartT`, part-messages.ts 88~95줄)처럼 지연 표를 먼저 찾으면, 나중에 등록 표에 같은 키가 생겨도 경고 없이 한쪽이 다른 쪽을 덮는다. 계획된 시험(열한 자리·ko·en 쌍·빈 값·접두사)에는 등록 표와 겹치는지 보는 확인이 없다 | 문구 표 시험에 단언 하나를 더한다: `empty-state-messages.ts`의 어떤 키도 등록 문구 묶음(app-shell `messages.ts`와 visual-kit 문구)에 없어야 한다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/security-design.md > 3절 "새 시험 `agent-colors.test.ts`" | 설치된 테마 값으로 직접 재 봤다(BR80.3 읽기 절차, CIE76). 요청자 조건은 모두 맞는다: 라이트 대비 최소 3.01, 다크 3.73, 모델 9색과의 ΔE 최소 10.76, 8색끼리 10.38. 다만 에이전트 색 몇 개가 뜻이 고정된 다른 색과 거의 같다. 라이트 기준으로 토큰 26번 ↔ kind.a ΔE 3.75, 30번 ↔ kind.RV 4.95, 21번 ↔ series.value 5.34, 40번 ↔ plugin.stage 7.64, 38번 ↔ phase.construction 8.57이다. 지금 범위 시험은 값이 똑같은 경우만 막으므로, US9.1이 막으려는 "같은 색, 다른 뜻"을 눈으로는 구분하기 어려운 채 남는다 | 승인 전에 요청자가 이 근접쌍을 받아들일지 정한다. 받아들이면 기능 명세 5절 범위 밖 목록에 "에이전트 색 ↔ 고정 의미 색 근접(ΔE < 10)"을 숫자와 함께 남긴다. 받아들이지 않으면 해당 순번 토큰을 바꾼다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/security-design.md > 3절 "AC9.1.1 합격 시험 `meaning-colors.test.ts`" | 판정 방식이 정해져 있지 않다. hex를 대소문자 구분 없이 찾는다는 말이 없어서 `#C33D69` 같은 대문자 표기가 빠져나갈 수 있다. 토큰 이름 `colorChartsPaletteCategorical1`은 단어 경계 없이 찾으면 10~20번(모델 색)에도 걸린다. 오늘 `src/web`을 직접 훑으면 겹치는 곳은 허용 목록 두 곳(`GraphParts.tsx:24`, `u2.css:60`)뿐이다. 그래서 지금 오탐·누락은 없지만, 이 시험이 앞으로의 회귀를 지키는 장치라는 점에서 판정 방식이 중요하다 | 시험 정의에 적는다: hex는 대소문자 무시, 토큰 이름은 숫자 뒤 단어 경계(예: `Categorical1(?!d)`)로 찾는다. 판정 규칙을 확인하는 단언도 하나 둔다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/logical-components.md > 1절 "빈 상태 열한 자리" 행 / performance-design.md > 4절 묶음 어림 | logical-components.md는 "화면 파일 9개"라고 적었지만, 기능 명세 3절에 나오는 파일은 10개다(PeoplePage, ExplorerPage, ExplorerDetailPanel, SettingsPage, IntentListPage, DecisionFeed, DecisionSearchPage, TraceListPage, CostTable, SpaceDetailPage). 이 중 `ExplorerDetailPanel.tsx`는 `explorer-panel` 지연 묶음에 들어간다(vite.config.ts 102줄). 지연 묶음 어림에는 "`EmptyStateKit` + CSS"가 들어 있지만, `EmptyStateKit.tsx`가 가져오는 `visual-kit.css`는 진입이 이미 가져오는 공용 파일이라 진입 쪽에 남는다. 문구 수도 "약 26개"로 적혀 있지만, 새 제목 4개와 새 설명 11개를 ko·en으로 세면 30개다 | 파일 수를 10개로 고치고 `explorer-panel` 묶음 쪽 변경(경로 한도 30,720B 안)을 적는다. 어림에서 CSS는 진입 쪽으로 옮기고 문구 수를 고친다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability --stage nfr-design` | PASS (gaps 0, orphans 0, findings 0) | 추적표가 위 단계 NFR ID를 빠짐없이 덮는다 |
| 테마 색 직접 계산(node, 설치된 `styles.scoped.css`, BR80.3 절차, sRGB→XYZ(D65)→Lab→CIE76) | 대비 라이트 최소 3.01 / 다크 3.73, 모델과 ΔE 최소 11.24 / 10.76, 8색끼리 11.58 / 10.38, 값이 똑같이 겹치는 색 0 | NFR3.282 (a)(b)(c)를 만족한다. 다만 여유가 작다(대비 3.01). 고정 의미 색과의 근접쌍은 Minor로 적었다 |
| `src/web` 세 가족 hex 훑기(색 정의 두 파일 제외) | `GraphParts.tsx:24` `#c33d69`, `u2.css:60` `#2ea597` 두 건뿐. 토큰 이름 참조 0건 | 허용 목록 두 줄과 정확히 맞는다 |
| 코드 사실 확인 | `index.ts` 31줄의 `EmptyStateKit` 값 재내보내기 확인. 이 부품을 쓰는 곳은 `tests/u22-value-kit/web/EmptyStateKit.test.tsx`(직접 파일 경로)뿐. `CHART_CHUNKS`와 vite 그룹(우선순위 −2) 모양, PATH_TARGETS 47곳 확인 | 2절과 6절의 사실 주장이 맞다 |

### Summary

색·묶음·경계·커버리지 설계는 코드와 선례에 잘 맞고, 실측 수치도 요청자가 정한 조건을 만족한다. 중요한 문제는 하나다. 빈 상태 지연 경계가 모듈에 `lazy()`를 하나만 두면 첫 적재가 실패한 뒤 다시 적재하지 않는다. 이는 NFR6.281 및 U24·U25 선례와 어긋나므로 승인 전에 마운트마다 lazy를 만드는 방식으로 고칠 것을 권한다. 나머지는 Minor이고 READY 판정을 막지 않는다.

**Verdict:** READY
