# CI·검사 흐름 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `nfr-design/logical-components.md`(시험 배치), `nfr-requirements/tech-stack-decisions.md`(NFR9.191·192), `.github/workflows/ci.yml`, `package.json` `verify`, team.md.

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 0 | 로컬(구현 중) | `node scripts/check-bundle.mjs` | 앱 틀 확장을 끝낸 시점의 중간 실측(여유 977B — 초과를 일찍 드러냄, NFR10.191) |
| 1 | 로컬(커밋 전) | `npm run verify` = lint → typecheck → `demo:audit:check` → `npm test`(커버리지) → `test:e2e` → `check:bundle` | test: `vitest.config.ts` include 두 곳(`tests/u19-explorer-master-detail/web/**/*.test.tsx`, `…/server/**/*.test.ts`) + `PATH_TARGETS` 25 → 26(27이면 코드 요약에 근거 — `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값 동기화). e2e: `tests/e2e/u19-explorer-master-detail/`(testDir 재귀 — 설정 불필요) + FD 7절 표의 기존 시험 이동. bundle: `vite.config.ts` `explorer-panel` 그룹 + `CHART_CHUNKS` 한도 등록, 최종 순증가 기록 |
| 2 | `main` 커밋·푸시 | 직전 push Actions 확인(`gh run list`, 빨간 상태면 fix-forward 먼저) → `git diff --name-only`에 `src/server/` 없음 확인(코드 요약 기록) → `git commit` 한 번(`u19-explorer-master-detail: …`), `git push origin main` | — |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 `npm run verify`, `npm audit --audit-level=high`) | 바뀌지 않음(새 의존 없음) |

- 워크플로 파일은 고치지 않는다. `demo:audit` 재생성 없음(샘플 불변).
- 1초 경과 단언(PANEL_MS)은 기존 SCREEN_MS 방식·CI ×2 배수 그대로 — CI에서 흔들리면 한도를 올리지 않고 측정을 안정시킨다(team.md).
- 푸시 뒤 실패는 별도 이름의 fix-forward 커밋(team.md).

## Assumptions & Open Questions

- [assumption] `scripts/check-bundle.mjs`의 `CHART_CHUNKS` 추가로 기존 check-bundle 관련 시험 기대값이 바뀌면 값만 고치고 이유를 코드 요약에 적는다(단언 수 유지).
