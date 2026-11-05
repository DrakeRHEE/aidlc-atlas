# 요구사항 분석 질문 — 시각화 개선 인텐트

> 입력: 요청자의 처음 설명(우선순위 1~8과 제약), `aidlc/spaces/default/codekb/aidlc-atlas/`(역공학 결과), 이 인텐트의 `inception/practices-discovery/team-practices.md`, 지난 인텐트의 기록(단계별 `traceability.json`, Build and Test의 목표 판정 표).
>
> 이미 정해진 것(묻지 않음): 데이터 수집·보안 구조는 그대로(읽기 전용, `127.0.0.1`, 기록 해석은 record-reader만), 1~5 Must·6 Should·7~8 Could, 기존 API·화면 숫자의 뜻은 바꾸지 않음, axe는 모든 등급 0건, 새 실행 의존 최소화. 차트는 지금 쓰는 차트 부품이 없으므로 이미 설치된 Cloudscape 패키지 안의 차트 부품을 처음 들인다(새 의존 없음), 간트·히트맵·추적 트리는 직접 SVG.

## Question 1
히어로의 "경과 시간 중 사람이 붙잡힌 시간"은 무엇을 셀까요? (지금 기록에는 단계별 승인 대기 구간과, 질문을 받고 사람이 답할 때까지의 구간이 있습니다)

A. 사람을 기다린 시간 = 승인 대기 + 질문 답 대기 구간의 합. "전체 경과 중 N%가 사람 차례였다"로 보임 (추천)
B. 승인 대기 구간만
C. 사람이 무언가를 한 구간(질문~답, 승인 대기~결정)과 AI가 혼자 일한 구간을 나눠 둘 다 보임
X. Other (please specify)

[Answer]: A

## Question 2
"사람 의사결정 추적률"은 무엇의 비율일까요?

A. 사람이 내린 결정(승인·변경 요청·답) 중 기록에서 누가 했는지 실제 사람으로 연결된 비율 — "결정의 몇 %가 책임자가 확인되는가" (추천)
B. 승인 관문(단계 게이트) 중 사람 결정 기록이 남은 비율 — "관문의 몇 %가 사람 손을 거쳤는가"
C. A와 B를 둘 다 보임
X. Other (please specify)

[Answer]: A

## Question 3
"자동화율"은 무엇의 비율일까요?

A. 단계 승인 중 자동으로 넘어간 승인(autonomous)의 비율 — 나머지는 사람 승인 (추천)
B. 모든 결정(승인·답·변경 요청 포함) 중 자동 처리 비율
X. Other (please specify)

[Answer]: A

## Question 4
요구사항 추적 뷰는 어디에 둘까요?

A. 인텐트 상세의 탭 하나(그 인텐트의 요구사항 트리·게이지) + 메뉴 "추적" 화면에 인텐트별 검증 커버리지 목록(누르면 그 인텐트 탭으로) (추천)
B. 인텐트 상세의 탭으로만
C. 메뉴의 별도 화면으로만(인텐트를 골라서 봄)
X. Other (please specify)

[Answer]: A

## Question 5
히어로 숫자 옆 추이 스파크라인은 어떤 단위로 그릴까요?

A. 최근 8주, 주 단위 (추천)
B. 최근 30일, 일 단위
C. 최근 6개월, 달 단위
X. Other (please specify)

[Answer]: A

## Question 6
이 인텐트를 언제까지 끝내야 하나요? (Should·Could를 어디까지 넣을지 정하는 기준)

A. 정해진 날짜 없음 — Must부터 차례로, 끝날 때 남은 일정으로 Should·Could 범위를 정함 (추천)
B. 1주 안
C. 2주 안
X. Other (please specify)

[Answer]: A
