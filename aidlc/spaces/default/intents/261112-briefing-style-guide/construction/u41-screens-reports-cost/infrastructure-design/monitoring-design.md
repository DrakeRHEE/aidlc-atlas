# 모니터링 설계 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/nfr-design/{performance,security}-design.md`, 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀).

운영 환경이 없고 서버를 바꾸지 않으므로 새 로그·지표·알림은 없다. 개발자와 사용자가 보는 신호는 다음과 같다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| 비용 컨테이너의 "불러오지 못함 [다시 시도]"(`u5-chart-<보기>-chunk-failed`)와 콘솔 한 줄(자리 이름 + 오류 이름) | 비용 화면, 브라우저 콘솔 | `cost-charts` 청크를 받지 못할 때. 비중 표 보기는 그대로 쓸 수 있음 |
| 보고의 내보내기 성공 알림(`u8-export-live`)·실패 알림(`u8-export-error`) | 보고 화면 페이지 머리, 셸 알림 줄 | 내보내기 뒤(지금 그대로) |
| check-bundle의 진입 줄과 `report-charts`·`cost-charts`·`decision-graph` 경로 줄 | 로컬 verify, CI verify 작업 로그 | 진입 순변화가 +800B에 가깝거나 `report-charts`가 10,905B에 가까울 때 |
| 대비 시험 실패 메시지(단계·레인 이름, 모드, 잰 값) | 로컬·CI verify 작업 로그 | 토큰 값이 바뀌어 3:1·4.5:1 아래로 떨어질 때(Cloudscape 갱신 등) |
| e2e 실패 메시지(막대 열 비율, 가로 스크롤, 폭·언어·묶음 이름 포함) | CI e2e 작업 로그, 실패 보고서 | 글꼴 차이로 배치가 깨질 때 |

## 남기지 않는 것

- 콘솔에는 자리 이름과 오류 이름만 남는다(기록 글자 없음, U30 규칙).
- 서버 로그는 바뀌지 않는다.
