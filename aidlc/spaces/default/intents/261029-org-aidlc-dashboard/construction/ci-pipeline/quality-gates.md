# 품질 관문 — AIDLC Atlas

> 입력: `construction/build-and-test/{build-and-test-summary.md(Target Verification Matrix), test-results.md}`, U1~U8 `infrastructure-design/cicd-pipeline.md` 관문 표, team.md Testing Posture, `.github/workflows/ci.yml`.

## 관문 (로컬 병합 전 + GitHub Actions 병합 뒤, 같은 명령)

| 순서 | 명령 | 관문 | 근거 |
|---|---|---|---|
| 1 | `npm run lint` | ESLint 오류 0(단위 경계 규칙 포함), Prettier 통과 | NFR9.2, 각 단위 NFR11.x |
| 2 | `npm run typecheck` | `tsc --noEmit` 셋 오류 0 | NFR9.2 |
| 3 | `npm run demo:audit:check` | 샘플 기록이 생성기 결과와 같음 | NFR9.6, NFR6.59, NFR6.68 |
| 4 | `npm test` | Vitest 모두 통과 + 줄 커버리지 전체 80% + 경로 95% 다섯(time-rules, u5 ledger, u6 rules, u8 calc, u8 export) | NFR9.1, NFR9.10, NFR9.12, NFR9.13, NFR9.15, team.md |
| 5 | `npm run test:e2e` | Playwright(Chromium, 실제 빌드) 모두 통과, axe 심각·중대 0, CSP 위반 0, 시간 목표(CI 2배) | NFR9.3, NFR7.x, NFR2.5, NFR2.45 |
| 6 | `npm run check:bundle` | 마크다운 조각 150KB, 내보내기 조각·경로 150KB(gzip), 진입에서 정적으로 안 닿음 | NFR9.11, NFR1.67 |
| 7 | `npm run audit` | 높음 이상 취약점 0 | NFR2.6, NFR9.9, NFR9.11 |

1~6은 `npm run verify` 하나로 차례로 돌고, 하나라도 실패하면 거기서 멈춘다. 7은 네트워크가 필요해 따로 돈다(CI에서는 별도 작업).

## 관문을 어떻게 지키나

- **기준값은 낮추지 않는다**(team.md Testing Posture). 시험을 통과시키려고 기준·시험 확인 수를 줄이지 않는다.
- **병합 전**: 로컬 1~6(+7) 통과가 `main` 반영의 조건이다. 이것이 실제로 병합을 막는 관문이다.
- **병합 뒤**: GitHub Actions(Node 22·24)가 1~7을 다시 돈다. 실패하면 다음 작업 전에 고치고, 그 동안 시연 태그를 붙이지 않는다.
- **시연 태그**: Actions가 통과한 `main` 커밋에만.

## Build and Test 결과와의 대응

Build and Test의 Target Verification Matrix 274행 중 N/A였던 두 행(NFR9.4, T-CI: "`main` 푸시 때 GitHub Actions가 같은 검사")은 이 단계의 `.github/workflows/ci.yml`이 맡는다. 첫 실행 결과는 `ci-config.md`와 이 단계 승인 때 알린다.

## Assumptions & Open Questions

None.
