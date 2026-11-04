## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/reliability-design.md > 다시 읽기 상태(stateDiagram), NFR6.13; observability-design.md > NFR6.18 | 설계는 읽기 상태를 `idle`·`running`·`failed`(여기에 `stopping`)로 쓰고, `/status`가 `snapshotId`·`dataMode`를 `ReadStatus` 안에 돌려준다고 적는다. 그러나 계약 C1의 `ReadStatus.state`는 `[idle, reading, failed]`이고 기능 설계 `entities.md`·`functional-spec.md`도 `reading`이다. `snapshotId`·`dataMode`는 `ReadStatus` 필드가 아니라 `meta` 쪽(`meta.dataMode`)이다. 이대로 구현하면 계약 검증과 화면(상단 표시줄 "전환 중" 판정)이 어긋난다. | 상태 이름을 계약대로 `reading`으로 통일하고, `stopping`은 계약에 노출하지 않는 내부 하위 상태로 명시한다. `/status`의 `snapshotId`·`dataMode`가 `meta` 필드인지 `ReadStatus` 확장인지 정하고, 확장이라면 계약 요약(C1)을 함께 고치도록 근거를 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/security-design.md > NFR5.3; reliability-design.md > NFR6.13 | 출처 제거(`DELETE /sources`)가 다시 읽기·Git 동기화 진행 중일 때의 처리가 설계에 없다. 기능 규칙 BR8.4는 "등록 정보는 바로 지우되 복제본 삭제는 읽기가 끝난 뒤, 읽는 출처 목록은 읽기 시작 때 고정, 결과에서 지운 출처의 레코드는 바꿔 끼우기 전에 뺀다"고 요구한다. 설계의 NFR5.3은 즉시 `rm`하는 흐름만 적어, 동기화 중 `repos/.tmp-<sourceId>-*`를 `repos/<sourceId>/`로 `rename`하는 순간과 겹치면 고아 복제본이 생기거나 읽는 중인 폴더가 지워진다. | 제거 요청을 다시 읽기 관리자(`RereadManager`)와 연결한다: 진행 중이면 복제본 삭제를 "읽기 종료 후 처리 큐"로 미루고, 바꿔 끼우기 전에 제거된 출처의 레코드를 빼는 단계와 `pendingSources` 예약을 신뢰성 설계에 명시한다. 이에 대한 시험(동기화 중 제거)도 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/security-design.md > NFR2.10; nfr-requirements/tech-stack-decisions.md > HTTP 클라이언트 | `fetch(redirect: 'manual')`로 3xx를 직접 따라가는 설계에서 구현 가능성을 좌우하는 부분이 비어 있다. (a) 라이브러리가 넘기는 요청 본문은 한 번 소비되는 스트림이어서 `git-upload-pack` POST를 다시 보내려면 버퍼링이 필요하다. 301·302는 `fetch` 의미상 GET으로 바뀌므로 307·308만 본문과 메서드를 유지해야 한다. (b) Node `fetch`의 스트림 본문에는 `duplex: 'half'`가 필요하다. (c) isomorphic-git은 응답의 최종 `url`로 이후 요청 기준 주소를 정하므로 클라이언트가 이를 돌려줘야 한다. (d) 라이브러리가 `onAuth`로 만든 `Authorization` 머리글을 다른 출처 요청에서 제거하는 규칙이 "붙인다"로만 쓰여 있어 방향이 모호하다. 또한 BR12.4가 정한 사용자 이름 규칙(`oauth2`/`x-access-token`)이 설계에 없다. | 보안 설계에 리디렉션 규칙을 명시한다: 따라갈 상태 코드, 메서드·본문 처리(버퍼링 상한 포함), 최종 `url` 반환, 출처가 다르면 `Authorization` 제거 또는 요청 자체 거부, `duplex` 설정, 그리고 `onAuth` 사용자 이름 규칙(BR12.4). | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/reliability-design.md > NFR6.21(로컬 처리 2분 타이머), NFR6.13(모드 변경 중단) | 중단이 실제로 멈추게 하는 장치는 읽기 전용 fs(NFR2.15)에만 설계돼 있다. 복제본용 쓰기 fs는 중단 신호를 확인한다는 말이 없다. 따라서 (a) 2분 로컬 처리 한도를 넘기면 "표식을 쓰지 않는다"만 정하고 `checkout`·pack 저장은 뒤에서 계속 쓴다. 다음 동기화가 같은 폴더를 지우고 새로 받을 때 이전 호출과 경합한다. (b) 모드 변경으로 `abort()`가 걸려도 checkout 단계는 계속된다. 표식 소멸·tmp 폴더 정리 시점(실패 후 `.tmp-*`는 시작 때만 지워짐)도 정해져 있지 않다. | 쓰기 fs도 호출 시작마다 `signal.aborted`를 확인해 중단 오류를 던지게 하고, 로컬 처리 한도·모드 변경 중단이 이 신호를 쓰도록 적는다. 호출이 완전히 끝났음을 확인한 뒤에만 다음 동기화가 같은 폴더를 건드리게 하고(같은 `sourceId`의 직렬화), 실패한 clone의 `.tmp-*`는 실패 즉시 지우도록 정한다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/scalability-design.md > NFR1.16 | 질문·답 본문을 앞 2,000자로 자르고 `truncated: true`를 다는 동작을 새로 도입했다. 기능 설계·계약 어디에도 근거가 없고, 전문 재읽기 경로는 U4 몫으로만 적혀 있다. 자른 값이 U3·U4 계약(C9)에 새면 데이터 손실이 된다. | 자름 규칙이 C9 필드에 어떻게 드러나는지(필드 이름, 계약 반영 여부)를 적거나, 이 최적화를 기능 설계와 맞춰 확정한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/scalability-design.md > NFR6.22 | NFR6.22는 "50MB 합성 pack 동기화 중 최대 rss가 평소 + 150MB 이하"를 시험 기준으로 두지만, 이를 달성할 메커니즘(pack을 메모리에 쌓는 isomorphic-git의 동작에 대한 대책)은 설계에 없고 바이트 계수만 있다. 또 상위 요구 NFR6.21 문구는 "500MB 초과"라 NFR6.22의 200MB와 값이 다르다. | 시험 기준을 현실적 수치로 조정하거나 대책을 적고, 요구 문서의 500MB/200MB 불일치를 한쪽으로 정정한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/security-design.md > NFR3.2 | 구역 파일 임시 파일을 `open(tmp, 'wx', 0o600)`로 여는데 임시 파일 이름 규칙이 없다. 이전 비정상 종료로 같은 이름의 잔여 파일이 있으면 `EEXIST`로 영구 실패한다. | 임시 이름에 무작위 접미사를 쓰고, 시작 때 잔여 `.tmp` 파일을 정리한다고 적는다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/reliability-requirements.md > NFR6.21 | 요구 문서는 여전히 "500MB 초과"로 적혀 있고 설계(scalability NFR6.22)는 200MB 하나를 쓴다고 선언한다. 차단 사안은 아니나 구현자가 요구 문서만 읽으면 값이 달라진다. | 코드 생성 전에 요구 문서의 해당 문구를 200MB로 맞추거나, 설계 문서가 우선한다는 점을 코드 생성 입력에 명시한다. | New |

