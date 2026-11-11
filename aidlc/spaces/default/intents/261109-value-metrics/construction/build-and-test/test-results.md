# 시험 결과 — 가치 파생 지표 + 화면 다듬기 인텐트 (2026-11-11)

> 입력: U22~U28 `code-generation/unit-test-instructions.md`의 단위 한정 명령(서로 다른 명령을 한 번씩), `package.json` scripts, U28 체크포인트와 CI 수정 커밋 `92eb913`의 작업 트리. U29는 미뤄서(요청자 결정 — U29 기능 설계 Q1 A) 명령이 없다. 모든 명령은 로컬 Node 26, macOS에서 이 단계가 직접 돌렸다. 끝-끝은 Chromium(Playwright) 실제 빌드 서버에서 돌았다.

## 빌드와 전체 검사

| 명령 | 종료 | 결과 |
|---|---|---|
| `npm run lint` | 0 | ESLint 오류 0, Prettier 통과 |
| `npm run typecheck` | 0 | 오류 0 |
| `npm run demo:audit:check` | 0 | 샘플 감사 기록 검사 통과 |
| `npm test`(`vitest run --coverage`, 프로젝트 전체 커버리지) | 0 | **358 파일 2,203개 통과**(실패·건너뜀 0). 줄 **97%**, 문장 95.12%, 분기 86.34%, 함수 95.21% — 경로별 95% 기준 **48곳 전부** 통과(종료 0) |
| `npm run build` | 0 | 서버·화면 빌드 |
| `npm run test:e2e` | 0 | **161개 통과**(Chromium, 실제 빌드 서버, 4.4분) |
| `node scripts/check-bundle.mjs` | 0 | 진입 **708,244B**(로컬 Node 26) / 한도 709,610B. 진입이 처음 불러오는 3파일에서 금지 문구(토큰 표) 0건. 지연 조각 경로 전부 한도 안 |
| `npm run audit`(`npm audit --audit-level=high`) | 0 | high 이상 0건(moderate 9건 — 기준 밖, 직전 인텐트와 같은 개발 의존) |

체크포인트마다 `npm run verify`(위 검사 전체)가 종료 0으로 통과했다. 단위 U22~U28의 체크포인트 검증, U28 뒤 CI 수정(개발 쪽 verify 1회), 그리고 이 단계의 위 명령이다.

## 단위 명령 (서로 다른 명령을 한 번씩)

| 단위 | 명령 | 종료 | 결과 |
|---|---|---|---|
| U22 | `npx vitest run tests/u22-value-kit` | 0 | 4 파일 48 통과 |
| U23 | `npx vitest run --project server tests/u23-value-server` | 0 | 9 파일 99 통과 |
| U23 | `npx vitest run --project perf tests/u23-value-server` | 0 | 1 파일 3 통과(NFR1.231~234 실측 한도 안) |
| U23 | `npx vitest run --project memory tests/u23-value-server` | 0 | 1 파일 1 통과(NFR1.236 5MB) |
| U24 | `npx vitest run --project server tests/u24-value-dashboard` | 0 | 4 파일 33 통과 |
| U24 | `npx vitest run --project web tests/u24-value-dashboard` | 0 | 4 파일 33 통과 |
| U24 | `npx playwright test tests/e2e/u24-value-dashboard` | 0 | 7 통과 |
| U25 | `npx vitest run --project server tests/u25-report-chips` | 0 | 8 파일 56 통과 |
| U25 | `npx vitest run --project web tests/u25-report-chips` | 0 | 3 파일 16 통과 |
| U25 | `npx vitest run --project perf tests/u25-report-chips/server/perf` | 0 | 1 파일 4 통과(16주 세계 히어로 한도) |
| U25 | 소유 폴더 묶음 셋(U22 칩·U18 카드 / U12 히어로 형식·슬롯·규모 / U13 추이·차트·묶음·설정) | 0 | 3 파일 40 · 3 파일 19 · 5 파일 35 통과 |
| U25 | `npx playwright test tests/e2e/u25-report-chips` + U12·U13·U18 명세 | 0 | 22 통과 |
| U26 | `npx vitest run --project server tests/u26-trace-before tests/u20-trace-chain/server/trace-state.test.ts` | 0 | 2 파일 21 통과 |
| U26 | `npx vitest run --project web tests/u26-trace-before` | 0 | 2 파일 11 통과 |
| U26 | `npx playwright test tests/e2e/u26-trace-before` | 0 | 5 통과 |
| U27 | `npx vitest run --project server tests/u27-feed-graph` | 0 | 2 파일 23 통과 |
| U27 | `npx vitest run --project web tests/u27-feed-graph` | 0 | 3 파일 21 통과 |
| U27 | `npx playwright test tests/e2e/u27-feed-graph` | 0 | 6 통과 |
| U28 | `npx vitest run --project server tests/u28-visual-polish` | 0 | 7 파일 34 통과(CI 수정의 회귀 시험 포함) |
| U28 | `npx vitest run --project web tests/u28-visual-polish` | 0 | 2 파일 12 통과 |
| U28 | 소유·이동 묶음 둘(U10 색·설정 / U13 도넛·묶음 / U14 막대 색 · U3·U19·U4 빈 상태) | 0 | 5 파일 41 · 5 파일 38 통과 |
| U28 | `npx playwright test tests/e2e/u28-visual-polish tests/e2e/u19-explorer-master-detail/explorer.spec.ts` | 0 | 14 통과 |

