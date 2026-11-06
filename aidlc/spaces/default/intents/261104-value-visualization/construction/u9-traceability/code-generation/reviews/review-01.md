## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u9-traceability/functional-design/rules.md > BR91.7 (cannot-judge) and BR91.1 | 코드는 "건너뛴 단계가 있고 코드·시험에 닿은 AC가 없음" 판정에서 domain-design·units-generation을 뺀다(`chain/links.ts` SIDE_BRANCH_STAGES, `chain/gauges.ts` subtreeFacts). 규칙 원본 BR91.7은 모든 건너뛴 단계를 세므로 규칙 의미가 바뀐 것이다. 이 변경은 code-summary에만 있고 rules.md와 계약 요약에는 없어서, 설계만 읽는 사람은 구현과 다른 규칙을 받는다. 방향은 보수적이다(해당 하위 FR이 판정할 수 없음에서 빠지지 않고 분모에 남아 게이지를 부풀리지 않는다). 지난 인텐트 261029 대조값(66/1/1)도 시험으로 유지된다. | rules.md BR91.7(과 BR91.1 주석)에 "옆 가지 단계 둘은 판정할 수 없음에 세지 않는다"를 요청자 결정으로 적고, 규칙 시험 이름에 BR 번호를 붙여 추적되게 한다. | New |
| R-02 | Minor | src/server/record-reader/trace.ts > listTrace (`paths.sort()` 뒤 `slice(0, MAX_TRACE_FILES)`) | 경로를 글자 순으로 정렬해 앞 200개를 읽는데 `construction/...`이 `inception/...`보다 앞이라, 200개를 넘는 인텐트에서는 requirements-analysis·user-stories 같은 사슬의 뿌리 파일이 먼저 잘린다. 그러면 사슬 전체가 빈 것처럼 보이고 문제 표시는 `too-many-files` 하나뿐이다. BR90.1은 "경로순 앞 200개"라서 규칙대로이긴 하다. | 한도를 넘을 때 inception 파일을 먼저 남기도록 정렬 순서를 정하거나, 규칙에 이 한계를 한 줄로 적는다. 200개 초과 시험에 어느 파일이 잘리는지 단언을 더한다. | New |
| R-03 | Minor | src/server/record-reader/trace.ts > readOne (`Math.min(max, budget.remaining)`) | 16MB 인텐트 예산이 거의 남지 않았을 때 정상 크기 파일이 `too-large`로 표시된다. 사용자는 파일 하나가 1MB를 넘은 것으로 오해한다. | 예산 소진은 `too-large`와 다른 이유(예: `too-many-files`나 새 이유)로 표시하거나 문구에서 구분한다. | New |
| R-04 | Minor | src/web/u9-traceability/TraceTree.tsx > onKeyDown | 화살표·Home·End에 `preventDefault`를 걸면서 Alt·Ctrl·Meta 조합을 거르지 않는다. Alt+←(브라우저 뒤로 가기)나 Cmd+←가 트리 안에서 막히고 트리 이동으로 바뀐다. | `event.altKey \|\| ctrlKey \|\| metaKey`이면 키를 처리하지 않고 넘긴다. 이 경우를 시험 하나로 고정한다. | New |
| R-05 | Minor | src/server/u9-traceability/index.ts > fsOf (`slot.fsBySource`) | `createSafeFs`가 실패(출처 루트의 realpath 실패)하면 거절된 약속이 슬롯에 그대로 남아, 다음 스냅샷까지 그 출처의 모든 요청이 같은 실패를 받는다. 짧은 일시 오류도 한 스냅샷 동안 이어진다. | 실패한 약속은 맵에서 지워 다음 요청이 다시 시도하게 한다. | New |
| R-06 | Minor | src/server/record-reader/trace.ts > statIntentTrace, listTrace (`fs.stat`, `readdir`) | 파일 내용은 `openInside`로만 열려 루트 밖 거부가 지켜진다(시험 있음). 다만 목록 작성(`readdir`)과 재사용 서명용 `stat`은 루트 검사를 거치지 않아, 루트 밖을 가리키는 심볼릭 링크 폴더의 이름이 unitFolders에 들어올 수 있다. 내용은 열리지 않으므로 영향은 작다. | 폴더 목록 단계에서도 `realpath`가 루트 안인지 확인하거나, 이 한계를 보안 설계에 적는다. | New |
| R-07 | Minor | tests/u9-traceability/server/trace-scale.test.ts > 미리 만들기 5초 한도 | 미리 만들기 측정이 전체 verify 중 4.1초, 이번 검토의 단독 실행에서도 3.3초로 5초에 가깝다. CI에서는 한도가 2배(10초)라 큰 문제는 아니지만 로컬 전체 실행이 흔들릴 수 있다. 시험은 의미 있다(파일 20,800개, `/status` 지연과 같이 잰다). | GitHub Actions의 첫 결과를 보고 흔들리면 한도를 올리지 말고 측정 방식을 보강한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u9-traceability` | PASS: 26 파일, 148개 통과 | 코드 요약과 같은 개수다. AC1.1.4·AC1.1.5 고정 입력과 지난 인텐트 261029 대조값(NFR 272/274, 하위 FR linked 66)이 이 시험에 들어 있다. 성능 출력: prebuild 3,277ms, `/status` 최대 1.1ms, C15 응답 112,728B, 만드는 중 heapUsed +37MB. |
| `npm run lint` (eslint + prettier) | PASS | U9 서버·chain·화면 경계 블록을 포함해 위반이 없다. |
| `npm run typecheck` | PASS | 서버·웹·루트 tsconfig 모두 오류 없다. |
| `npm run verify` | 직접 돌리지 않음 | 작업자가 종료 코드 0을 보고했다. 끝-끝(Playwright)과 묶음 크기 검사는 이번 검토에서 다시 돌리지 않았다. |

### Summary

코드를 직접 읽고 확인했다. 결과는 아래와 같다.
- 사슬 계산(BR91)은 규칙과 맞는다. 판정 순서, 분모에서 빼는 값, 합치기, 끊김 수 계산 모두 규칙대로다.
- 읽기 안전성은 지켜진다. 한 파일이 열기, 크기 확인, `min(size, limit+1)` 읽기, 닫기를 한 자리에서 하고 루트 밖은 거부한다.
- 제한 도구는 대기 중인 작업의 취소와 자리 반환(finally)을 지킨다.
- TraceIndex는 스냅샷 슬롯, 같은 인텐트 요청 공유, 재시도 5번 뒤 409, 쉬는 때 미리 만들기, close 때 대기를 모두 갖췄다.
- 경로는 쿼리 이름과 값을 검증하고 no-store를 붙이며 로그에 값이 없다.
- ARIA 트리는 roving tabindex와 글자만 그리기를 지킨다.
- vite `$initial` 그룹은 우선순위 -1이라 지난 지연 묶음(markdown, report-export)을 먼저 가져가게 두고, 코드 요약의 묶음 크기(+3,794B, 진입 파일 3개)가 한도 안이다.
- 샘플 데이터는 trace 파일만 새로 추가됐고 상태·감사 파일은 바뀌지 않았다.
- 기존 시험 기대값 변경은 모두 단언 수가 같고 이유가 요약에 있다.

가장 큰 문제는 "설계와 다른 점" 중 cannot-judge 변경이 rules.md에 반영되지 않은 것이다. 게이지를 부풀리지는 않지만 규칙 문서를 구현에 맞춰야 한다. 나머지는 가벼운 보강 사항이다.
