# 기능 설계 질문 — U14 화면 다듬기·동작 수정

> 입력: `inception/units-generation/unit-of-work.md`(U14), `inception/user-stories/stories.md`(US7.1~US7.4, US8.1~US8.4), `inception/requirements-analysis/requirements.md`(FR7, FR8), `inception/refined-mockups/{mockups.md 0절, design-system-mapping.md 1절}`, `inception/contract-design/contract-summary.md`(C25), 지금 코드 `src/web/app-shell/ShellLayout.tsx`(위 표시줄 칸·사이드바 머리), `src/web/u2-ingestion/TopBar.tsx`(모드 전환·언어·테마·다시 읽기·마지막 읽은 시각), `src/web/u3-hierarchy-people/IntentTable.tsx`(현재 단계 "—", 소속 경로 글자만), `src/shared/contracts/hierarchy.ts`(IntentSummary — 단계 수 없음), `src/web/index.html`(파비콘 없음), `src/web/app-shell/visual/`(Avatar·Skeleton 기본 구현, DecisionKindBadge — 아직 쓰는 화면 없음).

## Q1. 설정 메뉴 모양

위 표시줄의 언어·테마·다시 읽기를 설정 메뉴 하나로 모은다(AC7.3.1). 데이터 모드 표시·전환과 시연 시작은 그대로 보인다. 지금 이 컨트롤을 고르는 시험이 10개 파일 23곳에 있다(메뉴를 여는 한 단계가 더해짐 — 기대값만 바뀌고 확인 수는 그대로).

A. Cloudscape `ButtonDropdown` "⚙ 설정" 하나(시안대로): 항목은 언어(한국어·English), 테마(라이트·다크·시스템), [다시 읽기]. 마지막 읽은 시각과 읽기 문제 경고는 위 표시줄에 작은 글자로 그대로 둔다.
B. 톱니 버튼 + 작은 팝오버: 팝오버 안에 지금 컨트롤(언어 버튼 둘, 테마 선택, 다시 읽기, 마지막 읽은 시각)을 그대로 옮긴다.
C. 지금 배치 그대로 두기(AC7.3.1은 하지 않음).
X. Other (please specify)

[Answer]: A

## Q2. 완료 인텐트 진행률의 숫자

"현재 단계 —" 대신 "완료"와 "끝난 단계 n / 전체 m"(건너뛴 단계 제외, AC8.2.1). 지금 인텐트 목록 응답(IntentSummary)에는 단계 수가 없다.

A. 인텐트 목록·상세 응답에 더하는 필드 `stageProgress { done, total }`를 둔다: 상태 파일의 단계 체크리스트를 record-reader가 세고(건너뛴 단계는 total에서 뺌), 목록과 상세 머리가 같은 값을 쓴다. 지난 필드 값은 그대로.
B. 상세 머리에서만 이미 받는 단계 정보로 세고, 목록은 "완료"만 보인다.
C. 단계 대신 페이즈 진행(예: "페이즈 5 / 5")으로 보인다.
X. Other (please specify)

[Answer]: A

## Q3. 숫자 카드 통일 범위

KPI 카드를 라벨 / 큰 숫자(`tabular-nums`) / 보조 정보 세 줄로 맞춘다(AC7.1.1). 지금 큰 숫자를 따로 그리는 곳은 대시보드(U3), 인텐트 요약 숫자 칸(U4), 비용 화면·비용 칸(U5), 보고 요약(U8)이다.

A. 모든 숫자 카드를 U10 공용 카드 하나로 바꾼다(히어로 카드와 같은 모양, 스파크라인은 히어로만).
B. 대시보드와 인텐트 요약만 바꾸고, 비용·보고는 다음에.
X. Other (please specify)

[Answer]: A

## Q4. 상대 시간을 쓰는 곳

날짜·시간을 앱 언어 형식으로 통일하고, 목록은 상대 시간 + 마우스·포커스 때 절대 시각(AC8.2.2).

A. 목록 화면(인텐트 목록·팀 상세의 인텐트 표·추적 목록·의사결정 피드의 시각)은 상대 시간 + 절대 시각 툴팁, 상세 머리·보고·비용 기간은 앱 언어의 절대 형식.
B. 모든 시각을 상대 시간 + 절대 시각 툴팁.
X. Other (please specify)

[Answer]: A
