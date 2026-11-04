## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U5 비용 코드는 BR36~BR43의 핵심 규칙을 설계대로 구현했다. 아래 내용을 직접 확인했다.

- 금액 해석: `money.ts`의 정규식과 10^10 센트 상한, 안전 정수 검사.
- 단계 비용 묶음: `stage-costs.ts`가 (클론, 단계)의 마지막 기록 하나를 쓰고 Unit은 무시하며, 줄어든 누적값을 센다. 깨진 마지막 값이 있으면 그 단계는 비용 없이 두고 깨진 수를 올린다.
- By Model·By Agent 해석: 마지막 `=`에서 나누고, 모델에만 `null` 몫을 허용하며, 분해가 없거나 전부 깨지면 `(구분 없음)`을 쓴다.
- 세 상태와 네 이유, 기간 기준 제외 건수: 감사 기록 시각 → `startedAt` → 기간 없을 때만 포함.
- 계층 줄(빈 팀 0, 전부 정보 없음이면 null, `level=intent`에 key가 없으면 rows 비움), 순위 정렬과 쪽 나누기, 모델·에이전트 몫과 반올림 차이.
- 보안 경계: 스키마의 `additionalProperties: false`, 400/404 본문에 입력값이 되돌아오지 않음, GET만 등록.
- 스냅샷 재확인 반복과 409 `READ_IN_PROGRESS`, 캐시 한 칸.
- 배치 로더: 같은 틱 모으기, 50개·8,000자 나누기, 열쇠 `${intentKey}#${dataVersion}`, 떠난 칸 무시.

직접 돌린 결과:

- `npx vitest run tests/u5-cost`: 18개 파일 93개 통과.
- `npx eslint .`: 오류 없음.
- `npx tsc --noEmit`(서버, 웹 둘 다): 오류 없음.
- ESLint 경계 실검증: `--stdin-filename`으로 `src/server/u5-cost/ledger/x.ts`에 `node:fs`·`fetch`·`Date.now()`·`new Date()`·동적 `import('node:http')`를 넣어 보니 모두 막혔다. U4 서버 폴더에서 `../u5-cost/routes.ts`를 import해도 막힌다. 웹에서 `server/u5-cost/ledger/money.ts`를 import해도 막힌다.
- 로그는 건수와 시간만 싣는다(`cost-built`, `cost-slow`).
- 시계는 `index.ts`에서만 읽는다. `ledger/`에는 시계 호출이 없다.
- 임계값은 그대로다(전체 80, time-rules 95, ledger 95).
- 이 저장소에는 커밋이 없어 U1·U3 시험 수정의 diff는 볼 수 없었다. 수정된 줄을 직접 읽어 보니 U1은 등록 단위 목록에 `u5-cost`를 더했고, U3는 "채우는 단위가 없으면 칸이 안 보임" 확인을 U5 등록을 뺀 목록으로 바꿨다. 단언을 줄인 흔적은 없다.
- 시험은 의미 있다: 500조 시드 고정 성질 시험, 설계 한계 규모의 성능 시험, gc와 WeakRef를 쓰는 메모리 시험, 400/404 본문에 값이 없는지 보는 시험.
- 추적성 대상 파일 33개와 manifest 69개는 모두 실제로 있다.

