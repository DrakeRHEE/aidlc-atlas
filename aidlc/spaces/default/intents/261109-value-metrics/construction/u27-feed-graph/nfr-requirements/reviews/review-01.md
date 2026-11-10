**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T03:29:45Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/security-requirements.md > NFR10.271 | 여유 계산(709,610 − 703,720 = 5,890B)은 맞다(`scripts/check-bundle.mjs`의 `ENTRY_GZIP_LIMIT = 678_890 + 30_720`, U26 커밋 실측 703,720B). 그런데 이 여유를 U27 혼자 쓰는 것처럼 적었다. git 이력을 보면 같은 인텐트의 화면 단위 U24(L)·U25·U28이 아직 커밋되지 않았고, 이들도 같은 진입 묶음 여유를 나눠 써야 한다. 또 DecisionFeed·DecisionGraph는 `src/web/u4-decisions-time/register.ts`에서 정적으로 import되어 진입 묶음에 들어 있다. 그래서 "넘치면 지연 청크로 나눈다"는 대안이 FeedGroupRow·라벨 레이어에는 바로 쓰기 어렵다(인텐트 상세 화면 일부를 지연 청크로 떼어내야 한다). 수치 단위(gzip)도 적혀 있지 않다. | U27이 쓸 수 있는 진입 묶음 몫을 숫자로 정한다(예: gzip 기준 +1,500B 이하). 그 뒤 U24·U25·U28에 남는 여유를 함께 적는다. 넘칠 때 실제로 떼어낼 대상(예: 툴팁 계층만 지연 로드)과 그 방식이 진입 정적 경로에서 빠지는지 확인하는 방법을 적는다. "B"가 gzip 바이트임을 밝힌다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/security-requirements.md > NFR3.271 검증 열(getBBox 교차 검사) | Playwright Chromium에서 `page.evaluate`로 SVG `<text>`의 `getBBox()`를 읽는 일은 가능하므로 검사 자체는 실행할 수 있다. 다만 지금 문장만으로는 검사가 아무것도 걸러내지 못해도 통과할 수 있다. (1) 경계가 촘촘해 라벨이 실제로 하나 이상 숨는 데이터, (2) 잴 줌 상태(첫 화면과 확대 후), (3) 화면 폭이 정해져 있지 않다. 또 BR252.1은 글자 폭 상수로 추정한 박스에 여유를 더해 판정하는데, CI(Linux) 글꼴이 로컬보다 넓어 카드 높이 시험이 깨진 선례가 있다(`fcf8c1f` CI fixes). 여유 간격이 CI 글꼴 차이를 덮어야 한다는 조건이 요구에 없다. | NFR3.271(또는 NFR 설계로 넘길 고정 항목)에 다음을 적는다. 겹침이 생기는 시험 데이터와 화면 폭을 정한다. 숨은 라벨이 1개 이상이고 보이는 라벨이 2개 이상인지 먼저 단언해 검사가 헛돌지 않게 한다. 첫 화면과 확대 후 두 상태에서 ko·en 각각 보이는 라벨끼리 getBBox 교차 0건을 단언한다. 여유 간격은 GitHub Actions Linux 글꼴에서도 교차가 0건이어야 한다는 합격 조건을 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/performance-requirements.md > NFR1.272·NFR1.273 | "그래프 기존 렌더 예산"과 "기존 perf 스위트"가 무엇인지 적혀 있지 않다. 실제로 걸리는 한도는 `tests/u11-intent-detail/server/graph-perf.test.ts`(NFR1.11, applyRange 중앙값 로컬 30ms·CI 60ms)다. 이 파일은 perf 프로젝트가 아니라 u11 server 묶음에 있다. 라벨 가시성 계산을 applyRange 안에 넣으면 이 시간 측정 구간에 들어간다. 피드 묶음 계산에는 한도가 없다. | NFR1.273에 graph-perf.test.ts의 30/60ms를 그대로 지킨다고 적는다. 라벨 계산을 applyRange 안에 넣을지 밖에 둘지는 측정 구간에 영향이 있다고 밝힌다. NFR1.271에는 묶음 계산의 useMemo 의존에 필터를 넣지 않는다(필터를 바꿔도 다시 계산하지 않는다)는 확인 가능한 조건을 단다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/tech-stack-decisions.md > 라벨 가시성 계산 위치, 및 security-requirements.md > NFR9.271 | `src/web/u4-decisions-time/graph/layout.ts`는 지금 PATH_TARGETS에 없다(cluster.ts·viewport.ts만 있다). 라벨 가시성을 layout.ts 안에 넣는 갈래를 고르면, NFR9.271이 기대는 "신설 순수 파일 100%" 선례를 적용할 대상이 사라진다. 두 계산 모두 신설이고 u27 시험만으로 전체를 덮을 수 있다. 그래서 U26처럼 소유권을 기존 단위에 그대로 두는 경우와 달리, u27이 직접 소유하고 100%로 등재하는 쪽이 자연스럽다. | 라벨 가시성을 별도 순수 파일(예: `graph/label-visibility.ts`)로 둔다고 지금 정한다. feed-groups.ts와 그 파일을 u27-feed-graph 소유 100% 대상으로 올린다는 방향을 NFR9.271에 적는다. 정확한 줄 번호와 등재 방식만 NFR 설계에 남긴다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/traceability.json > NFR6·NFR7 N/A | NFR5 N/A는 타당하다(쓰기 없음). NFR7은 API 불변 부분만 보면 N/A가 맞다. 하지만 requirements.md NFR7에는 "화면 구조를 바꿔도 기존 시험 내용은 옮기고 단언 수를 유지한다"와 "시연 가이드 8장면은 그대로 동작한다"가 함께 들어 있고, 둘 다 이 단위에 해당한다(피드·그래프의 role=img·`<title>` 은퇴, 기존 `graph-a11y.test.tsx`의 `u4-graph-boundary` 기대값 변경). NFR6도 N/A로 두는 바람에 FD가 정한 "던지지 않음"(빈 목록, 사람·단위 값 없음, 경계 0개)이 요구에 남지 않았다. | NFR7을 OK로 바꾸고, 단언 수 유지(NFR9.271)와 시연 가이드 장면 중 피드·그래프가 나오는 장면이 그대로 동작하는지 확인하는 항목을 대상으로 건다. NFR6은 두 순수 계산이 빈 입력이나 값 없는 키에서도 던지지 않는다는 요구 한 줄(단위 시험 검증)을 더해 OK로 덮는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/security-requirements.md > NFR3.271 역할 구조 | 라벨 그룹(role=group)과 묶음 토글(button)의 역할은 적었지만, 포커스를 받는 히트 영역의 역할은 비어 있다. 역할 없는 SVG 요소에 tabindex와 aria-label만 달면 axe의 aria-prohibited-attr 류 위반이 날 수 있다. 등급 무관 0건 기준이라 한 건만 나와도 실패다. 기존 그래프 마크는 `role="button"`을 쓴다(DecisionGraph.tsx 479·514행). | 히트 영역의 역할(예: 기존 마크와 같은 button 계열)을 NFR3.271에 적는다. 또는 NFR 설계에서 반드시 정할 항목으로 명시한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-requirements/performance-requirements.md > NFR1.271 (근거 frontend-components.md) | NFR1.271과 tech-stack-decisions.md가 근거로 드는 frontend-components.md의 feed-groups.ts 절은 묶음 키를 "같은 (kind, stage, unit)"으로 적어, FD 검토 R-01에서 더한 personKey가 빠져 있다. BR251.1과 같은 문서의 FeedGroupRow 표에는 personKey가 있다. 코드 계획이 낡은 줄을 따라가면 사람 필터를 원자 단위로 적용할 때 남의 결정이 보이게 된다. | NFR1.271에 묶음 키가 (kind, stage, unit, personKey)라는 것(BR251.1)을 다시 적어 둔다. 코드 계획 승인 때 frontend-components.md의 그 줄이 아니라 BR251.1을 따르도록 한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| sensor-traceability (수동 대조) | 실행하지 않음: 스테이지가 정한 명령은 `--write-upstream`으로 파일을 고쳐 쓰므로, 검토자는 쓰기 없이 직접 대조했다 | upstream_ids가 NFR1~NFR11을 모두 담고 있다. OK 대상 id(NFR1.271~273, NFR2.271, NFR3.271, NFR4.271, NFR8.271~11.271)는 모두 성능·보안 파일의 실제 행과 맞는다. N/A의 타당성은 위 Minor 참조 |
| 진입 묶음 한도 대조 | `ENTRY_GZIP_LIMIT = 678_890 + 30_720 = 709,610` (check-bundle.mjs), 직전 실측 703,720B (커밋 7db0d56) | 여유 5,890B 산정은 맞다. 이 여유를 다른 단위와 나눠 써야 하는 점은 Major 참조 |
| 기존 코드 대조 | DecisionGraph.tsx 386–391행 `role="img"`·`<title>`, layout.ts `room` 잘림, applyRange useMemo 166행 확인 | FD의 은퇴 대상과 applyRange 재계산 경로 주장이 코드와 맞는다 |

### Summary

상속 주장(새 경로·쓰기·의존·계약 없음)은 FD와 기존 코드에 맞고, 추적도 빈칸이 없다. 승인 전에 따져볼 것은 두 가지다. 진입 묶음 여유 5,890B를 아직 남은 화면 단위들과 나눠 쓰는 계획이 없다는 점, 그리고 getBBox 교차 검사가 겹침이 생기는 데이터와 CI 글꼴 조건 없이 아무것도 걸러내지 못한 채 통과할 수 있다는 점이다. Critical은 0건이고 Major는 2건이라 판정은 READY다.

**Verdict:** READY
