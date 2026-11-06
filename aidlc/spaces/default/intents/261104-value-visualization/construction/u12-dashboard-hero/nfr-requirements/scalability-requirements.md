# 확장성 요구사항 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/functional-design/{rules.md BR88.1·BR88.6, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1: 인텐트 2,000개 시연 규모), `inception/contract-design/contract-summary.md`(C19 캐시 키, 8주 고정), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(Node 프로세스 하나, 로컬 실행만).
>
> 로컬 한 사용자 앱이다. 수평 확장·여러 프로세스는 범위 밖이다(team.md Deployment).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.28 | 규모 상한: 인텐트 2,000개(`syntheticWorld` 규모)까지 NFR1.21~NFR1.23을 지킨다. 그 위는 목표가 없고 막지도 않는다(느려질 뿐 오류가 나지 않음). 기간은 8주로 고정이라(C19, 기간 고르기 없음) 캐시가 기간 수에 따라 늘지 않는다 | node 성능 시험(2,000개), 기능 시험(빈 범위·인텐트 1개), 계약 시험(모르는 쿼리 400) |
| NFR1.29 | 동시 요청: 같은 키의 요청 둘이 동시에 와도 값이 같다(둘 다 계산해도 됨). 캐시 항목은 늘 하나이고 바꾸는 규칙은 NFR6.26 | 경로 시험(동시 두 요청 값 같음, 캐시 항목 1) |
