# 계약 설계 질문 — 상황 브리핑과 화면 스타일 규격

> 입력: `inception/units-generation/unit-of-work.md`(U30~U46)·`unit-of-work-dependency.md`(통합 지점 12개), `inception/domain-design/components.md`(엔티티 모양)·`decisions.md`(ADR-003·004·005·006), `inception/requirements-analysis/requirements.md`(FR3·FR4, NFR1·NFR2·NFR5), `inception/refined-mockups/interaction-spec.md`(검사 순서 1.5, 상태 표), 지금 코드(`src/web/api/client.ts`의 `REQUEST_TIMEOUT_MS = 10_000`, 직전 인텐트의 계약 C40~C47).
>
> 바깥(시스템 밖) 소비자는 없다. 모든 경계는 `127.0.0.1`의 같은 출처 화면과 앱 안쪽이다. 공통 규칙은 기존 그대로다: 응답은 `{ data, meta }` 봉투, 오류는 C1 모양, 읽기는 GET + `Cache-Control: no-store`, 쓰기는 `apiSend`(POST·PUT, Origin 검사), 호환은 더하기만(NFR5). 계약 번호는 C48부터다. 아래는 브리핑 API의 모양에서 요청자가 정해야 하는 둘이다.

## Questions

## Q1. [아키텍트] 오래 걸리는 Bedrock 호출을 화면이 어떻게 기다릴까요?

> 근거: 화면의 API 요청은 10초에 끊긴다(`REQUEST_TIMEOUT_MS = 10_000`). 기본 모델 Claude Opus 5.5로 구조화 브리핑을 만들면 10초를 넘길 수 있다(바깥 호출 시간 제한은 NFR Design). 만드는 동안 화면의 나머지는 막히지 않아야 하고(AC3.1.4), 같은 키의 동시 요청은 하나로 합친다(AC3.4.4). 다른 탭도 같은 진행을 기다린다(interaction-spec 1.5).

A. (추천) 생성 요청(POST)은 곧바로 `202`와 진행 상태(`generating`)를 돌려준다. 화면은 같은 범위의 조회(GET)를 1초 간격으로 물어 `ready`·`failed`가 될 때까지 기다린다. 서버는 같은 키의 작업을 하나만 돌린다. — 추천 이유: 화면 요청이 10초 한도 안에 끝나 api-client를 바꾸지 않습니다. 같은 키의 작업이 서버에 하나라 동시 요청 합치기와 다른 탭 기다리기가 저절로 됩니다. 이 앱은 이미 `/status`를 1초 간격으로 묻는 선례가 있습니다(읽는 중일 때).
B. 생성 요청(POST)만 api-client 한도를 늘려(예: 120초) 결과를 그 응답으로 받는다. — 가장 단순하지만, 요청이 오래 열려 있고 탭을 닫거나 새로고침하면 결과를 받을 길이 없습니다. 다른 탭은 따로 기다려야 합니다.
C. 서버 전송 이벤트(SSE)로 진행과 결과를 밀어 준다. — 기다림이 가장 매끄럽지만 이 앱에 없는 새 방식이고, 연결 관리와 시험이 늘어납니다.
X. Other (please specify)

[Answer]: A

## Q2. [아키텍트] 브리핑 API의 경로를 어떻게 나눌까요?

> 근거: 화면에는 넷이 필요하다: 카드의 지금 상태와 결과(꺼짐·없음·만드는 중·있음·데이터 바뀜·실패), 보내기 직전 미리보기(보낼 사실 묶음 그대로, AC4.2.1), 생성 요청, 설정·동의. 미리보기에서 본 묶음과 실제로 보낸 묶음이 같아야 한다(같은 해시). 미리보기와 보내기 사이에 데이터가 바뀔 수 있다(5분 자동 다시 읽기). 기존 API는 범위를 질의 매개변수로 받는다(C40 `?intentKey=`).

A. (추천) 넷으로 나눈다. `GET /api/v1/briefings`(범위·언어로 지금 상태와 결과), `GET /api/v1/briefings/preview`(보낼 사실 묶음·해시·예상 토큰·남은 횟수), `POST /api/v1/briefings`(본문에 범위·언어·미리보기의 `packHash` — 지금 묶음의 해시와 다르면 `409`로 거절하고 다시 미리보기), `GET·PUT /api/v1/briefings/settings`(설정·동의). 특이점은 따로 `GET /api/v1/anomalies`다. — 추천 이유: 미리보기는 부작용이 없어 GET이고, 생성만 POST라 Origin 검사가 정확히 생성에 걸립니다. 보낼 때 해시를 맞춰 보므로 "본 것과 보낸 것이 같다"가 계약으로 보장됩니다. 범위 매개변수는 기존 선례와 같습니다.
B. 생성 하나로 합친다: `POST /api/v1/briefings`의 본문 `mode: preview | send`. — 경로는 줄지만 읽기(미리보기)가 POST가 되고, 한 경로가 두 뜻을 가집니다.
C. 미리보기 경로를 두지 않는다. 조회(GET) 응답에 늘 보낼 사실 묶음을 함께 싣고, 생성(POST)은 그 해시를 보낸다. — 경로는 셋이지만 카드를 그릴 때마다 묶음 전체가 실려 응답이 커집니다.
X. Other (please specify)

[Answer]: A

## Assumptions & Open Questions

- [assumption] 생성 실패(거부·시간 초과·자격 증명·형식·그 밖의 서비스 오류)와 상한·동의 없음은 HTTP 오류가 아니라 정상 응답 안의 결과 코드로 돌려준다. HTTP 오류(C1 모양)는 요청이 잘못됐을 때만이다: 400 입력, 404 모르는 범위, 409 일관성·해시 불일치, 403 Origin. 화면의 api-client는 2xx가 아니면 셸 알림을 띄우므로, 카드 안에서만 실패를 보이려면 이 방식이 맞다(AC3.6.2).
- [assumption] 새 계약 타입은 새 계약 파일(`src/shared/contracts/briefing.ts`, `anomalies.ts`)에 두고 기존 계약 파일은 바꾸지 않는다. 스냅샷·상태 응답의 새 필드(오래됨)는 선택 필드로 더한다(NFR5).
- [assumption] 서버 안쪽 계약(withStableSnapshot, BedrockGateway 포트, 사실 묶음 모양, 자리 id)은 shared-schema로 이 문서에 적는다. 소유는 그것을 만드는 단위다.
