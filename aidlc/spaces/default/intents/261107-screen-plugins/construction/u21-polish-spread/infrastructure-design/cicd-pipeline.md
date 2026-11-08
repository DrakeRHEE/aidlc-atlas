# CI·검사 흐름 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `nfr-design/{performance-design.md, logical-components.md, observability-design.md}`, `nfr-requirements/tech-stack-decisions.md`(NFR9.211·NFR9.212), `.github/workflows/ci.yml`, `package.json` `verify`, team.md.

## 단계

| 순서 | 어디서 | 명령 | 이 단위가 더하는 것 |
|---|---|---|---|
| 0a | 로컬(구현 첫 단계) | 폭 900 기준선 측정 | **지금 있는 세 화면**(`/`, `/explore`, 플러그인 적용 현황 탭)에서 문서가 좌우로 넘치는지와 `[시연 시작]`이 한 줄인지 재어 코드 요약에 적는다(검토 m-2 — 보고 확산 탭은 U21이 새로 만드는 화면이라 이 시점에 없고, 탭이 생긴 뒤 첫 빌드에서 잰 값을 따로 기록한다). **폭은 `goto` 전에 900으로 정한다**(폭 판정이 마운트 때 한 번이므로 그러지 않으면 접힌 상태를 재지 못한다 — 검토 m-3) |
| 0b | 로컬(청크 분리 직후) | `npm run build && node scripts/check-bundle.mjs` | **vite 그룹과 `CHART_CHUNKS` 등록을 같은 변경에 함께** 넣고 임시 한도 61,440B로 시작한 뒤 실측으로 조인다(`namedChunk`는 이름 청크가 정확히 하나가 아니면 오류 — 검토 R-3). 기준 진입 702,963B, 여유 6,647B, 목표 순증가 +1,000B 이하 |
| 1 | 로컬(커밋 전) | `npm run verify` | test: `vitest.config.ts` include — server(`tests/u21-polish-spread/server/**/*.test.ts` + `web/**/*.test.ts`)·web(`web/**/*.test.tsx`), **`tests/u21-polish-spread/server/perf/**`는 `perf` 그룹**(server exclude + perf include, `fileParallelism: false`). `PATH_TARGETS` **31→32**(`src/server/u8-reports-analytics/plugin-spread.ts`를 [u21-polish-spread] 소유로; `calc/**` 소유자 불변) + `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수(31→32)·시험 이름·주석 표 동기화(값만). 번들: `CHART_CHUNKS`에 `plugin-spread` 추가 — **u13 `check-bundle-charts.test.ts`는 "값만"이 아니다**(검토 M-2): `checkChartChunks`가 항목마다 `namedChunk`를 부르고 이름 청크가 정확히 하나가 아니면 오류를 내므로, 그 시험의 가짜 manifest에 `plugin-spread`의 **진입 `dynamicImports`·이름 청크·파일 내용**을 더하고 경로 줄 단언 1건을 추가해야 "좋은 빌드" 시험과 오류 목록 비교 시험이 통과한다(U16이 `governance-plugins`를 더할 때와 같은 일). 기존 단언 수는 유지. `u19 check-bundle-panel.test.ts`는 오류를 이름으로 걸러 영향 없음. e2e: `tests/e2e/u21-polish-spread/`(testDir 재귀, axe 라이트·다크). **콘솔 오류 시험 파일은 `test.use({ channel: 'chromium' })`를 쓴다**(기본 headless shell은 `/favicon.ico`를 요청하지 않아 사람 브라우저와 다르게 보인다 — `polish.spec.ts` 주석과 같은 이유, 검토 m-3). **900px 시험은 `goto` 전에 폭을 정한다** + `watchProblems`를 `tests/e2e/helpers/`로 이사하고 `polish.spec.ts`가 그것을 가져오게 함. 기존 시험 이동은 FD 4절 표(마지막 읽기는 **메뉴 안 글자**로 — test id 없음, **파일별 전후 단언 수 표는 코드 요약 필수 항목**) |
| 2 | `main` 커밋·푸시 | 직전 push Actions 확인(빨간 상태면 fix-forward 먼저) → 기록 커밋(`aidlc: …`) → `git commit` 한 번(`u21-polish-spread: …`), `git push origin main` | `demo/`·`package.json`·`.github` diff 비어 있음 확인(코드 요약 기록) |
| 3 | GitHub Actions | `ci.yml`(Node 22·24 verify + audit) | 불변(새 의존 없음, 워크플로 파일 무수정) |

- **위험 항목(검토 M-1 — 범위를 넓힘)**: `playwright.config.ts`의 기본 화면 폭은 **1280**이고 그 폭은 새 접힘 구간(900~1599)에 든다. 그래서 **폭을 따로 정하지 않은 e2e는 전부 접힌 사이드바로 시작**하고, `shell-navigation` 안의 링크를 누르거나 읽는 시험이 깨질 수 있다. 영향권은 그 선택자를 쓰는 여섯 파일이다 — `tests/e2e/{u14-polish-fixes/polish.spec.ts, u9-traceability/trace.spec.ts, u2-ingestion/ingestion.spec.ts, u7-demo/demo.spec.ts, u3-hierarchy-people/hierarchy.spec.ts, u19-explorer-master-detail/explorer.spec.ts}`(+ `u20-trace-chain`이 같은 흐름을 쓰면 함께).
  - **고치는 방법(하나로 정함)**: 공용 e2e 헬퍼에 `ensureNavigationOpen(page)`를 두고(접혀 있으면 `[≡]`로 열고, 이미 열려 있으면 아무것도 하지 않음) 사이드바 링크를 쓰기 **직전에** 부른다. 기본 폭을 1600으로 올리는 방식은 쓰지 않는다(모든 시험의 배치를 한꺼번에 바꾸고 1280 구간이 시험되지 않는다). 단언은 **값·절차만** 바뀌고 수는 유지한다(team.md).
  - NFR7.213("사이드바 초기 접힘이 장면 이동을 막지 않는다")이 이 항목의 상류 근거다.
- **U18 900×900 위험 정정(검토 m-1)**: `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts`는 1600×1000으로 `goto`한 뒤 900으로 줄이고, 폭 판정은 마운트 때 한 번이라 **사이드바가 펼쳐진 채** 900을 잰다 — 깨질 수 있는 단언은 카드 배치(`tops[0]===tops[1]`·`tops[2]>tops[0]`)와 가로 넘침(`overflow<=0`) 셋이다. 다시 돌려 확인하고 필요하면 값만 이동한다. 같은 목록에 `tests/e2e/u19-explorer-master-detail/explorer.spec.ts`의 900×900 시험(하단 패널 y)도 올린다.
- 시간 시험이 CI에서 흔들리면 한도를 올리지 않고 team.md 안정화 규칙으로 고친다(별도 `tests:` 커밋). NFR1.218은 처음부터 `perf` 그룹에 둔다.
- 실제 사내 데이터는 어떤 형태로도 저장소에 넣지 않는다(project.md Forbidden).

## Assumptions & Open Questions

- 없음.
