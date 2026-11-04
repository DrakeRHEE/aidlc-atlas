## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/reliability-design.md > 다시 읽기 상태(stateDiagram), NFR6.13; observability-design.md > NFR6.18 | 설계는 읽기 상태를 `idle`·`running`·`failed`(여기에 `stopping`)로 쓰고, `/status`가 `snapshotId`·`dataMode`를 `ReadStatus` 안에 돌려준다고 적는다. 그러나 계약 C1의 `ReadStatus.state`는 `[idle, reading, failed]`이고 기능 설계 `entities.md`·`functional-spec.md`도 `reading`이다. `snapshotId`·`dataMode`는 `ReadStatus` 필드가 아니라 `meta` 쪽(`meta.dataMode`)이다. 이대로 구현하면 계약 검증과 화면(상단 표시줄 "전환 중" 판정)이 어긋난다. | 상태 이름을 계약대로 `reading`으로 통일하고, `stopping`은 계약에 노출하지 않는 내부 하위 상태로 명시한다. `/status`의 `snapshotId`·`dataMode`가 `meta` 필드인지 `ReadStatus` 확장인지 정하고, 확장이라면 계약 요약(C1)을 함께 고치도록 근거를 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/security-design.md > NFR5.3; reliability-design.md > NFR6.13 | 출처 제거(`DELETE /sources`)가 다시 읽기·Git 동기화 진행 중일 때의 처리가 설계에 없다. 기능 규칙 BR8.4는 "등록 정보는 바로 지우되 복제본 삭제는 읽기가 끝난 뒤, 읽는 출처 목록은 읽기 시작 때 고정, 결과에서 지운 출처의 레코드는 바꿔 끼우기 전에 뺀다"고 요구한다. 설계의 NFR5.3은 즉시 `rm`하는 흐름만 적어, 동기화 중 `repos/.tmp-<sourceId>-*`를 `repos/<sourceId>/`로 `rename`하는 순간과 겹치면 고아 복제본이 생기거나 읽는 중인 폴더가 지워진다. | 제거 요청을 다시 읽기 관리자(`RereadManager`)와 연결한다: 진행 중이면 복제본 삭제를 "읽기 종료 후 처리 큐"로 미루고, 바꿔 끼우기 전에 제거된 출처의 레코드를 빼는 단계와 `pendingSources` 예약을 신뢰성 설계에 명시한다. 이에 대한 시험(동기화 중 제거)도 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/security-design.md > NFR2.10; nfr-requirements/tech-stack-decisions.md > HTTP 클라이언트 | `fetch(redirect: 'manual')`로 3xx를 직접 따라가는 설계에서 구현 가능성을 좌우하는 부분이 비어 있다. (a) 라이브러리가 넘기는 요청 본문은 한 번 소비되는 스트림이어서 `git-upload-pack` POST를 다시 보내려면 버퍼링이 필요하다. 301·302는 `fetch` 의미상 GET으로 바뀌므로 307·308만 본문과 메서드를 유지해야 한다. (b) Node `fetch`의 스트림 본문에는 `duplex: 'half'`가 필요하다. (c) isomorphic-git은 응답의 최종 `url`로 이후 요청 기준 주소를 정하므로 클라이언트가 이를 돌려줘야 한다. (d) 라이브러리가 `onAuth`로 만든 `Authorization` 머리글을 다른 출처 요청에서 제거하는 규칙이 "붙인다"로만 쓰여 있어 방향이 모호하다. 또한 BR12.4가 정한 사용자 이름 규칙(`oauth2`/`x-access-token`)이 설계에 없다. | 보안 설계에 리디렉션 규칙을 명시한다: 따라갈 상태 코드, 메서드·본문 처리(버퍼링 상한 포함), 최종 `url` 반환, 출처가 다르면 `Authorization` 제거 또는 요청 자체 거부, `duplex` 설정, 그리고 `onAuth` 사용자 이름 규칙(BR12.4). | New |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/reliability-design.md > NFR6.21(로컬 처리 2분 타이머), NFR6.13(모드 변경 중단) | 중단이 실제로 멈추게 하는 장치는 읽기 전용 fs(NFR2.15)에만 설계돼 있다. 복제본용 쓰기 fs는 중단 신호를 확인한다는 말이 없다. 따라서 (a) 2분 로컬 처리 한도를 넘기면 "표식을 쓰지 않는다"만 정하고 `checkout`·pack 저장은 뒤에서 계속 쓴다. 다음 동기화가 같은 폴더를 지우고 새로 받을 때 이전 호출과 경합한다. (b) 모드 변경으로 `abort()`가 걸려도 checkout 단계는 계속된다. 표식 소멸·tmp 폴더 정리 시점(실패 후 `.tmp-*`는 시작 때만 지워짐)도 정해져 있지 않다. | 쓰기 fs도 호출 시작마다 `signal.aborted`를 확인해 중단 오류를 던지게 하고, 로컬 처리 한도·모드 변경 중단이 이 신호를 쓰도록 적는다. 호출이 완전히 끝났음을 확인한 뒤에만 다음 동기화가 같은 폴더를 건드리게 하고(같은 `sourceId`의 직렬화), 실패한 clone의 `.tmp-*`는 실패 즉시 지우도록 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/scalability-design.md > NFR1.16 | 질문·답 본문을 앞 2,000자로 자르고 `truncated: true`를 다는 동작을 새로 도입했다. 기능 설계·계약 어디에도 근거가 없고, 전문 재읽기 경로는 U4 몫으로만 적혀 있다. 자른 값이 U3·U4 계약(C9)에 새면 데이터 손실이 된다. | 자름 규칙이 C9 필드에 어떻게 드러나는지(필드 이름, 계약 반영 여부)를 적거나, 이 최적화를 기능 설계와 맞춰 확정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/scalability-design.md > NFR6.22 | NFR6.22는 "50MB 합성 pack 동기화 중 최대 rss가 평소 + 150MB 이하"를 시험 기준으로 두지만, 이를 달성할 메커니즘(pack을 메모리에 쌓는 isomorphic-git의 동작에 대한 대책)은 설계에 없고 바이트 계수만 있다. 또 상위 요구 NFR6.21 문구는 "500MB 초과"라 NFR6.22의 200MB와 값이 다르다. | 시험 기준을 현실적 수치로 조정하거나 대책을 적고, 요구 문서의 500MB/200MB 불일치를 한쪽으로 정정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-design/security-design.md > NFR3.2 | 구역 파일 임시 파일을 `open(tmp, 'wx', 0o600)`로 여는데 임시 파일 이름 규칙이 없다. 이전 비정상 종료로 같은 이름의 잔여 파일이 있으면 `EEXIST`로 영구 실패한다. | 임시 이름에 무작위 접미사를 쓰고, 시작 때 잔여 `.tmp` 파일을 정리한다고 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json 점검(`upstream_ids` ↔ `coverage`) | 모든 항목 OK, 두 집합 차이 없음 | 요구 ID 누락은 없다. 문제는 개별 설계의 구현 가능성과 계약 일치 쪽에 있다. |
| 계약·기능 설계 대조(`contract-summary.md` C1/C15, `entities.md`, `rules.md` BR8.4·BR12.4) | `reading` 상태명 불일치, BR8.4 지연 삭제 누락, BR12.4 사용자 이름 규칙 누락 | 위 Major 1·2·3번 근거. |

### Summary

요구 ID 대응은 완전하고 보안 설계(토큰 비저장, 같은 출처만 인증, 읽기 전용 fs, 원자적 쓰기)의 큰 틀은 타당하다. 다만 계약의 상태 이름 불일치, 진행 중 출처 제거 처리 누락, 리디렉션 구현 세부 부재, 중단 신호가 쓰기 경로에 닿지 않는 문제 네 가지(Major 4건)를 고쳐야 개발자가 추측 없이 구현할 수 있다.

NOT-READY
