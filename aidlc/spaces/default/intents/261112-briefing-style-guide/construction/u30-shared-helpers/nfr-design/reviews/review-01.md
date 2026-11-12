## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-12T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/nfr-design/security-design.md > 2절 T2, 3절 시험 S10·S11, 3절 끝 문단 | 문서는 S10·S11이 "값을 돌려준 뒤 헬퍼는 다시 비교하거나 await 하지 않는다"는 불변식을 "직접 확인한다"고 쓴다. 실제로는 그렇지 않다. S10은 헬퍼가 저장소를 모르므로(문서도 인정) 헬퍼가 다시 비교할 수 없어 항상 통과하는 시험이다. 또 헬퍼가 값을 돌려주기 전에 `await`를 하나 더 끼워도 `toBe` 단언은 그대로 통과한다. S11은 가짜 시도 몸통이 직접 비교해 RETRY를 돌려주는 모양이라 S7(다섯 번 RETRY)과 같은 반복 동작만 본다. 그래서 검토 R-01(nfr-requirements)이 요구한 "헬퍼가 값을 바꾸거나 다시 비교하지 않는다"는 판정 기준은 시험으로 입증되지 않는다. 또 헬퍼 때문에 시도 몸통이 끝난 뒤 호출자가 값을 받기까지 마이크로태스크 hop이 늘어난다(`await attempt()` + async return). `u4-decisions-time/index.ts`의 `view()` 주석은 "돌려받은 슬롯을 먼저 await 하지 말고 쓰라"고 한다. 문서는 이 hop 증가를 "지금 루프 몸통이 하던 await와 같다"(logical-components 3절)고만 쓰고 있어 정확하지 않다. | S10·S11의 설명을 실제로 확인하는 내용에 맞게 고친다(S10 = 값 객체를 그대로 돌려줌과 시도 1회, S11 = RETRY 뒤 재시도). "다시 비교하거나 await 하지 않는다"의 입증은 다음으로 바꾼다. (a) 헬퍼 시그니처에 저장소·id가 없음을 설계 규칙으로 못박고, (b) 시도 몸통 안의 "비교부터 return까지 await 없음" 구간이 파일마다 그대로인지를 V1·V2 자리(u5, u6, u8, u8-value, u10, u4)별로 코드 요약 표에서 확인하는 항목으로 둔다. 가능하면 자리마다 기존 경쟁 시험이 이 구간을 덮는지 적는다. 마이크로태스크 hop이 늘어난다는 점과 u4 `view()` 호출자 영향이 없다는 근거(반환 값이 그 스냅샷에 묶여 있음)를 1~2줄로 문서에 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/nfr-design/security-design.md > SC-7, 시험 S9 | SC-7은 "실패한 promise는 표에서 지우고, 201번째 키가 들어오면 가장 오래된 키를 지운다"고 쓴다. S9는 실패 뒤 `reload`로 다시 부르고 load가 2번이라는 것만 본다. 그런데 reload는 실제 키 끝의 순번(`#reloadTick`)을 바꾸므로, 실패한 항목을 표에서 지우지 않아도 load는 2번 불린다. 따라서 S9는 삭제를 입증하지 못하고, 200개 상한 시험은 아예 없다. | S9에 같은 실제 키로 다시 요청하는 경우(예: 자리를 다시 마운트)를 더해 실패 항목이 지워졌음을 확인한다. 201번째 키 시험을 별도로 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/nfr-design/security-design.md > SC-5, 시험 S6 | SC-5는 "지금의 snapshot·app-shell ESLint 경계 블록을 그대로 쓴다"고 한다. `eslint.config.js`에는 `src/server/snapshot/**`나 `src/web/app-shell/` 전체를 대상으로 하는 블록이 없다(app-shell은 `visual/**`와 `title.ts`뿐). 헬퍼에 적용되는 것은 서버 일반 블록(프로세스 모듈·파일 쓰기 제한)과 웹 일반 블록이고, 둘 다 `fetch`는 막지 않는다. 그래서 NFR2.303을 지키는 것은 S6뿐인데, S6은 "정적 시험 한 개 또는 린트 경계"로 열려 있다. | SC-5의 근거 문장을 실제 설정에 맞게 고친다. S6은 새 경계 메시지를 더하지 않는 이상 정적 시험 한 개로 확정하고, 검사 대상 파일 세 개와 금지 목록(`fetch`·`XMLHttpRequest`·`node:`·`child_process`)을 시험에 명시한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/nfr-design/logical-components.md > 1절 루프 수 설명, 2절 U7 문장 | "`for (let attempt` 수를 파일마다 세어 확인했다"고 쓰지만 실제로 그 문자열을 세면 `src/server`에서 20곳이다. 20번째는 `u6-governance/catalog/store.ts` 208행의 새 카탈로그 id 뽑기 루프(시도 20회, 스냅샷 재시도가 아님)이다. 이를 옮기지 않는다는 말이 없어, 코드 생성이 같은 문자열 검색으로 확인하다가 잘못 옮기거나 개수를 다시 틀릴 수 있다. 또 "FD의 20곳은 u8 두 파일을 따로 센 잘못"이라는 설명은 맞지 않는다(FD 표의 합이 이미 19이다). 그리고 "U7 featured의 로그 호출은 지금 루프 밖에 있다"도 사실이 아니다. 시작 시각은 루프 밖이지만 `demo-featured` 로그는 루프 안에서 값을 돌려주기 직전에 있다. | 개수 근거를 "`MAX_ATTEMPTS`를 쓰는 스냅샷 재시도 루프 19곳(9개 파일), `catalog/store.ts` id 뽑기 루프는 대상 아님"으로 고친다. FD 차이 설명을 바로잡는다. U7 문장은 "로그를 헬퍼 호출 뒤로 옮기되 내용(이벤트·mode·basis·ms)은 그대로"로 고친다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/nfr-design/logical-components.md > 4절 진입 묶음 (추정, 한도 초과 시 대응 2번) | (1) 추정 −67B에는 `useSlotLoad`·`useGovernanceLoad`·`useChartRequest`·`sharedRequest`를 얇은 위임으로 남길 때 진입에 더해지는 바이트가 들어 있지 않다. (2) 대응 2번은 share 표 코드를 훅에서 U4 자리 파일로 옮기라고 하는데, 둘 다 진입에 있어 같은 바이트가 자리만 바꾼다. 문서도 "줄어드는 양만큼만 효과"라고 쓰지만 줄어드는 양이 사실상 0이라 실행 가능한 대응이 아니다. (3) 팀 관행으로 보면 이 추정에서도 CI 여유가 1,000B 아래다(로컬 여유 약 1,366B+67B에서 약 600B를 빼면 약 830B). 그래서 Node 22 재측정은 조건부가 아니라 필수다. | (1) 위임을 남기는 경우 추정에 그 바이트를 더하거나 오차 범위(±150B)에 명시한다. (2) 대응 2번을 실제로 바이트가 주는 수단(예: 진입에서 쓰이지 않는 갈래 제거, 슬롯 옵션을 줄인 변형)으로 바꾸거나 삭제하고, 곧바로 3번(요청자에게 숫자를 가지고 묻기)으로 가게 한다. (3) Node 22 재측정을 필수 단계로 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/nfr-design/logical-components.md > 5절 "바뀌는 기대값" | "U6 자리는 key가 바뀌면 이전 요청을 중지한다(지금은 무시만 함)"고 쓰지만, U6 `GovernanceSlots.tsx`의 load 함수(`fetchIntentVersion(intentKey)`, `fetchDocuments(...)` 등)는 `signal`을 받거나 넘기지 않는다. 신호를 넘기지 않으면 실제로는 중지되지 않고 지금처럼 답만 무시된다. 반대로 신호를 넘기도록 호출을 고치면 호출 모양과 서버 부하가 달라진다. 어느 쪽인지 문서에 없어 NFR5.302의 "기대값만 고친다"가 무엇을 가리키는지 불분명하다. U4 share 모드도 마찬가지로 중지가 없다. | U4·U6 load가 신호를 받지 않는 채로 둔다(= 답 무시만 동일)고 명시하거나, 신호를 넘기도록 바꾸는 호출을 목록으로 적고 NFR5.302 변경 사유에 포함한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine sensor-traceability --stage nfr-design` | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | NFR2.301~2.304, 1.301, 5.301, 5.302, 6.301, 8.301, 9.301, 11.301이 모두 덮인다. nfr-requirements 두 문서에 나오는 NFRx.30y 11개와 일치한다. |
| 소스 확인: `for (let attempt` 개수 | `src/server`에서 20곳. 19곳은 `MAX_ATTEMPTS` 재시도, 1곳은 `catalog/store.ts:208`의 id 뽑기(20회) | 19곳/9개 파일 주장은 맞다. 단 근거 설명이 부정확하다(R-04). |
| 소스 확인: 이전 검토 R-01~R-03 반영 | R-02(`failureLog` 없으면 콘솔 0건)는 SC-2·S3으로 반영. R-03(한도 초과 대응·필수 항목)은 4절로 반영(대응 2번이 약함, R-05). R-01(불변식 시험)은 S10·S11로 이름은 붙였으나 입증이 약하다(R-01) | 3건 모두 문서에 흔적은 있고 1건은 실질이 부족하다. |
| 소스 확인: `dist/web/.vite/manifest.json` | CostCharts·ReportCharts 청크가 `index.html`(진입)을 정적으로 import하고 `_cost-charts`·`_report-charts`가 따로 있다 | 지연 청크가 진입의 `useResource`를 가져다 쓴다는 배치 추론은 타당하다. `import()` 경로를 자리 파일에 남긴다는 결정도 청크 이름 유지에 맞다. |
| 소스 확인: `eslint.config.js` | `snapshot/**`·`app-shell/` 전체용 블록 없음 | R-03의 근거. |

### Summary

새 입출력이 없는 library 단위로서 로그는 이름만, 오류는 그대로, 실패는 자리 안이라는 보호를 헬퍼 설계에 잘 옮겼고, 추적성 검사도 통과하며 루프 수 19곳도 맞다. 가장 큰 문제는 "값을 돌려준 뒤 비교·await 없음"이라는 핵심 불변식을 S10·S11이 입증하지 못한다는 점이다(Major 1건, READY 기준 안). 나머지 Minor 5건은 시험 입증력, 설정 근거, 번들 대응의 정확도를 높이는 제안이다.
