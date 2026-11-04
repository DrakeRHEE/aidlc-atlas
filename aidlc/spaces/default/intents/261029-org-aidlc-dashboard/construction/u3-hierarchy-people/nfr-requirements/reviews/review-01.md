## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-requirements/performance-requirements.md > NFR1.23, NFR1.24, NFR1.25, NFR1.26, NFR1.27 (그리고 scalability-requirements.md > NFR1.30) | 응답 목표가 서로 맞지 않고 측정 조건이 빠져 있다. 계층 만들기(NFR1.24)는 설계 한계 규모에서 300ms, 사람 연결(NFR1.27)도 300ms인데, 대시보드(NFR1.23)·인텐트 목록(NFR1.25)·검색(NFR1.26)은 200ms 이내라고만 적혀 있다. 이 응답들은 모두 계층(검색은 사람 연결까지, BR22.1)에 기대므로, 스냅샷을 바꿔 끼운 뒤 첫 요청(캐시 없음)은 구조적으로 200ms를 지킬 수 없다. 문서는 "첫 요청에서 한 번 계산한다"고 하면서 어느 요청이 목표 대상인지(캐시 있음/없음) 정하지 않았다. 또 설계 한계 규모(NFR1.30)에는 BR18.1이 훑는 감사 파일(AuditFileRecord) 수와 클론당 파일 수가 없어, 사람 연결 300ms가 재현 가능한 시험인지 알 수 없다 | 각 목표에 "캐시 있음(두 번째 요청)"과 "캐시 없음(스냅샷 교체 직후 첫 요청)" 두 값을 따로 적는다(예: 첫 요청은 계층 300ms + 사람 연결 300ms를 더한 값 이내). 설계 한계 규모에 감사 파일 수와 클론당 파일 수(합성 기록 크기)를 추가해 NFR1.27 시험이 같은 입력으로 돌게 한다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-requirements/security-requirements.md > NFR2.17 (그리고 observability-requirements.md > NFR6.29, NFR6.32) | NFR2.17은 "로그에는 이름·이메일·cloneId를 쓰지 않는다"고 단정하지만 확인 방법은 매핑표 저장과 사람 연결 뒤 로그 검색뿐이다. U1 NFR6.4에 따르면 요청 한 건마다의 기록이 debug에서 남는데, `GET /api/v1/search?q=kim@회사.com`의 q와 `/people`·`/intents`의 query(사람 이름·이메일을 입력한 검색어, personId 등)는 URL로 그대로 로그에 들어갈 수 있다. 400/409 debug 줄(NFR6.32)이 검증 실패한 값(`people[2].emails[0]`의 값 등)을 되풀이해 적는지도 정해져 있지 않다. 사람 정보(개인 정보)가 가장 민감한 U3의 핵심 위험인데 시험이 이 경로를 못 잡는다 | 요청 기록(debug 포함)에서 `/search`의 q와 모든 U3 query 값을 남기지 않고 경로·상태·걸린 시간만 남긴다고 요구에 명시한다. 오류 로그와 400 응답 메시지는 틀린 값을 되풀이하지 않고 `details.field` 경로만 쓴다. NFR2.17 시험을 "이메일을 q로 검색, 잘못된 매핑표 저장(400), 낡은 baseUpdatedAt(409)을 debug 수준으로 한 뒤 로그 전체에서 시험 이름·이메일 0건"으로 넓힌다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-requirements/security-requirements.md > NFR2.21, tech-stack-decisions.md > repos.json(JSONC) 해석 | repos.json과 하위 저장소 `.git/config`에 크기 상한과 저장소 항목 수 상한이 없다(U1·U2 NFR에도 파일 읽기 크기 상한 요구는 없다). 직접 만든 주석 제거 함수가 선형 시간인지, 닫히지 않은 `/*`·문자열을 어떻게 다루는지도 요구에 없어, 정규식으로 구현하면 NFR2.19가 막으려는 정규식 폭주가 여기서 생길 수 있다 | repos.json 1MB, `.git/config` 256KB, 항목 1,000개 같은 상한을 정하고 넘으면 `unreadable-file`로 센다. 주석 제거는 정규식 없이 한 번 훑는 선형 구현이며 닫히지 않은 주석·문자열은 깨진 파일로 본다는 요구와 시험(큰 파일, 닫히지 않은 `/*`)을 더한다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-requirements/reliability-requirements.md > NFR6.26 | NFR6.26은 "동시 저장은 409"라고 하지만 조직 지정(`PUT /org-assignments`)에는 baseUpdatedAt이 없고 BR16.3은 "마지막 저장이 이긴다"이다. 둘이 어긋나 보인다. 더 중요하게, 서로 다른 프로젝트에 대한 두 PUT이 동시에 오면 읽고-고쳐-쓰기에서 한쪽이 사라질 수 있는데(BR16.3은 "다른 프로젝트를 지우지 않음"을 전제) 이를 확인하는 시험이 없다 | 409 대상을 매핑표 저장과 모드 전환 중 저장으로 좁혀 적는다. 서로 다른 프로젝트에 대한 조직 지정 두 개를 동시에 보내면 둘 다 남는지 확인하는 시험을 NFR6.26에 더한다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-requirements/security-requirements.md > NFR2.16, NFR2.19 | 입력 검사가 요청 본문과 q에만 걸려 있다. 거르기 query(orgKey, projectKey, spaceKey, scope, harness, from, to, page)와 경로 변수의 길이 상한이 없다. projectKey가 실제 경로나 origin 주소에서 오므로(U1 BR2.3) 길이가 길 수 있는데, Fastify 경로 변수 기본 길이 상한(100자)을 넘으면 404가 되어 DELETE `/org-assignments/{projectKey}`나 상세 조회가 조용히 실패할 수 있다. 사람 응답에 `Cache-Control: no-store`를 두는 요구도 없다 | query 값과 경로 변수의 최대 길이를 정하고 긴 projectKey(예: 200자)로 조회·지정·되돌리기가 되는 시험을 더한다. `/people`·`/search`·`/people/mapping` 응답에 `Cache-Control: no-store`를 붙이는 요구를 추가한다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/nfr-requirements/scalability-requirements.md > NFR1.31 | 메모리 목표 50MB의 확인 방법이 `heapUsed` 전후 차이인데, 가비지 수집 시점에 따라 흔들려 통과/실패가 안정적이지 않다 | 시험을 `--expose-gc`로 강제 수집한 뒤 재거나, 여러 번 측정한 최소값으로 판정한다고 확인 방법에 적는다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| ID 충돌 검사(U1·U2 nfr-requirements의 표에서 NFR ID 추출 대조) | 충돌 0건 | U3의 NFR1.22~1.33, NFR2.16~2.21, NFR3.3~3.4, NFR4.3, NFR5.5, NFR6.23~6.32, NFR7.5~7.8, NFR8.3, NFR9.7~9.9, NFR10.5, NFR11.3~11.4는 U1·U2가 쓴 번호 다음부터 이어져 겹치지 않음 |
| traceability.json 대조 | NFR1~NFR11 전부 OK, 대상 ID가 본문과 일치 | 상위 NFR1~NFR11 모두 U3 요구에 추적됨. 단 NFR1(시연 규모) 쪽 NFR1.22·NFR1.28은 AC 번호로 근거가 있음 |
| 기능 설계 대조(BR16.3, BR16.8, BR18.6, BR18.8, BR21.1, BR22.1) | 위 지적 외 불일치 없음 | 2MB, 200자, 409, 데모 구역 규칙이 본문과 일치 |

### Summary

ID가 겹치지 않고 NFR1~NFR11 추적이 완결되며, XSS(NFR2.18), 정규식 폭주(NFR2.19), Origin(NFR2.20), 경로 안전(NFR2.21), 데이터 폴더 보관(NFR3.3~3.4)은 대부분 측정 가능하게 적혀 있다. 다만 캐시 유무를 가르지 않은 성능 목표의 모순과, 검색어·query를 통한 사람 정보의 로그 유출을 시험이 잡지 못하는 두 가지 큰 구멍이 있어 코드 생성 전에 보완해야 한다(차단 기준 이내라 READY).

READY
