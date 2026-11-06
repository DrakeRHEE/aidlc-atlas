## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/infrastructure-design/infrastructure-specification.md > 연결, 뒤에서 도는 일 (nfr-design/logical-components.md 2절 포함) | 종료 처리가 "감시 타이머 멈춤"으로만 적혀 있다. 5초 쉬는 때 미리 만들기가 실제로는 파일 수만 개를 읽는 작업인데, close()가 이 진행 중 작업의 signal을 끊고 끝나기를 기다리는지, 호출 순서(app.close 앞인지 manager.close 앞인지)가 정해져 있지 않다. 지금 main.ts에서 시작 실패 경로(174~187행, EADDRINUSE 등)는 manager.close()와 app.close()만 부르고, 정상 종료 close()(207~211행)도 그렇다. 연결 문장이 정상 종료만 말하므로 시작 실패 경로에서는 u9가 정리되지 않는다. 시험에서 startServer 뒤 임시 폴더를 지우면, 닫히지 않은 감시 타이머가 5초 뒤 사라진 폴더를 읽으려 한다(unref라도 vitest 프로세스는 살아 있다). | 연결 절에 다음을 명시한다. (1) u9.close()는 감시 타이머를 멈추고, 진행 중 미리 만들기의 AbortSignal을 끊고, 그 약속이 끝나기를 기다린 뒤 돌아온다. (2) main.ts에서 u9.close()는 app.close() 앞, manager.close()와 같은 자리에서 부른다. (3) listen 실패 경로에서도 부른다. (4) 감시 타이머는 createU9 안이 아니라 listen 성공 뒤에 시작하게 하거나, 실패 경로의 정리를 명시한다. (5) 이 동작의 시험 한 줄(close 뒤 타이머·진행 중 읽기 없음)을 cicd-pipeline 검사 표에 더한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/observability-design.md > 로그 표 `trace-list-slow` (그리고 nfr-requirements/observability-requirements.md NFR6.36) | `trace-list-slow`의 한도가 아직 `listSlowMs` 기본 2,000ms로 적혀 있다. 5초로 맞춘 내용은 infrastructure-design/monitoring-design.md 맨 아래 한 줄에만 있다. 개발자가 NFR 설계를 따르면 2초, 인프라 설계를 따르면 5초라서 두 문서가 서로 반대다. 미리 만들기 전체의 판정이 5초(어림 2.7~4.3초, 상한 시 7초)이므로 2초면 정상 동작에서도 매번 경고가 난다. | observability-design의 `trace-list-slow` 행과 NFR6.36을 5,000ms로 고친다(요청자 결정 A에 따른 맞춤임을 한 줄 적는다). 또는 두 문서 모두 단일 출처를 정해 다른 쪽이 그것을 가리키게 한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/infrastructure-design/cicd-pipeline.md > 2절 검사 표 (규모 시험·메모리 시험 행) | 규모 시험은 beforeAll 180초만 정했다. 서버 프로젝트(vitest.config.ts)에는 testTimeout 설정이 없어 기본 5초인데, 미리 만들기 판정은 로컬 5초·CI 10초이므로 개별 시험 한도가 같거나 모자란다. 지난 U8 real-scale 시험은 시험마다 60~120초 한도를 명시했다. 또한 5초 쉬는 때 규칙과 1초 감시를 시험하려면 시간 설정을 주입하거나 가짜 타이머를 써야 하는데, nfr-design 어디에도 그 방법이 없다(createU9 옵션이 이를 받을지 불명). | 규모·메모리 시험의 개별 시험 한도(예: 60초)와, 감시 주기·쉬는 시간을 createU9 옵션으로 주입하거나 vi 가짜 타이머를 쓴다는 방침을 cicd-pipeline에 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/performance-design.md > 5절 판정 | 차가운 첫 만들기 어림이 "상한 시 7초"인데 판정은 로컬 5초이다. 상한 어림이 판정을 넘는다는 점이 시험 실패 때 어떻게 처리되는지 적혀 있지 않다(데이터는 상한을 치지 않는다고 가정). 로컬 병렬 시험 부하에서 규모 시험이 흔들릴 수 있다. | 상한 어림을 벗어난 데이터는 시험 데이터에 없다는 가정을 한 줄 적거나, 흔들림 때 재시도 없이 CI 두 배 규칙만 쓴다는 점을 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/nfr-design/logical-components.md > 3절 시험 설정 첫 항목 | 문장이 "exclude 목록에 memory 줄을 더함과 `tests/u9-traceability/web/**/*.test.ts`"로 읽혀, web 순수 함수 시험 경로가 exclude에 들어가는지 server include에 들어가는지 모호하다. 지금 vitest.config.ts는 다른 단위의 `web/**/*.test.ts`를 server include에 두고 있다. | "server include에 `tests/u9-traceability/web/**/*.test.ts`를 더하고, exclude에는 memory 줄만 더한다"로 풀어 쓴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| main.ts 연결 대조 (src/server/main.ts) | PASS (일부 보충 필요) | `store: manager`, `directory: u3.directory`, `logger`는 코드에 있다. `options.readOptions?.fsFor`는 `Omit<ReadOptions,...>`에 `fsFor`가 있어(record-reader/index.ts 80행) 타입이 맞고, `exactOptionalPropertyTypes: false`라 undefined를 넘겨도 된다. 종료 경로는 위 Major 1 참조. U10~U12는 화면 단위라 main.ts 등록이 없고, 그 점은 설계와 모순되지 않는다. |
| 되돌리기 대조 (git log, team.md Deployment) | PASS | 직전 `main` 커밋 f4383a9(U12)가 실제 HEAD이고 `npm start`가 빌드 + 실행이다. U9는 읽기만 하므로 되돌릴 저장 데이터가 없다. 서술이 맞다. |
| verify 검사 표 대조 (package.json verify, vitest.config.ts) | PASS | verify 순서(lint, typecheck, demo:audit:check, test, test:e2e, check:bundle)가 표의 단계 이름과 맞는다. 현재 `PATH_TARGETS`는 11개이고 U9 세 개를 더하면 표의 14가 맞다. `ci.yml`은 job 30분·Node 22/24·`npm run verify`로 "그대로" 서술과 일치한다. |
| NFR 설계 모순 (간단 점검) | FAIL (Major 2) | 5초 맞춤이 observability-design·NFR6.36에 반영되지 않았다. 그 외 NFR1.33의 5초/300ms/1초 값은 performance-design과 일치한다. |
| 실행한 테스트 명령 | 실행하지 않음 | 이 단계는 설계 검토이고 U9 코드가 아직 없다(코드 생성 단계 전). 실행하지 않은 것은 판정 사유가 아니다. |

### Summary

인프라 변경이 없는 로컬 단일 프로세스 설계로, main.ts 연결 방식·되돌리기·verify 표·경로 기준 14는 현재 코드와 맞는다. 남은 우려는 미리 만들기 작업과 감시 타이머의 종료·시작 실패 정리 규칙이 비어 있다는 점(Major 1)과, trace-list-slow 한도가 NFR 설계에는 2초, 인프라 설계에는 5초로 갈라져 있다는 점(Major 2)이다. Major가 2개라 READY이지만, 두 건 모두 승인 전에 문서에서 고치기를 권한다.
