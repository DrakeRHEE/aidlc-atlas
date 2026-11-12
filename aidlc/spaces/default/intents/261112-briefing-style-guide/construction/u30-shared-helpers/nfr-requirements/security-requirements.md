# 보안 요구 — U30 u30-shared-helpers

> 입력: `construction/u30-shared-helpers/functional-design/functional-spec.md`·`rules.md`(BR301~BR305), `inception/requirements-analysis/requirements.md`(NFR2, FR8.3), `inception/contract-design/contract-summary.md`(C58), 코드 지식 베이스 `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, 확정 팀 관행(Code Style — 경계는 ESLint, 로그에는 이름·코드만).
>
> 이 단위는 기존 루프와 훅을 공용 함수로 옮기는 정리다. 새 입력 경계, 새 네트워크 호출, 새 저장소가 없다. 보안 요구는 "옮기면서 지금의 보호를 잃지 않는다"는 것이다.

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR2.301 | 화면 요청 실패의 콘솔 로그는 지금처럼 정해진 이름과 오류 이름만 남긴다. 오류 메시지·응답 본문·키 값은 남기지 않는다(BR302.3). | 실패하는 load로 useResource를 돌린 단위 시험에서 `console.error` 인자가 `[failureLog, error.name]` 두 개뿐이다. 오류 메시지에 넣은 표본 글자가 0건이다 |
| NFR2.302 | 지연 자리(LazyPlace)의 그리기 실패 로그도 이름만이다(지금 'u13-charts-failed' + 오류 이름). | 그리기에서 던지는 부품으로 LazyPlace를 그린 시험에서 로그 인자에 표본 글자가 0건이다 |
| NFR2.303 | 이 단위는 바깥 네트워크·파일 쓰기·프로세스 호출을 더하지 않는다. 헬퍼 파일은 snapshot·app-shell의 기존 ESLint 경계 안에 있다. | `npm run lint` 통과, 새 헬퍼 파일의 import 목록에 `fetch`·fs·`child_process`가 없다 |
| NFR2.304 | 재시도가 다 떨어졌을 때의 응답은 지금과 같은 오류 모양(C1)이다. 새 오류 본문이 내부 정보를 더 내보내지 않는다(BR301.3). | 자리마다 기존 409·재시도 오류 시험이 그대로 통과한다 |

## 위협 메모

- 재시도 헬퍼가 시도 안의 오류를 삼키면, 404 같은 판정 오류가 재시도로 바뀌어 다른 결과가 나갈 수 있다. 시도 안에서 던진 오류는 그대로 위로 보낸다(functional-spec 8절).
- 나눠 받기 표(share)가 실패한 promise를 계속 들고 있으면 다음 요청이 영영 실패한다. 실패하면 표에서 지운다(BR302.2, 지금과 같음).