차단할 Critical이나 blocking Major는 없다. 아래는 모두 비차단이다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/server/u5-cost/ledger/summary.ts:263-301 (`hierarchyRows`), :326-331 (`scopeExists`); 변경 요약 계획과 다른 점 8 | 줄 묶음은 인텐트(C11)로만 만들어진다. 그래서 인텐트가 없는 프로젝트는 상위 조직의 프로젝트 줄에, `level=project`와 key 없음의 줄에도 나오지 않는다. 인텐트가 없는 관리자 조직은 `/cost/summary`가 404다. BR40.1은 "key 없음이면 그 수준의 모든 항목"이라 하고, 빈 줄은 팀만 예로 든다. 같은 상황에서 빈 팀은 `$0.00` 줄로 나와 서로 어긋난다. 합계와 성질 (a)는 깨지지 않는다(0이므로). 문제는 `ScopePicker`가 U3 `/orgs`·`/orgs/:key/projects` 목록으로 선택지를 만든다는 점이다. 그 목록에 있는 조직(프로젝트가 인텐트 없이 배정된 경우)을 고르면 비용 화면이 "찾을 수 없음"을 보인다. 존재하는 조직에 404가 나가는 것은 BR40.1이 말하는 "없는 key"가 아니다. 규모는 작고(빈 워크스페이스만 해당), 합계에 영향이 없어 차단하지는 않는다. | (1) 번들의 `projects`를 이름·소속 정보까지 담도록 넓히거나, U3 C11에서 조직·프로젝트 목록을 받아 빈 프로젝트를 `$0.00` 줄로 넣는다. 이어서 조직 key 존재 여부도 같은 목록으로 판정한다. (2) 이번 인텐트에서 넘긴다면, 그 한계를 `contract-summary.md` C6 "U5 더함"에 적고 `ScopePicker`에서 비용 화면이 404를 줄 수 있는 선택지를 조용히 처리한다. 둘 중 하나를 택해 기록한다. | New |
| R-02 | Minor | src/server/u5-cost/ledger/summary.ts:164-166 (`shareRows`의 percent) | `Math.round((cents / denominator) * 1000) / 10`은 나눗셈을 먼저 하고 1000을 곱해서, 정확히 .5로 끝나는 경우에 부동소수 오차로 반올림이 틀린다. 직접 계산해 보니 분모 2,000 이하에서 20쌍이 정수 방식과 다르다. 예: 201/400은 50.25%여야 해서 50.3인데 현재 코드는 50.2다. BR39.3 "소수 첫째 자리 반올림"의 경계 값이며, 시험이 이 경계를 고정하지 않는다. | `Math.round((cents * 1000) / denominator) / 10`으로 바꾼다(`cents * 1000`은 정수라 정확하다). 201/400 → 50.3 같은 경계 시험을 `summary.test.ts`에 더한다. | New |
| R-03 | Minor | tests/u5-cost/web/cost-page.test.tsx, tests/e2e/u5-cost/cost.spec.ts (변경 요약 계획과 다른 점 9) | `PeriodPicker`의 `onCustom`(DateRangePicker에서 날짜를 고르면 주소가 `period=custom&from&to`로 바뀌는 경로)은 어떤 시험도 건드리지 않는다. 날짜는 주소로만 넣어 확인했다. BR41.1·AC3.4.3의 "직접 고르기"가 실제 조작으로는 확인되지 않았다. | `DateRangePicker`의 `onChange`를 직접 호출하는 화면 시험을 하나 더한다. 값이 `go()`로 이어져 `period=custom&from=…&to=…`가 주소에 남고 `page`가 1로 돌아가는지 단언한다. 끝-끝에서 조작하기 어렵다면 이 시험으로 대신한다. | New |
| R-04 | Minor | eslint.config.js:262-279 (`files: ['src/server/u[4-8]-*/**/*.ts']`의 `u5Internals`) | 다른 단위 폴더가 U5의 `index.ts`만 import하게 하는 제한이 U4~U8 서버 폴더에만 걸려 있다. U1·U2·U3 폴더(`u3-hierarchy-people` 등)가 `../u5-cost/routes.ts`를 import하면 막히지 않는다. 실제로 `u3-hierarchy-people/x.ts`에 그 import를 넣어 보니 오류가 없었다. NFR11.7은 "다른 단위 폴더"라고 한다. 현재 import는 없어 지금 깨진 것은 없고, 앞으로 순환 의존을 막는 장치가 비어 있다. | `u5Internals`를 U3 서버 폴더(`src/server/u3-hierarchy-people/**`)에도 건다(U3는 U5를 import하면 순환이 되므로 `index.ts`도 막아도 된다). 그 사실을 `lint-boundaries.test.ts`에 더한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/code-generation/traceability.json (AC2.1.2, AC2.1.3, AC2.4.2, AC2.4.3, AC2.5.2, AC2.5.3, NFR1.1, NFR2.1, NFR2.28, NFR5.1, NFR5.6, NFR10.5, NFR1.30, NFR1.33, NFR1.41) | 대상 파일은 모두 실제로 있다. 그러나 이 ID들이 U3·U4·U1 파일을 가리켜서, U5가 이 ID를 어떻게 만족하는지는 보이지 않는다. 예를 들어 AC2.4.2/2.4.3/2.5.2/2.5.3은 U3 `details.test.tsx`를 가리키는데, 그 시험은 U5 칸을 채우거나 U5 값을 확인하지 않는다. U5 쪽 증거(`tests/u5-cost/web/slots.test.tsx`, `tests/e2e/u5-cost/cost.spec.ts`)가 있는데도 쓰지 않았다. | AC2.x 항목은 `slots.test.tsx`·`cost.spec.ts`로 옮긴다. NFR 상속 항목은 U5가 지키는 곳(예: `lint-boundaries.test.ts`, `routes.test.ts`)이 있으면 그곳으로, 없으면 이유를 적은 상속 표시로 바꾼다. | New |
| R-06 | Minor | src/web/u5-cost/slots/intent-cost-loader.ts:79-85, 98-121 | `flush`는 대기열 전체를 마지막으로 들어온 `queuedVersion` 하나로 보낸다. 같은 틱에 `dataVersion`이 다른 호출이 섞이면 이전 버전 키의 실패 시 `answers.delete`가 틀린 열쇠를 지운다. 또 한 key가 4,096자일 때 `encodeURIComponent` 뒤 길이가 8,000자를 넘을 수 있어 서버가 400을 주고 그 칸이 "불러오지 못함"이 된다. 둘 다 거의 일어나지 않는 경계다. | 대기열 항목에 `dataVersion`을 함께 저장해 버전별로 나눠 보낸다. `chunkKeys`는 키 하나가 혼자서 한도를 넘는 경우를 건너뛰고(오류 처리) 그 칸에만 `failed`를 준다. 시험 한 개씩 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u5-cost` | 18 files, 93 tests passed | 통과. 성질·성능·메모리·계약 시험이 모두 돈다. |
| `npx eslint .` | 오류 0 | U5 경계(fs·network·시계·내부 import)가 평면 설정에서 실제로 막힌다. 위 표의 U3 폴더 틈 하나는 따로 적었다. |
| `npx tsc --noEmit -p tsconfig.server.json` / `-p tsconfig.web.json` | 오류 0 | 계약·서버·웹 타입이 맞는다. |
| ESLint `--stdin-filename` 실검증 | `node:fs`, `fetch`, `Date.now`, `new Date()`, 동적 `import('node:http')` 모두 `src/server/u5-cost/ledger/`에서 차단. U4→U5 내부 import 차단. 웹→서버 U5 import 차단. U3→U5 내부 import는 차단되지 않음. | 한 틈(위 Minor)만 있다. |
| 추적성·manifest 파일 존재 확인 | 33개·69개 모두 존재 | 대상 실재. 일부 대상이 U5의 구현이 아닌 점은 Minor로 적었다. |
| 반올림 비교 계산 | 분모 ≤ 2000에서 20쌍 불일치 | Minor 퍼센트 반올림 지적의 근거. |

### Summary

U5 구현은 BR36~BR43의 정확성(센트 정수, 마지막 기록 하나, 세 상태와 네 이유, 기간 기준 제외 건수), 보안(입력값 미반영, GET만, fs·network·시계 차단), 스냅샷 재확인, 배치 로더 어느 쪽에도 차단할 결함이 없다. 시험도 의미 있고 임계값도 그대로다. 인텐트 없는 프로젝트·조직 줄과 404(계획과 다른 점 8)는 BR40.1과 어긋나는 결함이지만 합계에 영향이 없어 비차단이며, 고치거나 C6에 한계로 적기를 권한다. 나머지는 퍼센트 반올림 경계, 직접 고르기 시험, U3→U5 import 제한, 추적성 대상, 로더 경계다.

### Assumptions & Open Questions

None.
