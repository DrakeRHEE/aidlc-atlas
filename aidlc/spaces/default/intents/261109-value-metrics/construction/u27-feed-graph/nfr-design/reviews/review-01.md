**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T03:37:24Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-design/security-design.md > 품질 게이트 > PATH_TARGETS 줄 (같은 표기: logical-components.md > `feed-groups.ts`·`label-visibility.ts`·`vitest.config.ts` 행) | 설계는 신설 순수 2파일을 PATH_TARGETS에 "100%·소유 u27"로 등재한다고 적었다. 그런데 지금 `vitest.config.ts`의 PATH_TARGETS 항목은 `[glob, owners]` 두 칸뿐이고, `pathTargets()`가 모든 경로에 `{ lines: 95 }`를 고정으로 준다(132~139행). 경로마다 100%를 적을 자리가 없다. U22·U23의 신설 순수 파일도 95% 기준 항목으로만 등재됐고, "100%"는 측정값이었다. 이 설계대로라면 구현자는 (a) 기존 선례대로 95% 항목만 더하고 100%는 측정값으로 기록할지, (b) 튜플에 기준값 칸을 더해 `pathTargets()`와 설정 시험을 고칠지 추측해야 한다. (b)는 설정 형식을 바꾸는 일이라 이 단위의 범위를 넘을 수도 있다. NFR9.271이 "정확한 등재 형식은 NFR 설계"라고 넘긴 바로 그 결정이 아직 비어 있다. | 등재 형식을 하나로 정해 적는다. 예: "기존 형식 `['src/web/u4-decisions-time/feed/feed-groups.ts', ['u27-feed-graph']]`으로 95% 기준 등재, 100%는 code-summary의 실측 커버리지로 확인". 기준 자체를 100%로 강제하려면, 바뀌는 튜플 형식과 `pathTargets()`·설정 시험 갱신 범위를 함께 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-design/performance-design.md > 라벨 가시성 계산 > 호출 위치 | "layout.boundaries를 받아 한 번 계산"이라고만 적었다. 하지만 지금 라벨 글자는 렌더 단계에서 `stageText(t, b.stage, b.unit)`로 만들고(DecisionGraph.tsx 383행), 추정 박스 폭은 그 글자(ko·en에 따라 다름)와 글자 크기(`fontSize={12}`)에 달려 있다. 입력이 boundaries뿐이고 memo 의존이 layout뿐이면, 언어만 바뀌고 layout은 그대로일 때 낡은 가시성 결과가 남아 en 라벨이 겹칠 수 있다. | label-visibility 함수의 입력을 (경계 x 좌표, 현지화된 표시 이름, 글자 크기·여유 간격 상수)로 적는다. DecisionGraph의 호출 memo 의존은 layout과 언어(또는 이름 목록)로 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-design/security-design.md > 접근성 구조 > getBBox 교차 검사 설계 | "숨은 라벨 ≥1·보이는 라벨 ≥2" 선단언이 첫 화면에만 걸리는지, 확대 후에도 걸리는지 적혀 있지 않다. 확대하면 경계 사이가 넓어져 숨은 라벨이 0개가 될 수 있다. 그래서 상태마다 선단언하는 구현은 데이터에 따라 실패하고, 확대 후 보이는 라벨이 1개 이하이면 교차 검사가 헛돈다. 데이터 후보는 실제로 있다. 15단계·2,000점의 `tests/u11-intent-detail/fixtures/big-intent.ts`를 `graph-zoom.spec.ts`가 임시 작업공간 방식으로 이미 쓰고 있다. 그러니 데이터를 코드 계획으로 미룬 것은 위험이 낮다. | 선단언 범위를 적는다. 예: 숨은 ≥1은 첫 화면, 보이는 ≥2는 두 상태 모두. 데이터 후보로 big-intent fixture(또는 같은 임시 작업공간 방식)를 이름으로 적어 코드 계획이 확인만 하게 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-design/traceability.json > coverage NFR4.271·NFR11.271 | NFR4.271의 대상은 "logical-components.md 시험 행 (지어낸 데이터·기존 fixture)"인데, logical-components.md 시험 행에는 지어낸 데이터·fixture라는 말이 없다(security-design.md에만 "데모 인텐트 또는 fixture"가 있다). NFR11.271의 대상은 "공용 색 변수"인데, 설계 문서 어디에도 `--atlas-g-*`가 나오지 않는다. 대상이 가리키는 내용이 설계에 없으니, 이 두 요구는 실제로 설계 해법이 없는 셈이다. | logical-components.md 시험 행에 "시험 데이터는 지어낸 값(기존 데모·fixture 재사용, NFR4.271)"을 적는다. 라벨 레이어·히트 영역·툴팁의 색은 `--atlas-g-*` 공용 변수만 쓴다는 줄을 더한다(NFR11.271). 또는 traceability 대상을 실제 위치로 고친다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-design/logical-components.md > `tests/u27-feed-graph/` 행 비고 | web 프로젝트 include에 `tests/u27-feed-graph/web/**/*.test.tsx`와 `**/*.test.ts`를 둘 다 넣겠다고 했다. 지금 설정의 web 프로젝트(jsdom)는 `.test.tsx`만 받고, 화면 쪽의 순수 `.ts` 시험은 server 프로젝트(node)에 등록하는 것이 선례다(`tests/u22-value-kit/web/**/*.test.ts`, `tests/u4-decisions-time/web/**/*.test.ts` — vitest.config.ts 154·184행). 선례와 다른 배치이고, 설정 시험이 include 모양을 확인한다면 그 기대값에도 걸린다. | 선례대로 순수 2파일 시험(`.test.ts`)은 server 프로젝트에, 렌더 시험(`.test.tsx`)은 web 프로젝트에 등록한다고 고쳐 적는다. 다르게 하려면 그 이유를 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u27-feed-graph/nfr-design/logical-components.md > 기존 시험 (갱신) 행 | 갱신 대상으로 그래프 쪽(`u4-graph-boundary`, graph-a11y.test.tsx 114~132행 — `<title>`·'…' 잘림·role=img 단언)만 구체적으로 적었다. 그런데 피드 묶음은 피드 줄 testid를 쓰는 기존 시험에도 닿는다. `u4-feed-head`/피드 줄을 참조하는 파일은 web 시험 4개(tests/u4-decisions-time/web/detail.test.tsx, tests/u11-intent-detail/web/feed-default.test.tsx·detail-tabs.test.tsx, tests/u14-polish-fixes/web/kind-badge.test.tsx)와 e2e 3개(decisions.spec.ts, detail-tabs.spec.ts, polish.spec.ts)다. 연속된 같은 답변이 묶이면 이 시험들의 줄 수·순번 기대값이 바뀔 수 있다. 전수 확인을 코드 계획으로 미룬 가정은 받아들일 만하지만, 피드 쪽 영향은 아예 적혀 있지 않다. | 갱신 후보에 위 피드 시험 파일들을 더한다. 각 파일의 fixture에 같은 (kind, stage, unit, personKey) 연속 2건 이상이 있는지를 코드 계획이 확인할 항목으로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability 수동 대조 | upstream NFR 12개(NFR1.271~273, 2.271, 3.271, 4.271, 6.271~11.271) 모두 coverage에 OK로 있음, reverse 없음 | 형식상 빠짐은 없다. 다만 NFR4.271·NFR11.271은 가리키는 내용이 설계에 없다(Minor 발견). |
| 기존 코드 대조 (DecisionFeed.tsx 197~215행) | 지금의 `rows` useMemo는 기본 제외와 필터를 한 번에 적용한다. `detail.events`는 detail-context에서 한 번만 계산된다(useMemo) | 묶음 계산(의존 = `detail.events`)과 필터·표시 판정을 2단으로 나누는 구조는 실현할 수 있다. 의존을 `detail` 전체가 아니라 `detail.events`로 잡아야 선택 변경 때 다시 계산하지 않는다. 대상 위치(targetIndex)와 페이지 셈은 표시 줄 기준으로 바뀐다(BR251.5). |
| 기존 코드 대조 (DecisionGraph.tsx 166·382~403행, graph-perf.test.ts) | applyRange는 `layout` useMemo 하나로 호출된다. graph-perf는 applyRange만 잰다(로컬 30ms·CI 60ms) | 라벨 계산을 applyRange 밖의 별도 memo로 두면 측정 구간에 들어가지 않는다. NFR1.273과 맞는다. |
| vitest.config.ts PATH_TARGETS 모양 | `[glob, owners]` 튜플, 기준은 일괄 95% | 설계의 "100%" 표기와 맞지 않는다(Major 발견). |
| playwright.config.ts | viewport 1280×720 | 설계의 1280px 고정 폭은 기존 설정과 같다. |

### Summary

설계의 큰 틀은 기존 렌더 구조와 맞는다: 묶음 memo와 필터를 2단으로 나누고, 라벨 계산은 applyRange 밖에 두며, 순수 2파일을 분리한다. 승인 전에 따져볼 것은 PATH_TARGETS "100%" 등재가 지금의 설정 형식(일괄 95%)으로는 표현되지 않는다는 점(Major)이다. 라벨 계산 입력에 현지화된 이름이 빠진 점, getBBox 선단언 범위, traceability가 가리키는 내용이 설계에 없는 두 요구 같은 작은 보완도 있다.

**Verdict:** READY
