## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U5 비용 단위의 NFR 요구 여섯 문서와 traceability.json은 전체적으로 구현 가능한 수준이다. 새 의존이 없고, 입력 검사·이름 주입·로그 개인정보·조회 전용·센트 정수·캐시 열쇠·시간대·접근성까지 기능 설계(BR36~BR43)와 크게 어긋나지 않는다. ID는 U1~U4가 쓴 마지막 번호(NFR1.44, NFR2.28, NFR5.6, NFR6.40, NFR7.11, NFR8.4, NFR9.11, NFR10.6, NFR11.6) 다음 번호를 정확히 이어 쓰며 중복은 없다. 질문 파일을 두지 않은 것도 U2~U4가 질문 파일 없이 진행한 선례와 같고, 막대 방식은 기능 설계 Q4 A에서 이미 정해졌으므로 정당하다. 다만 아래 두 가지는 구현 전에 고쳐야 한다. 하나는 신뢰성 요구의 속성 시험 문장이 BR40.1과 어긋나 그대로 시험을 쓰면 정상 출력에서 실패한다는 점이다. 다른 하나는 안전 정수 범위 안이라는 가정이 어디서도 강제되지 않아 깨진 기록 하나가 금액을 조용히 틀리게 만들 수 있다는 점이다. Critical은 없고 Major는 2건이라 READY 조건(Major 2건 이하)을 충족하지만, 두 건은 수정을 강하게 권한다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/reliability-requirements.md > NFR6.42 | 속성 시험 문장이 BR40.1과 맞지 않는다. (1) 'totalCents = null이 아닌 줄 금액의 합'과 '전체 제외 건수 = 줄 제외 건수의 합'은 `level=intent`이고 key가 없을 때 성립하지 않는다. 그 경우 rows는 비어 있고 순위만 있다. 또 `level=intent`에 key가 있으면 rows는 단계 줄이라 줄의 excludedIntentCount가 뜻이 없다. (2) '순위 금액 합 ≤ totalCents'는 약하고 모호하다. 순위가 쪽 나눔이라 쪽 하나의 합인지 전체 합인지 불분명하다. 실제로는 전체 순위의 합이 totalCents와 같다(no-cost-in-period는 0으로만 더해지므로). 이 문장 그대로 시험을 쓰면 정상 출력에서 실패하거나 아무것도 잡지 못한다 | 성질을 level별로 다시 쓴다. 조직·프로젝트·팀 수준(그리고 key가 있어 한 단계 아래 줄이 인텐트인 경우)에서만 '합계 = 줄 금액 합, 제외 건수 = 줄 제외 건수 합'을 요구한다. `level=intent`는 '전체 순위(모든 쪽)의 금액 합 = totalCents'와 '인텐트 상세는 단계 줄 합 = 인텐트 금액'으로 따로 쓴다. 모델·에이전트 몫 합 + 반올림 차이 = totalCents(BR39.2)도 속성에 넣는다 | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/tech-stack-decisions.md > 금액 행 및 reliability-requirements.md > NFR6.42 | 센트 정수의 안전 범위가 입력으로 강제되지 않는다. 기술 스택은 '합의 최대값도 안전 정수 범위 안'이라고 하지만 근거는 정상 크기 가정뿐이다. BR36.3의 정규식 `^d+(.d{1,2})?$`은 자릿수에 상한이 없어 `99999999999999999999.99` 같은 깨진 기록도 맞는 값으로 받는다. 그러면 센트가 `Number.MAX_SAFE_INTEGER`를 넘어 정밀도를 잃거나(수백 자리면 `Infinity`) 합이 조용히 틀린다. NFR6.42의 '센트 정수로만 더한다'가 이 입력에서 깨지고, NFR6.41의 '깨진 필드는 센다'로도 잡히지 않는다 | 신뢰성 요구에 추가한다. 글자에서 만든 센트가 안전 정수가 아니거나 한 단계 상한(예: 10^10 센트 = 1억 달러)을 넘으면 깨진 비용 필드로 센다. 합산 때 `Number.isSafeInteger` 검사를 하고 넘치면 해당 단계를 깨진 것으로 본다. 시험 입력에 30자리 금액, 지수 형식, 안전 정수 경계 값(9007199254740991 센트, 그 +1)을 넣는다. 기술 스택의 근거 문장도 '입력 상한으로 강제됨'으로 바꾼다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/security-requirements.md > NFR5.7 및 tech-stack-decisions.md > 경계 규칙 | 확인 방법이 그대로는 구현되지 않는다. `fetch`는 import가 아니라 전역이라 `no-restricted-imports`로 막을 수 없다. 네트워크 모듈 목록(`node:http`, `node:https`, `node:net`, `node:dns`, `undici` 등)도 적혀 있지 않다. eslint.config.js는 평면 설정이 같은 파일에 대한 앞 블록의 규칙을 덮어쓰므로(파일 머리 주석) U5 블록이 기존 제한 목록 전체를 반복해야 한다는 점도 빠졌다. 또 U5 경로가 GET만 둔다(쓰기 경로 없음)는 조회 전용 요구가 문장으로 없다 | NFR5.7에 `no-restricted-globals`(fetch, XMLHttpRequest 등)와 네트워크 모듈 import 목록을 명시하고, U5 블록이 U1~U4의 제한을 모두 반복한다고 적는다. '`/cost/*`는 GET만 등록, 다른 메서드는 404/405'를 요구와 통합 시험에 추가한다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/performance-requirements.md > NFR1.45, NFR1.46 | 목표 정합성이 부족하다. (1) NFR1.46은 캐시 있음(100ms)만 있고 캐시 없음 목표가 없다. U3 NFR1.23~NFR1.27은 두 경우를 모두 둔다. (2) NFR1.45의 캐시 없음 1초는 U3의 캐시 없음 기준선(대시보드·인텐트 500ms, 검색 800ms)보다 느슨한데 근거가 없다. 또 관측 요구(NFR6.45)는 비용 묶음 만들기가 500ms를 넘으면 경고하므로, 1초 목표와 500ms 경고 사이의 관계가 불분명하다. (3) 기간별 날짜 변환(BR38.1)은 요청마다 단계 비용 전체에 대해 하는데, 기술 스택에는 `Intl.DateTimeFormat`을 재사용하라는 말이 없다(변환 때마다 만들면 느리다) | NFR1.46에 캐시 없음 목표를 추가하고, NFR1.45 캐시 없음 1초의 근거(U3 계층 만들기 300ms + 비용 묶음 만들기 포함)를 한 줄 적거나 U3와 같은 수준으로 낮춘다. 날짜 변환기는 요청(또는 묶음)당 하나를 재사용한다고 기술 스택에 적는다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/scalability-requirements.md > NFR1.50 | 메모리 20MB는 캐시 한 벌만 가정한 값인데 보관 규칙이 없다. BR40.4는 (snapshotId, 계층 상태)별로 만든다고만 하고 이전 열쇠의 결과를 버리는지 말하지 않는다. U4는 NFR1.44에서 '바뀌면 이전 색인을 통째로 버림'을 요구한다. 스냅샷이 바뀔 때마다 쌓이면 20MB 근거가 무너진다 | 비용 묶음은 열쇠당 한 벌만 두고 열쇠가 바뀌면 이전 것을 버린다는 요구와 단위 시험(두 번째 스냅샷 뒤 이전 객체 참조 없음)을 추가한다. 최악 가정(감사 기록 20,000개가 모두 비용 있는 STAGE_COMPLETED)에서도 한도 안인지 한 줄로 확인한다 | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/security-requirements.md > NFR2.30 | 이름 주입 대응이 화면 글자 그리기에만 있다. 표 줄 누르기(BR41.4)와 범위 고르기는 키·이름을 주소(`/cost?orgKey=…`, `/intents/:intentKey`)에 싣는데, 이를 URL 인코딩하라는 요구가 없다. 또 404 화면('찾을 수 없습니다')과 400 화면이 주소에서 읽은 key를 되풀이하지 않는다는 요구가 서버 응답(NFR2.29)에만 있고 화면에는 없다 | NFR2.30에 '주소에 싣는 값은 `encodeURIComponent`를 거치고, 404·400 화면 문구에 key를 쓰지 않는다'를 추가하고 화면 시험에 `&`, `#`, `?`, 공백이 든 이름과 key를 포함한다 | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/reliability-requirements.md > NFR7.12 | 접근성 확인이 inception NFR7보다 좁다. NFR7은 그래프 안 글자 12px 이상을 요구하지만 여기에는 없다. axe는 CSS 막대와 배경의 비텍스트 명암비(3:1)를 검사하지 못하는데 수동 점검 요구가 없다. 표 줄 누르기(BR41.4)를 키보드 Enter로 할 수 있다는 확인도 빠졌다(Cloudscape 표 줄은 기본으로 누를 수 없다) | NFR7.12에 막대 옆 글자 12px 이상, 막대와 배경 3:1 이상(라이트·다크, 수동 점검), 표 줄 이동의 키보드 시험을 추가한다 | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/observability-requirements.md > NFR6.46 | `meta.brokenCostFields`와 `nonMonotonicCostStages`의 범위가 정해지지 않았다. 스냅샷 전체 수인지 요청한 범위·기간 안의 수인지 불분명하고, 묶음이 캐시되므로 요청마다 다시 세는지도 불분명하다. 화면 각주('읽지 못한 비용 기록 n건')가 팀 하나만 보고 있어도 전체 수를 보이면 혼란스럽다. `/cost/intents`에도 meta가 있는지 불명확하다. `cost-built` 로그에도 이 수가 없어 원인 추적이 어렵다 | 두 수를 '요청 범위 안 인텐트의 기간 무관 수'처럼 한 가지로 정의하고 시험에서 검증한다. `cost-built`·`cost-slow` 로그에 두 수(수만, 이름·금액 없이)를 더한다 | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/reliability-requirements.md > Assumptions & Open Questions | 기능 설계 명세에 남은 열린 질문(작업트리마다 기록 도구 원장이 따로이면 같은 클론의 같은 단계가 다른 누적값을 가질 수 있음)이 NFR 문서에 '없음'으로만 적혀 이어지지 않았다. 이 경우 BR36.2의 '마지막 값만'이 틀릴 수 있고 NFR6.44의 고정 입력도 이 경우를 다루지 않는다 | 열린 질문으로 옮기고 코드 생성에서 확인한다는 것과 NFR6.46의 줄어드는 누적값 수가 그 신호가 된다는 점을 적는다 | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u5-cost/nfr-requirements/reliability-requirements.md > NFR9.12 및 NFR6.42 | (1) `src/server/u5-cost/ledger/` 95% 목표를 지키려면 vitest.config.ts에 `thresholds`의 경로 항목(U4가 `src/shared/time-rules/**`에 한 것처럼)과 `tests/u5-cost/**` include를 더해야 하는데 적혀 있지 않다. (2) 속성 시험(시드 고정 500번)에 쓸 도구가 없다. package.json에 fast-check가 없고 기술 스택은 새 의존이 없다고 하므로 직접 만든 시드 생성기를 써야 하는데 이를 말하지 않는다 | NFR9.12에 'vitest.config.ts에 경로 임계값과 U5 시험 경로 추가'를, NFR6.42에 '직접 만든 시드 생성기(새 의존 없음)'를 적는다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| ID 중복 검사(U1~U4 nfr-requirements 대비 grep) | 중복 없음 | U5의 NFR1.45~50, NFR2.29~31, NFR5.7, NFR6.41~46, NFR7.12~13, NFR8.5, NFR9.12, NFR10.7, NFR11.7이 앞 단위 최대 번호 다음부터 이어지고 충돌하지 않는다 |
| 참조 확인(FR4.7, AC3.3.3, AC3.4.2, AC3.4.3, U2 NFR1.10·1.16, U3 NFR2.16·10.5, U4 NFR1.41~44) | 모두 존재, 숫자 일치 | 인용한 기준선(인텐트 2,000, 감사 기록 20,000, 키 4,096자)이 앞 단위와 같다 |
| traceability.json | NFR1~NFR11 모두 있음, N/A는 NFR3·NFR4 | NFR3·NFR4의 N/A 이유는 U4와 같은 방식이라 일관된다 |
| 기존 코드 대조(vitest.config.ts, eslint.config.js, src/server/u3 cache.ts) | 위 Minor 근거 | 경로 임계값 항목, 평면 설정 규칙 반복, 캐시 슬롯 처리가 U5 문서에 빠져 있다 |
| 코드·시험 실행 | 실행하지 않음 | NFR 요구 단계라 실행할 시험이 없다 |

### Summary

요구 문서 묶음은 U1~U4와 번호·형식·기준선이 일관되고 구현에 필요한 대부분을 갖췄다. 구현 전에 속성 시험 문장(NFR6.42)을 BR40.1에 맞게 고치고, 금액 자릿수 상한을 강제하는 요구를 더하면 된다. 나머지 Minor는 확인 방법을 구현 가능하게 다듬는 정도다.

### Assumptions & Open Questions

None.
