## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/tech-stack-decisions.md > 마크다운 꾸미기 행 (`skipHtml`) vs security-requirements.md > NFR2.23 | tech-stack은 `skipHtml`을 쓴다고 하는데, react-markdown의 `skipHtml`은 원문 HTML을 화면에서 완전히 지운다. 반면 NFR2.23 확인 방법과 BR31.2는 `<script>`, `<img onerror>`, 표 셀 안 `<b>`가 '글자로 보임'을 통과 조건으로 한다. 선택한 설정으로는 이 시험이 통과할 수 없다(글자가 사라진다). 어느 쪽이 의도인지도 정해지지 않았다. | `skipHtml`을 쓸지(지움) 아니면 기본값(HTML을 글자로 표시)으로 둘지 정하고, tech-stack과 NFR2.23의 통과 조건을 하나로 맞춘다. 정한 동작을 시험 문장으로 적는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/performance-requirements.md > NFR1.40 | 1MB 마크다운을 react-markdown + remark-gfm으로 500ms 안에 그린다는 목표는 근거가 없고 달성하기 어렵다. 1MB 문서의 파싱과 수만 개 React 요소 생성은 보통 이 값을 넘는다. 넘을 때의 대비(부분 그리기, 지연 그리기, 큰 문서는 원문 글자로 보기)도 없어, 시험을 통과시키려 목표를 낮추는 일이 생기기 쉽다. | 1MB 문서에서 실제로 잰 값(작은 시험 구현)으로 목표를 다시 정하거나, 일정 크기(예: 256KB) 초과 문서는 앞부분만 꾸미거나 원문 글자로 보이는 단계적 규칙과 각각의 측정 가능한 목표를 적는다. 시험 환경(jsdom인지 실제 브라우저인지)도 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/scalability-requirements.md > NFR1.41, NFR1.42, NFR1.44 | 세 가지가 맞지 않는다. (1) 설계 한계가 감사 기록 항목 합 50,000개인데, 상위 U2 NFR1.16(메모리 500MB)과 NFR1.10(처음 읽기 10초)은 20,000개 기준이다. '500MB 안'이라는 U4의 말은 U2 기준선이 50,000개에서도 유지된다는 근거 없이 쓰였다. (2) NFR1.42의 U4 색인 100MB가 NFR1.44의 인텐트별 이벤트 캐시(50개 × 5,000 이벤트)를 포함하는지 불분명하다. 이벤트 하나가 질문·답 원문을 담으면 최대 250,000개 이벤트를 따로 들고 있을 수 있어 100MB를 넘을 수 있다. (3) 전체 색인과 인텐트별 캐시가 같은 이벤트를 중복해 들고 있는지도 정해지지 않았다. | 50,000개 규모에서 U2 처음 읽기 시간과 총 메모리(rss) 목표를 U4 몫으로 새로 적거나 한계를 20,000개로 맞춘다. NFR1.42가 인텐트별 캐시를 포함하는지 밝히고, 캐시 개수·이벤트 개수 상한과 100MB 계산 근거를 적으며, 두 색인이 이벤트를 공유하는지 적는다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/security-requirements.md > NFR2.23 | 요구 문장에 바깥 http(s) 링크의 `rel="noopener noreferrer"`와 새 창 열기가 없다(BR31.2에만 있다). 또 `.json`·`.html` 등 .md가 아닌 파일을 원문 글자로만 보인다는 것, `&#106;avascript:` 같은 엔티티·탭이 들어간 스킴, `#` 각주 링크의 시험이 없다. 로컬 앱에 CSP 머리글을 둘지도 정해지지 않았다. | NFR2.23에 rel 속성과 비마크다운 파일의 원문 글자 처리를 넣고 시험 입력 목록을 보강한다. CSP(`img-src 'self'`, `connect-src 'self'` 등)를 둘지 결정하고 적는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/security-requirements.md > NFR2.26, NFR2.24 | U3 NFR2.17의 '400 응답이 틀린 값을 되풀이하지 않고 `details.field`만 쓴다'가 U4 찾기·산출물 열기에 명시되지 않았다(검색어·경로가 오류 응답에 되풀이될 수 있음). 1MB 자르기가 바이트 기준이면 UTF-8 글자 중간에서 잘릴 수 있다. | NFR2.26/NFR2.24에 오류 응답이 q·path를 되풀이하지 않는다는 문장을 더하고, 자를 때 글자 경계를 지킨다고 적는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/tech-stack-decisions.md > NFR9.11 | 새 의존 둘(react-markdown, remark-gfm)과 그 하위 unified 묶음이 화면 번들에 더하는 크기 한도와, 인텐트 상세 1초 목표(NFR1.34)를 위한 지연 불러오기 여부가 없다. 버전 고정도 'package-lock으로'뿐이고 허용 라이선스 확인 방법이 없다. | 번들 증가 한도를 정하거나 마크다운 구성 요소를 [열기] 때 동적으로 불러오게 하고, 라이선스 점검 방법(예: lock 파일 확인)을 적는다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-requirements/security-requirements.md > NFR2.23 | 행이 매우 길어 U1 CSP(`img-src 'self' data:`)와 "이미지는 불러오지 않는다"가 함께 적혀 있다. 모순은 아니지만(CSP는 이중 방어) 코드 생성 때 어느 쪽이 기준인지 헷갈릴 수 있다. 막는 문제는 아니다. | 코드 생성 단계에서 이미지는 대체 글자로만 그리고 CSP는 보조 방어라는 한 문장을 설계 쪽에 남긴다. | New |

