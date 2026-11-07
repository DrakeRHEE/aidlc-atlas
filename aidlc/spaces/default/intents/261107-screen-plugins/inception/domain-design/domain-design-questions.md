# 구성 요소 설계 질문 — 화면 재구성·플러그인 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR14, NFR2·NFR5·NFR7·NFR10·NFR11), `inception/user-stories/stories.md`(US1.1~US14.1), `inception/refined-mockups/`(승인), `aidlc/spaces/default/codekb/aidlc-atlas/{architecture,component-inventory}.md`, `inception/practices-discovery/team-practices.md`.
>
> 지금 구조(codekb architecture)에서 묻지 않고 따르는 것:
> - 모듈형 모놀리스이고, 기록 해석은 record-reader 한 곳에서만 한다(NFR11).
> - 서버 단위는 앞 번호 단위의 문만 가져온다. 뒤 단위가 앞 단위 화면의 숫자 자리(C13)를 채운다.
> - 숫자 카드 한 규격은 앱 틀 시각 부품의 `MetricCard`를 넓힌다(FR3.3).
> - 대시보드는 web-u3가 배치하고, 핵심 지표 자리는 지금처럼 U8이 채운다.
> - "아직 추적 전"은 U9 추적 색인의 상태 값 추가다(FR7.3).
> - 역할 상자 제거는 web-u7(`role.ts`)에서 한다(FR14).

## Question 1
플러그인 폴더 카탈로그(FR4)와 커밋된 기록으로 하는 적용 판정(FR5)을 어느 구성 요소가 맡을까요?

A. 지금 U6(거버넌스)를 넓힌다. U6에는 이미 카탈로그·적용 판정과 `/plugin-status`가 있다. FR5.2는 같은 경로와 응답 모양을 요구하므로, U6 판정 규칙(`rules/`)의 근거를 바꾸고 "AI-DLC 플러그인 카탈로그"를 U6 안의 새 묶음으로 더한다. 파일 해석은 record-reader가 맡는다 (추천)
B. 새 서버 구성 요소 "플러그인 색인"을 U9 뒤에 만든다. U6에는 사내 도구 카탈로그만 남기고, `/plugin-status`도 새 구성 요소로 옮긴다
X. Other (please specify)

[Answer]: A

## Question 2
플러그인 폴더(출처 종류 "플러그인 폴더")는 언제 읽을까요?

A. 다시 읽기 때 다른 출처와 함께 읽어 스냅샷에 넣는다. 플러그인 50개 규모라 작고, 읽기 문제·`[다시 읽기]`·자동 주기·데이터 모드를 지금과 같은 흐름으로 쓴다. 출처 종류 추가와 등록 검사는 source-registry가 맡는다 (추천)
B. 플러그인 화면을 처음 열 때 U6가 record-reader를 불러 읽고, 스냅샷마다 캐시한다(U9 추적 읽기와 같은 방식)
X. Other (please specify)

[Answer]: A

## Question 3
간트의 플러그인 단계 표시(FR6, 슬러그 잇기)는 어디서 판정할까요?

A. record-reader가 하니스의 `stage-graph.json` 플러그인 노드를 스냅샷의 하니스 기록에 넣는다. U4가 단계 실행(StageRun)과 간트 응답에 플러그인 귀속 필드를 붙인다. 화면(web-u4)은 그 필드로 배지만 그린다. U4는 U6를 가져오지 않는다 (추천)
B. U6가 슬러그 → 플러그인 대응을 계산하고, 간트 행 배지를 web-u4의 새 숫자 자리로 채운다
X. Other (please specify)

[Answer]: A

## Question 4
탐색 상세와 시연 가이드가 분할 패널 하나를 함께 쓰는 규칙(FR1.4, 시안 Q1 A "마지막에 연 쪽")은 어디에 둘까요?

A. 앱 틀이 맡는다. 분할 패널 등록을 여러 개 받을 수 있게 넓히고(web-u1 탐색 상세, web-u7 시연 가이드), 앱 틀이 "누가 패널을 쓰는지"와 전환 버튼을 관리한다. 단위들은 서로를 모른다 (추천)
B. web-u7이 패널 하나를 계속 등록하고, 그 안에서 탐색 상세를 함께 그린다(web-u7이 web-u1 상세 부품을 가져옴)
X. Other (please specify)

[Answer]: A

## Question 5
보고 화면의 플러그인 확산(FR10)과 프로젝트 상세의 플러그인 칸(FR9)은 어떻게 채울까요?

A. U6가 프로젝트별 적용 요약을 문(index)으로 내놓는다. 보고의 확산은 U8이 그 문으로 조직별 채택률을 계산한다(U8은 이미 U6를 가져옴). 프로젝트 칸은 web-u6가 지금 숫자 자리를 그대로 채운다 (추천)
B. 둘 다 U6가 자기 경로로 계산해 내놓는다. 보고 화면에는 web-u6가 숫자 자리로 표를 끼운다
X. Other (please specify)

[Answer]: A
