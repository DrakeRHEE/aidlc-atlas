# 모니터링 설계 — U38 u38-shared-components

> 입력: `construction/u38-shared-components/nfr-design/{performance,security}-design.md`, `logical-components.md`, 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀 — `aidlc-state.md` Stages to Skip 4.x).

## 1. 무엇을 보나

이 단위는 화면 부품만 고친다. 새 서버 로그와 새 콘솔 이름이 없다. 운영 환경이 없으므로 지표 수집·알림·대시보드도 없다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| check-bundle의 진입·청크 줄 | 로컬 `npm run verify`, CI 로그 | 진입 몫이 목표(+2,500B)를 넘는지 |
| 대비 시험 실패 메시지(의미·모드·잰 값·최솟값) | `npm test` | 색 값이 바뀌어 판 위 글자 대비가 떨어졌을 때 |
| U37 정적 스타일 시험 실패(파일·줄·값) | `npm test` | 색·간격 값이 토큰 파일 밖에 생겼을 때 |
| axe 위반(화면·테마·규칙) | `npm run test:e2e` | 이름 없는 meter, h1 없음, 대비 위반 |

## 2. 남기지 않는 것

새 로그가 없으므로 남길 것도 없다. 기존 콘솔 규칙(실패 때 이름과 오류 이름만)은 그대로다.
