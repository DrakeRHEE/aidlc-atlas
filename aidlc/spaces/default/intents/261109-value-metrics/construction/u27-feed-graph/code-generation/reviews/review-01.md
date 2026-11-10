**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T04:42:00Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u4-decisions-time/graph/DecisionGraph.tsx > `labelProps`의 `onMouseLeave`·`onFocus` | 툴팁 상태가 경계 시각 하나(`tip`)뿐이다. 라벨 Y에 키보드 포커스가 있는 채로 마우스를 라벨 X에 올렸다 떼면, `tip`이 X로 바뀌었다가 X가 포커스가 아니어서 `null`이 된다. 그러면 포커스는 Y에 남아 있는데 Y의 툴팁과 `aria-describedby`가 사라진다. BR252.3("포커스하면 툴팁")이 이 순서에서는 깨진다. 실제로 일어나기는 드물고 Tab이나 화살표를 한 번 누르면 다시 열린다 | 마우스를 뗄 때 `document.activeElement`가 다른 라벨이면 그 라벨의 경계 시각으로 `tip`을 되돌린다. 이 순서를 확인하는 단위 시험 1개를 `graph-labels.test.tsx`에 더한다. 고치지 않을 거라면 알려진 한계로 code-summary에 적어 둔다 | New |
| R-02 | Minor | src/web/u4-decisions-time/graph/layout.ts > `StageBoundary.room` (109–110, 508–510행) | `boundaryText`가 은퇴하면서 `room`을 읽는 곳이 src 전체에 하나도 없다(`grep ".roomb"` 0건). 그런데 `applyRange`의 경계 계산은 여전히 `room`을 만든다. 쓰이지 않는 필드가 남으면 다음 사람이 이 필드가 라벨 배치에 쓰인다고 오해할 수 있다 | 다음 그래프 작업 때 `room`을 지우거나, 은퇴했다는 주석을 붙인다. layout.ts는 U11 소유라 이번 단위 범위(web-u4 안 변경)는 지켰다. 그래서 막는 사항은 아니다 | New |
| R-03 | Minor | tests/e2e/u27-feed-graph/feed-graph.spec.ts > "keeps the shown stage labels apart … in ko/en" | `stageText`는 단계 슬러그를 그대로 돌려준다(빈 단계만 `u4.noStage`로 현지화). 그래서 ko·en 두 실행은 같은 라틴 이름으로 잰 것이고, 한글 라벨(1em 추정)이 실제 글꼴에서 겹치지 않는지는 끝-끝으로 확인되지 않았다. code-summary의 "ko·en 모두 최대 0.889"라는 말은 사실상 라틴 글자 한 가지만 잰 값이다. `widest` 계산도 `name.length*7.2`라서 라틴 글자일 때만 맞다 | code-summary 6항에 ko·en 측정 대상이 같은 라틴 슬러그라는 점을 적는다. 한글 라벨이 생기는 경로(`u4.noStage` 등)는 단위 시험의 추정 검사로만 덮인다는 점도 함께 적는다. 필요하면 빈 단계가 든 fixture로 ko getBBox를 한 번 더 잰다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u27-feed-graph` | PASS: 2파일·23개 통과(197ms) | feed-groups 15개, label-visibility 8개. code-summary 기록과 같다 |
| `npx vitest run --project web tests/u27-feed-graph` | PASS: 3파일·20개 통과(3.30s) | feed-group-row 8개, decision-feed-groups 6개, graph-labels 6개. 기록과 같다 |
| `npx playwright test tests/e2e/u27-feed-graph` | PASS: 6개 통과(23.6s). 로그 `BR252.1 en: hidden 9, shown 6 -> 5, widest real/estimate 0.889` | 묶음 접기·펼치기와 `?event=`, getBBox ko·en, 라벨 그룹 키보드·호버, axe 라이트·다크와 CSP, 시연 장면이 모두 녹색이다. 기록의 9/6/5와 0.889가 다시 재도 나온다 |
| `npm run verify` | 돌리지 않음(지시대로) | code-summary 기록(exit 0, 2,002개, e2e 144개, 줄 96.89%, 묶음 704,947B/709,610B)만 확인했다 |
| traceability 대상 실존 | PASS | OK 대상 파일(`eslint.config.js`, `scripts/check-bundle.mjs`, `tests/u11-intent-detail/server/graph-perf.test.ts`, 신설 src·tests 파일)이 모두 있다 |

**점검 근거 요약**

- BR251.1~251.5: `feed-groups.ts`의 `sameRun`이 kind·stage·unit·personKey 네 성분을 모두 비교한다. `NEVER_GROUPED`는 A·R·D 세 종류다. 기본 제외는 묶음을 판정하기 전에 걸린다. `lineShown`은 `some`으로 보여서 멤버 1개 이상이면 묶음이 보인다. `lineIndexOf`는 표시 줄 순번을 돌려준다. `DecisionFeed.tsx`는 `?event=` 대상을 담은 묶음을 `group:` 키 기본값으로 펼치고, 그 안의 대상 줄은 `isOpen`이 기존 BR30.3 식(`id === target`)으로 펼친다. 범위 필터를 묶음째 적용해도 안전한지 확인했다. `isHumanDecision`은 actorKind·subkind·letter로 판정하는데, `autonomous` subkind는 승인에만 붙고 승인은 묶지 않는다. 묶음 대상 종류 안에서는 사람 키가 actorKind를 정하므로 판정 결과가 묶음 안에서 늘 같다.
- NFR1.271: `lines` memo의 의존이 `[events]`(`detail?.events`) 하나뿐이다. 시험은 `buildFeedLines`를 `vi.fn`으로 감싸 필터·범위를 바꿔도 호출 수가 그대로인지 단언한다. 의존이 하나라도 늘면 실패하는 유효한 시험이다.
- BR252: 경계 점선은 `aria-hidden` 선으로 따로 그리고, 라벨 레이어는 `role="group"` 아래 `role="button"` 히트 영역이다. roving tabindex는 경계 시각으로 기억하고 찾지 못하면 0번으로 돌아간다. `go()`에서 `setTip(null)`로 툴팁을 닫는다. Esc와 줌 단축키는 처리하지 않는다. `labels` memo의 의존은 `[layout, t]`이고 `applyRange` 밖에 있다. `<title>`과 `role=img`는 은퇴했고(시연 e2e에서 `title` 0건), 색 참조는 `--atlas-g-neutral` 하나뿐이다.
- 기존 시험 갱신: graph-a11y는 단언 4개에서 6개로, detail.test는 2개에서 3개로 늘었고, e2e 두 곳은 라벨 그룹 정지점 단언 1개와 Tab 1회를 더했다. 기존 확인 내용은 지워지지 않았다. 은퇴한 `u4.graph.boundary`·`boundaryText`·`BOUNDARY_CHAR`는 src·tests 전체에 남은 참조가 0건이다.
- getBBox 시험에는 선단언이 있다(`hidden ≥ 1`, `shown ≥ 2`, `cut = 0`). 그래서 라벨이 없을 때 교차 0건이 공짜로 통과하는 일은 없다.
- 편차 5건(PATH_TARGETS 39→41, u4.css 색 없는 3규칙, 메시지 키 은퇴, 매핑 PUT 생략, e2e 키보드 경로)은 모두 web-u4 반경 안이고 code-summary에 이유가 적혀 있다. `sed -i` 1회는 계획 체크박스만 고친 절차상 편차라서 산출물에는 영향이 없다.

### Summary

BR251·BR252와 NFR1.271은 코드와 시험에서 충실히 구현됐고, 세 검증 실행이 기록한 수치를 그대로 다시 냈다. 남은 것은 호버와 포커스가 겹칠 때의 툴팁 상태, 쓰이지 않는 `room` 필드, 한글 라벨의 실측 공백으로, 모두 Minor라 승인을 막지 않는다.

**Verdict:** READY
