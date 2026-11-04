## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03T02:03:05Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > 요구 표 (NFR5.2 앞뒤) | U1 NFR2.8은 "Git 이력이 필요한 U2는 자기 NFR에서 Git 실행 보호(설정 무시, 입력 대기 금지, 시간 제한)를 정한다"고 넘겼다. U2 문서에는 이에 해당하는 요구가 없다. NFR5.2는 쓰기 금지만, BR12.1은 "hook을 실행하지 않는다"는 문장만 있다. 로컬 출처의 `.git/config`(`core.fsmonitor`, includeIf, 별칭)와 악의적이거나 비정상인 저장소(거대한 이력, 손상된 pack)를 isomorphic-git으로 읽을 때의 동작 확인과 로컬 Git 읽기의 시간 한도가 없다. NFR6.9의 30초/5분은 네트워크 동기화에만 걸린다. | U1 NFR2.8의 시험(표식 파일을 남기는 `core.fsmonitor` 명령이 실행되지 않음)과 같은 형식의 U2 요구를 추가한다. 로컬 `.git` 읽기(log·readBlob·resolveRef)에 대한 시간 한도와 초과 시 동작(그 출처의 firstCommitAuthor·버전 이력만 null과 이유로 처리)도 수치로 정한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/performance-requirements.md > NFR1.10~NFR1.12 | 성능 목표가 Git 이력 읽기를 측정하지 않는다. BR12.5(감사 기록 파일마다 최초 작성자)와 BR12.6(표식 파일을 바꾼 커밋 이력)은 isomorphic-git의 `log`를 파일 경로 조건으로 부른다. 이 호출은 이력을 훑는 비용이 커서 인텐트 100개 x 감사 기록 파일 여러 개일 때 10초 목표를 쉽게 넘을 수 있다. 활발히 커밋 중인 로컬 출처는 HEAD가 계속 바뀌므로 null 결과를 매번 다시 확인한다(BR12.5). NFR1.10의 "합성 기록"에 Git 저장소나 커밋 수가 정의되어 있지 않다. | NFR1.10~1.12 측정 조건에 합성 Git 이력(커밋 수, 파일 수, 최초 작성자 조회 대상 수)을 명시하고, HEAD가 바뀐 뒤의 다시 읽기 목표를 별도 수치로 추가한다. 목표를 못 지킬 때 쓸 설계(캐시·일괄 조회·상한)를 기술 스택 결정에 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/reliability-requirements.md > NFR6.9, NFR6.13 | 중단·시간 초과된 clone/fetch 뒤의 복제본 상태에 대한 요구가 없다. BR12.2는 "없으면 clone, 있으면 fetch"만 정한다. 5분 초과나 취소(BR11.2 모드 전환)로 clone이 중간에 끊기면 `repos/<sourceId>/`에 반쯤 만들어진 폴더가 남고, 다음 읽기는 그것을 "직전 복제본"으로 보고 fetch하거나 읽는다. fetch 중단이 기존 복제본을 깨뜨리면 NFR6.9의 "직전 복제본으로 읽는다"도 거짓이 된다. 5분 한도와 중단 신호는 네트워크 단계에만 듣고 로컬 pack 색인·체크아웃 단계는 끊지 못할 수 있다는 점도 다루지 않는다. | 새 clone은 임시 폴더에 받은 뒤 이름 바꾸기로 끼우거나, 완료 표식이 없는 폴더는 지우고 다시 받는다는 요구와 시험(clone 도중 중단 → 다음 읽기가 정상 복구, 기존 복제본은 fetch 실패 후에도 읽힘)을 추가한다. 5분 한도가 로컬 단계에도 적용되는지(또는 아닌지) 명시한다. | New |
| R-04 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR2.10, tech-stack-decisions.md > HTTP 클라이언트 | 토큰 유출 대응이 "다른 호스트로의 이동"만 막는다. BR12.4는 같은 호스트면 최대 5번 따라간다고 하여, 같은 호스트의 `http://`(https에서 평문으로 내려가는 이동)나 다른 포트로의 이동 때 Basic 인증이 평문으로 나가는 경로가 열려 있다. NFR2.10의 시험도 "다른 호스트 302"만 확인한다. 또한 도구 가정이 검증되지 않았다. isomorphic-git의 HTTP 클라이언트 계약이 `signal`을 요청마다 넘겨 주는지 이 문서는 확인하지 않고, "AbortSignal로 중단 신호를 구현"한다고만 쓴다. 클라이언트를 동기화마다 만들어 자기 AbortController를 닫힘으로 묶는다는 설계가 필요하다(이 점은 라이브러리 문서로 확인하지 못했고 기억에 근거한 의문이다). | NFR2.10을 "같은 출처(scheme+host+port)에만 따라가고 https 외 scheme으로의 이동·다른 포트는 거부"로 고치고 시험 사례(https→http, 다른 포트, 같은 호스트 5번 초과)를 더한다. 기술 스택 결정에 isomorphic-git http 인터페이스의 실제 인자와 중단 신호 연결 방식을 확인해 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/tech-stack-decisions.md > HTTP 클라이언트 | 사내 Git 서버에서 흔한 TLS 사설 CA와 프록시 환경을 다루지 않는다. Node 내장 `fetch`는 기본으로 `HTTP_PROXY`를 따르지 않고, 사설 CA는 `NODE_EXTRA_CA_CERTS`가 필요하다. 인증서 검증을 끄지 않는다는 요구도 없다. | "TLS 검증을 끄는 설정은 두지 않는다", 사설 CA·프록시 지원 여부(범위 밖이면 그렇다고)를 요구로 적고 설정 화면의 실패 이유 문구를 정한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR3.1, NFR3.2 | BR6.1은 Windows 경로를 지원하는데 NFR3.1은 "macOS·Linux" 시험만 정한다. Windows에서는 700/600 모드와 rename 덮어쓰기 동작이 다르다. | Windows를 지원 범위에서 제외하거나(BR6.1과 맞춤), 지원한다면 권한 요구를 Windows에서 어떻게 판정할지 쓴다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/scalability-requirements.md > NFR1.17, NFR1.16 | NFR1.17은 "20개까지 받는다"고 하면서 "넘으면 등록을 거부하지 않는다"고 한다. 상한이 아닌 경고선인데 표현이 모순이다. NFR1.16(rss 500MB)도 Git 복제본 크기(isomorphic-git은 pack을 메모리에서 다룬다)를 포함하지 않고, 받는 저장소 크기의 상한이 없다. | 20을 경고선으로 다시 쓰고, Git 저장소 크기·받은 바이트 상한(또는 상한 없음의 근거)을 NFR1.16에 더한다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/nfr-requirements/security-requirements.md > NFR5.4, tech-stack-decisions.md > 경계 규칙 갱신 | BR15.5는 워크스페이스 밖인 `<홈>/.claude/`를 읽는다. 경계 규칙은 `record-reader`의 파일 접근을 `safe-fs.ts`로 한정하지만 safe-fs의 루트가 워크스페이스 하나라고 U1에서 정해져 있다. 두 번째 루트를 어떻게 허용하는지(기능 추가인지 예외인지) 적혀 있지 않다. | safe-fs에 허용 루트를 더하는 방식과 ESLint 규칙의 예외 범위를 경계 규칙 갱신에 한 줄로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-requirements | PASS (gaps 0, orphans 0, findings_count 0) | 상위 NFR1~NFR11이 모두 U2 요구에 연결됨. 연결의 형식만 확인하며 위 Git 보호 항목의 누락은 잡지 못한다 |

### Summary

NFR이 기능 설계 규칙(BR6~BR15)과 일관되고 대부분 측정 가능하지만, U1이 U2에 넘긴 Git 실행 보호 요구가 빠져 있고, 새 비용인 Git 이력 읽기가 성능 목표에 없으며, 중단된 clone의 복구와 같은 호스트 내 평문 이동으로 인한 토큰 유출 경로가 열려 있다. 네 가지 Major를 닫은 뒤 다시 검토가 필요하다.
