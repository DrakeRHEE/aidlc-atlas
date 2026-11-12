# 보안 설계 — U30 u30-shared-helpers

> 입력: `construction/u30-shared-helpers/nfr-requirements/security-requirements.md`(NFR2.301~NFR2.304)와 그 검토 `reviews/review-01.md`(R-02), `construction/u30-shared-helpers/nfr-requirements/tech-stack-decisions.md`, `construction/u30-shared-helpers/functional-design/functional-spec.md`(2~4절·8절)와 그 검토(중지 처리, `#0` 접미), `inception/contract-design/contract-summary.md`(C58, C1), 지금 코드(`src/web/u4-decisions-time/slots/use-load.ts`, `src/web/u6-governance/slots/use-load.ts`, `src/web/u5-cost/charts/use-chart-request.ts`, `src/web/u5-cost/LazyCostCharts.tsx`, `src/server/snapshot/index.ts`, `eslint.config.js`).
>
> 이 단위에는 새 입력 경계, 새 네트워크 호출, 새 저장소가 없다. 그래서 인증·암호화·입력 검사 설계는 없다. 이 문서는 지금의 보호가 헬퍼로 옮긴 뒤에도 그대로 남도록 하는 방법과 그 확인 시험을 정한다.

## 1. 통제 목록

| 통제 | 요구 | 설계 | 확인 |
|---|---|---|---|
| SC-1 실패 로그는 이름만 | NFR2.301 | useResource의 실패 처리는 한 곳이다. `failureLog`가 있을 때만 `console.error(failureLog, errorName(err))`를 한 번 부른다. `errorName`은 지금 식 그대로 `err instanceof Error ? err.name : 'unknown'`이다. 메시지·응답 본문·키 값은 인자로 넘기지 않는다. | 시험 S1·S2 |
| SC-2 `failureLog`가 없으면 콘솔 0건 | NFR2.301(검토 R-02) | `failureLog`가 없으면 실패해도 콘솔을 부르지 않는다. U4·U6 자리는 지금 로그가 없으므로 옮긴 뒤에도 없다. 기본값으로 로그 이름을 두지 않는다. | 시험 S3 |
| SC-3 중지는 실패가 아님 | NFR2.301, NFR5.302 | 실패 처리 앞에서 `signal.aborted` 또는 `err instanceof ApiAbortedError`이면 아무것도 하지 않는다. 로그도, failed 표시도 남기지 않는다. 지금 U5·U8 훅의 순서와 같다. share 모드는 중지하지 않으므로 이 갈래에 닿지 않는다. | 시험 S4 |
| SC-4 지연 자리 로그도 이름만 | NFR2.302 | LazyPlace의 경계 클래스는 `componentDidCatch`에서 `console.error(errorLog, errorName(error))`만 부른다. `errorLog`는 부르는 쪽이 넘기며, 두 자리 모두 지금 값 `'u13-charts-failed'`이다. | 시험 S5 |
| SC-5 새 입출력 없음 | NFR2.303 | 서버 헬퍼는 가져오기가 없는 순수 파일이다(`src/server/snapshot/` 안). 화면 헬퍼 둘은 `react`, `app-shell/shell-context.tsx`, `api/client.ts`(ApiAbortedError 타입 확인만), Cloudscape `Box`·`Button`·`SpaceBetween`, `app-shell/messages.ts`만 가져온다. `fetch`·`node:fs`·`node:child_process`는 쓰지 않는다. 지금의 snapshot·app-shell ESLint 경계 블록을 그대로 쓰고 새 경계 메시지는 더하지 않는다(41개 그대로). | `npm run lint`, 시험 S6 |
| SC-6 다 떨어졌을 때 오류 모양 그대로 | NFR2.304 | 헬퍼는 `policy.exhausted()`가 돌려준 오류를 감싸지 않고 그대로 던진다. 시도 안에서 던진 오류도 같은 객체 그대로 위로 보낸다. 그래서 HTTP 응답(C1 모양의 409 READ_IN_PROGRESS, ReportRetryError·HeroRetryError·InsightsRetryError·TraceRetryError, u3·u4의 일반 Error)이 지금과 같다. | 시험 S7·S8, 자리별 기존 시험 |
| SC-7 나눠 받기 표 위생 | 위협 메모 2 | share 표는 지금처럼 모듈 안의 Map 하나다. 실패한 promise는 표에서 지우고, 201번째 키가 들어오면 가장 오래된 키를 지운다. 키에 dataVersion이 들어 있어 다른 스냅샷의 답을 같이 쓰지 않는다. | 시험 S9 |

## 2. 위협과 대응

