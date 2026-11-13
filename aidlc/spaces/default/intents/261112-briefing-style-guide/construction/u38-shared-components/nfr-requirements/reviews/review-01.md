## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-13
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-requirements/tech-stack-decisions.md > NFR9.382 | 소유 목록을 `['u22-value-kit', 'u38-shared-components']`, `['u18-metric-cards-dashboard', 'u38-shared-components']`로 넓힌다고 한다. 팀 관행은 "자기 시험만으로 그 경로 전체를 덮는 단위"만 소유 단위로 본다. `vitest.config.ts`의 `pathTargets()`는 단위 한정 실행(`vitest run tests/u38-...`)에서 소유 목록에 u38이 있는 경로를 모두 95%로 검사한다. 지금 `MetricCard.tsx`(82행)와 `delta-format.ts`(106행) 시험은 모두 u18·u22 폴더에 있다. 그래서 u38 시험이 "같은 표를 확인한다"는 말만으로는 u38 단독 실행에서 95%를 보장하지 못한다. 판정 기준도 "두 단위의 단위 한정 커버리지 실행"뿐이라 어떤 수치를 합격으로 보는지 없다. 소유 단위의 시험에 기대값을 더하는 것만으로 충분한데, 소유 목록을 넓히는 것이 겹쳐 있다. | 둘 중 하나로 정한다. (a) 소유 목록은 그대로 두고, 소유 단위(u22·u18)의 시험 파일에 새 분기 기대값을 더하며 전체 실행에서 95%를 확인한다. (b) u38을 공동 소유로 넓히려면, u38 시험만으로 두 파일이 각각 95% 이상임을 단위 한정 실행으로 재서 코드 요약에 남기는 것을 판정 기준으로 쓴다. 어느 쪽이든 "단언 수 유지"를 같이 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-requirements/performance-requirements.md > NFR8.383 | 엷은 판 hex 표를 새 파일에 두거나 `theme-values.ts`에 두고 "진입이 가져오지 않는다"고 하면서, 판정을 "금지 문자열 2개 그대로"로 쓴다. `scripts/check-bundle.mjs`의 `ENTRY_FORBIDDEN_TEXTS`는 `colorChartsPaletteCategorical`(theme-values.ts)과 `atlas-token-table-v1`(tokens.ts) 둘이다. 표를 새 파일에 두면 그 파일에는 표지가 없어, 표가 진입에 들어가도 검사가 잡지 못한다. NFR8.381은 같은 판의 CSS 변수(약 22개 × 두 모드)를 진입에 넣는다고 해서, 진입에 들어가는 것(변수)과 들어가면 안 되는 것(hex 표)의 경계가 문장에 모호하게 섞여 있다. | 표의 위치를 하나로 정한다(`theme-values.ts`에 두면 기존 표지가 막아 준다). 새 파일을 쓸 거면 그 파일의 표지 문자열을 `ENTRY_FORBIDDEN_TEXTS`에 더하는 것을 요구로 적는다. 판정 기준을 "금지 문자열 N개 0건 발견"으로 맞추고, 진입에 들어가는 것은 CSS 변수뿐이라고 한 문장으로 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-requirements/performance-requirements.md > NFR8.381, NFR8.382 | 진입 몫 +2,500B 목표에 산출 근거가 없다. 예산 항목(부품 다섯, 바뀐 공용 부품, 문구 약 15쌍, 판 변수 약 44선언)을 추정해 보면 목표를 넘을 수 있다. 줄이는 순서 (1)(2)는 CSS 변수만 줄이고, 가장 큰 몫일 수 있는 문구와 부품 코드는 뺄 수 없다(AC6.1.1). 또 +2,500B 초과 ~ +3,500B 미만 구간에서 (1)(2)를 한 뒤 어떻게 하는지(진행인지 멈춤인지)가 비어 있다. 한도 709,610B와 여유 7,579B(U32 뒤 Node 22 702,031B) 자체는 맞다. | 항목별 대략 바이트 추정을 한 줄로 더하고, (1)(2) 뒤에도 +2,500B~+3,500B면 진행하되 코드 요약에 이유를 적는다 같은 구간 규칙을 쓴다. 판정은 Node 22 측정을 그대로 쓴다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-requirements/security-requirements.md > NFR3.382 | "채움 종류 배지(R·D)의 글자 대비도 4.5:1 이상이다(지금 값 확인)"는 요구인지 조사 일감인지 모호하다. 지금 값이 4.5:1에 못 미치면 어떻게 하는지 없다. | 현재 최솟값을 NFR 단계에서 재서 적거나, 못 미치면 고치는 것이 이 단위의 일인지 별도 일인지 정한다. 기대값은 내림해 굳힌다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-requirements/security-requirements.md > NFR3.385 | 게이지 meter의 이름 규칙이 "이름 있는 meter"뿐이다. 기능 설계는 `aria-label`에 인텐트 이름을 넣는다("NFR Met: <인텐트 이름>"). 이는 기록에서 온 글자라 NFR2.382("설명에 기록 글자를 넣지 않는다")와 짝이 안 맞아 보일 수 있고, 시험이 무엇을 단언해야 하는지도 모호하다. 화면 설명의 15개 화면 h1 보장(불러오는 중·오류)도 판정은 "h1 수 시험"뿐이다. | meter 이름은 기존 ProgressBar와 같은 글자(React 속성으로만, 이름 없는 meter 0건)라고 적고, 단위 시험 단언을 명시한다. 불러오는 중·오류 상태 h1 시험이 어느 화면을 가짜 실패로 만드는지 한 줄 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u38-shared-components/nfr-requirements/security-requirements.md > section 1 (보안) | 상위 NFR2의 읽기 전용·127.0.0.1 바인딩·Host·Origin·CSP 유지에 대해 "이 단위는 서버·CSP를 바꾸지 않고 인라인 스크립트도 더하지 않는다"는 한 줄이 없다. traceability는 NFR2를 OK로 처리했다. | NFR2.386으로 서버·CSP 변경 없음과 기존 보안 시험(CSP e2e) 녹색을 한 줄 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| vitest.config.ts PATH_TARGETS 확인 | 55곳(행 수), `delta-format.ts` = u22-value-kit, `MetricCard.tsx` = u18-metric-cards-dashboard, 다른 다중 소유는 `src/shared/time-rules/**` 하나 | 55 → 57 계산은 맞다. 소유 확대는 선례가 하나뿐이라 근거를 요구한다(Major 1) |
| scripts/check-bundle.mjs 확인 | `DELTA_CHIP_LIMIT_BYTES` 4,096, `ENTRY_FORBIDDEN_TEXTS` 2개 | NFR8.384·NFR8.383의 숫자가 맞다. 새 파일 표에는 표지가 없다(Major 2) |
| visual/index.ts 확인 | `theme-values.ts` 값은 재내보내기 하지 않고 시험만 가져온다고 주석에 적혀 있음 | "진입에 안 들어간다"는 현재 구조와 일치한다 |
| Cloudscape 3.0.1407 | `Button.nativeButtonAttributes`와 `Table.stickyColumns`가 `interfaces.d.ts`에 있음 | 기술 선택표의 두 API는 실재한다 |
| 빌드·시험 실행 | 실행하지 않음(NFR 단계 산출물만 검토) | 진입 크기 702,031B는 U32 코드 요약의 값을 그대로 인용한 것으로 확인하지 않았다 |

### Summary

모든 요구가 시험 가능하고, 보안·접근성 요구가 기능 설계(React 글자 자식, 고정 문구, 토큰만, 4.5:1, 키보드, h1)를 대체로 덮으며, NFR7·NFR10 처리와 traceability도 맞다. 다만 두 Major(경로 목표 공동 소유 확대의 근거와 판정, 엷은 판 hex 표의 진입 금지 검사 공백)는 코드 생성 전에 문장으로 정리하는 편이 안전하다. 자문 검토라 판정은 READY다.
