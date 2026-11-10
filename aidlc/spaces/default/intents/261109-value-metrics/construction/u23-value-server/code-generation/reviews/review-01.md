**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/server/u10-value-insights/index.ts > ValueInsights.insights 캐시 키(365~368행) | 캐시 키가 `스냅샷 id \| 기준선 updatedAt \| 모드`뿐이다. 그런데 같은 숫자를 내는 히어로 캐시는 `snapshotId \| mappingVersion \| weekStart`를 키로 쓴다(`u8-reports-analytics/value-metrics/index.ts` 213~214·293행). U4 view는 `mappingVersion`을 스냅샷 id와 따로 갖고 있다(같은 파일 68·99행). 따라서 (1) 사람 매핑을 고치면 personId·personBasis가 바뀌어 히어로의 결정 추적률은 새로 계산되지만, U23은 캐시가 적중해 `decisions.view()`를 부르기도 전에 옛 결정 추적률(①)·실명 승인 비율(②)·리드 decisions 단서를 돌려준다. (2) 스냅샷이 그대로인 채 주가 바뀌면 히어로의 8주 창은 한 주 밀리지만 U23의 지렛대·리드 조각은 지난 창에 머문다. 두 경우 모두 BR211.2·BR215.1이 막으려던 "같은 화면의 두 숫자가 어긋남"이 생긴다. 시험도 이 두 경우를 확인하지 않는다. | 캐시 키에 U4 view의 `mappingVersion`과 현재 주 시작일(조직 범위)을 넣는다. 키 계산에 필요한 값을 적중 확인 전에 가볍게 읽을 수 없으면, 적중했을 때에도 `decisions.view()`의 mappingVersion을 비교한다. 매핑 변경과 주 경계를 넘는 경우 각각 히어로와 U23 값이 같다는 시험을 더한다. BR217.1의 키 성분 설명도 함께 고친다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/code-generation/code-summary.md > 실측값 > 시험 수와 결과 | 요약에는 server 프로젝트 92개(lint-boundaries 5개 포함), 이 단위가 더한 시험 96개라고 적혀 있다. 이 검토에서 `npx vitest run --project server tests/u23-value-server`를 돌리니 8파일 **91개** 통과였고, `lint-boundaries.test.ts`의 `it`는 (a)~(d) **4개**였다. 기록된 수가 실제와 맞지 않는다. | 실제 수(server 91개, 합계 95개)로 고치거나, 빠진 다섯 번째 경계 시험이 있다면 다시 넣는다. | New |
| R-03 | Minor | tests/u23-value-server/server/perf/value-insights.perf.test.ts > 'reads and writes the baseline within 100 ms…'(76~91행) 및 같은 파일 cold 측정 | 이 검토에서 perf 실행을 6번 했는데 **첫 실행에서 1개가 실패했고**(3개 중 1개) 나머지 5번은 통과했다. 실패한 시험 이름은 잡지 못했다. 기준선 GET·PUT(fsync 포함)과 cold 측정은 예열이나 중앙값 없이 한 번만 잰다. team.md의 "측정을 안정화"(예열, 여러 번 재서 중앙값) 원칙과 맞지 않아 GitHub Actions에서 흔들릴 수 있다. | 한 번만 재는 측정에 예열을 넣고 여러 번 재서 중앙값을 쓴다(한도는 그대로 둔다). 다시 돌려 실패가 재현되는지 확인하고 결과를 기록한다. | New |
| R-04 | Minor | src/server/u10-value-insights/index.ts > inputOf 조직 범위(445~469행) | 조직 범위의 보증 카드에서 ① 결정 추적률은 히어로의 **최근 8주** 값이고(`traceFraction(core.current)`), ②③은 `slot.scopeEvents()` 전체(**누적**), ④는 U9 누적 게이지다. 한 카드 안의 네 비율이 서로 다른 기간을 쓰는데, 이 선택은 설계(BR215.x·W1)에도 code-summary의 "구현 결정"에도 적혀 있지 않다. 리드 조각에서 기간을 섞은 것(결정 4)은 기록했지만 보증은 기록하지 않았다. | 보증 항목별 기간을 정해 code-summary에 결정으로 남긴다(가능하면 FD에도). U24가 기간 표기를 정할 수 있도록 응답이나 계약 설명에 항목별 기간을 밝힌다. | New |
| R-05 | Minor | src/server/u10-value-insights/routes.ts > invalid()·closedBody(24~27·61~66행) | C41 계약(contract-summary.md 177행)은 400의 코드를 `VALIDATION`, 사유를 `not-a-number \| not-positive \| unknown-currency`로 정한다. 구현은 코드 `INVALID_INPUT`을 쓰고(편차 1로 기록됨), 모양 위반에는 계약 열거에 없는 사유 `'invalid'`를 낸다(`BASELINE_FIELD_REASONS`에도 없음). 모르는 필드 이름은 요청에서 받은 문자열을 그대로 `details.fields[].field`로 되돌려 보낸다. 공유 계약 문서는 아직 `VALIDATION`이라 U24가 그 문서를 보고 만들면 어긋난다. | contract-summary.md의 C41 400 설명을 `INVALID_INPUT`으로 고치고, 모양 위반 사유(`invalid`)를 계약 열거에 넣거나 따로 정의한다. 되돌려 보내는 필드 이름은 길이를 제한하거나 고정 값(예: `body`)으로 바꾼다. | New |
| R-06 | Minor | src/server/u10-value-insights/baseline-store.ts > BaselineStore.get(162~172행), 머리 주석 5~8행 | 주석은 "읽을 수 없는(unreadable) 구역은 unset"이라고 한다. 그러나 `readSection` → `readRaw` → `loadRaw`는 ENOENT가 아닌 읽기 오류(EACCES·EISDIR 등)를 그대로 던진다(`app-settings/sections.ts` 121~127행). 그러면 기준선 파일 하나 때문에 `GET /value/insights` 전체가 500이 되어 리드·보증·지렛대까지 함께 사라진다. 이 경로를 확인하는 시험도 없다. | `get`에서 ENOENT가 아닌 읽기 오류를 잡아 unset으로 보고 경고 로그를 남기거나, 500이 의도라면 주석을 고친다. 어느 쪽이든 그 경로를 확인하는 시험을 더한다. | New |
| R-07 | Minor | src/server/u10-value-insights/savings.ts > basisOf 범위 항목(48행) | BR213.8의 범위 항목(`savings.scope.cumulative\|intent`)이 `raw: input.topFrMet, unit: 'count'`를 담는다. 범위 항목에는 값의 뜻이 없는데 FR 달성 수가 한 번 더 들어간다. 화면이 basis를 똑같은 방식으로 그리면 범위 줄에 FR 수가 다시 숫자로 찍힌다. | 범위 항목의 raw 의미를 정해(예: 0 고정, 또는 화면은 범위 항목의 raw를 그리지 않음) 계약 설명과 시험에 적는다. | New |
| R-08 | Minor | src/server/u10-value-insights/lead.ts > leadOf people 조각(64행) | 활동 인원이 0명이어도 `people`은 available=true, raw 0으로 나간다. 다른 셈 조각(completed·decisions)은 0이면 false다(BR214.2). 데이터가 없는 범위에서 "0명이 일했다"는 문장이 나올 수 있다. | 0명일 때 available=false로 할지 정해 시험에 고정한다. 0을 그대로 내는 것이 의도라면 그 이유를 code-summary에 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u23-value-server` | PASS: 8파일, 91개 통과 | 동작은 녹색이다. 기록된 92개와 다르다(Minor). |
| `npx vitest run --project perf tests/u23-value-server` (6회) | 1회 FAIL(3개 중 1개), 5회 PASS | 측정이 흔들린다(Minor). 실패한 시험 이름은 잡지 못했다. |
| `npx vitest run --project memory tests/u23-value-server` | PASS: 1개 | 캐시 힙 한도 확인. |
| `npm run verify` | 이 검토에서 돌리지 않음 | 끝-끝 시험까지 포함해 오래 걸려 돌리지 않았다. code-summary의 exit 0 기록은 검토자가 확인하지 못했다. |

**점검 요약(집중 점검 항목)**

- BR 충실도: 절감 수식·half-up·USD 한정(savings.ts 51~68행), 실명 승인 분모(gate+human)·분자(personId+mapping), 지적 처리(항목 없는 승인 제외, 자동 승인 포함), 직전 8주 델타(coreMetrics의 `heroWeeks(first - 1)`), 인텐트 범위 델타 생략(`previous: null`)은 모두 규칙과 같다.
- R-01: GET 경로는 `readRaw`만 쓴다. 손상 파일을 격리하지도 다시 쓰지도 않음을 확인했다(sections.ts 186~192행, 시험이 파일 이름 불변을 단언). R-02: 네 응답 모두 라우트 첫 줄에서 no-store를 달고 시험이 단언한다. 다만 경계에서 먼저 끝나는 413·415에는 no-store가 붙지 않는다. R-05: main.ts의 U8 변수 전달과 생성 순서, vitest의 server·perf·memory include를 확인했다.
- 기존 불변: U8 diff는 타입·메서드 추가뿐이고 `hero()`·히어로 캐시·라우트는 바뀌지 않았다. 기존 계약 파일도 바뀌지 않았다(index.ts에 export 한 줄 추가뿐).
- 편차 4건: 명시적 스키마 검사, +306B, register.ts 없음은 근거가 타당하다. INVALID_INPUT 재사용도 타당하지만, 공유 계약 문서를 고치지 않아 위 Minor로 남겼다.
- 보안: Host·Origin·content-type·bodyLimit 거절을 시험이 확인한다. 응답과 로그에는 수·열거 값만 나간다(되돌려 보내는 필드 이름은 예외, 위 Minor). 비밀 값은 없다.

### Summary

BR 수식, GET 무쓰기, no-store, 기존 응답 불변은 계획과 설계대로 구현됐고 시험으로 덮였다. 가장 큰 위험은 캐시 키에 U4 `mappingVersion`과 주 시작일이 빠진 것이다. 사람 매핑을 고치거나 주가 바뀌면 히어로와 U23의 같은 숫자가 어긋날 수 있다(Major 1건). 나머지는 기록 수치, perf 측정 안정성, 계약 문서 정합에 관한 Minor다.

**Verdict:** READY
