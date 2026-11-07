# 화면 시안 질문 — 화면 재구성·플러그인 인텐트

> 입력: `inception/user-stories/stories.md`(US1~US14, 27개), `inception/requirements-analysis/requirements.md`(FR1~FR14), `inception/practices-discovery/team-practices.md`(axe 모든 등급 0건), `aidlc/spaces/default/codekb/aidlc-atlas/`(Cloudscape AppLayout·SplitPanel 구조), 참고 자료 `aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-07-ui-review.md`, 지난 인텐트의 `inception/refined-mockups/`(mockups.md + mockups.html). 이 계획에는 거친 시안 단계가 없어 스토리와 요구사항에서 바로 그린다.
>
> 이미 정해진 것(묻지 않음):
> - Cloudscape 디자인 시스템과 이미 설치된 부품, Cloudscape 색 토큰(지난 인텐트 Q4 A).
> - 라이트·다크, WCAG 2.1 AA + axe 모든 등급 0건, 화면마다 로딩·빈·오류 상태, 키보드 조작, 색과 글자 함께 쓰기.
> - 형식은 Markdown 시안 + 브라우저로 여는 HTML 미리보기(요청자: "모든 목업은 html로도 결과물을 남겨줘").

## Question 1
탐색 상세 패널과 시연 가이드 패널이 같은 분할 패널을 쓸 때, 둘이 겹치면 어떻게 할까요?

A. 마지막에 연 쪽이 패널을 쓴다. 가려진 쪽은 패널 머리의 전환 버튼("시연 가이드로" / "선택한 대상 상세로")으로 바로 다시 연다. 시연 장면이 탐색 화면으로 이동하면 시연 가이드가 앞에 온다.
B. 시연 가이드가 늘 우선이다. 시연 중에는 탐색 상세를 패널 대신 트리 아래(본문 안)에 보인다.
C. 탐색 상세는 분할 패널을 쓰지 않고 본문을 두 칸(트리 | 상세)으로 나눈다. 분할 패널은 시연 가이드 전용으로 남는다.
X. Other (please specify)

[Answer]: A

## Question 2
대시보드를 어떻게 배치할까요?

A. 맨 위 핵심 지표 4장(한 줄, 좁으면 2×2) → 수 요약 한 줄 → 조직 표·최근 결정(지금 있는 내용) → 맨 아래 접힌 "자세한 숫자".
B. 핵심 지표 4장 → 수 요약 한 줄 → 접힌 "자세한 숫자" → 조직 표·최근 결정.
X. Other (please specify)

[Answer]: A

## Question 3
플러그인 화면(`/plugins`)을 어떻게 나눌까요?

A. 탭 셋: "AI-DLC 플러그인"(폴더에서 읽은 카탈로그) · "적용 현황"(프로젝트 × 플러그인) · "사내 도구"(손으로 등록한 지난 카탈로그). 지금 화면의 탭 구조를 이어 쓴다.
B. 한 화면에 위아래로: 카탈로그 카드 목록 → 적용 현황 표, 사내 도구는 별도 탭.
X. Other (please specify)

[Answer]: A

## Question 4
간트를 페이즈로 묶을 때 처음에는 어떻게 보일까요?

A. 모든 페이즈를 펼친 채로 연다(지금과 같은 정보량, 머리만 한 번).
B. 진행 중인 페이즈만 펼치고 나머지는 접는다(완료 인텐트는 모두 펼침).
X. Other (please specify)

[Answer]: A
