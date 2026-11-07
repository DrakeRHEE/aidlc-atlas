# CI·검사 흐름 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `nfr-design/logical-components.md`(시험 배치), `nfr-requirements/tech-stack-decisions.md`(NFR9.191·192), `.github/workflows/ci.yml`, `package.json` `verify`, team.md.

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 0 | 로컬(구현 중) | `npm run build && node scripts/check-bundle.mjs` | 앱 틀 확장을 끝낸 시점의 중간 실측(여유 977B — 초과를 일찍 드러냄, NFR10.191). 빌드를 먼저 돌려야 이전 산출물을 재지 않는다(검토 m1) |
| 1 | 로컬(커밋 전) | `npm run verify` = lint → typecheck → `demo:audit:check` → `npm test`(커버리지) → `test:e2e` → `check:bundle` | test: `vitest.config.ts` include 두 곳(`tests/u19-explorer-master-detail/web/**/*.test.tsx`, `…/server/**/*.test.ts`) + `PATH_TARGETS` 25 → 26(27이면 코드 요약에 근거 — `tests/u10-visual-kit/server/vitest-config.test.ts` 기대값 동기화). e2e: `tests/e2e/u19-explorer-master-detail/`(testDir 재귀 — 설정 불필요) + FD 7절 표의 기존 시험 이동. bundle: `vite.config.ts` `explorer-panel` 그룹 + `CHART_CHUNKS` 한도 등록, 최종 순증가 기록 |
| 2 | `main` 커밋·푸시 | 직전 push Actions 확인(`gh run list` — 빨간 상태면 fix-forward 먼저, `verify` 소요가 30분 한도에 닿는지도 함께 봄: 지금 약 10분, 검토 m4) → **`git status --porcelain`**에 `src/server/` 경로 없음 확인(새 파일·스테이징 포함 — 검토 m3, 코드 요약 기록) → `git commit` 한 번(`u19-explorer-master-detail: …`), `git push origin main` | — |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 `npm run verify`, `npm audit --audit-level=high`) | 바뀌지 않음(새 의존 없음) |

- 워크플로 파일은 고치지 않는다. `demo:audit` 재생성 없음(샘플 불변).
- 1초 경과 단언(PANEL_MS)은 기존 SCREEN_MS 방식·CI ×2 배수 그대로 — CI에서 흔들리면 한도를 올리지 않고 측정을 안정시킨다(team.md).
- 푸시 뒤 실패는 별도 이름의 fix-forward 커밋(team.md).

## Assumptions & Open Questions

- 검토(READY, Minor 5) 반영: 단계 0 빌드 선행, 단계 2 `git status --porcelain`·CI 소요 확인, 아래 CHART_CHUNKS 영향 명시.
- **`CHART_CHUNKS` 확장 영향(검토 m2)**: `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`는 재료(fixture)에 explorer-panel 청크가 없으면 실패하고 줄 순서 단언도 바뀐다 — **재료에 청크를 추가**하고 값만 고친다(단언 수 유지, 이유는 코드 요약). `tests/u10-visual-kit/server/check-bundle-entry.test.ts`·`tests/u8-reports-analytics/server/check-bundle.test.ts`도 같은 영향권인지 확인한다. explorer-panel 전용 통과·누락·정적 도달 시험은 `tests/u19-explorer-master-detail/server/`에 더한다.
- 되돌리기의 `atlas.role` 양방향 안전은 NFR5.191의 storage 불변 시험이 "새 버전이 그 키를 지우거나 덮지 않음"을 고정한다(검토 m5).
