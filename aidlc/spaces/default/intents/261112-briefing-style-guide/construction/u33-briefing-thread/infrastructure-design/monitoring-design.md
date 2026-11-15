# 모니터링 설계 — U33 u33-briefing-thread

> 입력: `construction/u33-briefing-thread/nfr-design/observability-design.md`(로그 줄 표, 조용한 경로, 화면 상태), `security-design.md`(SC-4), `reliability-design.md`, 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀).

운영 환경이 없으므로 지표 수집·알림은 없다. 개발자와 사용자가 보는 신호는 다음과 같다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| 카드의 진행 표시·실패 코드 줄·버린 수·"데이터가 바뀌었습니다"·생성 시각과 모델(가짜는 fake) | 팀 상세·인텐트 요약의 브리핑 자리 | 시험 전용 설정으로 띄운 화면(e2e) |
| 서버 로그 줄 `briefing-job-started`·`briefing-job-done`(같은 `key` 앞 8자로 짝지음)·`briefing-job-joined` | 터미널(pino) | 생성이 느리거나 실패할 때, 합류가 기대대로인지 볼 때 |
| `briefing-cache-discarded`(이유 이름)·`briefing-cache-write-failed`(오류 이름·코드) | 터미널 | 실제 모드의 디스크 캐시 문제(U35 뒤) |
| `briefing-fake-enabled` 경고 | 터미널, 시작 때 한 번 | 가짜 포트가 켜진 서버인지 확인할 때(e2e 두 번째 서버) |
| check-bundle의 진입 줄·`briefing path`·`anomalies path` | 로컬 verify, CI 로그 | 진입 몫이 +300B를 넘을 때, 청크가 한도에 가까울 때 |
| perf 시험의 GET cold·warm, 202, 순수 계산, 시작 색인 중앙값 | 로컬 verify, CI 로그 | 한도(CI 2배)에 가까울 때 |

## 남기지 않는 것

- 사실 묶음, 지시문, 모델 출력 글자, 범위 키·라벨은 어떤 로그에도 없다. 오류는 이름·코드·종류만 남는다(project.md Forbidden, NFR2.334).
- GET과 캐시 적중은 `briefing-*` 줄을 남기지 않는다. 화면이 1초마다 부르기 때문이다(NFR6.339).
