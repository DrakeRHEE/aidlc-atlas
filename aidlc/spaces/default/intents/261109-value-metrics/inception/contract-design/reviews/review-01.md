**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T10:03:38Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40 마지막 항목("보고 기간 요약 응답에 지표별 goodDirection 선택 필드를 추가") + 가정 2 + C44 server-u8 행 | 기존 보고 6카드의 "직전 기간 대비" 델타는 `/reports/summary`(reports.ts)가 아니라 C22 `ReportTrend.deltas[]`(`src/shared/contracts/charts.ts`의 `PeriodDelta`: metric·current·previous·change·isNew)에서 온다. 요약은 "보고 기간 요약 응답"에 `goodDirection`을 더한다고 하지만 그 응답에는 델타 필드 자체가 없다. 또 C40의 `Delta`(state·pct·goodDirection)를 "재사용"한다고 했으나 `PeriodDelta`와 모양이 다르다. 추가 위치·소유 단위(U23 vs 차트를 만든 기존 서버 단위)·`CHART_REQUIRED_FIELDS` 영향이 정해지지 않았고, 계약 표(C40~C46)에 이 변경의 자기 행도 없어 통합 지점이 빠져 있다. C44는 server-u8을 "기존 응답 불변"이라 하는데 이 변경은 다른 단위(차트) 응답을 건드린다. | 보고 델타의 실제 출처(C22 `PeriodDelta`)를 기준으로 `goodDirection` 선택 필드의 위치(예: `deltas[]` 항목 또는 metric별 표)와 소유 단위를 명시하고, 별도 계약 번호(또는 C40 하위 항목)로 계약 표에 올린다. U23(새 서버 폴더)이 앞 번호 단위 응답을 바꾸는 방식이 ESLint 경계와 맞는지, `CHART_REQUIRED_FIELDS`는 불변인지 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40 `Delta` 스키마 vs C43 `DeltaChip` props | DeltaChip은 `current: number`·`previous: number \| null`을 받아 상태를 스스로 계산하는데, 서버의 `Delta`는 `state`·`pct`만 준다. 히어로가 `leverage.delta`를 칩에 먹일 방법이 계약에 없다(`current`/`previous` 부재, "C40 Delta.goodDirection을 그대로 전달"만 있고 값 전달은 미정). 기존 `PeriodDelta.current`는 `number \| string \| null`(비용은 문자열)인데 칩 prop은 `number`뿐이라 비용 카드 연결도 모호하다. 상태 판정 주체(서버 `state` vs 칩 계산)가 둘이 되어 서로 어긋날 수 있다. | 상태 판정 주체를 하나로 정한다. (a) 서버 `Delta`에 `current`·`previous`를 더하고 칩이 계산하게 하거나, (b) 칩이 `state`·`pct`를 직접 받는 prop 변형을 C43에 추가한다. 비용(문자열) 입력을 어떻게 숫자로 넘길지, `periodLabel`을 누가 채우는지도 함께 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C42 자리 계약 + 가정 1 | 자리 계약이 구현 가능한 모양이 아니다. 새 자리 id 3개와 종류(block·card-list·line)만 있고, 등록자가 넘기는 값의 타입(컴포넌트·순서·ko/en 문구·조건부 표시), card-list의 순서 기준(`보증 -> 절감`은 등록 순서에 기대는데 `import.meta.glob` 모음 순서는 파일 단위이고 대시보드 자신의 조직 목록과의 상대 순서도 없음), 인텐트별 `line` 자리가 받는 문맥(intentKey)이 없다. 실제 변경이 일어나는 `app-shell` 등록 체계(C13)가 Provider/Owner에 빠져 있고, 가정 1은 "기존 종류로 표현 가능하면 재사용"이라며 종류 결정 자체를 구현에 미룬다. | 기존 C13/C26 자리 등록 타입을 읽고, 새 id마다 (1) 재사용하는 기존 종류인지 신설인지, (2) 등록 항목 타입, (3) 순서 키, (4) 문맥 prop을 적는다. `app-shell`을 Provider로 올리고, 신설이라면 기존 등록·`REQUIRED_FIELDS` 시험에 미치는 영향이 없음을 밝힌다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40·C41 오류·상태 응답 | 계약 표는 오류를 "C1 모양"이라고만 하고 구체 값이 없다. `?intentKey=`가 없는 키일 때(`NOT_FOUND`?), 읽는 중 409 `READ_IN_PROGRESS`, PUT 검증 실패의 `INVALID_INPUT.details` 모양("필드별 사유 코드"의 코드 목록 없음), Origin 실패(`FORBIDDEN_ORIGIN`)가 빠졌다. C41 GET은 `required`가 없고 `set: false`일 때 값 필드 부재가 스키마에 표현되지 않았으며, `meta`(dataMode)가 없어 기준선이 어느 모드의 구역인지 응답에서 알 수 없다. | C40·C41마다 `responses`에 400/404/409/403을 `ErrorCode`와 `details` 형태로 적고, 사유 코드 목록(예: 0 이하·비숫자·통화 미지원)과 C41 응답에 `meta`를 쓸지 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C40 `lead.fragments[].value`(string)와 `savings.basis[].value`(string) | 주석이 "서버가 만든 표시 값"이면서 동시에 "형식(센트 생략·일 병기)은 화면"이라고 해 서로 모순이다. 서버가 문자열을 만들면 ko/en 형식 책임이 서버에 들어가고, 화면이 만들면 `raw`만으로 충분하다. C43의 `moneyWhole`·`hoursWithDays` 신설 형식 함수와도 책임이 겹친다. | 표시 문자열의 형식 책임을 한 곳(화면 형식 함수 권장)으로 정하고 서버는 `raw`+단위/통화만 준다. `value`가 필요하면 형식이 없는 원값(예: 이름 목록)이라고 명시한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C46 + 계약 소유 규칙 | traceState에 열거 값을 추가하는 것은 NFR7이 허용하지만, 기존 값을 `switch`로 다루는 소비자(네 경로의 목록 필터·정렬·배지·집계 수)가 새 값을 어떻게 다루는지가 빠져 있다. 값 이름 미정은 U26 FD로 위임했으나, 어느 경로가 새 값을 반환하는지(목록·상세·필터 쿼리 등)가 없어 소비 단위 시험 범위를 알 수 없다. | 새 값을 반환할 수 있는 경로 목록과 "모르는 값은 기존 `none`처럼 표시"하는 소비자 폴백 규칙을 C46에 한 줄로 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/units-generation/unit-of-work-dependency.md > 통합 지점 표 vs contract-summary.md 계약 표 | 통합 지점 7행 중 `visual-kit colors.ts`(u22 ↔ u28)와 "의미 색 변수 규칙"(u24·u25·u27 → u28)에 대응하는 계약 항목이 없다. 요약에도 "계약 대상이 아님"이라는 명시가 없어 빠진 경계처럼 읽힌다. u22가 추가하는 델타 변수 이름이 u28 승격 치환의 인터페이스인데 이름이 정해지지 않았다. | 계약 요약에 이 두 행은 파일 충돌·구현 제약이라 계약이 아님을 한 줄로 적고, u22가 추가하는 `--atlas-g-*` 델타 변수 이름을 C43 또는 별도 표로 고정한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/contract-design/contract-summary.md > C45 `testMetrics` vs C40 `scale.tests`·`scale.coveragePct` | C45는 `tests`·`coveragePct`를 함께 필수로 두고 "실패 시 필드 없음"이라 한쪽만 읽힌 경우 둘 다 사라지는데, C40은 두 값을 각각 독립 선택으로 둔다. 일관된 선택 규칙이 없다. | 부분 파싱을 허용할지(각 필드 선택) 전부 아니면 없음인지 정하고 C40·C45에 같은 규칙을 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 기존 계약 파일 대조(`src/shared/contracts/charts.ts`, `common.ts`, `trace.ts`) | `PeriodDelta`가 보고 델타의 실제 출처이고 C38 `TRACE_STATES`는 `traced`·`not-yet`·`none` 3값. C1 `ErrorCode`·`Meta`·`Envelope` 모양은 C40·C41의 봉투·오류 주장과 일치 | 첫 두 Major의 근거. 봉투·오류·C46 기존 값 서술은 사실과 맞음 |

### Summary

C40·C41의 봉투·오류·`no-store` 규칙과 열거 값(savings 4상태, Delta 4상태, 보증 4항목)은 기존 구조·목업과 맞고 수식 미정이 모양을 바꾸지 않도록 선을 잘 그었다. 다만 보고 델타의 `goodDirection` 추가 위치가 실제 계약 파일과 어긋나 있고, 서버 `Delta`와 DeltaChip props가 이어지지 않으며, 자리 계약(C42)이 구현 가능한 타입까지 내려가지 않았다. 이 셋은 게이트에서 사람이 판단할 결정 자료다.

**Verdict:** NOT-READY
