# 확장성 설계 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-requirements/scalability-requirements.md`(NFR1.28, NFR1.29), `performance-design.md`(1·3절), `inception/contract-design/contract-summary.md`(C19 8주 고정), team.md Deployment(로컬 Node 프로세스 하나).

| 항목 | 설계 |
|---|---|
| 규모 (NFR1.28) | 계산은 실행·사건·비용 단계를 각각 한 번 훑는 선형이다(performance-design 1절). 인텐트 2,000개가 목표이고 그 위는 막지 않는다. 메모리는 U4가 이미 든 timeline 위에 이어 붙인 배열 둘(참조만)과 주 8칸 수 배열뿐 |
| 기간 | 8주 고정(C19). 쿼리로 기간을 고르지 않으므로 캐시 항목이 늘 하나 |
| 동시 요청 (NFR1.29) | 같은 키의 요청이 겹치면 둘 다 계산할 수 있다(동기 계산이라 실제로는 차례로 돎). 결과는 같은 입력에서 같은 값이고, 캐시 바꾸기 규칙은 reliability-design 2절 |
| 프로세스 | 하나. 여러 프로세스·외부 캐시는 범위 밖(로컬 앱) |
