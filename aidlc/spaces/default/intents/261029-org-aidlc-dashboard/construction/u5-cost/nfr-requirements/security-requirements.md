# 보안 요구 — U5 비용

> 입력: `inception/requirements-analysis/requirements.md`(NFR2, NFR5), `construction/u5-cost/functional-design/rules.md`(BR38.2, BR40.1~BR40.3, BR41.3, BR43.1), `inception/contract-design/contract-summary.md`(C6, C9), U1~U4 `security-requirements.md`(NFR2.1~NFR2.28, NFR5.1~NFR5.6, 그대로 유효).
>
> U5는 파일을 직접 읽지 않고 스냅샷(C9)의 이미 읽힌 필드만 쓴다. 쓰는 곳도 없다(관리 정보 저장 없음).

## 위협 모델 (U5가 더하는 것)

| 위협 | 경로 | 대응 |
|---|---|---|
| 비용 API 매개변수로 서버를 멈추거나 큰 응답을 만듦 | `/cost/summary`, `/cost/intents` | NFR2.29 |
| 모델·에이전트·인텐트·팀 이름의 스크립트가 화면에서 실행됨 | 비용 화면, 비용 칸 | NFR2.30 |
| 사람·클론·금액 정보가 로그에 남음 | 요청·계산 로그 | NFR2.31 |
| 비용 계산이 출처를 바꿈 | 스냅샷 | NFR5.7 |

## 요구

| ID | 요구 | 확인 방법 |
|---|---|---|
| NFR2.29 | 입력 검사: `level`은 org·project·space·intent 중 하나, `key`는 4,096자 이하(U3 NFR2.16), `from`·`to`는 실제 날짜 `YYYY-MM-DD`이고 from ≤ to, `page`는 정수 1~10,000, `keys`는 비지 않은 50개 이하이고 query 전체 8,000자 이하. 모르는 query 이름은 무시. 400 응답은 U3처럼 `details.fields[{ field, reason }]`만 담고 받은 값을 되풀이하지 않는다. 없는 key는 404이고 본문에 key가 없다 (BR38.2, BR40.1~BR40.3) | 통합 시험: 각 400 사유, 400·404 본문에 입력값 없음 |
| NFR2.30 | 모델·에이전트·인텐트·팀·프로젝트·조직 이름과 이유 글자는 React 글자 자식으로만 그린다(U1 BR5.5, `react/no-danger` 유지). 비중 막대의 길이는 계산한 숫자로만 정하고 이름을 스타일·속성 값에 넣지 않는다. 주소에 싣는 키(`/cost?orgKey=…`, `/intents/:intentKey`)는 `encodeURIComponent`를 거치고(U3 `paths.ts` 함수 재사용), 404·400 화면 문구에 주소에서 읽은 key를 쓰지 않는다 (BR41.3, BR41.4) | 화면 시험: `<img src=x onerror=alert(1)>` 모델 이름이 글자로 보임, `&`·`#`·`?`·공백이 든 키로 이동·돌아오기 |
| NFR2.31 | 로그에 cloneId, 사람 이름·이메일, 인텐트·팀 이름, 금액을 쓰지 않는다. U5 로그 줄은 수와 걸린 시간만, 요청 로그는 U3 경로 틀(`route`)만 | 시험: debug 수준에서 비용 요청 뒤 로그에 시험 값 0건 |
| NFR5.7 | 비용 계산은 스냅샷 객체만 읽고 파일 시스템·네트워크에 접근하지 않는다. `/cost/*`는 GET만 등록한다(다른 메서드는 Fastify 기본 404) | 린트: `src/server/u5-cost/**`에 `no-restricted-imports`(`node:fs`, `fs`, `node:fs/promises`, `node:http`, `node:https`, `node:net`, `node:dns`, `undici`, `isomorphic-git`)와 `no-restricted-globals`(`fetch`, `XMLHttpRequest`, `WebSocket`). ESLint 평면 설정은 같은 파일의 앞 블록 규칙을 덮어쓰므로 U5 블록은 U1~U4의 제한 목록을 모두 다시 적는다. 통합 시험: `POST /cost/summary` → 404 |

## Assumptions & Open Questions

None.
