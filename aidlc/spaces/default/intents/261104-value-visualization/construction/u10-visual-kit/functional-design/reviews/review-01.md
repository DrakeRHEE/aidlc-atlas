## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR80.3, functional-spec.md > 1.2 색 값 지키기 | 설치본 CSS에서 "원천 토큰의 라이트·다크 값을 풀어 읽는다"고만 적혀 있어 그대로는 구현할 수 없다. 실제 파일(node_modules/@cloudscape-design/components/internal/base-theme/styles.scoped.css)을 보면 (1) 변수 이름에 해시가 붙어 있고(예 `--color-charts-palette-categorical-7-69rrtk`), 시험 목록의 `colorChartsPaletteCategorical7` 같은 camelCase 이름을 kebab 이름으로 바꾸고 해시를 떼는 규칙이 필요하다. (2) 값이 대부분 var 사슬이다(`categorical-7` 는 `var(--color-charts-pink-800-e6vuvv)`, 이 원색은 라이트 `#962249`, 다크 `#ffb0c8`). 다크는 사슬 끝의 원색이나 의미 토큰(`charts-status-positive`는 다크에서 다른 원색을 가리킴)을 덮어쓰므로, 다크 값은 "다크 블록을 라이트 위에 덮어씌운 뒤 사슬을 끝까지 푼 값"이어야 한다. (3) 같은 토큰이 여러 맥락 블록(flashbar, alert, top-navigation 등, 예 `color-text-status-success`가 6곳)에 다시 정의되어 있어, 파일에서 이름으로 단순 검색하면 엉뚱한 값을 집는다. 라이트는 `@layer` 안 `body {` 블록, 다크는 `@media not print` 안 `.awsui-dark-mode:not(#9)` 블록이라 선택자도 정해 줘야 한다. 이 절차 없이 구현하면 시험이 통과하지 못하거나(오탐), 값을 못 찾고도 통과하는(헛통과) 시험이 된다. | BR80.3에 값 읽는 절차를 적는다: 이름 변환·해시 제거 규칙, 읽을 블록(라이트 `body`, 다크 `.awsui-dark-mode` 최상위 블록)과 다른 맥락 블록은 무시한다는 것, var 사슬 풀이 순서(다크는 라이트 위에 덮어씀). 토큰을 못 찾거나 사슬이 안 풀리면 시험이 건너뛰지 않고 실패한다는 규칙도 더한다. 또는 파싱 대신 Playwright에서 Cloudscape가 실제로 계산한 변수 값을 라이트·다크로 읽어 비교하는 방식으로 바꾸고 그 쪽 시험 위치를 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR80.5, entities.md > ThemeColorValue, functional-spec.md > 1.1 | 라이트 값은 `:root`, 다크 값은 다크 class 아래에 둔다고 했지만 (a) `--atlas-…` 정의가 CSS 파일인지 TS 색 목록에서 만들어 주입하는지 정하지 않았다. CSS 파일을 따로 두면 TS 목록(일치·대비 시험이 읽는 쪽)과 CSS(화면이 쓰는 쪽)가 서로 다른 값을 가질 수 있고, 시험이 지키는 값과 화면이 쓰는 값이 달라진다. (b) "다크 class를 붙이면 계산된 변수 값이 다크 값" 시험은 vitest(jsdom)에서 믿을 수 없다. vitest.config.ts에 css 처리 설정이 없고 jsdom은 스타일시트의 사용자 정의 변수 계산을 제대로 하지 않는다. 시험 종류와 위치(vitest 대 Playwright)가 없으면 이 규칙은 시험 없이 남는다. (c) 다크 class 이름(`awsui-dark-mode`, 앱이 `applyMode(Mode.Dark)`로 body에 붙임)과 Cloudscape 다크 블록이 인쇄 때는 적용되지 않는다는 점(`@media not print`)도 적혀 있지 않다. | 변수 정의의 단일 출처를 정한다(TS 목록에서 `<style>`을 만들거나, CSS 파일을 두고 TS 목록과 같음을 확인하는 시험을 더함). BR80.5의 시험을 Playwright 끝-끝(라이트·다크 class에서 `getComputedStyle`로 변수 읽기)으로 옮기거나 jsdom에서 가능한 대체 확인으로 바꾸고, 다크 selector 이름과 인쇄 때 동작(그대로 둘지 라이트로 되돌릴지)을 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/entities.md > SemanticColor 속성 textVar·glyph, rules.md > BR80.2, BR80.4 | 뜻마다 `glyph`와 `textVar`가 필수이고 모든 `textVar`는 4.5:1이어야 하지만, 승인된 시안 표(design-system-mapping.md 2절)에는 이를 채울 수 없는 줄이 있다. 페이즈 5개는 범주색 그래픽 토큰만 있고(대비 3.01~5.01, Initialization과 Construction은 3.0대라 글자로 못 씀) 글자 토큰·기호가 없다. `series.value`(범주색 6)와 `neutral`도 글자 토큰이 없다. 그러면 BR80.4(글자 4.5 이상)와 BR80.2(색은 늘 기호와 함께)가 이 줄들에서는 그대로 지킬 수 없고, 구현하는 사람이 글자색을 추측해야 한다. 뜻 31개의 "뜻 → 원천 토큰(그래픽/글자) → 기호 → labelKey" 표 자체가 기능 설계에 없고 시안 표에 흩어져 있어, Q1 A로 옮겨 적을 값의 출처가 하나로 정해지지 않았다. | 기능 설계에 뜻 전체의 정의 표를 둔다(또는 시안 표를 정식 출처로 지정하고 빠진 줄을 채운다). 페이즈·`series.value`·`neutral`의 `textVar`(예 본문 글자색 토큰)와 기호 없음 허용 여부를 정하고 BR80.2와 entities.md의 필수 표시를 맞춘다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR80.6, BR80.1 | BR80.6의 제목은 "아홉째부터 기타"인데 논리는 index 9 이상(열째부터)을 기타로 한다. 범주색 7~10(4개)과 16~20(5개)은 아홉 색이라 논리가 맞고 제목과 시안 문장이 어긋난다. 또 BR80.1의 시험 "range가 겹치지 않음"은 range가 뜻마다 하나라 의미 없는 검사다. 실제 의도(한 범위는 한 뜻)는 같은 원천 토큰이 다른 범위에 쓰이지 않는다는 것인데, 시안은 `colorChartsStatusNeutral`을 상태(해당 없음)와 중립 두 범위에 함께 쓰므로 그대로 시험하면 실패한다. | 제목을 "열째부터"로 고치거나 논리를 맞추고 U13이 쓸 시험 벡터(index 8과 9)를 적는다. BR80.1의 시험을 "원천 토큰 → 범위"가 하나뿐이라는 검사로 다시 쓰고 허용하는 공유(상태 중립)를 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR81.2, entities.md > WeekWindow | `partial = endInstant < 그 주 다음 월요일 0시`는 endInstant가 항상 그 주 안에 있으므로 늘 참이어서 거짓 가지가 없다(계약 C24의 문장을 그대로 옮긴 것). 또 반환 순서(오래된 주부터인지)가 적혀 있지 않아 스파크라인 점 순서가 정해지지 않고, 엔티티에는 계약에 없는 `endMs`가 더해져 있다. 월요일 0시가 서머타임 건너뛰기로 없는 시간대(예 자정에 시계를 앞당기는 곳)의 처리도 없다. | partial이 거짓이 되는 조건을 정하거나(예 endInstant가 그 주의 마지막 ms) "마지막 주는 항상 partial"로 단순화한다. 오름차순을 명시하고, `endMs`는 파생 필드임을 적거나 뺀다. 월요일 0시가 없을 때는 그날 첫 유효 시각을 시작으로 한다는 한 줄을 더한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR81.1 | AC2.1.2 고정 입력(승인 2h + 질문 1h, 30분 겹침)은 합집합이 2.5h로 나와 규칙이 이 값을 맞춘다(확인함). 그러나 규칙은 (a) 답 전에 질문이 하나도 없을 때(기존 코드는 이전 결정 또는 실행 시작으로 대신함), (b) 질문 하나에 답이 여러 건 달릴 때(마지막 질문 시각이 같아 두 번째 답 구간이 첫 답 이후의 시간을 포함해 과대 계산될 수 있음), (c) 사람이 아닌 결정으로 닫힌 승인 대기를 세는지를 정하지 않았다(기존 `waitsOfRun`은 사람이 닫은 대기만 줄로 만들지만 `runWaits`는 모두 센다). `isHumanDecision`·`eventsByRun`도 segments.ts 안 비공개라 새 함수가 같은 파일에 있어야 한다. | (a)~(c)의 처리를 한 줄씩 적고 시험 벡터에 넣는다. 새 함수를 segments.ts에 두고 index.ts에서 내보낸다고 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR83.3, BR83.4 | BR83.4는 axe의 "지금 serious·critical만 세는 설정"을 하나인 것처럼 적었지만 실제로는 tests/e2e 아래 8개 파일(u1 skeleton, u2 ingestion, u3 hierarchy, u4 decisions, u5 cost, u6 governance, u7 demo, u8 reports 각각)에 같은 필터가 복사되어 있고 공용 도우미는 없다(helpers에는 csp.ts뿐). "드러난 위반을 고친다"의 범위도 정해진 목록이 없다. BR83.3은 `PATH_TARGETS` 소유자를 "정리한다"고만 적었다. 시간 규칙 경로(`src/shared/time-rules/**`)의 소유자가 u4 한 칸뿐이라 U10 범위 실행에서 이 95% 기준이 걸리지 않거나 다른 단위가 걸린다. | BR83.4: 필터를 공용 도우미 하나로 모으고 각 spec이 쓰게 한다고 적고, 위반이 많을 때의 상한이나 처리 순서(이 단위에서 못 고치는 것은 요청자에게 보고)를 정한다. BR83.3: 소유자를 한 칸에서 여러 단위(목록)로 바꾼다고 구체적으로 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261104-value-visualization/inception/refined-mockups/design-system-mapping.md > 2절 (참조: construction/u10-visual-kit/functional-design/rules.md > BR80.3) | 승인된 시안은 "라이트·다크 값은 Cloudscape가 바꿔 준다"와 "토큰으로만"이라 했는데 Q1 A로 값을 옮겨 적는 방식으로 바뀌었다. 기능 설계에 이 변경이 시안 문장을 대체한다는 설명과, 옮겨 적은 값은 Cloudscape의 런타임 변경(compact 모드 등)을 따라가지 않는다는 점이 없다. | BR80.3 또는 기능 명세에 한 줄 메모를 더한다(시안 2절 문장 대체, 옮긴 값은 시험이 지킴). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 읽기 확인: segments.ts의 runWaits, mergeIntervals, isHumanDecision | AC2.1.2 입력에서 승인 2h와 질문→답 1h(겹침 30분)의 합집합은 2.5h | BR81.1은 AC2.1.2를 맞춘다. 빠진 가장자리 규칙은 Minor로 보고했다 |
| 읽기 확인: styles.scoped.css | 토큰이 var 사슬이고 다크는 별도 블록, 같은 토큰이 여러 맥락 블록에 중복 | BR80.3 시험 절차 미비를 Major로 보고했다 |
| 읽기 확인: vitest.config.ts, tests/e2e | 단위 인식 정규식은 한 자리 숫자만 받고, axe 필터는 8개 파일에 복사됨 | BR83.3의 방향은 맞다. BR83.4는 가정이 틀려 Minor로 보고했다 |
| 읽기 확인: slots.tsx, shell-context.tsx | SLOT_OWNERS 모양과 applyMode 위치는 BR83.1과 BR80.5의 가정과 같다 | 이상 없음 |
| 읽기 확인: traceability.json | 상위 AC는 AC3.2.1과 AC3.2.2뿐이고 나머지 규칙은 역방향 N/A로 근거가 적혀 있다 | 이상 없음 |

### Summary

색 일치 시험(BR80.3)의 값 읽기 절차, 변수 정의의 단일 출처와 다크 전환 시험 위치(BR80.5), 모든 뜻을 덮는 색 정의 표(페이즈·한 줄 값·중립의 글자색과 기호)가 비어 있어 Major가 셋이라 NOT-READY다. 시간 규칙(BR81.1, 81.3, 81.4)과 추적 대응, 계약과의 방향은 대체로 맞다. 이 리뷰는 조언용이므로 요청자가 승인 전에 이 셋을 반영할지 정하면 된다.

NOT-READY
