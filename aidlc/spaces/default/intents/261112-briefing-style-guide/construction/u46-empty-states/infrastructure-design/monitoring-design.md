# 모니터링 설계 — U46 u46-empty-states

> 입력: `construction/u46-empty-states/nfr-design/{performance,security}-design.md`(SC-8), `logical-components.md`, 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀).

## 1. 무엇을 보나

새 서버 로그와 새 콘솔 이름이 없다. 빈 상태 청크 실패는 U28이 이미 남기는 `u28-empty-state-failed`(자리 id + 오류 이름) 경고 한 줄로 보인다. 운영 환경이 없으므로 지표 수집·알림은 없다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| check-bundle의 `empty-states path` 줄 | 로컬 verify, CI 로그 | 청크가 한도 4,096B에 가까울 때 |
| check-bundle의 진입 줄 | 같음 | 진입 몫이 +900B를 넘을 때 |
| `u28-empty-state-failed` 콘솔 경고 | 브라우저 | 빈 상태 청크를 받지 못했을 때(그 자리는 오늘 문구로 남음) |
| axe 위반(화면·테마·규칙) | `npm run test:e2e` | 빈 상태의 대비·제목 순서 문제 |

## 2. 남기지 않는 것

기록 글자는 어떤 로그에도 없다. U28 콘솔 경고는 자리 id와 오류 이름뿐이다.