> R-01 Reviewer note: 상태 이름이 계약 C1대로 `idle`·`reading`·`failed`이고 `stopping`은 내부 플래그로만 두며 `/status`에는 `reading`으로 보인다고 적혔다(reliability NFR6.13, 상태 다이어그램 아래 문단). `snapshotId`·`dataMode`·`partial`은 공통 `meta`로 옮겼고(observability NFR6.18), `settingsDataMode`·`unreadableLines`·`autoIntervalMinutes`는 contract-summary의 `ReadStatus`에 실제로 있어 일치한다.

> R-02 Reviewer note: reliability "진행 중 출처 제거"에 읽기 시작 때 출처 목록 고정, `removedDuringRun`·`pendingSources`, 진행 중 동기화에 중단 신호, 바꿔 끼우기 전 레코드 제거, 동기화 잠금이 풀린 뒤 복제본 삭제, 시험 (a)(b)가 모두 있다. security NFR5.3도 이 절을 가리킨다. BR8.4와 일치한다.

> R-03 Reviewer note: security "리디렉션 규칙"이 다른 origin 요청 거부(그래서 `Authorization`을 떼는 문제 자체가 없음), 본문 1MB 이하 버퍼링, 307·308만 메서드·본문 유지, 301·302·303 POST 거부, 최대 5회, 최종 `url` 반환, `onAuth` 사용자 이름(BR12.4)을 명시했다. 본문을 한 덩어리로 보내므로 `duplex`가 필요 없다는 근거도 맞다.

> R-04 Reviewer note: reliability NFR6.21이 복제본 쓰기 fs도 매 호출 시작에 합쳐진 신호(무응답·전체·로컬 2분·모드 변경)를 확인해 `GitSyncAborted`를 던지게 하고, 출처별 동기화 잠금으로 이전 호출이 완전히 끝난 뒤에만 다음 동기화·삭제가 폴더를 만지게 하며, 실패·중단한 `.tmp-*`를 즉시 지우고 시작 때도 지우도록 정했다.

> R-05 Reviewer note: 본문 자름과 `truncated`가 없어졌고, C9의 "원문 그대로"대로 전부 보관하며 20,000항목 규모의 메모리 근거를 적었다.

> R-06 Reviewer note: 200MB 하나를 상한으로 정하고 NFR6.21 문구의 "500MB"가 앞선 표현임을 밝혔다. pack 메모리 동작은 라이브러리 몫이라 바꾸지 않고, 150MB는 기대치이며 측정해 넘으면 실패로 둔다고 적었다. 상위 요구 문서(reliability-requirements NFR6.21)의 "500MB" 문구는 그대로 남아 있으나 설계가 우선순위를 명시해 막지는 않는다.

> R-07 Reviewer note: 임시 이름이 `<구역>.json.tmp-<pid>-<무작위 8자>`이고 시작 때 `*.json.tmp-*`를 지우며 실패 시 `unlink(tmp)`를 시도한다(security NFR3.2).

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| review-brief context | R-01..R-07 열림, 확정된 결정 없음 | 7건 모두 재확인했고 모두 해결됨 |
| 계약 대조(contract-summary `ReadStatus`) | `state`, `settingsDataMode`, `unreadableLines`, `autoIntervalMinutes` 일치 | 설계의 `/status` 필드가 계약과 맞음 |

### Summary

이전 7건이 모두 해결되었고, 수정이 새로 만든 차단 수준의 문제는 없다. 남은 것은 요구 문서의 500MB 문구 불일치뿐인 Minor 1건이다.

READY
