# 관측 설계 — U37 u37-style-foundation

> 입력: `construction/u37-style-foundation/nfr-design/performance-design.md`·`security-design.md`·`logical-components.md`, 확정 팀 관행(Deployment — 로컬 실행, 관측 단계 없음; Testing Posture — 검사는 로컬 verify와 GitHub Actions 두 겹).
>
> 운영 환경이 없어 실행 중 지표·알림은 없다. 이 단위가 지켜보는 것은 빌드·시험 때의 숫자와 브라우저 콘솔의 이름 로그다.

## 지표

| 지표 | 원천 | 기준 | 왜 중요한가 |
|---|---|---|---|
| 진입 묶음 gzip 바이트 | `check-bundle` "entry load index.html"(CI Node 22·24) | ≤ 709,610B, 이 단위 목표 ≤ 709,393B | 뒤 단위의 진입 몫 |
| `decision-graph` 경로 바이트 | `check-bundle` 청크 경로 줄 | 시작 한도 30,720B | 지연 청크가 커지는지 |
| 정적 스타일 위반 수 | 정적 시험 | 0 | 규격이 지켜지는지 |
| 훑은 파일 수 | 정적 시험 | ≥ 250 | 훑는 경로가 틀려 0개를 훑고 통과하는 일 방지 |
| 새 경로 커버리지 | vitest PATH_TARGETS(`tokens.ts`, `style-rules.ts`) | ≥ 95% | 판정 함수의 빈틈 |
| 대비·ΔE 최소값 | 색 시험 | 내림 고정값 이상 | 테마 갱신 감지 |

## 알림

| 알림 | 조건 | 심각도 | 받는 곳 |
|---|---|---|---|
| verify 실패 | 로컬 `npm run verify` 종료 코드 ≠ 0 | 높음(커밋 막음) | 작업 중인 사람 |
| CI 실패 | GitHub Actions `verify (Node 22/24)` 실패 | 높음(fix-forward) | 요청자 GitHub 알림 |
| 진입 여유 1,000B 미만 | 코드 요약 측정 | 보통 | 다음 단위 계획(Node 22 측정 필수) |

## SLI / SLO

운영 환경이 없으므로 둘 다 없다. 화면 시간 한도(대시보드 3초, 화면 이동 1초)는 perf 시험이 지킨다(NFR1).

## 로그와 추적

- 브라우저 콘솔에는 이름만 남는다. 그래프 청크 실패는 `u4-graph-failed`와 오류 이름만 찍는다(보안 설계 SC-6). 다른 로그는 바뀌지 않는다.
- 서버 로그는 바뀌지 않는다.
- 측정 숫자는 단위 코드 요약과 Build and Test 기록에 남긴다. 대시보드는 없다.
