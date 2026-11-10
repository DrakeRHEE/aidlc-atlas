**Collaborator:** aidlc-developer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T17:01:29Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/app-shell/visual/value-format.ts > moneyWhole | 0 쪽 절단 뒤 값이 -0이 되는 입력(예: -50 USD 센트, -0.5달러)에서 Intl이 `-$0`을 만든다(node로 직접 확인). NFR6.221 표에는 없는 행이고 시험도 다루지 않는다. 표의 취지(절대 금액을 부풀리지 않음)는 지키지만 "-$0"은 어색한 표기다. | 절단 결과가 0이면 `$0`으로 정규화(`whole === 0 ? 0 : whole`)하고 시험 한 줄을 추가하거나, 현재 동작을 의도로 코드 요약에 기록한다. | New |
| R-02 | Minor | tests/u22-value-kit/web/DeltaChip.test.tsx > 'puts a note behind the info icon...' | NFR3.222는 Enter/Space 열기와 Esc 닫기를 요구하나 시험은 Enter, Esc, 바깥 클릭만 단언한다. Space 열기 단언이 없다. 포커스 복귀도 "트리거에 그대로 유지"만 확인한다(Esc 경로는 맞음). | Space로 열기 단언 하나를 추가하거나, Cloudscape 내장 동작이라 생략했다는 사유를 code-summary에 남긴다. | New |
| R-03 | Minor | src/web/app-shell/visual/value-format.ts > hoursWithDays (NaN 분기) | NFR6.221 표는 "음수/NaN: 병기 생략, 시간 값은 기존 시간 형식 규칙 그대로"라 했는데, 코드는 NaN/Infinity에서 `''`를 반환한다. 음수는 표대로 병기 없이 시간만 나온다. moneyWhole과 일관되고 "던지지 않음"은 지키지만 표와 문자 그대로는 다르다. | 의도한 해석이라면 code-summary의 편차 목록에 한 줄 기록하거나 NFR 표의 NaN 행을 "빈 문자열"로 명시한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u22-value-kit/code-generation/code-summary.md > 계획과의 편차 | 편차가 6건이다(검토 요청서는 5건). 6번째(기존 시험 기대값 갱신 28→31, 32→34)는 편차라기보다 규칙 준수 기록이다. 5건 내용(Popover 재클릭 닫힘 대체, vitest include 선반영, messages 키 선추가, 단수 키, CSS 클래스)은 모두 합리적이고 사유가 기록됐다. | 조치 불필요. 단지 편차 개수 표기를 정리하면 된다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| npx vitest run tests/u22-value-kit | PASS: 4 files, 40 tests passed (3.19s) | code-summary의 "4파일 40개"와 일치. 전체 verify(310파일 1,827개, 커버리지 96.75%, PATH_TARGETS 34곳)는 code-summary의 주장이며 이 검토에서 다시 돌리지 않았다. |
| git diff (기존 시험·vitest.config.ts) | semantic-colors.test 28→31, vitest-config.test 32→34는 숫자와 주석만 바뀌고 단언 수는 그대로. 임계값은 95%로 그대로이며 PATH_TARGETS 2곳 추가와 include 글롭 2개만 더해졌다. | "기대값만 갱신, 단언 수 불변" 규칙을 지켰고 임계값 완화는 없다. |
| 코드와 NFR6.221 표 대조 | delta-format.ts: pct 절댓값 half-up(Math.round(Math.abs)), 부호는 state에서 파생, NaN/없음이면 백분율 생략, none/new는 pct 무시, goodDirection이 없으면 중립 색. value-format.ts: USD 2자리·KRW 0자리, Math.trunc로 0 쪽 절단(-150→-$1), 비유한 입력은 빈 문자열. | 표의 모든 행과 일치한다. 위 Minor 3건만 표 밖의 가장자리다. |
| 보안·접근성 | DeltaChip과 EmptyStateKit은 모두 React 글자 자식만 쓴다(dangerouslySetInnerHTML 없음). 기호는 aria-hidden이고 상태 글자는 항상 접근 가능한 텍스트에 있다. 위험 문자 시험이 DeltaChip과 EmptyStateKit에 있다. | NFR2.221, NFR3.221 부합. |

### Summary

코드는 NFR6.221 입력→표기 표, BR201~BR204 규칙, C43 props와 일치하고 단위 시험 40개가 통과했다. 기존 시험 변경은 값만 갱신했고 임계값 완화는 없다. 남은 것은 `-$0` 정규화, Space 키 단언, NaN 표기 해석 기록뿐인 Minor 3건이다.

**Verdict:** READY
