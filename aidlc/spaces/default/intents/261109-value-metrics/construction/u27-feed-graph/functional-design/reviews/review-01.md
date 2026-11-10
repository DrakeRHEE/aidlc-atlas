**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T03:20:57Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/rules.md > BR251.1 · BR251.3 (사람 필터의 묶음 원자 적용) | 묶음 키는 (kind, stage, unit)뿐이고 사람(personKey)은 들어 있지 않다. 그런데 BR251.3은 사람 필터를 묶음 단위로 원자 적용한다. 같은 단계에서 두 사람이 번갈아 답한 답변 묶음(서버 `events.ts`의 `QUESTION_REPLIED`/`QUESTION_ANSWERED`는 사람마다 `human(cloneId)`)에 사람 필터 X를 걸면, Y의 답변까지 묶음째 보이고 접힘 줄 건수도 Y의 답변을 센 값이 된다. 지금 `DecisionFeed.tsx`의 `person === ALL \|\| e.personKey === person`은 남의 줄을 한 줄도 보이지 않는다. 그래서 이 설계는 W1.7·AC8.2.3의 "사람 필터 유지"와 맞지 않는다. 범위(사람 결정만/전체) 필터는 이 문제가 없다. 묶을 수 있는 종류 안에서는 isHumanDecision 결과가 종류마다 같기 때문이다(answer는 늘 human·a, review는 RV, answer-record는 letter null). | 묶음 키에 personKey를 넣어 (kind, stage, unit, personKey)가 연속일 때만 묶는다. 그러면 사람 필터를 묶음째 적용해도 결과가 정확하다. 다른 길도 있다. 사람 필터가 켜져 있으면 묶음 안에서 통과한 줄만 보이고 건수도 그 줄만 세도록 규칙을 정하는 것이다. 어느 쪽이든 BR251.1·BR251.3·AC8.2.1의 갱신 문구와 questions 가정 1에 반영한다. 범위 필터가 묶음 안에서 늘 같은 결과를 낸다는 점도 근거로 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/frontend-components.md > FeedGroupRow > 접힘 줄 (KindBadge 재사용) | answer-record도 묶음 대상인데, 접힘 줄 표기가 "종류 배지(KindBadge 재사용)"로 되어 있다. `DecisionKind.tsx`의 KindBadge는 `event.letter === null`이면 아무것도 그리지 않는다. answer-record는 서버가 `letter: null`로 만든다. 그래서 답변 기록 묶음의 접힘 줄은 배지 없이 "N건 — 단계"만 남아 무엇이 묶였는지 알 수 없다. 기존 RowHeader도 바로 이 이유로 answer-record에만 `u4.feed.answerRecord` 문구를 따로 쓴다. | 답변 기록 묶음의 접힘 줄 표기를 정한다. 예를 들어 배지 대신 `u4.kind.answer-record` 문구를 쓰고, 스크린 리더 문장도 "답변 기록 N건, 단계, 접힘/펼침"으로 맞춘다. answer-record를 묶음 대상에서 빼는 것도 방법이다. 결정은 BR251.2와 FeedGroupRow 표에 함께 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/functional-spec.md > W1.1 · W1.4 (필터 전 판정과 기본 범위 '사람 결정만') | 묶음은 범위 필터를 걸기 전 목록에서 만든다. 그래서 기본 화면(사람 결정만)에서 보이지 않는 RV나 answer-record 한 건이 같은 단계 답변 사이에 끼면 답변 묶음이 끊긴다. 그러면 기본 화면에 "a 5건 — 단계 / a 3건 — 단계"처럼 이름이 같은 묶음이 바로 이어 나온다. 목업 R-08은 종류 필터만 예로 들었다. 늘 켜져 있는 기본 범위에서 이렇게 보이는 것을 의도했는지 설계에 적혀 있지 않다. | 기본 화면에서 이름이 같은 묶음이 붙어 보일 수 있다는 점을 의도한 결과로 적고 시험 예시에 넣는다. 의도한 결과가 아니라면 범위 필터만은 묶기 전에 적용하는 등 규칙을 고친다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/functional-spec.md > W1.6 · 상태 전이 / rules.md > BR251.4 · BR251.5 | 묶음의 펼침 상태를 무엇으로 구분하는지(지금 `toggled`는 eventId가 키)와 `targetIndex`·`notFound` 판정의 기준이 이벤트에서 표시 줄로 바뀐다는 점이 "기존 규칙대로"로만 적혀 있다. 묶음을 펼칠 때 그 안의 대상 줄(ExpandableSection)도 기존 BR30.3처럼 펼쳐진 채 시작하는지도 적혀 있지 않다. | 묶음 키를 정한다(예: 첫 이벤트 eventId). 대상 위치는 "대상을 담은 표시 줄의 순번"으로 정의하고, 묶음 안 대상 줄도 펼친 채 시작한다는 점을 BR251.4·BR251.5에 한 줄씩 더한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/functional-spec.md > W2.3 · W3.1 (라벨 히트 영역·툴팁) | 지금 경계는 `DecisionGraph.tsx`에서 `<g role="img" aria-label>` 아래 `<title>`이 붙은 구조다. role=img 안에 포커스 받는 히트 영역을 넣으면 접근성 트리에서 하위 요소가 무시되고, axe가 중첩 상호작용 위반으로 잡을 수 있다(등급과 상관없이 0건이 기준). 남겨 둔 `<title>`의 브라우저 기본 툴팁도 새 툴팁과 겹쳐 뜬다. 문서에 "레인·마크…불변"만 있고, 경계 `<g>`의 역할을 바꾸는지와 `<title>`을 없애는지는 적혀 있지 않다. | 라벨 포커스 그룹의 역할 구조(예: 그룹 role=group + 히트 영역 role=button 또는 img+tabIndex)와 기존 role=img·`<title>`을 정리하는 방식을 frontend-components의 그래프 라벨 표에 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/rules.md > BR252.4 (포커스 그룹과 줌·이동) | 경계 목록은 줌·이동·미니맵마다 `applyRange`→`rangeBoundaries`로 다시 계산된다. 그런데 포커스 그룹의 현재 경계(roving 위치)가 범위 밖으로 나갔을 때 어디로 옮기는지, 툴팁을 닫는지, 마크에 있는 줌 단축키(- + [ ] 0)를 라벨 그룹에서도 쓰는지가 정해져 있지 않다. | roving 위치를 잃었을 때의 대체 규칙(예: 범위 안 첫 경계)과 범위가 바뀔 때 툴팁을 닫는다는 점, 라벨 그룹에서 단축키를 쓰는지를 BR252.4에 더한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/rules.md > BR252.1 (추정 박스로 판정한 겹침 0건) | 가시성 판정은 기존 글자 폭 상수(`BOUNDARY_CHAR = 6.6`, 글자 크기 12)로 추정한 박스로 한다. 실제 글꼴 폭이 추정보다 넓으면(넓은 글자, ko 단위 이름 등) 그린 결과는 겹치는데 계산상으로는 "0건"으로 나올 수 있다. AC8.1.1은 실제 바운딩 박스가 교차하지 않아야 통과한다. | 추정 박스에 여유(간격)를 더하는 규칙을 둔다. 합격 확인은 끝-끝 시험에서 실제 `getBBox` 교차 0건(ko·en)으로 한다고 명시한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/functional-design/traceability.json > reverse (BR251.3, BR251.5) · functional-spec.md > 상류 AC 갱신 AC8.2.1 | BR251.3(필터 유지)과 BR251.5(페이지 동작 유지)는 FR8.3/AC8.2.3을 직접 구현하는데 reverse N/A로 분류됐다. 또 목업 Q5 A는 "단계나 종류가 바뀌면 끊김"인데, AC8.2.1 갱신 문구는 '단위'를 묶음 키에 더했다. 그런데 이 확장이 FD 결정(가정)으로 기록돼 있지 않다. | BR251.3·BR251.5를 AC8.2.3 coverage target으로 옮긴다. 단위를 키에 넣은 이유(같은 단계라도 단위가 다르면 다른 작업)를 questions 가정에 한 줄 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (스테이지 정의에 검토자용 검증 도구 없음) | 실행하지 않음 | traceability 센서는 단계 산출 쪽에서 돈다. 이 검토는 산출물과 기존 코드(`DecisionFeed.tsx`, `DecisionGraph.tsx`, `layout.ts`, `DecisionKind.tsx`, `segments.ts`의 isHumanDecision, 서버 `timeline/events.ts`)를 직접 대조했다. |

### Summary

계약은 새로 생기지 않는다는 주장이 맞고(contract-summary에 U27 항목 없음, 문구 키도 web-u4 `messages.ts` 안), FR8.4 제외 처리와 AC8.1.2 갱신도 목업 Q6·R-09와 맞다. 대신 사람이 승인 전에 정해야 할 것이 두 가지다. 묶음 키에 사람이 없어 사람 필터를 원자 적용하면 남의 결정이 섞여 보인다는 점, 그리고 답변 기록 묶음의 접힘 줄에는 배지가 그려지지 않는다는 점이다. 나머지는 코드 계획 전에 한 줄씩 보태면 되는 작은 항목들이다.

**Verdict:** READY
