## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U5 인프라 설계는 U4와 같은 모양을 정확히 이어받았고, 새 프로세스·포트·저장·나가는 연결·실행 의존이 없다는 주장은 실제 설정과 맞다. 확인한 근거는 다음과 같다.

- `package.json`의 의존은 U5 설계가 약속한 대로 `Intl`과 기존 Cloudscape만으로 충분하다.
- `vitest.config.ts`의 프로젝트 네 개(`server`, `git`, `memory`, `web`)와 `thresholds` 구조에 U5 include와 `'src/server/u5-cost/ledger/**': { lines: 95 }`를 더하는 방식은 U4 `time-rules` 선례와 같고, 기존 `lines: 80`과 `time-rules` 95를 낮추지 않는다.
- `.prettierignore`에 줄 하나를 더하는 방식과 U4 `fixtures-check.test.ts`에 해당하는 시험은 실제 선례가 있다.
- ESLint 블록 목록은 `nfr-design/logical-components.md`의 세 블록과 일치한다. 그중 `ledger/**`의 시계 금지는 `Date.now`와 인자 없는 `new Date()`를 막는다.
- GET 경로 둘이 Origin 검사 대상이 아니라는 설명은 `src/server/http/app.ts`와 맞다.
- 데모 합계 `$118.11*`은 기간 없는 `level=org` 호출이라 시계와 무관하게 확정된다. 데모 기록 날짜는 2026-08-10부터 2026-10-21 사이이고 오늘은 2026-11-04다.

