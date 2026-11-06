## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/performance-requirements.md > NFR1.21, Assumptions & Open Questions 둘째 줄 | 캐시 없음 1초 시험은 U4 색인과 U5 비용 묶음이 이미 만들어진 상태에서 `hero(now)`만 잰다. 그런데 스냅샷이 바뀐 직후에는 U4 타임라인(첫 사용 때 인텐트별로 만들어 슬롯에 보관)과 U5 비용 묶음(`SLOW_BUILD_MS` = 500ms를 넘으면 경고할 만큼 걸릴 수 있음)이 둘 다 비어 있고, 대시보드의 `/dashboard`와 `/metrics/hero`가 동시에 나가므로 먼저 도착한 쪽이 그 비용을 낸다. 지난 U8 규모 시험(`tests/u8-reports-analytics/server/scale.test.ts`)은 첫 요청에 이 비용을 넣어 첫 요청 2초, 같은 스냅샷 1초로 나눠 잰다. 이 문서는 첫 요청 경로를 재지 않고 NFR1.24(첫 표시 3초)도 이를 확인하지 못한다. 또 `scopeRuns`·`scopeEvents`가 호출마다 배열 11만 개를 새로 만드는지 슬롯에 한 번 만들어 두는지, 그리고 그 시간이 `hero(now)` 안에 드는지 밖인지 정해져 있지 않다. 경로·JSON 직렬화 시간도 재는 범위에서 빠져 있다. | NFR1.21 옆에 "스냅샷이 바뀐 뒤 첫 요청" 항목을 더한다(U4·U5가 비어 있는 상태에서 `/metrics/hero` 첫 응답 한도, 예: 지난 U8처럼 로컬 2초·CI 4초). `scopeRuns`·`scopeEvents`는 슬롯당 한 번만 만들고 호출마다 복사하지 않는다는 조건과, 재는 범위(경로 응답 전체인지 `hero` 호출만인지)를 문서에 적는다. 같은 가정을 NFR1.24 끝-끝 시험이 어떻게 확인하는지도 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/performance-requirements.md > NFR1.21 시험 데이터, Assumptions & Open Questions 첫 줄 | 시험 데이터(실행 30,000개, 사건 80,000개)는 지난 U8 규모 시험이 같은 인텐트 2,000개에서 쓰는 모양(실행 40,000개, 결정 지점 100,000개)보다 작다. U10 tech-stack-decisions는 "U12 NFR 설계에서 실제 측정으로 다시 확인한다"고 넘겼지만 이 문서는 그 확인을 하지 않고 NFR 설계로 다시 미룬다. 목표 1초는 이 데이터에서 계산 시간(수십 ms 수준으로 예상)보다 훨씬 넉넉해 성능 퇴행을 잡는 힘이 약하다. 한 인텐트 안 이차 계산도 15개 x 40개 크기에서는 드러나지 않는다. | 기존 `syntheticWorld`(실행 40,000개·결정 100,000개)를 재쓰거나 더 작은 모양을 쓰는 이유를 적는다. 이번 인텐트 자체 기록으로 인텐트당 실행·사건 수를 한 번 재서 가정을 확인하거나, 확인 책임을 NFR 설계로 넘긴다고 이름 붙여 적는다. 실행이 여러 주에 걸치는 긴 실행도 데이터에 섞는다고 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/performance-requirements.md > NFR1.24 | "핵심 지표 자리는 지난 카드·표를 막지 않는다"는 화면 쪽 이야기만 한다. 서버는 U8 방식대로 마지막 await 뒤 계산을 동기로 하므로, 캐시 없는 계산(최대 1초)이 도는 동안 같은 Node 프로세스의 `/dashboard` 응답과 상태 폴링도 늦어진다. 3초 안에 들어오는지는 두 요청의 합으로 따져야 한다. | 서버 계산이 동기라 다른 요청을 그 시간만큼 늦춘다는 점과, 첫 표시 3초가 `/dashboard` 응답 + 핵심 지표 계산 최대치를 합쳐도 지켜진다는 점을 한 줄로 적는다. 끝-끝 시험을 이 조건(캐시 없음, 인텐트 2,000개)에서 돌릴지 정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/observability-requirements.md > NFR1.31 (그리고 traceability.json NFR1 target) | 세부 번호 규칙(U10 x.1~x.9, U11 x.11~, U12 x.21~)에서 U12 몫은 x.21~x.30인데 NFR1.31이 있다. 다음 단위(x.31부터)와 겹칠 수 있다. 나머지 상위 NFR의 번호는 규칙 안이고 traceability.json의 ID는 문서에 모두 정의되어 있다(확인함). | NFR1.31을 NFR1.30 이전 빈 번호(예: 기존 번호 정리)로 옮기거나, NFR1 항목을 합쳐 x.30 안에 둔다. 번호를 옮기면 traceability.json도 함께 고친다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/tech-stack-decisions.md > NFR9.22 | 95% 기준 대상 `src/web/u3-hierarchy-people/onboarding.ts`(안내 카드 판단 순수 함수)는 기능 설계 `frontend-components.md`의 파일 표(67~72줄)에 없다. 거기에는 `OnboardingCard.tsx`만 있고 판단 로직 위치가 정해져 있지 않다. 새 경로가 `vitest.config.ts`의 `PATH_TARGETS`에 들어가려면 파일이 실제로 있어야 한다. | 기능 설계 파일 표에 `onboarding.ts`를 더하거나(코드 생성 단계에서 만든다고 명시), NFR9.22에서 파일 이름 대신 "안내 카드 판단 순수 함수가 있는 파일"로 쓰고 코드 생성에서 이름을 확정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/scalability-requirements.md > NFR1.28, reliability-requirements.md > NFR6.22 | 동시 요청 항목은 "캐시에는 나중 것이 남음"이라고 하는데, 서로 다른 스냅샷으로 계산한 두 요청이 겹치면 오래된 스냅샷 결과가 나중에 끝나 새것을 덮을 수 있다(키가 달라 다음 요청이 다시 계산하므로 값은 틀리지 않지만 캐시가 흔들린다). 또 계산 중 예외가 났을 때 캐시 항목이 절반만 바뀌지 않는다는 조건이 없다. | "캐시는 계산이 끝까지 성공했을 때만 한 번에 바꾼다, 더 오래된 스냅샷 결과는 새 항목을 덮지 않는다"를 신뢰성 항목으로 더하고 경로 시험에 넣는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/performance-requirements.md > NFR1.26 | 인텐트 200개 대비 2,000개의 시간 비율(15배 이하) 시험은 200개 쪽 시간이 수 ms로 매우 짧아 흔들리기 쉽다(지난 U8 시험은 두 규모 모두 여러 번 재서 최소값을 썼다). 비율 상한 15배도 선형(10배) 대비 넓다. | 여러 번 재서 최소값 또는 중앙값을 쓰고, 작은 쪽에 절대 하한(예: 5ms)을 둔다고 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u12-dashboard-hero/nfr-requirements/security-requirements.md, reliability-requirements.md | 상위 NFR2의 "새로 읽는 파일의 크기 상한·경로 안전", NFR8의 서머타임 같은 주 경계 문제가 명시적으로 다뤄져 있지 않다. 이 단위는 새 파일을 읽지 않으므로 해당 없음일 가능성이 높지만 문서에 적혀 있지 않다. 서머타임이 있는 서버 시간대에서는 8주 사이에 하루가 23·25시간인 주가 생긴다. | 보안 문서에 "새 파일 읽기 없음, 크기 상한 해당 없음" 한 줄을 적는다. 신뢰성 또는 NFR8.21에 서머타임이 낀 시간대의 주 경계 시험(예: 한 주가 서머타임 전환을 포함)을 한 줄 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 단계에 지정된 검증 도구 | 지정된 도구 없음, 실행하지 않음 | 대신 수동으로 확인했다. |
| traceability.json ID 확인(수동) | PASS | 상위 NFR1~NFR11이 모두 coverage에 있고 target의 모든 세부 ID(NFR1.21~NFR1.31, NFR2.21~NFR2.26, NFR3.21~22, NFR4.21, NFR5.21, NFR6.21~25, NFR7.21~22, NFR8.21, NFR9.21~22, NFR10.21~22, NFR11.21~22)가 나머지 문서에 정의되어 있다. U11 traceability.json과 같은 모양이다. |
| 상위 NFR 대응(수동) | PASS | requirements.md 3절의 NFR1(히어로 1초·200ms), NFR10(진입 묶음 30KB, U12 몫 6KB, 여유 17,294B), U11 코드 요약(남은 여유 17,294B, `ENTRY_GZIP_LIMIT` 709,610)과 숫자가 맞는다. C19의 열린 질문(1초 측정, 주 단위 캐시 키)은 NFR1.21·1.22로 측정 조건이 정해졌으나 측정값은 아직 없다. |
| 기능 설계와 대조(수동) | PASS(1건 예외) | BR88.6 캐시 키·BR88.7 입력 검사·BR89.4 오류 격리와 NFR2.21, NFR6.22~23, NFR1.23이 맞는다. `onboarding.ts`만 기능 설계 파일 표에 없다(Minor). |

### Summary

NFR 문서는 상위 NFR1~NFR11을 빠짐없이 짚고 기능 설계와 대체로 맞지만, 캐시 없음 1초 시험이 U4·U5가 데워진 상태만 재기 때문에 스냅샷이 바뀐 직후의 첫 요청 비용이 목표 어디에도 들어 있지 않다(Major 1건). 나머지는 시험 데이터 모양, 번호 규칙(NFR1.31), 캐시 쓰기 조건 같은 Minor라서 판정은 READY이고, 첫 항목을 NFR 설계 전에 고치는 것을 권한다.
