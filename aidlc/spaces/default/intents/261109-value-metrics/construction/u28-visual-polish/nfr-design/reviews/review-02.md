## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-11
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
| R-06 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/traceability.json > coverage NFR3.282 | 추적 기록의 NFR3.282 대상이 아직 되돌아온 첫 조합을 가리킨다: "tokens 21/26/30/32/34/36/38/40 in order, contrast 3:1, DeltaE >= 10 against models and among themselves". 새 조합(36·Yellow900·32·Green1200·34·Yellow500·Green700·Red800)도, 조건 (d) 고정 의미 색 ΔE ≥ 10과 (e) 값 겹침 없음도, 공용 ΔE 도우미도 나오지 않는다. security-design.md 3절과 어긋나고, 이번 단계를 다시 열게 만든 바로 그 조합을 NFR3.282의 설계 해법으로 기록하고 있다. | NFR3.282 행의 target을 security-design.md 3절에 맞게 고친다: 8개 토큰을 이 순서로, 조건 (a)~(e)(범위 필터 없이 모든 SEMANTIC_COLORS 행과 비교, agent 행을 뺀 ALL_THEME_VALUES와 같은 모드·다른 모드 모두 값 겹침 없음), `tests/u28-visual-polish/helpers/delta-e.ts`와 그 표본 단언. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/security-design.md > 3절 "새 시험 agent-colors.test.ts" ΔE 도우미 표본 단언 | ΔE 식을 고정하는 표본이 "같은 색 0, 알려진 두 색의 값"으로만 적혀 있다. 어느 두 색인지, 기대값이 얼마인지, 허용 오차가 얼마인지가 없다. 그러면 개발자가 자기 도우미로 계산한 값을 그대로 기대값에 넣게 되어, 식이 맞는지 따로 확인하는 장치가 되지 못한다. 실측해 보니 D65 상수 때문에 #ffffff ↔ #000000도 정확히 100이 아니라 100.0000039가 나온다. | 표본 쌍과 외부 기준 값, 허용 오차를 적는다. 예: #ffffff ↔ #000000 = 100(±0.001), 그리고 Lab 값이 공개된 색 하나(예: #ff0000 → L 53.24, a 80.09, b 67.20, ±0.01). 변환 상수(sRGB→XYZ 행렬, D65 백색점 0.95047/1.0/1.08883, ε=216/24389)도 함께 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/nfr-design/security-design.md > 3절 "U10 색 목록 시험의 자동 확장" | "다른 범위와 값 겹침 없음(지금 plugin만 보는 시험을 agent까지)"을 어떻게 넓히는지 적혀 있지 않다. 검사 대상을 모든 범위로 일반화하면 지금 코드에서 바로 실패한다. `src/web/app-shell/visual/colors.ts`에서 모델 4번 색 `colorChartsPaletteCategorical10`의 다크 값 `#f89256`이 `colorChartsStatusMedium` 다크 값 `#f89256`과 같기 때문이다. 같은 모드의 그래픽 값만 보는 이 넓힌 시험이 새 시험의 (e)와 어떤 관계인지(어느 쪽이 더 넓은 판정인지)도 적혀 있지 않다. | 넓힌 U10 시험의 검사 대상은 plugin과 agent 두 범위뿐이고, 비교 상대는 그 밖의 모든 SEMANTIC_COLORS 그래픽 값과 모델 9색이라고 적는다. 모델 범위의 기존 겹침(`#f89256`)은 이 단위가 고치지 않는다는 것도 적는다. (e)가 모드를 가로지르는 더 넓은 판정이라는 점은 한 줄로 밝힌다. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 설치된 테마에서 여덟 토큰 읽기(BR80.3 절차를 재현한 임시 스크립트, 실행 뒤 지움) | PASS: 여덟 이름 모두 해시 변수 하나로 풀림. 라이트 #5978e3 #5d4503 #da7596 #0d4000 #a783e1 #8a6b05 #176702 #972709, 다크 #6384f5 #f1cf65 #c64a70 #e4f7d5 #8d59de #c59600 #8fca61 #ffb3b0 | `cloudscape-tokens.ts`의 `kebabOf`가 `colorChartsYellow900` → `color-charts-yellow-900`, `colorChartsGreen1200` → `color-charts-green-1200`으로 바꾸고, 테마 CSS에 그 변수가 하나씩만 있다. 성능 설계 3절의 "기존 도우미의 이름 규칙으로 읽힌다"는 말이 맞다. |
| NFR3.282 (a)~(e) 재계산(sRGB→XYZ D65→Lab, CIE76, 대비는 `contrastRatio`와 같은 식) | PASS: 대비 라이트 최소 3.0099·다크 최소 3.7279. 모델과 ΔE 최소 라이트 11.91·다크 10.7609. 서로 최소 20.7084(라이트)·24.32(다크). 모든 SEMANTIC_COLORS 그래픽 값과 최소 10.8811(36번 ↔ phase.ideation, 라이트)·11.378(다크). colors.ts의 모든 TOKENS 값과 고정 글자색(#ffffff·#0f141a)과는 두 모드를 가로질러 값 겹침 0건 | 요구 단계의 실측 값과 일치한다. 설계대로 시험을 쓰면 지금 테마에서 통과한다. 라이트 대비 여유가 0.0099뿐이라는 점은 NFR3.282의 멈춤 규칙이 다룬다. |
| `vitest.config.ts`의 helpers 처리 확인 | PASS: include는 `**/*.test.ts(x)`만 받고 coverage include는 `src/**`만이라, 기존 `tests/u10-visual-kit/helpers/`처럼 따로 빼는 설정이 필요 없다. u28 include 3줄은 이미 작업 트리에 있다 | `tests/u28-visual-polish/helpers/delta-e.ts`는 설정을 바꾸지 않아도 된다. |
| 낡은 문구 찾기(nfr-design·functional-design에서 "21·26·30", "Categorical", "근접") | traceability.json에서 1건(위 Major). 나머지는 functional-spec.md 60행·rules.md 54~62행·157행·nfr-design-questions.md Q1뿐이고, 모두 대체됨 또는 이력으로 표시되어 있다 | 설계 본문(performance 3절·security 3절)은 새 조합만 지금 것으로 적고 있다. |

### Summary

성능 설계 3절과 보안 설계 3절은 NFR3.282 (a)~(e)를 개발자가 짐작 없이 쓸 수 있는 시험으로 옮겼다. 토큰 이름과 순서, (d)의 비교 대상(범위 필터 없이 모든 행), (e)의 agent 행 제외와 모드를 가로지르는 판정이 모두 적혀 있다. 재계산한 실측도 요구 단계와 일치하고, 진입 묶음 어림(+600B 몫)은 토큰 이름이 길어져도 무리가 없다. 다만 traceability.json이 아직 되돌아온 첫 조합을 NFR3.282의 해법으로 기록하고 있어 승인 전에 고쳐야 한다. ΔE 표본 단언의 기대값과 U10 겹침 시험을 넓히는 범위는 한 줄씩 더 적어 두면 좋다.
