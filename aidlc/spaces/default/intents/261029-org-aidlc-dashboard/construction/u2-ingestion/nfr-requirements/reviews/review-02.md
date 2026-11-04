## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03T02:06:54Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > 요구 표 (NFR5.2 앞뒤) | U1 NFR2.8은 "Git 이력이 필요한 U2는 자기 NFR에서 Git 실행 보호(설정 무시, 입력 대기 금지, 시간 제한)를 정한다"고 넘겼다. U2 문서에는 이에 해당하는 요구가 없다. NFR5.2는 쓰기 금지만, BR12.1은 "hook을 실행하지 않는다"는 문장만 있다. 로컬 출처의 `.git/config`(`core.fsmonitor`, includeIf, 별칭)와 악의적이거나 비정상인 저장소(거대한 이력, 손상된 pack)를 isomorphic-git으로 읽을 때의 동작 확인과 로컬 Git 읽기의 시간 한도가 없다. NFR6.9의 30초/5분은 네트워크 동기화에만 걸린다. | U1 NFR2.8의 시험(표식 파일을 남기는 `core.fsmonitor` 명령이 실행되지 않음)과 같은 형식의 U2 요구를 추가한다. 로컬 `.git` 읽기(log·readBlob·resolveRef)에 대한 시간 한도와 초과 시 동작(그 출처의 firstCommitAuthor·버전 이력만 null과 이유로 처리)도 수치로 정한다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/performance-requirements.md > NFR1.10~NFR1.12 | 성능 목표가 Git 이력 읽기를 측정하지 않는다. BR12.5(감사 기록 파일마다 최초 작성자)와 BR12.6(표식 파일을 바꾼 커밋 이력)은 isomorphic-git의 `log`를 파일 경로 조건으로 부른다. 이 호출은 이력을 훑는 비용이 커서 인텐트 100개 x 감사 기록 파일 여러 개일 때 10초 목표를 쉽게 넘을 수 있다. 활발히 커밋 중인 로컬 출처는 HEAD가 계속 바뀌므로 null 결과를 매번 다시 확인한다(BR12.5). NFR1.10의 "합성 기록"에 Git 저장소나 커밋 수가 정의되어 있지 않다. | NFR1.10~1.12 측정 조건에 합성 Git 이력(커밋 수, 파일 수, 최초 작성자 조회 대상 수)을 명시하고, HEAD가 바뀐 뒤의 다시 읽기 목표를 별도 수치로 추가한다. 목표를 못 지킬 때 쓸 설계(캐시·일괄 조회·상한)를 기술 스택 결정에 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/reliability-requirements.md > NFR6.9, NFR6.13 | 중단·시간 초과된 clone/fetch 뒤의 복제본 상태에 대한 요구가 없다. BR12.2는 "없으면 clone, 있으면 fetch"만 정한다. 5분 초과나 취소(BR11.2 모드 전환)로 clone이 중간에 끊기면 `repos/<sourceId>/`에 반쯤 만들어진 폴더가 남고, 다음 읽기는 그것을 "직전 복제본"으로 보고 fetch하거나 읽는다. fetch 중단이 기존 복제본을 깨뜨리면 NFR6.9의 "직전 복제본으로 읽는다"도 거짓이 된다. 5분 한도와 중단 신호는 네트워크 단계에만 듣고 로컬 pack 색인·체크아웃 단계는 끊지 못할 수 있다는 점도 다루지 않는다. | 새 clone은 임시 폴더에 받은 뒤 이름 바꾸기로 끼우거나, 완료 표식이 없는 폴더는 지우고 다시 받는다는 요구와 시험(clone 도중 중단 → 다음 읽기가 정상 복구, 기존 복제본은 fetch 실패 후에도 읽힘)을 추가한다. 5분 한도가 로컬 단계에도 적용되는지(또는 아닌지) 명시한다. | Resolved (reviewer) |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR2.10, tech-stack-decisions.md > HTTP 클라이언트 | 토큰 유출 대응이 "다른 호스트로의 이동"만 막는다. BR12.4는 같은 호스트면 최대 5번 따라간다고 하여, 같은 호스트의 `http://`(https에서 평문으로 내려가는 이동)나 다른 포트로의 이동 때 Basic 인증이 평문으로 나가는 경로가 열려 있다. NFR2.10의 시험도 "다른 호스트 302"만 확인한다. 또한 도구 가정이 검증되지 않았다. isomorphic-git의 HTTP 클라이언트 계약이 `signal`을 요청마다 넘겨 주는지 이 문서는 확인하지 않고, "AbortSignal로 중단 신호를 구현"한다고만 쓴다. 클라이언트를 동기화마다 만들어 자기 AbortController를 닫힘으로 묶는다는 설계가 필요하다(이 점은 라이브러리 문서로 확인하지 못했고 기억에 근거한 의문이다). | NFR2.10을 "같은 출처(scheme+host+port)에만 따라가고 https 외 scheme으로의 이동·다른 포트는 거부"로 고치고 시험 사례(https→http, 다른 포트, 같은 호스트 5번 초과)를 더한다. 기술 스택 결정에 isomorphic-git http 인터페이스의 실제 인자와 중단 신호 연결 방식을 확인해 적는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/tech-stack-decisions.md > HTTP 클라이언트 | 사내 Git 서버에서 흔한 TLS 사설 CA와 프록시 환경을 다루지 않는다. Node 내장 `fetch`는 기본으로 `HTTP_PROXY`를 따르지 않고, 사설 CA는 `NODE_EXTRA_CA_CERTS`가 필요하다. 인증서 검증을 끄지 않는다는 요구도 없다. | "TLS 검증을 끄는 설정은 두지 않는다", 사설 CA·프록시 지원 여부(범위 밖이면 그렇다고)를 요구로 적고 설정 화면의 실패 이유 문구를 정한다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR3.1, NFR3.2 | BR6.1은 Windows 경로를 지원하는데 NFR3.1은 "macOS·Linux" 시험만 정한다. Windows에서는 700/600 모드와 rename 덮어쓰기 동작이 다르다. | Windows를 지원 범위에서 제외하거나(BR6.1과 맞춤), 지원한다면 권한 요구를 Windows에서 어떻게 판정할지 쓴다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/scalability-requirements.md > NFR1.17, NFR1.16 | NFR1.17은 "20개까지 받는다"고 하면서 "넘으면 등록을 거부하지 않는다"고 한다. 상한이 아닌 경고선인데 표현이 모순이다. NFR1.16(rss 500MB)도 Git 복제본 크기(isomorphic-git은 pack을 메모리에서 다룬다)를 포함하지 않고, 받는 저장소 크기의 상한이 없다. | 20을 경고선으로 다시 쓰고, Git 저장소 크기·받은 바이트 상한(또는 상한 없음의 근거)을 NFR1.16에 더한다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR5.4, tech-stack-decisions.md > 경계 규칙 갱신 | BR15.5는 워크스페이스 밖인 `<홈>/.claude/`를 읽는다. 경계 규칙은 `record-reader`의 파일 접근을 `safe-fs.ts`로 한정하지만 safe-fs의 루트가 워크스페이스 하나라고 U1에서 정해져 있다. 두 번째 루트를 어떻게 허용하는지(기능 추가인지 예외인지) 적혀 있지 않다. | safe-fs에 허용 루트를 더하는 방식과 ESLint 규칙의 예외 범위를 경계 규칙 갱신에 한 줄로 적는다. | Resolved (reviewer) |
| R-09 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/reliability-requirements.md > NFR6.21 (NFR6.9, BR12.2와 충돌) | NFR6.21은 기존 복제본의 fetch를 시작하기 전에 완료 표식을 지우고, 표식이 없는 복제본은 "직전 복제본"으로 쓰지 않으며 다음 동기화에서 삭제한다. 그런데 NFR6.9와 BR12.2는 동기화가 실패해도 직전 복제본으로 읽는다고 한다. 시험 문구도 "fetch 도중 중단 → 그 출처 failed"라서 충돌이 그대로 드러난다. 가장 흔한 실패(오프라인, 시간 초과, 401·403, 500MB 초과)에서는 로컬 객체를 하나도 쓰지 않았는데도 표식이 이미 지워져 있다. 그러면 사내망이 끊긴 날 Git 출처의 마지막 정상 데이터까지 사라지고, 다음 동기화는 전체를 다시 받는다. 최신이 아님 배지(BR12.2)가 사실상 동작하지 않는다. | 표식을 지우는 시점을 "로컬 저장소에 쓰기 시작하기 직전"으로 옮기거나, 쓰기 전에 실패하면 표식을 복원한다고 정한다. 또는 fetch 전체를 별도 사본에서 하고 성공하면 교체하는 방식을 택한다. 어느 쪽이든 "네트워크 단계 실패 → 직전 복제본으로 읽기(최신이 아님)"와 "로컬 쓰기 도중 중단 → failed 후 재복제"를 시험으로 구분해 NFR6.9와 NFR6.21의 문구를 맞춘다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/tech-stack-decisions.md > HTTP 클라이언트 행 (무응답 30초) | 30초 무응답이 "응답 본문 스트림에 바이트가 30초 오지 않으면"으로만 적혀 있다. 연결은 됐는데 응답 헤더가 오지 않는 서버는 이 문구로 덮이는지 불분명하고, undici 기본 헤더 대기는 훨씬 길다(전체 5분이 마지막 방어선). BR12.3은 "마지막으로 바이트를 받은 뒤 30초"로 더 넓게 적었다. | 요청 전송 후 헤더 도착까지도 30초 한도에 포함한다고 쓰고, 헤더를 보내지 않는 가짜 서버 시험을 NFR6.9에 더한다. | New |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/scalability-requirements.md > NFR1.16 / reliability-requirements.md > NFR6.22 | isomorphic-git은 받은 pack을 메모리에서 처리한다. 상한이 500MB인데 rss 500MB 목표는 읽기 뒤에만 재므로, 동기화 중 상한 근처 저장소는 목표를 넘길 수 있다. 문구("상한 안에서만 일어난다")가 이를 해결하지 못한다. | 동기화 중 최대 rss 기대치를 적거나, 시연 환경 기준으로 상한을 낮추고 NFR6.22 시험에 메모리 확인을 더한다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR2.15 | 5초 한도가 넘으면 값을 null로 두지만, 진행 중인 isomorphic-git 읽기는 취소할 수 없어 이력 훑기가 백그라운드에서 계속될 수 있다. 취소 수단(중단 신호를 확인하는 fs 대역 등)이 요구에 없다. | 한도 초과 시 읽기를 실제로 멈추는 방법(fs 읽기에서 오류를 던짐 등)을 한 줄로 적고 시험에 포함한다. | New |

