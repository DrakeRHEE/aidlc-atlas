**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T10:20:54Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40 마지막 항목("보고 기간 요약 응답에 지표별 goodDirection 선택 필드를 추가") + 가정 2 + C44 server-u8 행 | 기존 보고 6카드의 "직전 기간 대비" 델타는 `/reports/summary`(reports.ts)가 아니라 C22 `ReportTrend.deltas[]`(`src/shared/contracts/charts.ts`의 `PeriodDelta`: metric·current·previous·change·isNew)에서 온다. 요약은 "보고 기간 요약 응답"에 `goodDirection`을 더한다고 하지만 그 응답에는 델타 필드 자체가 없다. 또 C40의 `Delta`(state·pct·goodDirection)를 "재사용"한다고 했으나 `PeriodDelta`와 모양이 다르다. 추가 위치·소유 단위(U23 vs 차트를 만든 기존 서버 단위)·`CHART_REQUIRED_FIELDS` 영향이 정해지지 않았고, 계약 표(C40~C46)에 이 변경의 자기 행도 없어 통합 지점이 빠져 있다. C44는 server-u8을 "기존 응답 불변"이라 하는데 이 변경은 다른 단위(차트) 응답을 건드린다. | 보고 델타의 실제 출처(C22 `PeriodDelta`)를 기준으로 `goodDirection` 선택 필드의 위치(예: `deltas[]` 항목 또는 metric별 표)와 소유 단위를 명시하고, 별도 계약 번호(또는 C40 하위 항목)로 계약 표에 올린다. U23(새 서버 폴더)이 앞 번호 단위 응답을 바꾸는 방식이 ESLint 경계와 맞는지, `CHART_REQUIRED_FIELDS`는 불변인지 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40 `Delta` 스키마 vs C43 `DeltaChip` props | DeltaChip은 `current: number`·`previous: number \| null`을 받아 상태를 스스로 계산하는데, 서버의 `Delta`는 `state`·`pct`만 준다. 히어로가 `leverage.delta`를 칩에 먹일 방법이 계약에 없다(`current`/`previous` 부재, "C40 Delta.goodDirection을 그대로 전달"만 있고 값 전달은 미정). 기존 `PeriodDelta.current`는 `number \| string \| null`(비용은 문자열)인데 칩 prop은 `number`뿐이라 비용 카드 연결도 모호하다. 상태 판정 주체(서버 `state` vs 칩 계산)가 둘이 되어 서로 어긋날 수 있다. | 상태 판정 주체를 하나로 정한다. (a) 서버 `Delta`에 `current`·`previous`를 더하고 칩이 계산하게 하거나, (b) 칩이 `state`·`pct`를 직접 받는 prop 변형을 C43에 추가한다. 비용(문자열) 입력을 어떻게 숫자로 넘길지, `periodLabel`을 누가 채우는지도 함께 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C42 자리 계약 + 가정 1 | 자리 계약이 구현 가능한 모양이 아니다. 새 자리 id 3개와 종류(block·card-list·line)만 있고, 등록자가 넘기는 값의 타입(컴포넌트·순서·ko/en 문구·조건부 표시), card-list의 순서 기준(`보증 -> 절감`은 등록 순서에 기대는데 `import.meta.glob` 모음 순서는 파일 단위이고 대시보드 자신의 조직 목록과의 상대 순서도 없음), 인텐트별 `line` 자리가 받는 문맥(intentKey)이 없다. 실제 변경이 일어나는 `app-shell` 등록 체계(C13)가 Provider/Owner에 빠져 있고, 가정 1은 "기존 종류로 표현 가능하면 재사용"이라며 종류 결정 자체를 구현에 미룬다. | 기존 C13/C26 자리 등록 타입을 읽고, 새 id마다 (1) 재사용하는 기존 종류인지 신설인지, (2) 등록 항목 타입, (3) 순서 키, (4) 문맥 prop을 적는다. `app-shell`을 Provider로 올리고, 신설이라면 기존 등록·`REQUIRED_FIELDS` 시험에 미치는 영향이 없음을 밝힌다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40·C41 오류·상태 응답 | 계약 표는 오류를 "C1 모양"이라고만 하고 구체 값이 없다. `?intentKey=`가 없는 키일 때(`NOT_FOUND`?), 읽는 중 409 `READ_IN_PROGRESS`, PUT 검증 실패의 `INVALID_INPUT.details` 모양("필드별 사유 코드"의 코드 목록 없음), Origin 실패(`FORBIDDEN_ORIGIN`)가 빠졌다. C41 GET은 `required`가 없고 `set: false`일 때 값 필드 부재가 스키마에 표현되지 않았으며, `meta`(dataMode)가 없어 기준선이 어느 모드의 구역인지 응답에서 알 수 없다. | C40·C41마다 `responses`에 400/404/409/403을 `ErrorCode`와 `details` 형태로 적고, 사유 코드 목록(예: 0 이하·비숫자·통화 미지원)과 C41 응답에 `meta`를 쓸지 정한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40 `lead.fragments[].value`(string)와 `savings.basis[].value`(string) | 주석이 "서버가 만든 표시 값"이면서 동시에 "형식(센트 생략·일 병기)은 화면"이라고 해 서로 모순이다. 서버가 문자열을 만들면 ko/en 형식 책임이 서버에 들어가고, 화면이 만들면 `raw`만으로 충분하다. C43의 `moneyWhole`·`hoursWithDays` 신설 형식 함수와도 책임이 겹친다. | 표시 문자열의 형식 책임을 한 곳(화면 형식 함수 권장)으로 정하고 서버는 `raw`+단위/통화만 준다. `value`가 필요하면 형식이 없는 원값(예: 이름 목록)이라고 명시한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C46 + 계약 소유 규칙 | traceState에 열거 값을 추가하는 것은 NFR7이 허용하지만, 기존 값을 `switch`로 다루는 소비자(네 경로의 목록 필터·정렬·배지·집계 수)가 새 값을 어떻게 다루는지가 빠져 있다. 값 이름 미정은 U26 FD로 위임했으나, 어느 경로가 새 값을 반환하는지(목록·상세·필터 쿼리 등)가 없어 소비 단위 시험 범위를 알 수 없다. | 새 값을 반환할 수 있는 경로 목록과 "모르는 값은 기존 `none`처럼 표시"하는 소비자 폴백 규칙을 C46에 한 줄로 적는다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/units-generation/unit-of-work-dependency.md > 통합 지점 표 vs contract-summary.md 계약 표 | 통합 지점 7행 중 `visual-kit colors.ts`(u22 ↔ u28)와 "의미 색 변수 규칙"(u24·u25·u27 → u28)에 대응하는 계약 항목이 없다. 요약에도 "계약 대상이 아님"이라는 명시가 없어 빠진 경계처럼 읽힌다. u22가 추가하는 델타 변수 이름이 u28 승격 치환의 인터페이스인데 이름이 정해지지 않았다. | 계약 요약에 이 두 행은 파일 충돌·구현 제약이라 계약이 아님을 한 줄로 적고, u22가 추가하는 `--atlas-g-*` 델타 변수 이름을 C43 또는 별도 표로 고정한다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C45 `testMetrics` vs C40 `scale.tests`·`scale.coveragePct` | C45는 `tests`·`coveragePct`를 함께 필수로 두고 "실패 시 필드 없음"이라 한쪽만 읽힌 경우 둘 다 사라지는데, C40은 두 값을 각각 독립 선택으로 둔다. 일관된 선택 규칙이 없다. | 부분 파싱을 허용할지(각 필드 선택) 전부 아니면 없음인지 정하고 C40·C45에 같은 규칙을 적는다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C47 호환 문단 / C43 DeltaChip.delta·C40 Delta.goodDirection | C47은 `goodDirection`이 없는 옛 응답에 "중립색 폴백"을 하라고 한다. 그런데 C40 `Delta`와 C43 칩 props는 `goodDirection`을 필수로 두고 값을 `up` 또는 `down`으로만 허용한다. 어댑터가 값 없는 응답을 넘길 방법이 없어, 중립 폴백이 어느 층에서 어떻게 표현되는지 정해지지 않았다. | 값 없음을 표현하는 방법을 하나로 정한다. 예를 들어 `Delta.goodDirection`을 선택 필드로 두고 칩이 없으면 `--atlas-g-delta-neutral`을 쓴다. 또는 `neutral` 값을 열거에 추가한다. C47과 C43의 서술을 이에 맞춘다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C43 adapters.periodDeltaToDelta rules | 어댑터 규칙에 빈틈이 있다. (1) `change`가 null이면서 `isNew=false`인 경우(한쪽 값이 null)에 `previous 불성립`이 무엇인지 정의가 없어, `new`·`none`·칩 생략 중 무엇인지 알 수 없다. (2) 실제 `charts.ts`의 `change`는 비율((current-previous)/previous)인데 `pct = change`로만 적혀 있어 `Delta.pct`의 단위가 비율인지 백분율인지 불명확하다. | 규칙에 `change===null && !isNew`의 매핑을 추가한다. `Delta.pct`의 단위(비율 또는 퍼센트)를 명시하고, 변환 시 100 곱 여부를 적는다. | New |

