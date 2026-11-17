## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR437.2 (leverage 행과 "히어로 카드는 라벨 줄 안에 단추를 둔다" 문장) | 표는 지렛대(leverage)를 "대시보드 히어로의 지렛대 줄"에 붙인다고 하지만, 본문은 라벨 줄 자리(HeroMetricCard·MetricCard 라벨 옆 선택 속성)만 정한다. 지금 코드에서 지렛대 줄은 사람 차례 카드의 secondary 줄이다(`src/web/u8-reports-analytics/HeroSlot.tsx` `leverageLine`). 그 줄의 보이는 글자는 `aria-hidden` 안에 있고, 줄은 `.atlas-metric__one-line`(`overflow:hidden`, 말줄임)으로 잘린다. 이 줄 안에 단추를 넣으면 보조기기에서 숨고 말줄임에 잘린다. AC11.1.1이 이 용어("사람 N시간 → M시간 분량 · ×K")를 이름으로 든다. 지금 설계로는 개발자가 이 용어의 단추 자리를 정할 수 없다. 또 사람 차례 카드 하나에 단추가 둘(human-turn, leverage) 생기는데, 둘의 자리와 접근 이름 차이도 적혀 있지 않다. | 지렛대 단추를 둘 자리를 정한다. 예를 들면 secondary 줄 바깥의 별도 칸이나 `aria-hidden`·말줄임 밖의 줄 끝 고정 자리다. 풀이는 지렛대 줄이 없는 상태(value null, 지렛대 말할 수 없음)에서는 단추도 없다고 적는다. 접근 이름이 '사람 차례 풀이'와 '지렛대 풀이'로 갈리게 하고, U38 높이 시험(136px)에 이 칸을 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR437.1·BR437.2, entities.md > GlossaryTerm | 접근 이름은 '{이름} 풀이'인데 GlossaryPopover의 속성은 `{ termId }`뿐이다(C61). 용어집 엔티티에는 화면 이름이 없고(BR436.1 표에만 있음), 표는 진입에 넣을 수 없다. 이름이 어디서 오는지 정해져 있지 않다. 라벨 옆 자리는 `aria-labelledby`가 가리키는 `<span id={labelId}>`(HeroMetricCard) 바깥에 있어야 영역 이름이 안 바뀌는데, 그 점도 적혀 있지 않다. 로딩·오류 틀(`Frame`)에도 단추가 들어가는지 정하지 않았다. | 이름은 호출하는 쪽이 이미 가진 라벨 문구를 넘기는 것으로 정하거나 진입 문구 여섯 개를 두는 것으로 정하고, 진입 몫(+400B)에 넣는다. 단추는 `labelId` 스팬 밖에 두고, 로딩·오류 상태에서는 어떻게 하는지 한 줄로 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR437.1 | "Cloudscape Popover, info 아이콘, `variant` inline"은 Popover의 속성이 아니다. 기존 선례는 `triggerType="custom"` 안에 info 아이콘 `Button`을 두는 것이다(`DeltaChip.tsx`). Popover는 진입에 이미 있어 진입에 단추만 두는 것은 실현 가능하다. | 문구를 선례(`triggerType="custom"`, inline-icon `Button`, `dismissButton={false}`)로 고친다. 풀이 안의 [다시 시도] 단추가 Tab 순서에 드는지도 e2e 판정에 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR438.3, BR438.1 | 브리핑 근거 줄은 "{출처 이름} · {대상 이름}: 값 (출처)" 모양이다(`BriefingSentence.tsx`). `label`은 지표 이름이 아니라 대상 이름이다. 규칙의 "근거 줄의 라벨 옆"이면 대상 이름 옆에 풀이가 붙는다. 또 `u4.aggregate.waitHours`(시간 값)에 human-turn(전체 경과 가운데 대기의 몫)을 붙이면 근거 줄은 시간으로 보이고 풀이는 비율을 말한다. | 단추를 출처 이름(`briefing.source.*` 문구) 옆에 둔다고 고친다. waitHours → human-turn의 단위 어긋남은 풀이 글자를 손보거나, 대응 표에서 빼거나, 어긋남을 받아들인다고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR435.1 | 링크를 `/spaces/{spaceKey}`로만 적었다. 스페이스 키는 `projectKey/space name`이라 `/`가 들어가고, `spaceHref`는 인코딩한다(`src/web/u3-hierarchy-people/paths.ts`). 그런데 u11 화면은 u3 슬롯 헬퍼 외에 u3 파일을 가져오지 못한다(`eslint.config.js`의 `u11ScreenBoundary`). | 카드가 `encodeURIComponent`로 경로를 직접 만들고 인코딩 시험(키에 `/`)을 둔다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR431.1, BR433.1 | 특이점 서비스는 완료·보관 인텐트만 뺀다(`inFlight` 필터). 그래서 `other` 상태 인텐트의 특이점도 스페이스 버킷에 들어간다. BR431.1은 in-progress만 센다. 그래서 막힘 0인데 첫 특이점이 `other` 인텐트의 것일 수 있다. blocked ≤ inProgress는 막힘을 in-progress 인텐트 키 집합으로 거르면 늘 성립한다(대상이 인텐트면 `target.key`, 단계면 `target.intentKey`로 찾을 수 있다). 이 불일치는 적혀 있지 않다. | `other` 인텐트의 특이점을 첫 특이점에서도 뺄지 그대로 둘지 정하고 시험에 넣는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/functional-spec.md > 3.1 | 팀 상황은 인텐트 목록(`listIntents`)이 필요한데, 지금 서비스의 따뜻한 경로(메모 적중)는 `listIntents`를 부르지 않는다. 새 경로가 매 요청 `listIntents`를 기다리면 스냅샷 일관 확인이 한 번 더 필요하다. 인텐트 목록 응답에는 스냅샷 id가 없다. | 새 경로의 일관 확인 방식(응답 뒤 `store.get()` 비교)과 스페이스별 수를 메모에 둘지를 적는다. 응답 시간은 NFR 설계에서 U32 한도에 맞춘다고 이미 열려 있다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR436.3, BR434.1 | (1) 표지 상수를 "표 파일에 둔다"고만 적으면 미사용 상수는 번들에서 빠져, 진입 검사가 늘 통과할 수 있다. 선례(`atlas-token-table-v1`)는 표 안의 값이다. (2) 정렬 3단계는 "코드 포인트 순"인데 기존 `compareAnomalies`는 `<` 비교(코드 단위)다. | (1) 표지를 용어집 표 객체 안의 값으로 두고, `glossary` 청크에 표지가 있음을 확인하는 시험도 둔다. (2) 비교 기준을 하나로 맞춰 적는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u43-space-status-glossary/functional-design/rules.md > BR438.1 | `termId`는 모델이 받는 사실 묶음에 들어가고 문자열 필드이다. 계약 C55의 "문자열 필드 허용 목록 밖 0건" 시험과 해시 직렬화에서 필드 위치가 정해져 있지 않다. 판 3으로 올리면 이미 캐시된 브리핑이 모두 한 번씩 다시 만들어진다(실제 모드에서는 모델 호출 비용). 토큰은 사실 150개 한도에서 약 1,200개 늘어 NFR 입력 한도 안이다. | 허용 목록 시험이 `termId`(용어집 id 집합만)를 포함하도록 적고, 직렬화 위치를 정한다. 올림 뒤 한 번 다시 만드는 비용을 코드 요약에 남긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 검증 도구 | 이 단계 정의에 도구 없음, 실행하지 않음 | 교차 참조는 코드와 계약을 직접 대조했다. 출처 대응 표의 일곱 출처는 `FACT_SOURCES`에 모두 있다. 수용 기준 아홉은 traceability.json과 규칙에 모두 덮인다. 청크 한도(`anomalies` 16,384B, 현재 약 3,420B)와 진입 여유(약 4.6KB)는 이 설계의 추가분이 들어간다. |

### Summary

계산과 계약은 현재 코드와 맞는다. 막힘은 `target.key`·`target.intentKey`로 판정할 수 있고, `compareAnomalies`가 동점까지 전체 순서를 주며, 완료 수는 팀 상세의 상태 묶음 필터와 같다. 대시보드 히어로의 지렛대 줄에 풀이 단추를 둘 자리가 정해져 있지 않다는 Major 1건이 구현 전에 정해져야 한다. 나머지 Minor 8건은 구현이 막히지 않는 정리 사항이다.
