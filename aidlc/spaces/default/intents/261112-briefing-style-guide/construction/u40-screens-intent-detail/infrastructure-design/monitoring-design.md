# 모니터링 설계 — U40 u40-screens-intent-detail

> 입력: `construction/u40-screens-intent-detail/nfr-design/{performance,security}-design.md`, 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀).

운영 환경이 없고 서버를 바꾸지 않으므로 새 로그·지표·알림은 없다. 개발자와 사용자가 보는 신호는 다음과 같다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| 간트 자리의 "불러오지 못함 [다시 시도]"(`u4-gantt-failed`)와 콘솔 한 줄(`u4-gantt-failed` + 오류 이름) | 인텐트 상세 타임라인 탭, 브라우저 콘솔 | `gantt` 청크를 받지 못할 때 |
| KPI 칸의 "—"와 보조 줄 이유(정보 없음, 불러오지 못함 + [다시 시도]) | 인텐트 상세 요약 탭 | 지렛대(C40)·추적(C15) 응답이 없거나 실패할 때 |
| check-bundle의 진입 줄과 `gantt`·`decision-graph`·`value-insights` 경로 줄 | 로컬 verify, CI verify 작업 로그 | 진입 순변화가 +500B에 가깝거나 청크가 한도에 가까울 때 |
| e2e 실패 메시지(머리 카드 높이, KPI 줄 높이 차이, 보조 줄 자르기, 묶음·화면 이름 포함) | CI e2e 작업 로그, 실패 보고서 | 배치가 깨질 때 |

## 남기지 않는 것

- 콘솔에는 자리 이름과 오류 이름만 남는다(기록 글자 없음, U30 규칙).
- 서버 로그는 바뀌지 않는다.
