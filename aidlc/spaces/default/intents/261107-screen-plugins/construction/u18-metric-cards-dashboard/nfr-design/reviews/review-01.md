**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

검토 방식은 자문(advisory)이다. 대상은 `nfr-design/`의 네 산출물이다. 검증 기준은 위쪽 `nfr-requirements/`의 NFRx.18y 행, `functional-design`의 BR115~BR118, 그리고 실제 코드다(`eslint.config.js`, `MetricCard.tsx`, `visual-kit.css`, `Dashboard.tsx`, `IntentListPage.tsx`, `scenes.ts`).

**확인된 사실 (설계가 맞는 부분)**

- 추적표: `traceability.json`의 `upstream_ids` 18개는 요구사항 3개 문서의 NFRx.18y 행과 정확히 일치한다. 성능 5개(NFR1.181~184, NFR10.181), 보안 6개(NFR2.181, NFR2.182, NFR4.181, NFR5.181, NFR11.181, NFR9.181), 기술 선택 7개(NFR10.182, NFR11.182, NFR9.182, NFR9.183, NFR3.181, NFR8.181, NFR7.181)다. 각 `target`이 가리키는 절은 실제로 존재한다.
- ESLint 배치: `eslint.config.js` 854행의 `src/web/**` 블록에는 `no-restricted-imports`만 있다. `src/web` 파일에 걸리는 다른 블록 중 `no-restricted-syntax`를 쓰는 곳은 없다(grep 확인). 그래서 이 블록에 `no-restricted-syntax`를 더해도 덮어써지는 규칙이 없다. 설계가 말한 배치는 실현 가능하다.
- `ExpandableSection` 제어형: `IntentListPage.tsx`가 `expanded={expanded}`와 `onChange={({ detail }) => setChosen(detail.expanded)}`를 이미 쓴다. 설계가 가정한 API는 실재한다.
- 장면 1: `scenes.ts` 38행의 `dashboard-card-orgs` 선택자 한 곳을 바꾸면 된다는 설계는 맞다.
- 경계: 보안 설계 §1·§2·§5, 로직 구성의 배치(NFR11.182)는 BR115~BR118, team.md와 모순이 없다.

### Critical

없음.

### Major

**M1. `performance-design.md` §1·§2, `traceability.json`(NFR1.184) — 글자 크기 문턱값 220px/170px과 13자 검증 규칙이 서로 맞물리지 않는다.**

- 근거 1: 설계의 폭 가정은 "13자 ≈ 0.62em × 13 ≈ 8.06em"이다. 이 가정을 그대로 쓰면 20px에서 약 161px, 24px에서 약 193px, 28px에서 약 226px이 필요하다. 그런데 문턱값은 28→24가 220px, 24→20이 170px이다. 28px 단계는 220px 이하에서 24px로 내려가므로 226px이 필요하다는 가정과 어긋나고, 24px 단계는 171px 폭까지 남아 193px짜리 값이 넘친다. 설계 근거(161px)는 20px 단계 하나만 정당화하고 나머지 두 문턱값은 근거가 없다. (실제 글자 폭으로 계산하면 13자는 약 6.84em이라 모두 들어갈 수도 있지만, 그 계산이 설계에 없고 두 추정이 충돌한 채 남아 있다.)
- 근거 2: 확정 규칙 "13자가 20px에서 900×900 2열 격자 칸에 잘림 없이 들어간다"는 문턱값을 정하지 못한다. 900×900의 2열 칸은 200~220px보다 훨씬 넓어 28px 단계에 걸리므로, 이 시나리오는 20px 단계를 실제로 실행하지 않는다. 규칙이 문턱값에 아무 제약도 걸지 못한다.
- 근거 3: §2의 세 단계 시험은 현재 샘플 값을 200px·150px에서 잴 뿐이다. 합격 값 집합의 최장 값(`$1,234,567.89`)으로 각 단계의 최소 폭에서 잘림 없음을 확인하는 단언이 없다.
- 근거 4: 가장 좁은 자리는 `Dashboard.tsx`의 `ColumnLayout minColumnWidth={160}`와 `Container` 안쪽 여백이다. 카드 폭이 약 120px까지 내려갈 수 있다. 이 폭에서는 20px 단계에서도 값 줄이 들어갈 보장이 없고, 값 줄은 보조 줄처럼 다음 줄로 갈 수도 없다. 설계가 이 자리를 다루지 않는다.
- 필요한 조치: 단계마다 "그 글자 크기에서 13자가 필요로 하는 폭 + 여백 ≤ 그 단계의 최소 폭"을 문턱값 도출식으로 적는다. 각 문턱값 바로 위의 폭(예: 221px, 171px)에서 최장 값을 넣고 `scrollWidth <= clientWidth`를 단언하는 시험을 더한다. 또 값 줄 자체가 넘칠 때의 동작(줄바꿈 금지 여부, 말줄임 금지와의 관계)과 가장 좁은 격자 자리의 기대 폭을 정한다.

### Minor

