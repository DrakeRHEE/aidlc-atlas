# 화면 초안 — 질문

> 입력: `ideation/intent-capture/intent-statement.md`, `ideation/scope-definition/scope-document.md`, `ideation/scope-definition/intent-backlog.md`.

## Q1. [디자인] 첫 진입 화면

앱을 열었을 때 처음 보이는 화면이 시연의 첫인상을 정합니다. 시연은 추적 → 성과 → 거버넌스 순입니다.

A. 조직 전체 대시보드 — 요약 수치(조직·팀·인텐트 수, 진행 중, 총 소요 시간·비용) + 조직 목록
B. 조직/팀 탐색기 — 왼쪽에 조직 → 팀 → 인텐트 트리, 오른쪽에 선택한 항목의 상세
C. 시연 가이드 모드 — 세 이야기를 순서대로 안내하는 투어 화면
D. Not yet defined
X. Other (please specify)

[Answer]: A — 조직 대시보드를 첫 화면으로 하고 상단 "시연 시작" 버튼으로 가이드 투어(3막 × 2~3장면, 오른쪽 안내 패널, 발표 메모)를 켬. 사용자 답: "시연 버튼 포함해보자. 써봐야 할겠네." 탐색기(트리)는 "조직" 메뉴 안의 화면으로 둠.

## Q2. [디자인] 화면 이동 구조

메뉴 구조가 정해져야 화면 목록이 정해집니다.

A. 왼쪽 사이드 메뉴(대시보드, 조직, 인텐트, 의사결정, 비용, 플러그인, 사내 문서, 설정) + 상단 경로 표시(조직 > 팀 > 인텐트)
B. 상단 탭 메뉴 + 경로 표시
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [디자인] 인텐트 상세 화면 표현

인텐트 상세는 추적·성과 이야기의 중심 화면입니다.

A. 단계 타임라인(가로, 단계별 소요 시간·승인 대기 표시) + 아래 탭(의사결정 / 산출물 / 비용 / 참여자)
B. 세로 이벤트 피드(시간순으로 질문·답변·승인·리뷰가 흘러감)
C. 둘 다 — 위에 단계 타임라인, 아래에 이벤트 피드
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q4. [디자인] 디자인 시스템·브랜드

따라야 할 디자인 규칙이 있으면 초안부터 맞춥니다.

A. 없음 — 깔끔한 기본 스타일
B. 사내 디자인 시스템이 있음 (이름을 적어 주세요)
C. AWS 콘솔 계열 스타일(Cloudscape 등)
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q5. [디자인] 지원 기기

시연 환경에 따라 화면 크기 기준이 달라집니다.

A. 데스크톱 + 프로젝터·화면 공유(시연) 우선, 모바일 제외
B. 데스크톱 + 모바일 반응형
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [디자인] 접근성 수준

A. WCAG 2.1 AA (키보드 조작, 명암 대비, 화면 낭독기, 색만으로 상태 표시 금지)
B. 기본 수준 (키보드 조작과 명암 대비만)
C. Not yet defined
X. Other (please specify)

[Answer]: A — 추천안대로: AA를 목표로 하되 확인은 자동 점검 + 키보드 직접 점검까지, 화면 낭독기 정밀 테스트는 사내 AWS 웹앱 전환 때. 상태는 색만으로 구분하지 않고 글자·아이콘을 함께 씀.

## Q7. [제품] 데모 데이터 모드 전환 방식

외부 시연에서 실제 데이터가 실수로 보이지 않게 하는 것이 중요합니다 (실현 가능성 RAID R4).

A. 화면 상단 스위치로 전환 + 데모 모드일 때 "데모 데이터" 배지 항상 표시
B. 실행할 때 선택(설정) + 배지 표시, 실행 중에는 전환 불가
C. Not yet defined
X. Other (please specify)

[Answer]: X — 실제 데이터가 보여도 상관없어. (데모 모드는 자유롭게 전환, 실제 데이터 노출 방지 장치는 두지 않음)

## Q8. [디자인] 화면 언어

내부/외부 고객 교육에 쓰이므로 언어를 정합니다.

A. 한국어만
B. 한국어/영어 전환
C. 영어만
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- 첫 화면: 조직 대시보드 + 상단 "시연 시작" 버튼(3막 가이드 투어, 오른쪽 안내 패널) (Q1)
- 메뉴: 왼쪽 사이드 메뉴(대시보드·조직·인텐트·의사결정·비용·플러그인·사내 문서·설정) + 상단 경로 표시 (Q2)
- 인텐트 상세: 위 단계 타임라인 + 아래 이벤트 피드 (Q3)
- 스타일: AWS 콘솔 계열 (Q4) / 기기: 데스크톱 + 시연 우선, 모바일 제외 (Q5)
- 접근성: WCAG 2.1 AA 목표, 자동 + 키보드 점검, 색만으로 상태 표시 안 함 (Q6)
- 데모 모드: 자유 전환, 실제 데이터 노출 방지 장치 없음 (Q7)
- 언어: 한국어/영어 전환 (Q8)

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
