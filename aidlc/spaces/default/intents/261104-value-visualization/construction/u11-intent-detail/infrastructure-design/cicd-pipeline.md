# CI/CD 파이프라인 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `construction/u11-intent-detail/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `construction/u10-visual-kit/infrastructure-design/cicd-pipeline.md`(파이프라인 그대로, `npm run verify` 안 단계), `.github/workflows/ci.yml`, `package.json` `verify`(lint → typecheck → demo:audit:check → test → test:e2e → check:bundle).

## 1. 파이프라인은 그대로

새 job·비밀 값·권한이 없다. 로컬 `npm run verify`가 병합 전 검사, 푸시 뒤 GitHub Actions가 Node 22·24에서 같은 `verify`를 다시 돈다(team.md). `ci.yml`을 고치지 않는다.

## 2. `npm run verify` 안에서 새로 도는 검사

| 검사 | `verify` 단계 | NFR |
|---|---|---|
| ESLint U4 화면 블록(U5·U6 본체·U9 화면 가져오기 금지, 기존 웹 제한 다시 담음) | lint | NFR11.11 |
| 경계 린트 시험 `tests/u11-intent-detail/server/lint-boundaries.test.ts` | test | NFR11.11 |
| 주소 해석·replaceLocation 시험(모르는 tab·focus, `//evil` 등) | test | NFR2.11 |
| 순수 함수 시험(cluster, viewport, gantt-rows — 경로 기준 95%) | test + 커버리지 | NFR9.11, NFR6.11 |
| 성능 시험(그래프 applyRange 중앙값 30/60ms, 간트 20/40ms) | test | NFR1.11, NFR1.14 |
| 화면 시험(탭, 요약 숫자, 피드 기본값·목표 행, 요청 수, 글자로만 그리기, ARIA) | test | NFR1.15, NFR2.12, NFR3.13, NFR3.14, NFR8.11 |
| 사람 결정 판정 서버·화면 같은 결과 시험 | test | NFR11.11 |
| 설정 시험(u11 include, 경로 기준 여덟) | test | NFR9.12 |
| 끝-끝: 탭별 1초, 키보드 시나리오, axe 상태 목록(탭 넷, 라이트·다크), CSP 위반 0건(기존 `watchCsp`), 시연 장면 1~8, 확대 다시 그리기 100/200ms(큰 인텐트를 실행 때 만들어 등록) | test:e2e | NFR1.12, NFR1.13, NFR3.11, NFR3.12, NFR2.13, NFR7.12 |
| 진입 묶음 한도 | check:bundle | NFR10.11 |

- 순서: 코드 생성 첫 단계에서 `vitest.config.ts`(u11 include, 경로 기준 셋, 소유자 u11) — 빠지면 새 시험이 조용히 안 돈다.
- 끝-끝 성능 시험은 앱 데이터 폴더의 출처를 시험 중에만 바꾸고 끝에 되돌린다(지난 `decisions.spec.ts`와 같은 방식이라 CI에서도 같게 돈다).
- CI 시간: 끝-끝에 큰 인텐트 등록·읽기가 더해져 수십 초가 늘 수 있다. `verify` job 30분 한도 안.

## 3. 실패 때

로컬 `verify`가 실패하면 커밋하지 않는다. CI만 실패하면(느린 기계의 성능 시험 등) 다음 Bolt 전에 고친다(fix-forward). 성능 시험의 한도는 `process.env.CI`가 있으면 CI 값(두 배)을 쓴다(GitHub Actions가 `CI=true`를 넣음). 커버리지 계측·병렬 실행 속에서도 견디게 워밍업 + 중앙값으로 판정하고, 그래도 로컬에서 흔들리면 성능 시험 파일을 `describe.sequential`로 묶는다.
