## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/infrastructure-design/monitoring-design.md > 표 "브라우저 콘솔" 행 | 이 행은 끝-끝이 "콘솔 error를 모아 0건인지" 보며 "지난 CSP 위반 수집과 같은 자리"라고 한다. 지금 `tests/e2e/helpers/`에는 `axe.ts`와 `csp.ts` 둘뿐이고, `csp.ts`의 `watchCsp`는 콘솔 메시지 중 "Content Security Policy" 글자가 든 것만 거른다. 일반 콘솔 error 수집기는 지금 없다. NFR2.13이 요구하는 것도 CSP 위반 0건이지 콘솔 error 전부 0건이 아니다. 그래서 문서가 "확장"이라 부르는 일은 사실 새 헬퍼(또는 `watchCsp` 의도 변경)이며, `cicd-pipeline.md`의 검사 표와 인프라 명세 어디에도 이 새 파일·변경이 적혀 있지 않다. 일반 콘솔 error에는 favicon 404나 기존 화면의 경고 같은 U11 밖 잡음이 섞여 있어, 코드 생성 때 어느 쪽으로 해석할지 정하지 않으면 끝-끝이 불안정해지거나 조용히 CSP만 보게 된다. | 둘 중 하나로 정한다. (a) 요구를 NFR2.13 그대로 "CSP 위반 0건(`watchCsp`)"으로 줄이고 "콘솔 error 0건" 문구를 뺀다. (b) 콘솔 error 수집을 새 공용 도우미(예: `tests/e2e/helpers/console.ts`)로 만든다고 명시하고, 허용 예외(favicon 등)와 어느 spec이 쓰는지, 그리고 NFR 추적에 이 요구가 어디서 왔는지 적는다. 어느 쪽이든 "지난 것을 확장"이라는 말은 사실에 맞게 고친다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/infrastructure-design/traceability.json > upstream_ids / coverage | `cicd-pipeline.md` 2절 표가 NFR3.12(키보드 시나리오)와 NFR3.13(이름·역할·값 ARIA 화면 시험)을 검사로 인용하는데, 두 ID가 `upstream_ids`와 `coverage`에 없다. nfr-design 쪽 추적에는 둘 다 있다. 키보드 시나리오가 `test:e2e`에서 도는지가 추적에서 빠져 있다. | NFR3.12와 NFR3.13 행을 `coverage`에 더하고(target은 cicd-pipeline.md 2절의 해당 행), `upstream_ids`에도 넣는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/infrastructure-design/cicd-pipeline.md > 2절 "성능 시험" 행, 3절 마지막 문장 | 그래프·간트 성능 시험(30/60ms, 20/40ms)은 `npm test`, 곧 `vitest run --coverage` 안에서 돈다. 커버리지 계측(v8)과 다른 파일과의 병렬 실행이 시간을 늘린다. 문서는 "CI 한도를 따로 둔다"고만 하고, 로컬과 CI 한도를 어떻게 가르는지(예: `process.env.CI`)를 적지 않는다. 지금 시험 코드에는 CI 값을 읽는 선례도 눈에 띄지 않는다. 느린 기계에서 로컬 `verify`가 불안정하면 병합 전 검사 역할이 흔들린다. | 한도 선택 방식(환경 변수 이름)을 정하고, 성능 시험을 느린 계측 환경에서도 견디게 하는 방법(워밍업·중앙값은 이미 있음, 필요하면 별도 파일/프로젝트로 직렬 실행)을 코드 생성 때 따를 한 줄로 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/infrastructure-design/infrastructure-specification.md > 환경 차이 | 큰 인텐트 등록·되돌리기를 "지난 `decisions.spec.ts`와 같은 방식"이라고만 쓴다. 실제 `decisions.spec.ts`는 시험 시작 때 `/api/v1/sources` 목록을 지우고 임시 폴더를 `afterAll`에서 지우는 방식이다(끝 상태 복원 보장이 시험 앞 정리에 의존). U11 끝-끝은 파일 순서상 `u2-ingestion` 등 뒤 spec보다 먼저 돌므로(`u11`이 `u2`보다 앞), 도중에 실패해 출처가 남으면 이후 spec의 샘플 모드 가정이 깨질 수 있다. | 인프라 명세에 "실패해도 출처를 지우는 afterAll(또는 finally)을 둔다"를 못박는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 대조: `package.json` verify | lint, typecheck, demo:audit:check, test(`vitest run --coverage`), test:e2e, check:bundle 순서 | `cicd-pipeline.md` 2절이 적은 단계 이름·순서와 일치. 각 검사의 단계 배정(경계 린트는 lint와 test, 성능·화면은 test, 확대·키보드·axe·CSP·시연은 test:e2e, 묶음은 check:bundle)이 맞다. |
| 직접 대조: `.github/workflows/ci.yml` | `verify` job이 `npm run verify`를 Node 22·24에서 실행, 30분 한도, `dependencies` job이 `npm run audit` | "CI 변경 없음" 주장이 맞다. 새 job·비밀 값·권한이 필요 없고, 끝-끝 추가 수십 초는 30분 안에 든다. |
| 직접 대조: `playwright.config.ts` | `workers: 1`, 임시 `E2E_DATA_DIR`, `npm run build` 뒤 `npm run serve` | 큰 인텐트를 앱 데이터 폴더 출처로 등록하는 방식이 CI에서도 같게 동작한다. |
| 직접 대조: `tests/e2e/helpers/` | `axe.ts`(전 등급 위반 목록), `csp.ts`(CSP 메시지만) | axe 공용 도우미 주장은 참. 일반 콘솔 error 수집기 주장은 거짓(위 Major). |
| 직접 대조: `vitest.config.ts` | `PATH_TARGETS` 다섯 항목, 소유자 목록에 이미 `u11-intent-detail`이 time-rules에 있음 | "경로 기준 여덟"(5 + 새 셋)이 맞다. 새 셋은 코드 생성 첫 단계에서 더해야 한다는 순서 주의도 타당하다. |

### Summary

CI·verify 배치와 `ci.yml` 무변경 주장은 실제 파일과 맞고 NFR 설계와 모순도 없다. 다만 monitoring-design이 기댄 "지난 콘솔 error 수집기"는 없고(CSP 전용 `watchCsp`뿐) NFR2.13 범위를 넘으므로 Major 하나는 승인 전에 정하는 편이 좋고, 나머지는 Minor다. 후속 수정 없이도 구현은 가능하므로 아래 판정은 참고용이다.

READY
