## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-requirements/performance-requirements.md > NFR1.12 | 점 2,000개 시험 인텐트를 Playwright에서 어떻게 띄우는지 적혀 있지 않다("시험 전용 지어낸 인텐트 기록"뿐). 실제 서버는 `ATLAS_DEMO_SELF=off` 데모 모드로 뜨고, 지금 `decisions.spec.ts`는 임시 작업 폴더를 `buildWorkspace`/`auditFile`로 만들어 `POST /api/v1/sources`로 등록하고 실제 모드로 바꾼 뒤 끝에 되돌린다. 이 방식을 안 쓰면 개발자가 방식을 새로 정해야 하고(데모 샘플에 2,000건을 커밋하면 NFR4.11·Forbidden 규칙과 부딪힌다), 8개 레인(사람)·단계 실행·정렬된 시각을 어떻게 만드는지, 이벤트 2,000개가 인덱싱·`/events`(쪽 나누기 없음) 응답으로 모두 오는지도 정해지지 않았다. 또 "새 '표시:' 글자가 나타날 때까지"는 전후 글자가 모두 "표시:"로 시작해 잘못 읽히기 쉽고, 시작·끝을 `performance.now()`로 어디서 재는지(페이지 안 클릭 핸들러 직전 ~ MutationObserver/다음 프레임, 아니면 Playwright 쪽 poll)와 반복·중앙값 규칙이 없어 시험이 흔들리거나 아무것도 못 잡을 수 있다. | NFR1.12에 시험 준비를 적는다: 임시 작업 폴더에 `buildWorkspace`로 인텐트 하나(사람 8명, 이벤트 2,000개, 고정 시드)를 만들어 `/api/v1/sources`로 등록하고 `waitMode(real)` 후 열며, 끝에 데모 모드로 되돌린다(`decisions.spec.ts`의 reset 패턴). 측정은 "표시:" 뒤 범위 글자가 클릭 전과 달라지는 순간까지로 정의하고, 시계 위치(페이지 안 `performance.now()`+MutationObserver 권장)·워밍업 1회·N회 중앙값을 적는다. 2,000개 인덱싱·`/events` 응답이 정상 도착함을 확인하는 사전 단언도 둔다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-requirements/performance-requirements.md > NFR1.15 | "탭을 바꿔도 새 요청이 없다"가 기능 설계와 어긋난다. BR84.2는 Cloudscape Tabs가 고른 탭만 그리고 탭을 다시 열면 새로 그린다고 하는데, 요약 탭에는 자리 부품(`intent.detail.version`, `traceSummary`, 새 `cost`)이 있어 요약 탭에 돌아올 때마다 다시 마운트되며 자기 요청(특히 `/cost/summary`)을 낸다. 괄호의 "자리 부품의 요청은 그 단위 몫"이 이 예외를 문장 끝에만 두어, 확인 방법인 "요청 대역 호출 수"가 무엇을 세는지(전체 fetch인지 C5 네 요청만인지)가 불분명하다. U11 화면 시험에서 U5 비용 자리가 등록되지 않으면 수치가 달라지고, 등록되면 "네 요청만"이 거짓이 된다. | NFR1.15를 "C5 네 요청(intent, stages, events, outputs)은 탭을 바꿔도 각각 1회만 간다. 자리 부품이 내는 요청은 세지 않는다"로 고치고, 시험은 이 네 경로만 세게 한다. 자리 부품이 탭을 다시 열 때 다시 요청하는지(허용 여부, 캐시 사용 여부)를 한 줄로 정한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-requirements/tech-stack-decisions.md > NFR3.11 (그리고 NFR3.12 첫 항목) | "탭 다섯 각각"에 axe·키보드 시험을 거는데, 기능 설계(BR84.1)는 `intent.detail.trace` 자리를 채우는 단위가 없으면 trace 탭을 목록에서 뺀다. 그 자리를 채우는 U9는 U11에 의존한다(U9 → U11, 단위 의존 표). 따라서 U11 단위 끝에서는 탭이 넷뿐이라 "다섯" 시험은 통과할 수 없거나, 시험이 가짜 trace 채움을 심어야 하는데 그 방식이 적혀 있지 않다. | "탭 넷(summary·timeline·decisions·outputs)에 axe·키보드, trace 탭은 U9 몫(U11에서는 `?tab=trace`가 기본값으로 떨어지는지와 탭 목록에 없는지만 확인)"으로 고치거나, 시험 전용 채움을 쓴다면 그 방식을 NFR에 적는다. 이에 맞춰 NFR3.11의 상태 목록과 traceability의 NFR3 대응도 같은 문구로 맞춘다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-requirements/tech-stack-decisions.md > NFR9.11 | 요구사항 NFR9는 "새 계산(그래프 묶음 등)을 각 단위의 경로 기준 대상에 넣을지 설계에서 정한다"고 했다. 이 문서는 `cluster.ts`·`viewport.ts`·`gantt-rows.ts`를 95% "목표"로만 두고 경로별 기준 표에는 넣지 않는다. 이유 "화면 단위라 전체 80% 안에서 관리"는 U10 VisualKit(화면 부품)에는 맞지만, 이 세 파일은 BR86.1·86.2·85.1의 완전한 순수 계산이라 시험도 쉽고 성능 목표(NFR1.11)가 달린 핵심 로직이다. 강제되지 않는 목표는 코드 요약 문장으로만 남는다. 또 `vitest.config.ts`의 `server`/`web` 프로젝트 include에 `tests/u11-intent-detail/**`가 들어가야 시험이 돌고 범위 실행이 인식하는데(U10은 NFR9.2로 이를 적었다), U11에는 그 항목이 없다. | 세 순수 함수 파일을 경로별 95% 기준 대상에 넣거나(U10의 time-rules 방식), 넣지 않는 이유를 구체적으로 적는다. 시험 설정 항목을 추가한다: `vitest.config.ts`에 `tests/u11-intent-detail` include를 코드 생성 첫 단계로 넣는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-requirements/performance-requirements.md > NFR1.11, NFR1.14 | 두 node 성능 시험의 측정 방법이 얇다. NFR1.14는 로컬·CI 구분이 없고 단계 실행 500개의 모양(단위 수, 재실행 줄 수)이 없으며, NFR1.11은 "고정 시드 사건"만 있고 워밍업·반복·중앙값이 없다. 한 번 잰 값에 JIT 지연이 섞이면 20ms/30ms에서 간헐 실패한다. | NFR1.14에 CI 한도(U10 NFR1.1처럼 2배)와 데이터 모양을 적고, 두 시험 모두 워밍업 후 N회 중앙값(또는 최소값)으로 판정한다고 쓴다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-requirements/security-requirements.md > NFR2.11 | "tab·focus는 정해진 목록 밖이면 기본값(BR84.1)"이라 하는데 BR84.1은 tab 목록만 정하고 focus의 허용값 목록은 어디에도 없다(BR86.4에 `first-A`만 나온다). focus가 모르는 값이면 어떻게 되는지 시험 기준이 없다. | 허용 focus 값 목록(현재 `first-A`)을 NFR2.11 또는 BR84.1에 적고, 모르는 값은 무시(범위 전체)로 한다는 기대값을 시험 항목에 넣는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 확인(traceability.json 대 requirements.md NFR1~NFR11) | 상위 11개 모두 대응 있음 | 대응표 자체는 완전함. 단 NFR3 대응이 위 Major(탭 다섯)로 실제로는 충족 불가한 문구를 가리킴 |
| 직접 확인(playwright.config.ts, decisions.spec.ts, vitest.config.ts, check-bundle.mjs) | 데이터 모드·`ENTRY_GZIP_LIMIT` 존재, u11 include 없음 | 큰 인텐트 등록 패턴은 있으나 NFR에 안 적힘. 진입 묶음 한도(합계 30KB)는 U10이 강제하므로 NFR10.11의 8KB 안내는 충돌 없음 |

### Summary

수치(100ms, 1초, 8KB, axe 0건 등)는 상위 NFR과 기능 설계(BR86.7)에 맞게 옮겨졌고 대응표도 완전하다. 다만 가장 중요한 100ms 시험의 큰 인텐트 준비·측정 방식, 요청 수 기준과 탭 재마운트의 충돌, U11에서는 존재할 수 없는 trace 탭에 대한 시험 요구, 이 세 가지(Major 3)를 고쳐야 개발자가 추측 없이 만들 수 있다.

NOT-READY
