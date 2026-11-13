## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-13 (브리핑에 `Date for this review:` 줄이 없어 실행 환경의 오늘 날짜를 적었다)
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-design/security-design.md > 2절 표와 SC-3, logical-components.md > LC6·LC7·4절 | 판 위 글자 색이 의미 22개 중 11개는 새 변수 `--atlas-tint-text-<의미>`이고 11개는 기존 `--atlas-t-*`다. 그런데 `colors.ts`가 의미마다 어느 변수를 고르는지(11개 집합을 코드에 두는지, 규칙이 있는지)가 어디에도 없다. 새 변수 11개의 다크 hex도 적혀 있지 않다. delta-good는 다크에서 `--atlas-t-*`(#2bb534, 5.05)를 쓰는데, 같은 Cloudscape 토큰을 `themeValue`로 만들면 다크가 #8fca61이 되어 표와 달라진다. S5는 `theme-values.ts` 표의 글자 hex를 재므로, TintedBadge가 실제로 읽는 변수와 시험이 잰 변수가 어긋나도 시험이 통과한다. | 의미별 판 글자 변수 표(변수 이름, 라이트 hex, 다크 hex)를 설계에 못박는다. 새 변수의 다크 값이 `--atlas-t-*`와 같다면 그렇게 적고 `fixed(...)`로 둔다. `colors.ts`가 변수를 고르는 방식을 정한다. 가장 간단한 방법은 22개 모두에 변수를 두거나 `var(--atlas-g-kind-A)`처럼 기존 변수를 가리키는 것이다. 시험 S5에 "컴포넌트가 실제로 쓰는 글자 변수 = 표의 변수"를 확인하는 단언을 더한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-design/security-design.md > 4절 시험 S10, logical-components.md > 3절 시험 표 | S10은 "포커스 → 테두리"와 "`data-last="false"` 점이 계산된 opacity 1"을 확인한다고 한다. 이 규칙은 `visual-kit.css`의 `:hover`·`:focus-visible`에 있다. 3절은 웹 시험을 vitest(jsdom)에 두는데, jsdom은 외부 CSS를 적용하지 않고 `:focus-visible`도 없어 이 단언이 돌지 않는다. e2e 목록(머리·폭·카드 높이·스파크라인 크기와 위치)에도 포커스 가시성은 없다. NFR3.384의 검증이 어느 시험에도 실려 있지 않다. | S10을 둘로 나눈다. (a) 단위: Tab 포커스, `tabIndex=0`, 토글 Enter, 초점 유지, `aria-live` 한 줄. (b) e2e(Chromium): 스파크라인에 포커스를 주고 `data-last="false"` 점의 계산된 opacity와 2px 테두리를 `toHaveCSS`로 확인한다. e2e 목록에 이 항목을 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-design/security-design.md > 2절 표(kind-A·a·RV, delta-bad 라이트) | 글자 색이 그래픽 색과 같은 hex인데 새 변수로 hex를 한 번 더 적는다(6개 선언 안팎). 그래픽 색이 바뀌면 판 hex는 시험이 알려 주지만 글자 색은 따로 어긋날 수 있다. 진입 바이트도 늘어난다. | `--atlas-tint-text-kind-A: var(--atlas-g-kind-A)`처럼 변수 참조로 두거나 `colors.ts`에서 그래픽 변수를 직접 가리키게 한다. 다만 CSS 선언 목록 시험(`semantic-colors.test.ts`)이 `[변수, hex]` 쌍만 받으므로, 참조 값을 어떻게 시험할지 같이 정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-design/performance-design.md > 2절 어림표 | 합 2,400B가 목표 2,500B에 100B 차이로 붙어 있다. 문구 약 15쌍을 800B로 잡았지만, 화면 설명 8쌍은 한글(3바이트) 글자 수가 많아 더 클 가능성이 있다. 구간 규칙(+3,500B까지 이유를 적고 진행)이 있어 막히지는 않는다. | 측정 두 번째 지점(문구 전)과 세 번째 지점의 차이로 문구 몫을 따로 적는다. 목표를 넘으면 문구가 큰 항목임을 코드 요약에 남긴다. 설계 변경은 필요 없다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 판 대비 재계산(`semantic-colors.css` 라이트·다크 + 배경 #ffffff / #161d26, 판 = round(bg + 0.14 × (g − bg)), WCAG) | 2절 표 수치가 모두 맞다. 라이트: kind-A 7.19, kind-a 7.15, kind-RV 7.09(그래픽 글자). 자동·중립·델타 중립 4.85. 델타 나쁨 그래픽 글자 4.82(현재 글자색은 4.19라 못 미침). 델타 좋음 현재 4.45 → #176702에서 6.16. 진행 중 현재 4.22 → #015b9d에서 5.96. 보류 5.36, 알 수 없음 5.17. 다크: kind 8.02~8.04, 중립 5.61, 나쁨 5.53, 좋음 5.05, 진행 5.98, 보류 8.92, 알 수 없음 9.21. R·D 채움 대비는 라이트 11.01·11.03, 다크 14.95·14.97. | 표에 틀린 값이 없다. 최솟값 4.82(라이트)·5.05(다크)도 맞다. |
| theme-values.ts 존재 확인 | `colorChartsGreen700: ['#176702','#8fca61']`, `colorChartsBlue1700: ['#015b9d','#63c6e7']`, `colorBackgroundContainerContent: ['#ffffff','#161d26']` 확인 | 라이트 hex는 주장대로다. 다크 hex는 설계가 쓰려는 값(`--atlas-t-*`)과 다르므로 첫 Major 참조 |
| 진입 격리(`colors.ts`·`index.ts` 주석, `check-bundle.mjs` ENTRY_FORBIDDEN_TEXTS) | 금지 문자열은 `colorChartsPaletteCategorical`, `atlas-token-table-v1` 2개다. `colors.ts`는 var 참조만 가진다 | S7의 "2 forbidden texts"가 현재와 같다. 판 hex 표를 `theme-values.ts`에 두는 설계는 막힘 없이 들어간다 |
| 색 시험·U37 정적 판정 수용성 | `semantic-colors.test.ts`는 두 블록 선언 목록을 `[변수, hex]` 쌍으로 `toEqual`하므로 판 쌍을 더한 기대값으로 바꾸면 된다. `style-rules.ts`는 hex·rgb를 `COLOUR_FILES` 두 파일에만 허용하고, `var()`는 fallback 없이만 인정한다. 설계는 `var()`만 쓰고 fallback이 없다 | 설계가 수용된다. 단 위 첫 Major처럼 참조 값(`var(...)`)을 쓰려면 시험의 쌍 형식을 넓혀야 한다 |
| 추적 | nfr-requirements의 NFR ID 28개가 모두 `traceability.json`의 `upstream_ids`와 coverage에 있다 | 빠진 ID가 없다 |
| LC 범위 | FD 5~7절(ShellLayout, PageHeader, 히어로, 스파크라인, 델타 칩, 배지 세 가지, TableViewToggle, 표 도우미, GaugeCell, NumberHeader, 표 변형)이 LC1~LC12에 대응된다. AdoptionBadge·PluginStageBadge는 FD가 바꾸지 않는다고 했다 | 빠진 FD 요소가 없다 |

### Summary

보안·접근성 설계의 수치(엷은 판 대비 표, 글자 색 교체, 진입 격리)는 재계산과 저장소 확인에서 모두 맞고, 시험·정적 판정과도 맞물린다. 다만 판 글자 변수를 의미마다 어떻게 고르고 다크 hex가 무엇인지가 비어 있고, S10 일부는 jsdom에서 돌지 않으므로 코드 생성 전에 둘을 보강하면 된다. 이 둘은 개발자가 추측해야 하는 부분이라 Major로 적었지만, 개수가 2개 이하이고 Critical이 없어 READY로 판정한다.