**m1. `security-design.md` §4 — 두 번째 선택자는 중복이고, 위반 한 건에 오류 두 건이 난다.** 이 코드베이스에서 `awsui-value-large`는 `variant="awsui-value-large"` 꼴이다. JSX 속성의 문자열 값은 `Literal` 노드이므로 첫 선택자 `Literal[value='awsui-value-large']`가 이미 잡는다. `JSXAttribute[value.value='awsui-value-large']`는 같은 위치를 다른 노드(속성 노드)에서 다시 잡아 보고가 두 번 난다. 이 선택자가 덮는 `variant={'…'}`(표현식 컨테이너 안의 문자열)도 역시 `Literal`이라 첫 선택자 몫이다. 한 선택자만 남기거나, 둘을 둘 이유(예: 메시지 구분)를 적는다. 가정란의 "클래스 문자열을 모두 덮는다"도 정확하지 않다. 정확히 같은 문자열만 맞고, `className="awsui-value-large x"`나 템플릿 리터럴은 잡지 못한다. 문장을 "정확히 같은 문자열 리터럴만"으로 고친다.

**m2. `security-design.md` §4 — visual 예외 블록 위치가 모호하다.** 설계는 "별도 블록"을 만든다고 쓰지만 `eslint.config.js` 866행에 `src/web/app-shell/visual/**` 전용 블록이 이미 있다(`no-restricted-imports`, `no-restricted-globals`만 설정). 새 블록을 만드는 것인지 기존 블록에 `'no-restricted-syntax': 'off'`를 더하는 것인지 정한다. 기존 블록에 더하는 쪽이 파일 구조와 맞고, 플랫 설정의 순서(예외 블록이 src/web 블록 뒤에 있어야 함)도 이미 만족한다.

**m3. `security-design.md` §4 — 린트 자체 시험의 방식이 위치 오류를 못 잡을 수 있다.** "`Linter` 또는 `ESLint` 클래스"로 열어 두면, 임시 설정으로 `Linter`를 돌리는 시험은 실제 `eslint.config.js`의 블록 배치와 visual 예외를 확인하지 못한다. 실제 설정을 읽는 `ESLint` 클래스로 `src/web/foo/Bar.tsx` 경로의 위반 예시는 1건 이상, `src/web/app-shell/visual/` 경로의 같은 문자열은 0건임을 단언하도록 못 박는다.

**m4. `performance-design.md` §2 — 접힌 영역을 먼저 펼친다는 단계가 없다.** 접힌 내용이 DOM에 남는 것은 의도된 설계지만 CSS로 숨겨져 있어, 숨겨진 카드의 `scrollWidth`와 `clientWidth`는 둘 다 0이다. 그대로 재면 `scrollWidth <= clientWidth`가 아무 내용도 확인하지 못한 채 통과한다. 대시보드 카드 측정 전에 펼치고 카드가 보이는지(폭 > 0)를 먼저 단언한다고 적는다. 같은 절의 "inert" 표현도 Cloudscape 실제 동작과 달라 보이니 "숨김 상태로 DOM에 남음"으로 고친다.

**m5. `performance-design.md` §1, `logical-components.md` — `.atlas-metric-box` 래퍼가 `testids.root` 위치를 바꿀 수 있다.** 지금 `MetricCard.tsx`의 루트는 `<div className="atlas-metric" data-testid={ids.root}>`이고 호출 쪽 시험들이 이 id에 기대고 있다. 래퍼를 바깥에 더할 때 `root` id가 안쪽 `.atlas-metric`에 그대로 남는다고 적고, 인라인 배치 4곳(IntentCostSlot, GovernanceSlots, TraceSummaryLine, TrendLine)이 격자 칸인지 줄 안인지 자리별 표를 코드 요약 수준으로 정한다. 지금은 "줄 안에 두는 카드는 `min-inline-size`"만 있어 어느 호출처가 해당하는지 알 수 없다.

**m6. `traceability.json` — NFR6의 처리 흔적이 없다.** 위쪽 `nfr-requirements/traceability.json`은 NFR6을 N/A로 두고 "자리 칸 실패 격리는 NFR9.182 시험 목록이 번역한다"고 적었다. 설계 쪽 추적표는 18개 ID만 다루고 NFR6 번역(자리 칸 실패 시 머리 개수 감소)이 `logical-components.md` 부품 지도에는 있으나 추적표에는 이어지지 않는다. NFR9.182 행 `target`에 이미 적혀 있으므로 문제는 작다. 다만 NFR6의 N/A 근거를 한 줄 더하면 상류와 이어진다.

### 검증 도구 결과

이 단계에 지정된 검증 도구 실행은 브리프에 없었다. 추적표 ID 대조와 코드 확인은 직접 수행했다(위 "확인된 사실" 참조).

### 요약

보안·경계·추적표는 대체로 실현 가능하고 상류 요구와 맞는다. 다만 글자 크기 단계의 문턱값(220px/170px)과 13자 검증 규칙이 서로를 뒷받침하지 못한다는 점(M1)은 NFR1.184의 "잘림 없음" 보장을 설계가 증명하지 못하게 하므로 확정 전에 도출식과 검증 시험을 보강해야 한다. 나머지는 ESLint 선택자 중복·블록 위치·자체 시험 방식, 숨김 상태 측정 허점 등 코드 생성 전에 문장으로 정리하면 되는 항목이다.

**Verdict:** NOT-READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
