# 확장성 설계 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-requirements/scalability-requirements.md`(NFR1.46, NFR1.47), `performance-design.md`(1~3절), team.md Deployment(로컬 Node 프로세스 하나).

| 항목 | 설계 |
|---|---|
| 규모 (NFR1.46) | daily는 단계 비용 수, trend는 열 기간 × 실행 수, activity는 기간 안 감사 항목 수에 비례. 응답 크기는 고정(점 366 이하, 칸 168, 주 8). 인텐트 2,000개가 목표이고 그 위는 막지 않는다 |
| 캐시 (NFR1.47) | trend·activity 각자 최근 8개(지난 analytics와 같은 크기·같은 스냅샷 비움 규칙), daily 캐시 없음. 감사 시각 slot은 스냅샷당 하나(ReportsAnalytics와 공유) |
| 프로세스 | 하나. 여러 프로세스·외부 캐시는 범위 밖 |
