# CI/CD 파이프라인 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-design/{performance-design.md, security-design.md, reliability-design.md, observability-design.md, scalability-design.md, logical-components.md}`, `construction/u12-dashboard-hero/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, `construction/u11-intent-detail/infrastructure-design/cicd-pipeline.md`(파이프라인 그대로), `.github/workflows/ci.yml`, `package.json` `verify`(lint → typecheck → demo:audit:check → test → test:e2e → check:bundle).

## 1. 파이프라인은 그대로

새 job·비밀 값·권한이 없다. 로컬 `npm run verify`가 병합 전 검사, 푸시 뒤 GitHub Actions가 Node 22·24에서 같은 `verify`를 다시 돈다(team.md). `ci.yml`을 고치지 않는다.

## 2. `npm run verify` 안에서 새로 도는 검사

| 검사 | `verify` 단계 | NFR |
|---|---|---|
| ESLint: value-metrics 순수 파일 시계 금지(새 블록), 지난 U8 서버 블록·웹 단위 경계 | lint | NFR11.21, NFR5.21 |
| 경계 린트 시험 `tests/u12-dashboard-hero/server/lint-boundaries.test.ts`(가~라) | test | NFR11.21 |
| ValueMetrics 순수 계산(AC2.1.2·2.1.3·2.1.7, 계획 승인, git 연결, 서머타임, 월요일 0시, 음수·NaN) | test + 커버리지 95% | NFR6.21, NFR8.22, NFR9.22 |
| U5 `weekly`(주 합 = 같은 기간 summary 합계, lastDay 뒤 제외) | test + `ledger/**` 95% | NFR7.21 |
| 경로 시험(400·409·no-store·이름 없음·로그·캐시 바꾸기) | test | NFR2.21~NFR2.23, NFR6.22, NFR6.25, NFR6.26 |
| 성능 시험 hero-scale(계산 몫 500ms, 경로 1초, 캐시 있음 200ms, 크기 비교) | test | NFR1.21, NFR1.22, NFR1.27 |
| 화면 시험(HeroSlot, hero-format ko·en, OnboardingCard·onboarding, 대시보드 배치, 시연 버튼) | test | NFR1.25, NFR2.24, NFR2.25, NFR6.23, NFR6.24, NFR3.22 |
| 설정 시험(u12 include 세 글롭, 경로 기준 11) | test | NFR9.21 |
| 끝-끝 `dashboard-hero.spec.ts`(핵심 지표, 표로 보기, 안내 카드, axe 상태 목록 라이트·다크, CSP 0건) + 지난 대시보드·시연 spec | test:e2e | NFR3.21, NFR7.22 |
| 진입 묶음 한도(709,610B, U11 뒤 여유 17,294B를 U12·U9가 나눔). 코드 생성 첫 단계에서 진입 묶음 구성을 한 번 재서 코드 요약에 적고, U12 몫 6KB를 크게 넘으면 표로 보기 표를 지연 불러오기로 나눔 | check:bundle | NFR10.21, NFR10.3 |

- 순서: 코드 생성 첫 단계에서 `vitest.config.ts`(u12 include, 경로 기준 셋) — 빠지면 새 시험이 조용히 안 돈다.
- 끝-끝 안내 카드 시험은 앱 데이터 폴더의 출처를 시험 중에만 바꾸고 `afterAll`에서 되돌린다(CI에서도 같게 돈다).

## 3. 실패 때

로컬 `verify`가 실패하면 커밋하지 않는다. CI만 실패하면(느린 기계의 성능 시험 등) 다음 Bolt 전에 고친다(fix-forward). 성능 시험 한도는 GitHub Actions가 넣는 `CI=true`일 때 두 배다. 코드는 U8 `scale.test.ts`와 같은 `process.env.CI === 'true'`로 쓴다(값이 있으면 참인 다른 단위 방식과 GitHub Actions에서는 같게 동작).
