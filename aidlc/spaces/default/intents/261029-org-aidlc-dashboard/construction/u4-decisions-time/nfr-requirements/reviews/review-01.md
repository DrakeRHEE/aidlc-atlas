## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/tech-stack-decisions.md > 마크다운 꾸미기 행 (`skipHtml`) vs security-requirements.md > NFR2.23 | tech-stack은 `skipHtml`을 쓴다고 하는데, react-markdown의 `skipHtml`은 원문 HTML을 화면에서 완전히 지운다. 반면 NFR2.23 확인 방법과 BR31.2는 `<script>`, `<img onerror>`, 표 셀 안 `<b>`가 '글자로 보임'을 통과 조건으로 한다. 선택한 설정으로는 이 시험이 통과할 수 없다(글자가 사라진다). 어느 쪽이 의도인지도 정해지지 않았다. | `skipHtml`을 쓸지(지움) 아니면 기본값(HTML을 글자로 표시)으로 둘지 정하고, tech-stack과 NFR2.23의 통과 조건을 하나로 맞춘다. 정한 동작을 시험 문장으로 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/performance-requirements.md > NFR1.40 | 1MB 마크다운을 react-markdown + remark-gfm으로 500ms 안에 그린다는 목표는 근거가 없고 달성하기 어렵다. 1MB 문서의 파싱과 수만 개 React 요소 생성은 보통 이 값을 넘는다. 넘을 때의 대비(부분 그리기, 지연 그리기, 큰 문서는 원문 글자로 보기)도 없어, 시험을 통과시키려 목표를 낮추는 일이 생기기 쉽다. | 1MB 문서에서 실제로 잰 값(작은 시험 구현)으로 목표를 다시 정하거나, 일정 크기(예: 256KB) 초과 문서는 앞부분만 꾸미거나 원문 글자로 보이는 단계적 규칙과 각각의 측정 가능한 목표를 적는다. 시험 환경(jsdom인지 실제 브라우저인지)도 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/scalability-requirements.md > NFR1.41, NFR1.42, NFR1.44 | 세 가지가 맞지 않는다. (1) 설계 한계가 감사 기록 항목 합 50,000개인데, 상위 U2 NFR1.16(메모리 500MB)과 NFR1.10(처음 읽기 10초)은 20,000개 기준이다. '500MB 안'이라는 U4의 말은 U2 기준선이 50,000개에서도 유지된다는 근거 없이 쓰였다. (2) NFR1.42의 U4 색인 100MB가 NFR1.44의 인텐트별 이벤트 캐시(50개 × 5,000 이벤트)를 포함하는지 불분명하다. 이벤트 하나가 질문·답 원문을 담으면 최대 250,000개 이벤트를 따로 들고 있을 수 있어 100MB를 넘을 수 있다. (3) 전체 색인과 인텐트별 캐시가 같은 이벤트를 중복해 들고 있는지도 정해지지 않았다. | 50,000개 규모에서 U2 처음 읽기 시간과 총 메모리(rss) 목표를 U4 몫으로 새로 적거나 한계를 20,000개로 맞춘다. NFR1.42가 인텐트별 캐시를 포함하는지 밝히고, 캐시 개수·이벤트 개수 상한과 100MB 계산 근거를 적으며, 두 색인이 이벤트를 공유하는지 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/security-requirements.md > NFR2.23 | 요구 문장에 바깥 http(s) 링크의 `rel="noopener noreferrer"`와 새 창 열기가 없다(BR31.2에만 있다). 또 `.json`·`.html` 등 .md가 아닌 파일을 원문 글자로만 보인다는 것, `&#106;avascript:` 같은 엔티티·탭이 들어간 스킴, `#` 각주 링크의 시험이 없다. 로컬 앱에 CSP 머리글을 둘지도 정해지지 않았다. | NFR2.23에 rel 속성과 비마크다운 파일의 원문 글자 처리를 넣고 시험 입력 목록을 보강한다. CSP(`img-src 'self'`, `connect-src 'self'` 등)를 둘지 결정하고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/security-requirements.md > NFR2.26, NFR2.24 | U3 NFR2.17의 '400 응답이 틀린 값을 되풀이하지 않고 `details.field`만 쓴다'가 U4 찾기·산출물 열기에 명시되지 않았다(검색어·경로가 오류 응답에 되풀이될 수 있음). 1MB 자르기가 바이트 기준이면 UTF-8 글자 중간에서 잘릴 수 있다. | NFR2.26/NFR2.24에 오류 응답이 q·path를 되풀이하지 않는다는 문장을 더하고, 자를 때 글자 경계를 지킨다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/tech-stack-decisions.md > NFR9.11 | 새 의존 둘(react-markdown, remark-gfm)과 그 하위 unified 묶음이 화면 번들에 더하는 크기 한도와, 인텐트 상세 1초 목표(NFR1.34)를 위한 지연 불러오기 여부가 없다. 버전 고정도 'package-lock으로'뿐이고 허용 라이선스 확인 방법이 없다. | 번들 증가 한도를 정하거나 마크다운 구성 요소를 [열기] 때 동적으로 불러오게 하고, 라이선스 점검 방법(예: lock 파일 확인)을 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| ID 충돌 검사 (U1~U3 nfr-requirements에서 U4 신규 ID 추출 비교) | 충돌 0 | NFR1.34~44, NFR2.23~28, NFR5.6, NFR6.33~40, NFR7.9~11, NFR8.4, NFR9.10~11, NFR10.6, NFR11.5~6은 U1~U3의 마지막 번호(NFR1.33, NFR2.22, NFR5.5, NFR6.32, NFR7.8, NFR8.3, NFR9.9, NFR10.5, NFR11.4) 다음부터 이어진다. |
| traceability.json 대조 | NFR1~NFR11 모두 OK 또는 N/A(사유 있음) | 요구 문서의 ID와 일치한다. 단 NFR1.40의 목표는 위 Major 2번 때문에 달성 근거가 필요하다. |
| package.json 확인 | react-markdown, remark-gfm 아직 없음 | NFR9.11 '둘뿐'은 구현 때 확인할 수 있다. 앱은 ESM(`type: module`)이고 Node 22 이상이라 호환 문제는 없어 보인다. |

### Summary

ID 충돌은 없고 대부분의 요구가 측정 가능하지만, 선택한 `skipHtml` 설정이 '원문 HTML을 글자로 보임'이라는 통과 조건과 모순되고, 1MB 마크다운 500ms 목표와 50,000개 규모의 메모리·U2 기준선 주장은 근거 없이 쓰여 Major가 세 건이다. 이를 바로잡아야 구현자가 추측 없이 만들 수 있다.

NOT-READY
