## Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-10T14:48:08Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/functional-design/rules.md > BR261.1 logic, 그리고 functional-spec.md > 5절 범위 밖 목록 | BR261.1의 합격 시험은 "세 가족의 색 값(라이트·다크 hex)이나 Cloudscape 토큰을 화면 파일이 직접 적는 곳 0건"을 확인하게 되어 있습니다. 그런데 `src/web` 전체를 세 가족의 토큰 값으로 훑어 보면 두 곳이 걸립니다. `src/web/u4-decisions-time/graph/GraphParts.tsx:24`의 사람 레인 색 `'#c33d69'`는 `phase.inception` 라이트 값(범주 2번)과 같고, `src/web/u2-ingestion/u2.css:60`의 스위치 배경 `#2ea597`는 `phase.construction` 라이트 값(범주 3번)과 같습니다. 두 곳 다 뜻은 다르고 이번 범위 밖(BR261.3)이지만, 값으로 판정하는 시험이라면 처음 돌릴 때 실패합니다. 실패를 피하려면 판정 방식을 바꾸거나 허용 목록을 둬야 하는데, 설계에는 둘 중 어느 쪽인지 정해져 있지 않습니다. 게다가 의사결정 그래프의 사람 레인 하나가 간트의 인셉션 페이즈와 똑같은 색이라서, FR9.1이 없애려는 "같은 색, 다른 뜻"이 화면 사이에 남아 있습니다. 이 점은 5절 목록에도 적혀 있지 않습니다. | BR261.1에 시험이 무엇으로 판정하는지 적어 주세요(예: `semanticColor()`/`var(--atlas-g-kind-*\|phase-*\|plugin-stage)` 참조와 토큰 이름을 찾고, hex 값이 겹치는 곳은 파일과 줄을 박은 허용 목록으로만 통과시키며 그 이유를 남김). 그리고 functional-spec.md 5절에 "그래프 사람 레인 `#c33d69` = 인셉션 페이즈 색", "설정 스위치 `#2ea597` = 컨스트럭션 페이즈 색"이 값으로 겹친다는 사실을 더해 Build and Test의 미룬 항목으로 넘겨 주세요. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/functional-design/rules.md > BR262.1 logic(21~24·26~30번 구간), 그리고 Assumptions | Q2 A는 "두 도넛이 색을 하나도 공유하지 않아 '같은 색 두 뜻'이 사라진다"는 이유로 추천됐습니다. 그런데 BR262.1이 보장하는 것은 토큰이 서로 다르다는 것뿐이고, 눈에 다르게 보인다는 보장은 없습니다. 설치된 Cloudscape 테마(BR80.3 읽기 절차, `body` 표와 `.awsui-dark-mode:not(#9)` 표)에서 값을 읽어 CIE76 ΔE를 재 보면, 범주 21~30번 후보는 모델 색과 같은 다섯 색상 계열(파랑·분홍·청록·보라·주황)에서 한두 단계 밝기만 다릅니다. 22번 `#a32952`와 모델 1번(7번 토큰) `#962249`는 ΔE 4.3(다크 5.0), 23번 `#0d7d70`와 모델 2번 `#096f64`는 ΔE 5.8, 24번 `#6b40b2`와 모델 3번 `#6237a7`는 ΔE 3.7입니다. 정해진 순서대로라면 에이전트 2~4번 조각이 바로 옆 도넛의 모델 1~3번 조각과 사실상 같은 색으로 보입니다. AC9.2.1(첫 세 조각 순서가 다름)은 글자 그대로는 통과하지만, 요청자가 고른 이유는 지켜지지 않습니다. 이 구간의 9개는 라이트·다크 대비 3:1을 모두 넘기 때문에(5.02~10.03:1) 대비로는 걸러지지 않고, 결국 이 9개가 그대로 정해집니다. 또 기존의 "다른 범위와 값이 겹치지 않음" 시험(semantic-colors.test.ts 70행, 지금은 plugin 범위만 봄)을 agent 범위까지 넓힌다는 말도 없습니다. | BR262.1에 "에이전트 색은 모델 색 9개 모두와 눈으로 구분된다"는 정량 기준을 더해 주세요(예: 라이트·다크 모두 ΔE 하한, 시험으로 확인). NFR 단계가 21~24·26~30번 밖(예: ΔE가 큰 36·38·40번 계열, 21·26·30번)까지 고를 수 있게 Assumptions의 구간 제한도 풀어 주세요. 그리고 BR262.3에 agent 범위의 값 겹침 금지 시험을 넣어 주세요. 고른 내용은 게이트에서 요청자에게 Q2의 이유와 함께 다시 보여 주세요. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/functional-design/functional-spec.md > 2.2 3번, 그리고 frontend-components.md > 2.2 | 인텐트 목록의 [필터 지우기]를 부품의 행동 버튼으로 옮긴다고 했습니다. 하지만 `EmptyStateKit`의 버튼 test id는 `empty-state-action`으로 고정되어 있고(EmptyStateKit.tsx:49), C43 `action`에는 test id를 넘길 자리가 없습니다. 그래서 지금 버튼의 `u3-intent-clear`(IntentListPage.tsx:308)가 없어지고, `tests/u3-hierarchy-people/web/intent-filters.test.tsx:81`이 깨집니다. BR263.4가 지키는 것은 감싸는 요소의 test id뿐입니다. 또 같은 표의 다른 빈 상태(`u3-intent-beyond`, [1쪽으로])를 부품으로 바꿀지도 정해져 있지 않습니다. | 기존 시험이 `empty-state-action`을 찾도록 바꾸고 이유를 남긴다(단언 수 유지)고 적어 주세요. `beyond` 상태는 이번에 바꾸는지, 5절 목록으로 넘기는지 적어 주세요. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/functional-design/rules.md > BR263.3 | 묶음 크기 계산이 빠져 있습니다. 문구 키는 화면이 지연 로딩이어도 각 접두사의 `messages.ts`(예: `src/web/u1-walking-skeleton/messages.ts`, `src/web/u9-traceability/messages.ts`)에 들어 있어 진입 묶음에 실립니다. Q3에 적힌 곳당 80~120B를 11곳에 곱하면 880~1,320B로, U28 몫(+600B, U25가 남긴 369B를 더해도 +969B)을 이미 넘을 수 있습니다. 여기에 에이전트 9색의 CSS 변수(라이트·다크 18개)와 `AGENT_COLORS`/`agentColor` 코드가 진입에 더해지고, `EmptyStateKit`도 처음으로 진입에 들어갑니다. 그러니 BR263.3의 "멈추고 다시 묻기"는 예외라기보다 거의 확실히 일어날 일입니다. 또 필수 3자리만으로 몫을 넘는 경우 어떻게 할지도 정해져 있지 않습니다. | 진입 묶음 증가 예상치(gzip, 문구·색·부품을 나눠서)를 적고, 필수 3자리만으로 몫을 넘으면 무엇을 할지(문구를 지연 묶음으로 옮기기 또는 U29 몫 재배분) 적어 주세요. 그러면 요청자가 게이트에서 이 질문이 올 것을 미리 알 수 있습니다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u28-visual-polish/functional-design/frontend-components.md > 1절 colors.ts, 2.1 | 에이전트가 빠지는데도 기존 이름 `ColorRange 'model-agent'`, `MODEL_AGENT_COLORS`, `modelAgentColor`(colors.ts:50, 208, 253)와 시험의 `'model-agent'` 범위 표시(semantic-colors.test.ts:55)를 어떻게 할지 적혀 있지 않습니다. `AGENT_COLORS`를 `ALL_THEME_VALUES`(colors.ts:223, semantic-colors.css 일치 시험의 원천)에 넣는다는 말도 없습니다. 이 목록에 빠지면 CSS와 TS가 같은지 확인하는 시험이 새 변수를 보지 못합니다. | `ColorRange`에 `'agent'`를 더하는 것, `AGENT_COLORS`를 `ALL_THEME_VALUES`에 넣는 것, 그리고 `model-agent` 이름을 `model`로 바꿀지 그대로 둘지(그대로 두면 이유)를 적어 주세요. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage functional-design | PASS: `{"pass":true,"gaps":[],"orphans":[],...,"findings_count":0}` | 추적표 구조에 빈 곳·고아 항목·잘못된 대상이 없습니다. |
| Cloudscape 테마 값 읽기와 대비·ΔE 계산(설치본 styles.scoped.css, node 한 줄 계산, 파일 쓰기 없음) | 범주 21~30번 모두 그래픽 대비 3:1 통과. 22·23·24번은 모델 7·8·9번 토큰과 ΔE 3.7~5.8 | 두 번째 Major의 근거입니다. 대비는 문제가 없고, 눈으로 구분되는지가 문제입니다. |
| `src/web`에서 세 가족 토큰 hex 값 찾기(grep) | GraphParts.tsx:24 `#c33d69`, u2.css:60 `#2ea597` | 첫 번째 Major의 근거입니다. 의미 참조로는 0건이 맞지만, 값으로는 2건이 겹칩니다. |

### Summary

빈 상태 11곳, 에이전트 전용 범위, 의미 색 고정은 경계와 계약(C43, C25) 안에서 구현할 수 있게 짜여 있습니다. Critical은 없고 Major는 2건이라 READY입니다. 다만 승인 전에 두 가지는 따져 보셔야 합니다. 첫째, BR261.1의 값 기반 합격 시험은 범위 밖 파일 두 곳에서 hex 값이 겹쳐 처음부터 실패하게 됩니다. 둘째, Q2 A가 약속한 "두 도넛이 색을 공유하지 않음"은 토큰으로만 지켜지고, 21~30번 구간의 일부는 모델 색과 눈으로 구분하기 어렵습니다.

**Verdict:** READY
