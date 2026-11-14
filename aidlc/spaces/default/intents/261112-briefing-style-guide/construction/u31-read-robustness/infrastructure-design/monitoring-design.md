# 모니터링 설계 — U31 u31-read-robustness

> 입력: `construction/u31-read-robustness/nfr-design/observability-design.md`(로그 줄 표, 화면 신호), `security-design.md`(SC-9·SC-10), `reliability-design.md`, 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀).

운영 환경이 없으므로 지표 수집·알림은 없다. 개발자와 사용자가 보는 신호는 다음과 같다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| 읽는 중 알림의 진행 막대 | 화면 위 | 큰 출처가 10초를 넘어 읽힐 때, 앱을 켜서 캐시 데이터를 보일 때 |
| 실패 알림 줄의 "마지막 정상 데이터 {시각} 기준" | 화면 위 | 출처가 실패했지만 이전 데이터가 있을 때 |
| 특이점 줄의 오래됨 배지 | 특이점 목록 | 오래된 출처에서 나온 특이점 |
| 설정의 "읽지 않은 큰 파일" | 설정 화면 | 64 MiB를 넘는 파일이 있을 때 |
| 서버 로그 줄(`reread-on-time`, `source-stalled`, `read-cache-*` 등, observability-design.md 1절) | 터미널(pino) | 읽기·캐시 문제를 좁힐 때 |
| check-bundle의 진입 줄·`read-settings path`·`anomalies path` | 로컬 verify, CI 로그 | 진입 몫이 +800B를 넘을 때, 청크가 한도에 가까울 때 |
| perf 시험의 캐시 parse+검증·stringify 중앙값 | 로컬 verify, CI 로그 | 1초(CI 2초)에 가까울 때 |

## 남기지 않는 것

- 기록 글자, 파일 경로, 오류 메시지·스택은 어떤 로그에도 없다. 오류는 이름·코드·종류만 남는다.
- 진행 값은 로그에 쓰지 않는다(`GET /status`로만 봄).
