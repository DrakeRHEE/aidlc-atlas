# 기능 설계 질문 — U8 보고와 분석

> 입력: `inception/units-generation/unit-of-work.md`(U8), `unit-of-work-story-map.md`(US5.2, US5.3, US5.5~US5.9), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`(FR14, FR16), `inception/domain-design/components.md`(ReportExporter), `inception/contract-design/contract-summary.md`(C8 `/reports/summary`·`/analytics/{kind}`, C12 시간 계산, C14 읽기), `inception/delivery-planning/bolt-plan.md`(B8 11-27~11-28, 뺄 순서 U8 Could → U8 Should), `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md`.
>
> 일정: 오늘 2026-11-04이고, U1~U7이 끝났습니다. B8 계획일(11-27)보다 3주쯤 앞서 있습니다.
>
> 이미 정해진 것(묻지 않음): 경과 시간은 U4의 시간 계산 모듈(C12)로만 계산하고, 내보내기는 화면(브라우저)에서 만들며 서버에 내보내기 API는 없습니다(C8). CSV는 `=`, `+`, `-`, `@`로 시작하는 값 앞에 작은따옴표를 붙입니다(FR14.3). 비용은 U5 규칙(단계가 끝난 시각 기준, 아는 금액만)을 그대로 씁니다. 병목의 "변경 요청"은 감사 기록의 GATE_REJECTED, 품질 신호의 리뷰 지적은 REVIEW_COMPLETED(판정)와 GATE_APPROVED의 Review Finding Dispositions(심각도는 기록에 있을 때만)에서 셉니다. 학습 규칙은 스페이스 memory 파일의 `(learned YYYY-MM-DD)` 줄입니다.

## Question 1
U8의 분석(Could) 다섯 가지 중 이번에 무엇을 만들까요? (US5.9는 지라·컨플루언스 플러그인이 아직 없어 기록에 남는 링크 형식이 없습니다)

A. 요약·내보내기(Should) + 병목·품질·조직 비교·규칙 확산(US5.5~US5.8). 사내 도구 링크(US5.9)는 다음 인텐트로 (추천)
B. 다섯 모두. US5.9는 감사 기록 글 속의 지라·컨플루언스 주소를 찾아 링크로 보임(형식을 추측함)
C. 요약·내보내기 + 병목·품질·조직 비교(US5.5~US5.7). 규칙 확산·사내 도구 링크는 다음 인텐트로
D. 요약·내보내기(Should)만
X. Other (please specify)

[Answer]: A

## Question 2
PDF·PNG 파일은 어떻게 만들까요?

A. 브라우저 안에서 바로 파일로 만듦(화면을 그림으로 바꾸는 라이브러리 + PDF 라이브러리를 더함, 보고 화면을 열 때만 불러옴). [PDF]를 누르면 파일이 바로 내려받아짐 (추천)
B. 새 라이브러리 없이: PDF는 브라우저 인쇄 창의 "PDF로 저장"(인쇄용 모양), PNG는 차트 그림만. 한 번 더 누르는 단계가 생김
C. 서버가 브라우저 엔진을 띄워 만듦 (설치가 무거움)
X. Other (please specify)

[Answer]: A

## Question 3
기간 "지난주·지난달"은 어떻게 정할까요? (이 컴퓨터 시간대 기준)

A. 지난주 = 지난 월요일~일요일, 지난달 = 지난 달력 한 달. 이번 주·이번 달과 직접 기간 고르기도 둠 (추천)
B. 최근 7일·최근 30일(오늘 기준으로 밀려 감)
C. A와 같되 주의 시작을 일요일로
X. Other (please specify)

[Answer]: A

## Question 4
기간 요약의 경과 시간과 인텐트 수는 무엇을 셀까요?

A. 경과 시간은 기간 안에 걸친 작업·대기 구간만 잘라서 더함. 완료 인텐트 = 기간 안에 끝난 것, 진행 인텐트 = 기간 끝에 아직 진행 중인 것 (추천)
B. 기간 안에 끝난 인텐트의 전체 경과 시간을 더함(기간 밖 시간도 포함)
C. A와 같되 진행 인텐트 = 기간 안에 활동이 하나라도 있던 미완료 인텐트
X. Other (please specify)

[Answer]: A