> R-01 Reviewer note: security-requirements.md에 NFR2.14(fsmonitor·hook 표식 파일 시험)와 NFR2.15(Git 이력 읽기 5초 한도, 손상 pack은 null + 이유)가 추가되어 U1 NFR2.8 인계분이 요구와 시험으로 닫혔다.

> R-02 Reviewer note: performance-requirements.md에 합성 Git 이력 조건(커밋 200개, 감사 기록 20개, 표식 커밋 5개)과 NFR1.20(5초), NFR1.21(HEAD 변경 후 2초)이 생겼고, tech-stack-decisions.md가 이력을 한 번만 훑는 설계를 명시한다.

> R-03 Reviewer note: NFR6.21이 임시 폴더 clone 후 이름 바꾸기, 완료 표식, 시작 시 `.tmp-*` 정리, 로컬 처리 2분 한도를 정했다. 다만 이 수정이 새로운 충돌을 낳았다(아래 New findings 첫 행).

> R-04 Reviewer note: NFR2.10이 https + 같은 호스트 + 같은 포트만 허용하고 (a)(b)(c) 세 가지 이동 시험을 요구한다. tech-stack-decisions.md는 동기화마다 새 클라이언트가 자신의 AbortController signal을 모든 fetch에 넘기도록 정했다.