단위 한정 명령은 이번에 모두 종료 0이었다. `--project` 실행과 파일 목록 실행은 커버리지를 켜지 않으므로, 전체 80% 기준 때문에 종료 1이 되는 경우가 없었다. 경로별 95% 기준은 전체 실행(`npm test`)에서 48곳 모두 확인했다.

## perf·memory (한도 불변)

- U23 perf: `/value/insights` cold 1,000ms·warm 300ms, `/value/baseline` 100ms, 캐시 적중 재계산 없음 — 통과. memory: 캐시 전체 5MB 이하 — 통과.
- U25 perf: 16주 세계에서 히어로 U12 한도(캐시 없는 계산 500ms·캐시 라우트 200ms) — 통과. 기존 8주 세계 `hero-scale.test.ts`도 통과. 이 시험은 여유가 줄었다(U25 code-summary: 223ms/500ms, 35.7ms/200ms). GitHub Actions에서 흔들리면 팀 규칙대로 한도는 그대로 두고 측정을 안정시킨다. 예: `hero-scale.test.ts`를 perf 프로젝트로 옮겨 한 파일씩 돌린다.
- 기존 perf 그룹(U9 trace-scale, U15·U16·U21, U11 graph-perf applyRange 중앙값) — `npm test` 안에서 전부 통과. 이 단계에서는 시간 시험이 흔들리지 않았다. 앞선 U26 1차 verify에서 보안 에이전트 부하로 실패한 기록이 있다. 그때 단독 재실행에서 통과했고 한도는 바꾸지 않았다.

## CI (GitHub Actions, Node 22·24 + audit)

| 커밋 | 결과 | 메모 |
|---|---|---|
| U22~U27 단위·기록 커밋 | 녹색 | 각 단위 푸시 뒤 확인 |
| `b46d4b2`·`b4e127c`(U28) | **빨강** | `check:bundle`: 진입 709,804B > 709,610B(Node 22·24 둘 다). 로컬 Node 26은 같은 파일을 709,233B로 쟀다 — 아래 "Node 버전 차이" |
| `92eb913` "CI fixes: …" | **녹색**(run 42933897291 — verify Node 22·24 모두 진입 708,832B·161 e2e, audit 녹색) | 화면이 쓰지 않는 색 hex 표를 진입에서 빼서 로컬 −989B. 회귀 검사 `checkEntryTexts` 추가 |

### Node 버전 차이 (이번 인텐트에서 찾음)

`check-bundle.mjs`는 `zlib.gzipSync(level 9)`로 잰다. 같은 빌드 파일을 로컬 Node 26은 CI의 Node 22·24보다 약 570~590B 작게 잰다.

| 커밋 | 로컬(Node 26) | CI(Node 22·24) | 차이 |
|---|---|---|---|
| `3a58b3f`(U25) | 708,281B | 708,868B | +587B |
| `b4e127c`(U28) | 709,233B | 709,804B | +571B |
| `92eb913`(CI 수정) | 708,244B | 708,832B(Node 22·24 같음) | +588B |

한도를 판정하는 것은 CI다. 이번 인텐트의 단위 몫(U22~U28 NFR10.x)은 로컬 숫자로 정해졌다. 그래서 CI 기준 여유는 문서 숫자보다 약 580B 적었고, U28 커밋에서 그 차이 때문에 한도를 넘었다. CI 수정 뒤 CI 기준 여유는 **778B**(709,610 − 708,832)다. 다음 인텐트의 묶음 몫은 CI 숫자로 정한다 — `build-instructions.md`에 적었다.

## Assumptions & Open Questions

- 없음.
