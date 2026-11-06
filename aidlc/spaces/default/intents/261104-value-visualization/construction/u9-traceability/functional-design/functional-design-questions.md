# 기능 설계 질문 — U9 요구사항 추적

> 입력: `inception/units-generation/unit-of-work.md`(U9), `unit-of-work-story-map.md`(US1.1~US1.5, US5.1의 추적 요약 줄), `inception/user-stories/stories.md`(AC1.1.1~AC1.5.3, AC5.1.2), `inception/requirements-analysis/requirements.md`(FR1.1~FR1.9), `inception/domain-design/{components.md RecordReader·TraceIndex·TraceScreens·DemoData, decisions.md ADR-001·004·005}`, `inception/contract-design/contract-summary.md`(C15~C18, C25, C26, C27), `inception/refined-mockups/`(mockups.md 2.5·3절, interaction-spec.md TraceGauge·TraceTree). 확인한 실제 기록: 지난 인텐트 `261029-org-aidlc-dashboard`의 단계별 `traceability.json` 39개와 `build-and-test-summary.md`의 판정 표(274줄). 샘플 데이터는 워크스페이스 5개, 인텐트 9개다.
>
> 이미 정해진 것(묻지 않음): 고리마다 읽는 파일·필드(FR1.2 표), 게이지 분모 규칙(FR1.3), 상태 표시(FR1.5), 응답 모양과 nodePath(C15·C16), 목록(C17), 읽기 함수(C18), 화면 모양(시안 2.5·3절).

## Question 1
샘플 모드에서 추적 기록을 몇 개 인텐트에 넣을까요? (AC1.5.1은 샘플 인텐트 하나에 이어진 사슬과 끊긴 사슬이 함께 있으면 충족됩니다.)

A. 인텐트 셋에 서로 다른 수준으로 넣는다: 대표 인텐트(checkout-redesign)는 이어진 사슬 + 끊긴 사슬 + 미룸·해당 없음, 하나는 거의 다 이어짐, 하나는 아직 Construction 중(진행 중 고리). 나머지 여섯은 "추적 정보 없음". 메뉴 "추적" 목록에서 팀끼리 비교하는 장면이 살아난다 (추천)
B. 대표 인텐트 하나에만 넣는다(이어진 사슬 + 끊긴 사슬). 목록에서는 한 줄만 숫자가 있다
X. Other (please specify)

[Answer]: A

> 답 뒤 확인(2026-11-06): checkout-redesign은 샘플에서 아직 Inception 중이라 파일까지 이어진 사슬을 만들 수 없어, "이어진 + 끊긴 + 미룸·해당 없음" 인텐트는 끝난 orders `260902-order-history-export`로 바꿨다(선택 A의 "수준이 다른 셋"은 그대로, 요청자에게 알림).

## Question 2
상세 NFR(NFRx.y) 아래에 무엇을 펼칠까요? (기록에는 NFR 설계·인프라 설계 단계의 "어떻게 지키나" 글과 코드 생성 단계의 파일도 있습니다.)

A. 코드 생성 단계의 파일과 판정 표의 판정 줄만 보인다. 계약(C15)의 줄 종류 그대로이고, 트리가 "요구 → 파일 → 판정"으로 짧게 읽힌다 (추천)
B. A에 더해 NFR 설계·인프라 설계의 설계 글도 한 줄씩 보인다(계약에 줄 종류 `design`을 더함). 근거가 더 자세하지만 트리가 길어진다
X. Other (please specify)

[Answer]: A
