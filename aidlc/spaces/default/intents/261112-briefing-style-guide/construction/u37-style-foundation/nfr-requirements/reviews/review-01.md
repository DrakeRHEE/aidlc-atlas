## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-13T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/nfr-requirements/performance-requirements.md > NFR8.371, NFR8.372 | 목표(+400B)와 기능 설계 추정(+450~600B)이 처음부터 어긋나 있어, 의사결정 그래프 지연 분리(NFR8.372 (2))는 "넘을 때만 하는 대응"이 아니라 거의 확정된 작업이다. 추정의 아래쪽 끝(+450B)만 써도 U38 이후 몫이 167B만 남고, 위쪽 끝(+600B)은 617B에 17B 차이다. 그런데 이 분리가 끌고 오는 일이 다른 NFR에 하나도 반영되어 있지 않다. (1) `register.ts`가 `DecisionGraph`를 이름 있는 가져오기로 정적으로 가져오므로(그래프는 확실히 진입 안에 있다), `LazyPlace`가 요구하는 `default` 내보내기 래퍼가 필요하다. (2) `LazyPlace`는 loading·failed·retry 세 문구를 호출자의 메시지 키로 받는데, 그래프용 키가 없다. "기존 지연 자리 문구를 따른다"고 썼지만 쓸 수 있는 기존 문구는 비용 차트(u5.charts.*) 것뿐이다. 그래서 u4 ko·en 문구가 새로 생기고, NFR4.371의 "새 문구는 없다"와 모순된다. (3) NFR6은 "N/A"인데 지연 자리는 실패 경로를 새로 만든다. (4) vite 설정의 청크 그룹(`decision-graph`, `explorer-panel`과 같은 방식)과 check-bundle 조건을 손으로 더해야 한다. 코드로는 가능하다(그래프 폴더를 밖에서 가져오는 곳이 `register.ts` 하나뿐이고 `DecisionGraph`는 props가 없으며, U19 `explorer-panel`이 선례다). 문제는 요구 문서가 이를 숨기고 있다는 점이다. | 둘 중 하나로 정리한다. 첫째, 코드 생성 첫머리에서 전/후 바이트를 먼저 재고 분리 여부를 정한다고 명시하되, 분리하게 되면 필요한 u4 ko·en 문구 3개(loading·failed·retry)와 청크 그룹·check-bundle 조건을 NFR4.371·NFR6·NFR8.372에 미리 적는다. 둘째, 추정이 이미 목표를 넘으므로 분리를 확정 작업으로 적는다. 어느 쪽이든 NFR4.371의 "새 문구는 없다"는 고친다. 그래프 e2e·단위 시험이 지연 로딩 때문에 비동기 대기로 바뀌어도 단언 수를 줄이지 않는다는 문장도 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/nfr-requirements/tech-stack-decisions.md > NFR3.371 (c) and aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/functional-design/rules.md > BR374.2 | 요청자가 Q1 A로 (c)를 좁힌 것은 근거가 단단하다. 사람 레인 색은 `GraphParts.tsx`의 `PERSON_COLORS`와 `laneColor`에서만 쓰이고, 그 폴더를 밖에서 가져오는 곳은 `register.ts` 하나다. 그래프 폴더에는 모델·에이전트 색 호출이 없다. 모델·에이전트 색은 u5 비용 화면과 `share-colors.ts`에만 있다. AC5.2.4도 (d)(e)만 요구한다. 그런데 기록이 한 곳에서만 바뀌었다. `rules.md` BR374.2는 여전히 "(c) 다른 범주 범위(모델·에이전트·플러그인)와 ΔE 10 이상"이고, NFR3.371은 BR374.2를 고쳤다고 밝히지 않는다. 코드 생성이 두 문서를 모두 읽으면 어느 쪽 (c)로 시험을 쓸지 갈린다. 또 남긴 플러그인 비교는 이유가 없다. 플러그인 색은 타임라인 탭(`PluginStageBadge`·`GanttTimeline`)에만 있어, "의사결정 탭 전용이라 뺀다"는 같은 논리면 이것도 빠져야 한다. 비용이 없어서(23.012) 두는 보수적 선택이지만 그렇게 적혀 있지 않다. | NFR3.371에 "BR374.2 (c)를 이 요구가 좁힌다(요청자 Q1 A)"를 적고, 코드 생성이 `rules.md`를 같은 문장으로 맞추거나 NFR이 우선한다고 명시한다. 플러그인 비교는 "탭이 달라도 보수적으로 남긴다"는 이유를 한 줄 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/nfr-requirements/tech-stack-decisions.md > NFR3.371 (a)(d) 여유 | 여유가 작은 두 곳(대비 3.0101, ΔE 10.079)의 대응이 "Cloudscape 갱신으로 실패하면 멈춘다"뿐이고, 시험이 무엇과 비교하는지 정해져 있지 않다. 테마 토큰을 시험 때 읽어 비교하면 갱신이 곧 실패이고, 굳힌 hex와 비교하면 갱신이 시험에 보이지 않는다. 같은 최적 점수의 후보 집합이 12개 더 있지만(`pick2.ts` 출력) 모두 Blue1300과 Pink700을 포함해 같은 여유를 갖는다. 이 둘은 이 풀에서 피할 수 없는 값이다. | 시험이 굳힌 hex(`semantic-colors.css`·`theme-values.ts`)를 비교하고, 토큰 이름 시험이 갱신을 따로 잡는다고 적는다. 최소값(3.0101, 10.079)을 시험 기대값으로 고정하고 낮추지 않는다는 점도 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u37-style-foundation/nfr-requirements/performance-requirements.md > NFR8.373, NFR1.372 | 두 곳에서 판정 기준이 덜 정해져 있다. (1) NFR8.373은 금지 문자열에 "토큰 표의 표지 글자 하나"를 더한다고만 쓰고 어떤 글자인지 적지 않는다. 지금 금지 문자열 `colorChartsPaletteCategorical`은 `tokens.ts`에 없을 수 있어 어느 글자를 고를지에 따라 검사가 헛돈다. (2) NFR1.372는 "src/web·src/shared 소스 약 500파일"이라 썼는데, 실제 `.ts`·`.tsx`·`.css` 파일은 264개다. 5초 한도는 여유가 크지만 근거 숫자가 틀렸다. | (1) 글자를 이름으로 적고, 그 글자가 `tokens.ts` 빌드 결과에 실제로 있고 진입에 없다는 것을 시험이 확인하게 한다. (2) 파일 수를 실측 값으로 고친다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-requirements | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | NFR1~NFR12 12개가 모두 OK 또는 N/A로 매핑되어 있고 빠진 것이 없다. 단 NFR6의 N/A는 위 Major(지연 분리를 하면 실패 경로가 생김)와 어긋날 수 있다. |
| node --experimental-strip-types test-results/u37-palette/pick2.ts | 재현됨. 최적 8색 최소 쌍 ΔE 16.623, 라이트 최소 대비 3.0101(Blue1300, 여유 0.0101), 다크 3.7324, 플러그인과 최소 ΔE 23.012, 의미 색과 최소 ΔE 10.079(Pink700 ↔ phase.inception 라이트), 겹침 0, 모델·에이전트와 ΔE 10 미만 쌍 11개, 모델 4번과 사람 레인 최소 ΔE 11.504 | 보고된 숫자가 그대로 나온다. 여유가 작은 두 곳은 계산 오류가 아니라 이 풀의 한계이고, 같은 점수의 대안은 같은 여유를 가진다. |
| 사람 레인 사용처 확인 (src/web) | `PERSON_COLORS`·`laneColor`는 `u4-decisions-time/graph/`에서만 쓰인다. 그 폴더에 모델·에이전트 색 호출이 없다. | 좁힌 (c)의 근거가 코드와 맞는다. |
| BR80.3 도우미 `kebabOf` 확인 | Cloudscape 판의 실제 변수는 `--color-charts-blue-1-300-…`, `--color-charts-blue-1-1200-…` 모양이다. 지금 `kebabOf('colorChartsBlue11200')`는 `color-charts-blue-11200`을 만들어 맞지 않는다. 이 함수는 `tests/u10-visual-kit/helpers/`에만 있다. | 고침이 필요하다. 시험 도우미만 바뀌므로 앱에는 영향이 없고, 기존 `PaletteCategorical7` 같은 이름은 규칙을 건드리지 않아 안전하다. 고친 규칙이 `Blue1`+단계 숫자만 겨냥하도록 하는 시험이 있으면 충분하다. |
| 번들 계획 확인 | `register.ts`가 `./graph/DecisionGraph.tsx`를 정적으로 가져오므로 그래프는 진입에 있다. `DecisionGraph`는 props가 없고 `useDetail()` 문맥만 읽는다. `vite.config.ts`에는 `explorer-panel` 등 낮은 우선순위 청크 그룹 선례가 있다. | 지연 분리는 현실적이다. 단 default 내보내기 래퍼, u4 문구, 청크 그룹이 필요하다(위 Major). |

### Summary

보안 요구(CSP 그대로, 읽기 전용 정적 시험, 글자 자식만)는 이 단위가 새 입력 경계를 만들지 않으므로 타당하고, 기대값 변경 다섯 갈래도 단언 수를 유지하게 적혀 있다. 팔레트 숫자는 재현되고 좁힌 (c)는 코드로 뒷받침된다. 주된 걱정은 번들 계획이다. 추정이 목표를 넘으므로 그래프 지연 분리가 사실상 확정인데, 그 결과로 생기는 u4 문구와 NFR4·NFR6 변경이 요구에 적혀 있지 않다. 위반은 Major 하나와 Minor 셋이라 READY다.