막는 문제는 없다. 다만 끝-끝 시험의 기간 기대값 한 건은 시간대에 따라 흔들릴 수 있어 구현 전에 못 박는 것이 좋다. 나머지는 문서 정합성과 측정 가능성 보강이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/infrastructure-design/cicd-pipeline.md > "U5가 더하는 것" 4번 끝-끝 시험(기간 '직접 고르기') | '직접 고르기'를 "데모 기록이 있는 날짜 범위"로 잰다고만 적었고 경계가 정해져 있지 않다. 서버 시간대는 이 컴퓨터 그대로이고 `TZ`를 고정하지 않으며 CI는 보통 UTC다. 데모 비용 기록 시각은 `2026-08-10T00:30:00Z`부터 `2026-10-21T22:53:06Z`까지로 날짜 경계 근처에 있다. 범위를 첫날~마지막날로 빠듯하게 잡으면 UTC-5 같은 시간대에서는 8월 10일 00:30Z가 8월 9일로 밀리고, KST에서는 10월 21일 22:53Z가 10월 22일로 넘어간다. 그러면 같은 코드가 이 컴퓨터와 CI에서 다른 합계를 낸다. | '직접 고르기' 기대값은 시간대와 무관하게 확정되도록 적는다. 예를 들어 데모 전체를 두 날 이상 여유 있게 덮는 범위(2026-08-01 ~ 2026-10-31)만 쓰고 합계 `$118.11`을 확인한다. 월 경계에 걸치는 부분 기간은 서버 통합 시험에서 시간대를 주입해 잰다. 또는 `playwright.config.ts`의 서버 환경에 `TZ`를 고정한다고 이 문서에 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/infrastructure-design/cicd-pipeline.md > 4번 '이번 달'·'지난 달' 바꾸기 | 끝-끝 목록에 '이번 달'·'지난 달' 바꾸기가 들어 있지만 무엇을 확인하는지는 적지 않았다. 이번 달/지난 달 날짜는 시계에 따라 달라진다. 오늘 기준 이번 달(11월)은 데모 기록이 없어 빈 화면 문구가 나오고, 지난 달(10월)은 기록이 있다. 12월 이후에는 둘 다 비어 결과가 달라진다. | 이 항목이 끝-끝에서 확인하는 것을 못 박는다. 예를 들어 "바꾸면 주소 query와 기간 글자가 바뀌고, 합계 또는 '이 기간에는 비용이 없습니다'와 `$0.00*` 중 하나가 오류 없이 나온다"처럼 시계에 흔들리지 않는 것만 쓴다. 날짜 계산(preset)은 시계를 주입하는 단위 시험이 맡는다고 한 줄로 밝힌다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/infrastructure-design/traceability.json > NFR1.45, NFR1.46, NFR1.50, NFR6.42, NFR7.13 의 target | target이 "cicd-pipeline.md 1(성능 시험 server 프로젝트)", "1(성질 시험)", "1(i18n 시험)", "1(memory 프로젝트)"를 가리키지만, 1번 항목에는 include 경로와 임계값만 있고 성능 시험, 성질 시험, i18n 시험, 메모리 시험이 어떤 파일 이름으로 어느 프로젝트에 들어가는지 적혀 있지 않다. 또 `monitoring-design.md`가 쓰는 NFR6.45(500ms 경고)와 NFR2.29 계열이 `upstream_ids`에 빠져 있다. | cicd 1번이나 별도 표에 시험 파일 이름과 프로젝트를 적는다. 예: `perf.test.ts`는 `server`, `summary.property.test.ts`는 `server`, 메모리 시험은 `memory`, i18n 시험은 `web`. 그다음 traceability의 target이 그 줄을 정확히 가리키게 하고 `NFR6.45`를 `upstream_ids`와 `coverage`에 더한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/infrastructure-design/monitoring-design.md > Metrics & KPIs | '응답 시간' 줄의 Threshold가 숫자 없이 "NFR1.45, NFR1.46"만 적혀 있다. '깨진 비용 필드'와 '줄어든 누적값'의 "데모·이 저장소 기록에서 0"은 확인하는 시험이나 절차가 없어 사람이 로그를 봐야만 알 수 있다. | 응답 시간 줄에 숫자(캐시 있음 200ms, 없음 800ms, `/cost/intents` 100ms·800ms)를 직접 적는다. 데모 기록에서 `meta.brokenCostFields`와 `meta.nonMonotonicCostStages`가 0임을 서버 통합 시험이나 끝-끝 시험 한 곳에서 단언한다고 밝힌다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/infrastructure-design/infrastructure-specification.md > Shared Infrastructure(접근 경계 `index.ts`만) 와 Infrastructure Services(`register.ts`) | 접근 경계는 `src/server/u5-cost/index.ts`만이라 하면서 `main.ts`가 `register.ts`를 import한다고도 적었다. `nfr-design/logical-components.md`의 ESLint 블록 3은 `src/server/u[4-8]-*/**`와 `src/web/**`만 대상이라 `src/server/main.ts`는 걸리지 않아 실제 충돌은 없다. 그러나 문서만 읽으면 `register.ts`가 허용 목록 밖으로 읽힌다. | "`index.ts`는 다른 단위 import 허용, `register.ts`는 `main.ts`만 import(린트 대상 밖)"처럼 한 줄로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 실제 설정 대조 (`vitest.config.ts`, `.prettierignore`, `eslint.config.js`, `playwright.config.ts`, `scripts/check-bundle.mjs`, `package.json`) | 일치 | include 패턴, 임계값 구조, prettierignore 선례, `check:bundle`(markdown 청크 전용)은 U5가 건드리지 않는다는 설명과 맞다. 새 의존은 필요 없다. |
| 데모 날짜 확인 (`demo/workspaces/**/audit`) | 비용 기록 2026-08-10 ~ 2026-10-21, 시각이 UTC 날짜 경계 근처 | 기간 '전체'는 결정적이다. '직접 고르기'와 preset은 시간대·시계에 따라 달라진다(Major 및 Minor 1 참조). |
| 질문 파일 | 없음 | 이 단계의 선례(U2~U4)와 같고 문제 없다. |
| 시험 실행 | 실행하지 않음 | 이 단계는 설계 문서만 있고 코드·시험은 아직 없다. |

### Summary

새 인프라가 없다는 주장, vitest·ESLint·`.prettierignore`·고정 입력·관문표·무료 실행 시간(U4의 15~19분에서 약 1분 증가, 월 약 600분)은 모두 실제 설정과 맞고 구현 가능하다. 시간대와 시계에 따라 흔들릴 수 있는 끝-끝 기간 기대값(Major 1건)과 문서 정합성 보강(Minor 4건)을 고치면 된다. Major가 2건 이하이고 Critical이 없어 READY로 본다.

### Assumptions & Open Questions

- 저장소에 `.github/workflows/`가 아직 없다(`ls -a .github`가 실패). U1~U4 설계가 말하는 `verify`·`audit` 두 작업과 이 문서의 관문표가 어디에 적용되는지 이 시점에는 직접 확인하지 못했다. 워크플로 파일은 Code Generation 단계에서 만들어진다고 가정하고 이 설계를 평가했다.
