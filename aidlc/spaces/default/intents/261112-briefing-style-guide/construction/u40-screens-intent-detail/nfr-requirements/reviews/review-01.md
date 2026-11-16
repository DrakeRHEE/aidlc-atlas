## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u40-screens-intent-detail/nfr-requirements/performance-requirements.md > NFR8.402 (간트 CSS 이동), security-requirements.md > NFR2.403 | NFR8.402는 "간트 CSS"를 청크 쪽으로 옮긴다고만 쓴다. 하지만 `src/web/u4-decisions-time/u4.css`의 `.u4-gantt-*` 규칙 가운데 간트 밖에서 쓰는 것이 둘 있다. (1) `.u4-gantt-tooltip`, `.u4-gantt-tooltip-end`(256~274행)는 `graph/DecisionGraph.tsx:667`이 쓴다. `graph.css`는 이 툴팁이 `u4.css`에 남는다고 적어 두었다. (2) `.u4-gantt-group-toggle`(117~133행)은 `feed/FeedGroupRow.tsx:36`이 쓴다. 간트 규칙 사이에 `.u4-feed-group`(135~142행)도 끼어 있다. 기능 설계 spec은 간트 CSS를 `u4.css:60-273`이라는 한 덩어리로 적었다. 이 범위를 통째로 옮기면, 간트 청크가 아직 안 불린 상태(그래프나 의사결정 탭을 먼저 연 경우)에서 그래프 툴팁과 피드 묶음 단추의 스타일이 사라진다. 지금 정적 스타일 시험과 axe는 이를 잡지 못한다. 규칙 이동 범위가 NFR에 없어 코드 생성에서 추측해야 한다. | NFR8.402에 CSS 분리 규칙을 적는다. 옮길 것은 간트 전용 규칙과 `--u4-gantt-end-label-width`, `--u4-gantt-tooltip-room` 변수뿐이다. `.u4-gantt-tooltip*`, `.u4-feed-group*`, 피드가 빌려 쓰는 `.u4-gantt-group-toggle`은 진입에 남는다. 피드 쪽은 BR404.5대로 자기 클래스로 바꾼 뒤 간트 쪽 규칙을 옮긴다. 판정 기준에 둘을 더한다. 간트 청크 없이 그래프 탭을 먼저 열어도 툴팁 스타일이 적용됨(e2e 또는 화면 시험). 진입 CSS에 간트 전용 클래스가 남지 않고 `u4-gantt-tooltip`과 피드 클래스는 남음(정적 시험). | New |
| R-02 | Minor | performance-requirements.md > NFR8.402, NFR8.403, 메모 | 진입에서 빠지는 몫을 3.5~4.5KB로 어림했는데, 이는 파일 하나씩 잰 값이다. U39 코드 요약 2번은 지연 청크의 순효과가 어림보다 훨씬 작았음을 보였다(`import()`, 로딩·실패 줄, [다시 시도], 문구 한 쌍이 진입에 남음). 이번에는 `LazyPlace`와 `u4.loading`, `u4.slotFailed` 문구가 이미 진입에 있어 부담이 작다. 하지만 `u4.gantt.*`, `u4.timeline.*` 문구는 `U4_MESSAGES`에 있어 청크로 가지 않는다(전용 청크 문구 방식은 정하지 않음). 또 NFR8.403 첫 문장 "1,500B보다 적게 줄면(순변화가 −1,500B보다 크면)"은 읽는 방향이 헷갈린다. NFR8.401의 "+500B 이하"는 간트를 빼고 난 뒤의 합이라, 몫 +500B가 어떤 상태에서 재는 값인지 불분명하다. | NFR8.403을 알아볼 수 있게 고친다. 먼저 간트만 지연 자리로 옮긴 빌드로 진입 감소 바이트를 재고(메모에 이미 있음), 그 값을 기준으로 "감소가 X 미만이면 보고"로 쓴다. 문구가 진입에 남는다는 가정을 어림에 적는다. | New |
| R-03 | Minor | performance-requirements.md > NFR8.402, security-requirements.md > NFR3.407, NFR6.401, NFR2.404 | 지연 자리의 모양이 U37 선례를 따르되 간트에 맞춰 정해지지 않았다. (1) 지금 h2 머리, 선택 안내(`u4.selection.note`), [선택 해제], 표 전환은 `GanttTimeline.tsx` 안에 있어 청크와 함께 늦게 나온다. 불러오는 중에는 머리와 `aria-labelledby="u4-gantt-title"` 대상이 없다. (2) 재시도 문구는 그래프용 키 `u4.graph.retry`뿐이다. 간트용 키, 시험 id(`u4-gantt-loading`, `u4-gantt-failed`), `errorLog` 이름이 정해지지 않았다. (3) 로딩 자리는 Container가 없어 불러온 뒤 레이아웃이 튄다. NFR3.407은 "머리를 밖으로 뺄지는 NFR Design이 정한다"고 미룬다. 미루는 것은 괜찮다. 다만 불러오는 중과 실패에서 선택 해제 단추가 없는 상태를 허용할지는 NFR로 못 박는 편이 낫다. | NFR Design에서 머리를 밖에 둘지 정하게 하고, 이 NFR에 판정 기준을 더한다. 불러오는 중·실패 상태의 고정 이름(시험 id, 문구 키, 콘솔 이름), 실패 뒤 [다시 시도] 포커스 처리, 불러온 뒤 탭 영역의 높이 점프가 없거나 허용 한도 안임. | New |
| R-04 | Minor | security-requirements.md / tech-stack-decisions.md > NFR9.403 | 타임라인 탭을 여는 기존 시험이 청크 로딩으로 영향을 받는다고만 쓰고 대상 파일이 없다. 영향 대상은 다음이다. 화면 시험 `tests/u11-intent-detail/web/{detail-tabs,gantt,router-guard}.test.tsx`, `tests/u17-gantt-plugin-stages/web/gantt-plugin-stages.test.tsx`, `tests/u4-decisions-time/web/detail.test.tsx`, `tests/u46-empty-states/web/intent-detail.test.tsx`, `tests/u7-demo/web/highlight.test.tsx`, `tests/u32-anomalies/web/app-path.test.tsx`. e2e는 `tests/e2e/{u11-intent-detail/detail-tabs,u17-gantt-plugin-stages/gantt,u4-decisions-time/decisions,u46-empty-states/empty-states,u21-polish-spread/spread-polish,u32-anomalies/anomalies,u7-demo/demo}.spec.ts`다. 컴포넌트를 직접 렌더하는 시험(u46 `intent-detail.test.tsx`의 `GanttTimeline` import 등)은 영향이 없다. 데모 장면 `scenes.ts:80`이 `[data-testid="u4-timeline"]`을 강조하는데, 강조 쪽(`highlight.ts`)은 MutationObserver로 기다리므로 로딩 뒤 나타나면 맞다. 청크 실패 시에는 `onMissing`이 되는 점이 기록돼 있지 않다. | 코드 요약에 영향받는 시험 목록과 처리(`findBy*`, Playwright 자동 기다림)를 적고, 데모 장면 6의 청크 실패 경로를 NFR9.403의 점검 목록에 넣는다. 여기서 본 어떤 파일도 단언 수를 줄이지 않는다는 기준(팀 관행)을 명시한다. | New |
| R-05 | Minor | tech-stack-decisions.md > NFR9.401 | "U4 `gantt-groups.ts`는 지금 목표가 있으면 그대로 지킨다"는 조건문이다. `vitest.config.ts:98`에 이미 `gantt-groups.ts`가 U17 소유로 있다. `phase-progress.ts`가 `canonicalPhase`를 내보내면 `gantt-groups.ts`의 맞춤 부분이 U17 시험에서 빠지고 U40 시험으로 옮겨 간다. 그래서 U17 단독 실행에서도 95%가 유지되는지 확인이 필요하다. | 조건문을 확정 문장으로 바꾼다. `gantt-groups.ts`는 U17 소유로 95%를 지키고, 맞춤 분기를 옮긴 뒤 U17 단독 실행에서 95% 이상임을 코드 요약에 적는다. 새 `gantt` 청크 경로 줄 추가가 `tests/u37-style-foundation/server/check-bundle-graph.test.ts`, `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`, `tests/u10-visual-kit/server/vitest-config.test.ts`(PATH_TARGETS 개수)의 기대값에 닿는지도 확인 목록에 넣는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json 읽기 | NFR1~NFR12 모두 행이 있다. 개별 NFR ID는 문서에 있다(NFR10만 N/A, 이유 있음). | 상위 NFR ID는 빠짐없이 덮인다. NFR7은 문서 절을 가리키지만 근거는 충분하다. |
| 소스 확인 (`register.ts`, `vite.config.ts`, `check-bundle.mjs`, `LazyPlace.tsx`, `LazyDecisionGraph.tsx`) | 간트 부품은 `register.ts`에서 정적 import(26행)이고 `timeline/` 밖에서 가져오는 곳이 없다. 청크 목록은 손으로 늘리는 방식이고 `decision-graph` 선례가 같다. | 간트는 지금 진입에 있고, 폴더 기준 청크 분리와 `LazyPlace` 선례가 그대로 맞는다. 이동 대상은 `GanttTimeline`, `StageTimeline`, `rows`, `gantt-rows`, `gantt-groups` 다섯 파일로 NFR 목록과 일치한다. |
| npm run verify 등 시험 실행 | 실행하지 않음(이 단계는 요구 문서 검토이고 코드가 아직 없다). | 진입·청크 바이트는 코드 생성 첫 단계의 측정(NFR8.401 메모)으로 확인된다. |

### Summary

NFR 세트는 전체적으로 구현 가능하고 측정 가능하다. 간트가 실제로 진입에 있고 U37 선례(`LazyPlace`, 폴더 기준 수동 청크, check-bundle 줄)로 그대로 옮길 수 있다. 상위 NFR1~NFR12가 모두 덮이고 BR401~BR404와도 충돌이 없다. 가장 큰 문제는 간트 CSS를 옮길 때 그래프 툴팁과 피드 묶음 단추가 쓰는 공유 규칙이 같이 빠질 위험(Major 1건)이다. 이는 NFR8.402에 분리 규칙을 적으면 해결된다. 나머지는 지연 자리의 세부, 진입 어림의 불확실성, 영향받는 시험 목록에 관한 Minor 4건이다.
