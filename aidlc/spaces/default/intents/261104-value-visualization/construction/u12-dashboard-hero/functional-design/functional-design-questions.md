# 기능 설계 질문 — U12 대시보드 히어로

> 입력: `inception/units-generation/unit-of-work.md`(U12 책임), `unit-of-work-story-map.md`(US2.1~US2.3), `inception/user-stories/stories.md`(AC2.1.1~AC2.3.1), `inception/requirements-analysis/requirements.md`(FR2), `inception/domain-design/components.md`(ValueMetrics, DecisionIndex, CostLedger, DashboardScreens, ReportsScreens), `inception/contract-design/contract-summary.md`(C19, C20, C26, C28), `inception/refined-mockups/{mockups.md 1절, interaction-spec.md HeroMetricCard·OnboardingCard}`. 코드 확인: U4 사건의 사람 연결 근거 `personBasis`는 `mapping`(매핑표)·`git`(커밋 작성자로 자동 연결)·`unresolved`(미확인) 셋이다. 지금 대시보드는 인텐트·프로젝트가 0개면 카드 대신 "기록 없음" 안내(설정 열기, 실제 모드면 샘플 모드 켜기)만 보인다.
>
> 이미 정해진 것(묻지 않음): 지표 넷의 식(FR2.1, AC2.1.2·AC2.1.3), 8주·주 경계·이번 주 표시(C19, C24), 응답 모양(C19), 카드·표로 보기·안내 카드 모양(시안 1절, interaction-spec), 닫음은 이 브라우저의 localStorage(AC2.2.2), 기존 카드·표 그대로(FR2.4).

## Question 1
사람 결정 추적률에서 "실제 사람으로 연결됨"을 무엇으로 셀까요?

A. 미확인이 아닌 모든 사람 결정(매핑표로 이어진 것 + 커밋 작성자로 자동 이어진 것). 둘 다 사람 목록의 실제 사람에게 닿고, FR2.1의 "미확인 참여자 아님"과 같다 (추천)
B. 매핑표로 이어진 것만. 커밋 작성자로 자동 이어진 것은 사람이 확인하지 않았으므로 연결되지 않은 것으로 센다
X. Other (please specify)

[Answer]: A

> 추가 결정(같은 대화): 이 단위의 설계 문서는 "히어로" 대신 "핵심 지표 영역"이라 쓴다(화면 제목 "핵심 지표"와 같음). 코드·계약 이름(`dashboard.hero`, `/metrics/hero`, C19)은 바꾸지 않는다.

## Question 2
기록이 하나도 없을 때(인텐트·프로젝트 0개) 대시보드를 어떻게 보일까요?

A. 지금의 "기록 없음" 안내 자리에 히어로 없이 온보딩 안내 카드만 보인다. 숫자 넷이 모두 "—"인 히어로는 빈 화면처럼 보이므로 숨기고, 버튼은 안내 카드 하나로 합친다(실제 모드 출처 없음일 때 먼저 나오는 U2 첫 실행 안내는 그대로) (추천)
B. 히어로("—" 넷)를 보이고 그 아래 온보딩 안내 카드, 지금의 "기록 없음" 안내는 없앤다
C. 히어로, 온보딩 안내 카드, 지금의 "기록 없음" 안내를 모두 보인다(버튼이 겹침)
X. Other (please specify)

[Answer]: A