> R-05 Reviewer note: NFR2.13이 TLS 검증 비활성 금지, `NODE_EXTRA_CA_CERTS` 사용, 프록시 범위 밖을 명시했다.

> R-06 Reviewer note: NFR3.1이 macOS·Linux만 지원 범위로 정하고 Windows는 시험하지 않는다고 적었다.

> R-07 Reviewer note: NFR1.17을 경고선 20개로 바꿔 모순을 없앴고, 저장소 크기 상한이 NFR6.22(500MB)로 생겼다.

> R-08 Reviewer note: NFR5.4와 tech-stack-decisions.md가 `createSafeFs(root)`로 `<홈>/.claude` 전용 safe-fs를 정의했다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-requirements | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | 추적성 구조는 이상 없음. 위 Major는 도구가 보지 못하는 요구 간 의미 충돌이다. |

### Summary

이전 라운드의 Major 4건과 Minor 4건은 모두 요구와 시험으로 닫혔다. 새로 생긴 Major는 R-03 수정(NFR6.21)이 BR12.2·NFR6.9의 "직전 복제본으로 계속 읽기"를 깨뜨린다는 점 하나로, Major 2건 이하·Critical 0건이므로 READY로 판정하지만 구현 전에 표식 삭제 시점을 반드시 바로잡아야 한다.
