## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-14
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/functional-design/functional-spec.md > 1절, 3절 자리 표 아래 설명, Assumptions & Open Questions; rules.md > BR461.1 | 숫자가 서로 맞지 않는다. 자리 표를 행마다 세면 부르는 곳은 31군데이다(병목 2, 몫 4, 폴더·카드 2, 상태 표 2, 나머지 25행에서 1씩). 그런데 본문과 BR461.1은 "33군데"라고 한다. "화면 구역 27곳"은 표 아래 설명으로도 맞지 않는다. 몫 4(막대 2 + 도넛 2), 카탈로그 2, 상태 표 2로 묶으면 구역은 25 + 3 + 1 + 1 = 30이다. 병목 "두 표"는 코드 위치가 한 곳이고 그릴 때만 두 번 나온다. 5절은 "부르는 곳 33군데가 LazyEmptyState로 그린다"를 화면 시험의 합격 기준으로 쓰므로, 코드 생성 단계에서 기준 숫자를 맞출 수 없다. | 코드 위치(파일:줄) 수와 그릴 때 나오는 수를 따로 세어 표로 다시 맞춘다. 그 숫자를 BR461.1, 5절 시험 범위, traceability.json에 한 가지로 쓴다. "27곳 = 구역 수"의 풀이도 표와 맞게 고친다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/functional-design/functional-spec.md > 3절 마지막 문단, Assumptions & Open Questions(청크 크기 가정); rules.md > BR463.1 | 진입 묶음 영향이 다뤄지지 않았다. 문구 표는 지연 청크에 있지만, 부르는 쪽 `LazyEmptyState` 호출은 진입에 있는 화면(조직 지정 2, 프로젝트 상세 2, 인텐트 목록, 탐색기, 문서, 병목·품질·조직·규칙 탭, 몫 막대, 타임라인·산출물 등 약 13~15곳)에 들어간다. 각 곳이 Box에서 컴포넌트와 props(`place`, `fallback`, `testId`)로 바뀌므로 진입이 커진다. 명세는 "진입에 들어가지 않는다"고만 쓰고 진입 증가분의 추정이나 한도 판단은 없다. 직전 U38 이후 CI 기준 여유는 약 4.8KB(709,610 - 704,790)이고, 팀 규칙은 진입 여유를 CI 숫자로 판단하게 한다. | 호출부 중 진입에 남는 곳과 지연 청크 안의 곳을 갈라 적는다. 진입 증가분의 추정치와, 이를 넘을 때의 대응(지연 청크 이동이나 호출 모양 줄이기)을 NFR 단계에서 정할 항목으로 명시한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/functional-design/functional-spec.md > 3절 #5, #11 test id 열 | 새 id `u8-bottleneck-empty`는 병목 탭의 두 표에 같이 쓰이고, `u5-share-empty`는 비용 화면의 막대 2개와 도넛 2개에 같이 쓰인다. 같은 화면에 같은 id가 둘 이상 생겨, 시험의 `getByTestId`가 다중 일치 오류를 낸다. | 표마다 id를 구분하는 방법(접미사 등)을 정하거나, 시험에서 `getAllByTestId`로 세겠다고 명세에 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/functional-design/frontend-components.md > 2절, 3절; functional-spec.md > 3절 #15, #18, #25 | 세 가지가 맞지 않는다. (1) 폴더 없음의 설정 링크와 사내 상태 표의 "카탈로그로" 링크는 `Link`(href, `followHandler`)인데, `LazyEmptyAction`은 `Button`을 그린다. 링크가 버튼으로 바뀌고 href와 새 탭 열기가 없어진다. 명세는 "이미 있던 행동만 옮긴다"고만 한다. (2) 탐색기 `u1.noDemo`는 `Box variant="h2"`라서 지금 h2 요소이다. 부품으로 바꾸면 이 제목이 없어지는데, 3절은 "화면의 제목 순서를 바꾸지 않는다"고 쓴다. (3) 호출 줄 번호가 한두 줄씩 어긋난다(예: DecisionGraph 384는 실제 385, AidlcStatusTab 64는 실제 66). | (1) 링크가 버튼이 되는 것을 허용할지 정해 명세에 적고, 링크 시험과 e2e의 기대값 변경 목록에 넣는다. (2) 3절 문장을 고치고 noDemo의 제목 요소가 없어지는 것이 괜찮은지 axe·제목 순서 시험으로 확인하도록 적는다. (3) 줄 번호는 코드 생성 단계에서 다시 확인하도록 "대략"이라고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/functional-design/functional-spec.md > Assumptions & Open Questions(`empty-states` 청크 약 3.2~3.6KB); rules.md > BR463.1 | 추정은 대체로 믿을 만하다. 새 설명 24쌍과 키를 따로 gzip하면 약 1.5KB이고, 청크 안에서는 지금 문구와 접두사를 공유해 더 줄어든다. 지금 청크는 2,006B이다(dist 실측 2,031B). 자리 id 24개가 더해지는 `empty-state-places.ts`의 증가분은 추정에 없다. 상단 추정 3.6KB도 한도 4,096B까지 약 500B 남아, 여유가 얇다. 한도를 넘을 때의 대응도 적혀 있지 않다. | 자리 id 증가분을 추정에 넣는다. 한도를 넘으면 문구를 줄일지, 한도를 요청자와 함께 고칠지를 NFR 단계 결정 항목으로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조(grep)로 각 호출 위치와 문구 키 확인 | 25행 모두 키가 실제 코드와 맞는다. test id는 기존 것이 맞고, 없다고 한 곳은 실제로 없다. 줄 번호는 한두 줄 어긋난다. | 자리 표의 키·test id·행동 위치는 믿을 만하다. |
| 슬롯 조사(Table·PieChart·LineChart `empty`) | ReactNode를 받는다. 도넛은 이미 `<Box>`를 넘긴다. | 부품을 그대로 넣을 수 있다. |
| `vite.config.ts` `empty-states` 청크 조사 | 청크는 EmptyStates.tsx, places, messages, EmptyStateKit만 포함한다. LazyEmptyState.tsx는 진입에 있고, `EmptyPlaceId`는 type 전용이다. | 지연 청크 안의 호출부가 `LazyEmptyState`를 쓰는 것은 문제 없다. 자리 id가 36개로 늘어도 type만 늘어 진입에는 영향이 없다. |
| 기존 시험 조사 | 명세가 든 시험 파일 목록이 실제와 맞는다. 추가로 찾은 `cost.spec`, `cost-charts.test`, `cost-page.test`의 "이 기간에는 비용이 없습니다"는 범위 밖인 `u5-empty-period`·`u5-charts-zero`를 보므로 바뀌지 않는다. | 바뀔 시험이 빠짐없이 식별되었다. |
| 백로그 영역 대조 | 백로그 행의 영역(그래프·간트·타임라인·산출물, 보고 탭 6, 비용 3, 거버넌스 4, 조직 배정, 프로젝트 상세, 검색 상자, 걸어 다니는 골격 목록)은 모두 표에 있거나 제외 이유가 있다. | 범위가 빠짐없이 덮였다. |

### Summary

설계의 골격은 건전하다. 기존 `LazyEmptyState` 부품을 그대로 쓰고, 제목은 지금 문구를 유지하며, 자리 id 묶음과 제외 4곳의 이유도 맞다. 긍정 톤을 조직 지정 "미분류 없음" 하나만 두는 선택도 맞다. 다만 호출부 개수가 서로 맞지 않고(31, 30, 33, 27), 진입 묶음 증가분을 다루지 않은 것이 구현 단계에서 문제가 될 수 있다. 이 두 가지를 고치거나 NFR 단계 결정 항목으로 명시하면 구현할 수 있는 설계이다.