> R-01 Reviewer note: C47이 `PeriodDelta.goodDirection?`를 신설 계약으로 올렸다. 스키마 소유는 server-u8, 작업은 U25, `CHART_REQUIRED_FIELDS` 불변이다. 실제 `charts.ts`의 `PeriodDelta`(metric, current, previous, change, isNew)와 충돌하지 않고, `satisfies keyof` 검사도 선택 필드 추가로 깨지지 않는다. C44 u8 행도 C47을 예외로 명시해 모순이 사라졌다.

> R-02 Reviewer note: 칩은 서버가 판정한 `Delta`를 그대로 받는다(C43). `periodDeltaToDelta` 어댑터가 `PeriodDelta`를 `Delta`로 바꾸므로 판정 경로는 하나다. 어댑터에 남은 규칙 공백은 아래 새 지적으로 옮겼다.

> R-03 Reviewer note: 등록 항목 타입(`slotId`, `order`, `render`), `SlotContext.intentKey`, card-list 순서 키(보증 10, 절감 20), 스키마 소유(app-shell `registry.ts`), 확장 작업 단위(U24)가 모두 고정되었다.

> R-04 Reviewer note: 404 `NOT_FOUND`, 409 `READ_IN_PROGRESS`, 400 `VALIDATION`과 `details.fields[]` 모양이 명세되었다. C41 GET에도 봉투와 `required=[set]`이 생겼다.