| 위협 | 결과 | 대응 |
|---|---|---|
| T1 재시도 헬퍼가 시도 안 오류(404 등)를 삼켜 재시도로 바꿈 | 다른 결과가 나가거나 오류 모양이 바뀜 | SC-6. 헬퍼는 RETRY 표시만 재시도한다. `catch`가 없다. |
| T2 헬퍼가 시도 결과와 return 사이에 await나 다시 비교를 끼움(검토 R-01) | 비교 뒤 바뀐 스냅샷의 값이 섞여 나갈 수 있음 | 헬퍼는 `await attempt()`의 결과가 RETRY가 아니면 바로 그 값을 돌려준다. 그 사이에 다른 await나 비교가 없다. 비교는 시도 몸통 안에 그대로 남는다(BR301.2). 시험 S10·S11. |
| T3 실패한 promise가 share 표에 남음 | 그 키의 다음 요청이 영영 실패 | SC-7 |
| T4 로그로 응답 내용이 새어 나감 | 콘솔 기록에 사내 데이터 | SC-1·SC-2·SC-4 |
| T5 중지한 요청의 늦은 답이 새 키 자리에 그려짐 | 다른 범위의 값이 보임 | 답을 받으면 `signal.aborted`를 먼저 본다. 또 화면 값은 상태의 키가 지금 실제 키와 같을 때만 낸다(지금 훅과 같음). |

## 3. 시험 설계

모든 시험은 이 단위의 시험 폴더(`tests/u30-shared-helpers/`)에 둔다. 표본 글자 `U30-SECRET-SAMPLE`을 오류 메시지와 응답 값에 넣고, 콘솔 호출 인자를 문자열로 이은 결과에서 그 글자를 찾는다.

| 시험 | 내용 | 기대 |
|---|---|---|
| S1 | `failureLog: 'u13-chart-request-failed'`, load가 `new TypeError('U30-SECRET-SAMPLE')`로 거절 | `console.error` 1번, 인자는 정확히 `['u13-chart-request-failed', 'TypeError']`. 표본 글자 0건. `failed === true` |
| S2 | 같은 설정, load가 오류가 아닌 값(`'U30-SECRET-SAMPLE'` 문자열)으로 거절 | 인자는 `['u13-chart-request-failed', 'unknown']`. 표본 글자 0건 |
| S3 | `failureLog` 없이(U4·U6 모양, share 켬과 끔 둘 다) load가 거절 | `console.error`·`console.warn`·`console.log` 0번. `failed === true`. 옮기기 전 U4·U6 훅과 같은 결과임을 같은 시험 표에서 확인 |
| S4 | 요청 중에 key가 바뀌어 이전 요청이 중지되고, 이전 load가 `ApiAbortedError`로 거절 | 콘솔 0번, failed false, 이전 답은 그려지지 않음 |
| S5 | LazyPlace에 그리기에서 `new Error('U30-SECRET-SAMPLE')`를 던지는 부품 | `console.error` 인자는 `['u13-charts-failed', 'Error']`. 표본 글자 0건. `testIds.failed` 자리와 [다시 시도] 버튼이 보임 |
| S6 | 새 헬퍼 세 파일의 가져오기 목록 | `fetch`·`XMLHttpRequest`·`node:`·`child_process`가 없다(정적 시험 한 개 또는 린트 경계로 확인) |
| S7 | 시도가 다섯 번 모두 RETRY | `policy.exhausted()`가 만든 오류 객체 그대로(`rejects.toBe(err)`), 시도 횟수 5 |
| S8 | 시도가 두 번째에 `new HttpError(404, …)`를 던짐 | 같은 객체로 거절, 세 번째 시도 없음, `exhausted` 부르지 않음 |
| S9 | share 모드에서 같은 실제 키 두 자리, 첫 요청 실패 뒤 reload | load 2번(실패 뒤 표에서 지워져 다시 부름), 성공한 키는 load 1번을 두 자리가 나눠 받음 |
| S10 | 시도가 값 객체를 돌려주고, 그 직후(다음 마이크로태스크) 가짜 스냅샷 저장소의 id를 바꿈 | 헬퍼는 같은 객체를 돌려준다(`toBe`). 시도는 다시 불리지 않고, 저장소를 읽지도 않는다(헬퍼는 저장소를 모름) |
| S11 | 가짜 저장소의 id가 첫 시도의 await 사이에 바뀜(시도 몸통 안의 비교가 RETRY를 돌려줌), 두 번째 시도에서는 그대로 | 결과는 두 번째 시도의 값, 시도 횟수 2. 시도 중간에 스냅샷이 바뀌면 그 시도를 버리고 다시 한다는 기대 동작이다(검토 R-01) |

S10·S11은 재시도 헬퍼의 핵심 불변식인 "값을 돌려준 뒤 헬퍼는 다시 비교하거나 await 하지 않는다"를 직접 확인한다. 자리별 동작은 기존 시험이 확인한다(NFR5.301).

## 4. 뒤 단위에 주는 규칙

- U32 이후 새 화면 요청이 `failureLog`를 넘길 때는 정해진 이름 하나만 넘긴다. 사람 이름·범위 키 같은 값을 이름에 섞지 않는다.
- 브리핑 단위(U33~U36)의 서버 문이 `withStableSnapshot`을 쓸 때도 SC-6이 그대로 적용된다. Bedrock 호출은 시도 몸통 안에 넣지 않는다. 바깥 호출을 재시도하면 비용이 생기기 때문이다. 이 설계는 U33·U35의 FD가 정한다.
