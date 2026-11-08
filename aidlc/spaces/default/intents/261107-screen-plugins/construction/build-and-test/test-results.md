# 시험 결과 — 화면·플러그인 인텐트 (2026-11-08)

> 입력: `build-instructions.md`, `integration-test-instructions.md`, U15~U21 `code-generation/unit-test-instructions.md`, `package.json` scripts. 실행 환경: macOS, Node 26, Chromium(Playwright). 같은 검사가 커밋마다 GitHub Actions(Node 22·24)에서도 돌았다.

## 빌드와 전체 검사

| 명령 | 종료 | 결과 |
|---|---|---|
| `npm run verify`(lint·형식, 타입, 샘플 감사 검사, 시험+커버리지, 끝-끝, 묶음 검사) | 0 | 이 단계에서 2회(U21 체크포인트, CI 수정 뒤) 통과 |
| `npm test`(`vitest run --coverage`) | 0 | **306 파일 1,787개 통과**(실패·건너뜀 0). 줄 96.74%, 문장 94.78%, 분기 85.53%, 함수 94.72% — 경로별 95% 기준 **32곳 전부** 통과 |
| `npm run test:e2e`(Playwright Chromium, 실제 빌드 + CSP) | 0 | **133개 통과**(axe 등급 무관 0건 라이트·다크, 콘솔 오류·페이지 오류·4xx/5xx 0건, 시연 8장면) |
| `npm run build && node scripts/check-bundle.mjs` | 0 | 진입 **703,390B**(한도 709,610B, 여유 6,220B). 지연 조각: `governance-plugins` 15,458B/61,440B, `plugin-spread` 559B/4,096B, `explorer-panel` 2,758B/30,720B, `cost-charts` 50,943B/153,600B, `report-charts` 7,400B/10,905B, `report-export` 경로 129.7KB/150KB — 전부 한도 안, 진입에서 정적으로 닿지 않음 |
| `npm run audit`(`--audit-level=high`) | 0 | 높음 이상 취약점 0 |

## 단위 명령 (서로 다른 명령을 한 번씩)

| 단위 | `npx vitest run tests/<unit>` | 끝-끝 |
|---|---|---|
| u15-plugin-records | 0 · 10파일 74개 | `tests/e2e/u15-plugin-records` — 전체 e2e에 포함 통과 |
| u16-plugin-adoption | 0 · 10파일 76개 | `tests/e2e/u16-plugin-adoption` 7개(샘플 7상태·axe 탭 4) |
| u17-gantt-plugin-stages | 0 · 4파일 44개 | `tests/e2e/u17-gantt-plugin-stages` 4개(axe × 접힘 3상태) |
| u18-metric-cards-dashboard | 0 · 5파일 26개 | `tests/e2e/u18-metric-cards-dashboard` 6개(카드 규격 네 화면 + 경계 폭) |
| u19-explorer-master-detail | 0 · 8파일 49개 | `tests/e2e/u19-explorer-master-detail` 9개 |
| u20-trace-chain | 0 · 5파일 26개 | `tests/e2e/u20-trace-chain` 5개 |
| u21-polish-spread | 0 · 7파일 31개 | `tests/e2e/u21-polish-spread` 7개(900px·콘솔 0건·axe) |

단위 전용 커버리지(95% 소유 경로)는 각 단위 code-summary의 실측(소유 파일 100% 또는 95% 이상)을 그대로 쓰며, 전체 실행에서 32곳 모두 95% 이상임을 위 `npm test`가 확인했다.

## perf·memory (한도 불변)

| 그룹 | 결과 |
|---|---|
| `npx vitest run --project perf`(한 파일씩 단독) | 0 · 4파일 11개 — U15 첫 읽기 428.3ms/1,000ms·재읽기 114.8ms/200ms·샘플 5.0ms/200ms, U16 2,000×50 cold·warm, U21 실제 U6 첫 확산 요청 cold·warm·4MB, U9 trace-scale(prebuild 2,959.5ms 등) 전부 한도 안 |
| `npx vitest run --project memory` | 0 · 7파일 16개 — U15 40MB·U16 10MB·U9 60/200/40MB 전부 한도 안 |

## CI (GitHub Actions, Node 22·24 + audit)

- U15~U20 각 단위 커밋과 U17까지 전부 녹색. U21 커밋(`47a4d10`)은 **빨강 1회** — U18 카드 규격 e2e가 Linux 글꼴에서 카드 148px(한도 144px)로 실패. 원인은 U21의 사이드바 접힘이 1280px에서 히어로 카드를 4열(≈242px)로 만들어 보조 문구가 한 줄 더 꺾인 것. **fix-forward 커밋 `fcf8c1f`**(히어로 최소 열 폭 240→300 — 900~1599 구간이 시안 10절의 2×2가 됨, U18 e2e는 900 기본 상태를 재도록 절차만 수정)로 고쳤다. 그 커밋의 CI 결과는 요약(build-and-test-summary.md)에 기록한다.

## Assumptions & Open Questions

- 없음.