> R-05 Reviewer note: 서버는 `raw`만 주고 표시 형식은 C43 `formatters`(화면)가 맡는다. 형식 책임이 한 곳이다.

> R-06 Reviewer note: C46이 적용 경로 네 곳과 알 수 없는 값의 `none` 폴백 규칙을 명시했다.

> R-07 Reviewer note: 비계약 표기가 추가되었고, 델타 CSS 변수 세 개의 이름이 `cssVars`로 고정되었다.

> R-08 Reviewer note: C40의 `scale.testMetrics`와 C45가 같은 규칙을 쓴다: 둘 다 뽑혔을 때만 함께 존재하고, 부분 파싱은 없다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `src/shared/contracts/charts.ts` 대조 | `PeriodDelta`는 metric, current, previous, change, isNew이고 `CHART_REQUIRED_FIELDS.PeriodDelta`도 같은 다섯 필드다. | C47의 선택 필드 추가와 어댑터 입력 모양은 실제 계약과 맞는다. `goodDirection`을 REQUIRED_FIELDS에 넣지 않는다는 서술도 타당하다. |

### Summary

이전 지적 여덟 건은 모두 해소되었고, 신설 C47과 C43 어댑터는 실제 `PeriodDelta`와 구조적으로 맞는다. 남은 것은 `goodDirection` 값이 없을 때의 표현과 어댑터의 null 처리·`pct` 단위 정의라는 Minor 두 건이며 구현을 막지 않는다.

**Verdict:** READY
