# CI·검사 흐름 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `nfr-design/logical-components.md`(시험 배치), `nfr-requirements/tech-stack-decisions.md`(NFR9.182·NFR9.183), `.github/workflows/ci.yml`, `package.json` `verify`, team.md(커밋 전 로컬 `npm run verify`, 푸시 뒤 GitHub Actions Node 22·24).

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 1 | 로컬(커밋 전) | `npm run verify` = lint → typecheck → `demo:audit:check` → `npm test`(커버리지) → `test:e2e` → `check:bundle` | lint: `no-restricted-syntax` 규칙 + visual 예외(NFR9.181). test: **`vitest.config.ts`의 `include` 목록에 새 폴더를 명시로 추가해야 돈다** — DOM 쓰는 시험은 web 프로젝트(`tests/u18-metric-cards-dashboard/web/**/*.test.tsx`), 정적 검사·린트 자체 시험은 server 프로젝트(`…/server/**/*.test.ts`)에 넣고, 본 집합 확인(새 시험 파일 수 > 0)을 코드 요약에 남긴다. `PATH_TARGETS` 24 → 25(MetricCard.tsx — U18 단독 실행에서 95%에 닿는지 실측하고, 모자라면 owners를 목록으로 확장할지 정한다). 기존 시험 이동은 기능 명세 4절 표. e2e: `tests/e2e/u18-metric-cards-dashboard/`(testDir 재귀라 설정 불필요 — 합격선·키보드·장면 1·AC3.1.3 측정·axe 4조합). bundle: 한도 검사는 `check:bundle`, 순증가는 전후 실측을 사람이 코드 요약에 기록 |
| 2 | `main` 커밋·푸시 | 직전 push의 Actions 결과 확인(`gh run list`, 빨간 상태면 fix-forward 먼저) → `git diff --name-only`에 `src/server/` 없음 확인(코드 요약 기록, NFR2.181) → `git commit` 한 번(`u18-metric-cards-dashboard: …`), `git push origin main` | — |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 `npm run verify`, `npm audit --audit-level=high`) | 바뀌지 않음(새 의존 없음 → audit 결과 불변) |

- 워크플로 파일은 고치지 않는다. `demo:audit` 재생성도 없다(샘플 데이터 불변 — NFR4.181).
- 푸시 뒤 실패하면 고치는 커밋을 따로 남긴다(team.md, 예: `tests: …`, `CI fixes: …`).
- AC3.1.3 측정 시험은 시간을 재지 않는다(글자 크기·폭·높이 단언뿐) — CI 흔들림 위험 없음(team.md 시간 제한 시험 규칙과 무관).

## Assumptions & Open Questions

- [assumption] 직전 푸시(c904f73·ad0d533)의 GitHub Actions가 빨간 상태면, U18 커밋 전에 fix-forward 커밋으로 먼저 푼다(team.md).
