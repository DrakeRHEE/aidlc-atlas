# 기능 설계 질문 — U7 시연

> 입력: `inception/units-generation/unit-of-work.md`(U7), `unit-of-work-story-map.md`(US1.4의 U7 몫, US5.1, US5.4), `inception/user-stories/stories.md`(AC1.4.1~AC1.4.3, AC5.1.1~AC5.1.3, AC5.4.1~AC5.4.2), `inception/requirements-analysis/requirements.md`(FR11, FR12, FR15), `inception/domain-design/components.md`(DemoGuide, DemoDataset), `inception/refined-mockups/mockups.md`(시연 가이드 패널 장면 표, 상단 막대, 역할 선택), `inception/contract-design/contract-summary.md`(C8 `/demo/featured`, C13).
>
> 지금 데모 데이터에서 확인한 사실(질문 아님):
> - 워크스페이스 3개(insights, orders, sandbox) = 프로젝트 3개. 조직은 demo-data, demo-platform 2개 + 미분류(sandbox, 원격 없음). 하니스는 Claude Code(orders) 하나뿐이고 insights·sandbox는 하니스 폴더가 없다.
> - 그래서 AC1.4.1(조직 3개 이상, 프로젝트 5개 이상, 하니스 2종 이상)을 채우려면 데모를 늘려야 한다. 감사 기록은 `scripts/make-demo-audit.mjs`(시드 고정 생성기)가 만든다.
> - 장면 8개(번호·막·이동 화면·강조 영역)는 화면 상세 설계에서 이미 정해졌다.

## Question 1
데모 데이터를 어떻게 늘릴까요?

A) 워크스페이스 2개를 더한다 — "billing"(Kiro 하니스, 조직 demo-platform, 버전 2.10.4 → '최신보다 낮음', 비용 정보 없음)과 "mobile-app"(Claude Code, 새 조직 demo-mobile, 봇 커밋·미확인 참여자·변경 요청·리뷰 지적 처리 포함). 그러면 조직 3개(demo-data, demo-platform, demo-mobile) + 미분류 1, 프로젝트 5개, 하니스 2종이 된다. 기존 3개 워크스페이스와 그 기대값은 그대로 둔다 (추천)

B) 워크스페이스 1개만 더하고(Kiro), 이 저장소 자신의 기록(데모에 포함 켜짐일 때)을 다섯 번째 프로젝트로 센다

X) Other (please specify)

[Answer]: B

## Question 2
시연 장면이 가리킬 "데모 첫 프로젝트"와 "대표 인텐트"는 어떻게 정할까요?

A) 데모 모드에서는 저장소의 시연 설정 파일(`demo/demo-guide.json`)에 적힌 프로젝트·인텐트를 쓰고, 실제 모드에서는 자동으로 고른다(의사결정과 비용이 가장 많은 최근 인텐트와 그 프로젝트). 고를 것이 없으면 "이 모드에는 보여줄 데이터가 없습니다" (추천)

B) 두 모드 모두 자동으로 고른다

X) Other (please specify)

[Answer]: A

## Question 3
역할별 첫 화면(US5.4)은 어떻게 할까요?

A) 상단 막대 [역할 ▾]에서 고르고 이 브라우저에 기억한다. 경영진 → 대시보드(경과·비용 카드 먼저), 팀 리더 → 진행 중 인텐트 목록, 확산 담당 → 플러그인 적용 현황, 감사 → 의사결정 찾기, 개발자 → 인텐트 목록. 고른 뒤 첫 화면으로 이동하고, 메뉴·데이터 접근은 그대로 (추천)

B) A와 같되 역할을 앱 데이터 폴더의 설정에 저장한다(다른 브라우저에서도 같음)

X) Other (please specify)

[Answer]: A — 그리고 "실제 데이터가 아닌 건 '샘플'이라고 표현해줘"(요청자 원문: "A할께 그리고 실제 데이터가 아닌건 실제가 샘플이라고 표현해줘.")