> R-01 Reviewer note: tech-stack(마크다운 꾸미기 행)와 NFR2.23이 모두 `rehype-raw` 없음·`skipHtml` 쓰지 않음(기본 동작: 원문 HTML이 글자로 보임)으로 맞춰졌다. 통과 조건(`<script>`, `<img onerror>`, 표 셀 안 `<b>`가 글자로 보임)과 선택한 설정이 일치한다.

> R-02 Reviewer note: NFR1.40이 크기별 단계로 나뉘었다(256KB 이하 .md는 꾸미기 500ms, 초과는 원문 글자 300ms + 안내). 응답 300ms, 측정 환경(Playwright chromium)과 시험(256KB·1MB .md)이 적혀 있다.

> R-03 Reviewer note: 설계 한계가 감사 기록 항목 합 20,000으로 U2 NFR1.10·NFR1.16 기준선과 같아졌다. NFR1.42는 60MB가 전체 이벤트 색인·단계 실행·찾기 글자를 포함하고 NFR1.44를 포함한다고 밝혔다. NFR1.44는 이벤트 색인 하나를 인텐트 키로 나눠 보고 인텐트별 복사·별도 캐시를 두지 않는다고 정해 중복 문제도 없앴다.

> R-04 Reviewer note: NFR2.23에 `rel="noopener noreferrer"`와 새 창, 엔티티·탭 스킴 시험 입력, 각주 링크, 비마크다운 파일의 원문 글자 처리, U1 CSP 유지가 들어갔다.

> R-05 Reviewer note: NFR2.24·NFR2.26이 404·400 응답에서 path·q를 되풀이하지 않는다고 적고, 1MB 자르기를 UTF-8 글자 경계에서 한다고 적었으며 시험도 있다.

> R-06 Reviewer note: NFR9.11에 허용 라이선스 목록과 lock 파일 확인, 동적 import 묶음, gzip 150KB 한도, `vite build` 출력 확인이 들어갔다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine review-brief context --stage nfr-requirements --unit u4-decisions-time` | 이전 지적 6건(R-01~R-06) 확인 | grep으로 NFR1.40~1.44, NFR2.23~2.26, NFR9.11, tech-stack 행을 직접 대조해 모두 반영됨을 확인했다. 별도 검증 도구는 돌리지 않았다. |

### Summary

이전 지적 6건이 모두 산출물에서 해소되었고 개정이 새 Critical·Major 문제를 만들지 않았다. 남은 것은 Minor 하나뿐이라 다음 단계로 넘어가도 된다.

READY
