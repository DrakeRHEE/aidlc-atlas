# 빌드·시험 요약 — 화면·플러그인 인텐트

> 입력: U15~U21 `nfr-requirements/*.md`(모든 NFR 표 행), U15~U21 `nfr-design/*.md`, U15~U21 `code-generation/{code-generation-plan.md(Testing Contract), unit-test-instructions.md, code-summary.md}`, `aidlc/spaces/default/memory/team.md` Testing Posture, 이 단계의 `test-results.md`·`cross-unit-traceability.md`.

## 빌드 상태

성공. `npm run build`가 서버와 화면을 만들고, `npm run verify`가 끝까지 통과했다(종료 0 — U21 체크포인트와 CI 수정 뒤 각 1회). 준비: Node 22 이상, `npm ci`, Chromium(`npx playwright install --with-deps chromium`). **새 실행 의존 없음**(`package.json`·`package-lock.json` 무변경 — 일곱 단위 모두).

## 만든 시험 종류

| 종류 | 위치 | 어디서 돌았나 |
|---|---|---|
| 단위·통합 | `tests/u15~u21/**`(49파일 326개) + 지난 `tests/u1~u14/**` 유지 | Node(server)·jsdom(web) |
| 끝-끝·접근성(axe 등급 무관 0건)·CSP·콘솔 감시 | `tests/e2e/u15~u21/**` + 지난 끝-끝 — 공용 헬퍼 `problems.ts`(콘솔·4xx)·`navigation.ts`(사이드바) 신설 | Chromium(Playwright), 실제 빌드 서버. 콘솔 감시는 `channel: 'chromium'` |
| 성능·규모 | `perf` 그룹(U15·U16·U21 + U9 trace-scale — 한 파일씩 단독 실행), U17 gantt-perf(계획된 행 200), U21 확산 규모(2,000×50) | Node(실제 시계), 일부 실제 U3·U6·U8 연결 |
| 메모리 | U15 40MB·U16 10MB·U9 지난 한도(memory 프로젝트, `--expose-gc`) | Node |
| 보안 | 닫힌 스키마 400/404, 해시 불변(조회 전용 증명), GET만, 시계·child_process 금지 린트, 바이트 동일 캡처 회귀, `npm run audit` | Node, Chromium(CSP) |

Standard 전략으로 `integration-test-instructions.md`를 만들었고, 이번에는 성능·보안 시험이 여럿이라 `performance-test-instructions.md`·`security-test-instructions.md`도 따로 두었다.

## 커버리지

- **프로젝트:** 줄 **96.74%**(기준 80%), 문장 94.78%, 분기 85.53%, 함수 94.72%.
- **경로별 95% 기준:** 22곳 → **32곳**(U15~U21이 10곳 추가: `plugin-records` 계열, `adoption/judge.ts`, `plugin-attribution.ts`, `gantt-groups.ts`, `trace-state.ts`, `plugin-spread.ts` 등 — 전부 소유 단위 시험만으로 95~100%). 기준 값은 바꾸지 않았다.
- 시험 수: Vitest **306파일 1,787개**, 끝-끝 **133개** — 실패·건너뜀 0.

## Target Verification Matrix (요지)

| 확인 대상 | 방법 | 판정 |
|---|---|---|
| FR4·FR5(카탈로그·적용 현황) | U16 단위·캡처 회귀·e2e 샘플 7상태 | 통과 |
| FR6·FR8(간트 귀속·묶음) | U17 단위·e2e(배지·막대 없는 행·접기) | 통과 |
| FR1·FR14(마스터-디테일·역할 상자 제거) | U19 단위·e2e | 통과 |
| FR2·FR3(카드 규격·대시보드) | U18 e2e(네 화면 측정·경계 폭·900×900) | 통과 |
| FR7(추적 사슬·not-yet) | U20 단위·e2e | 통과 |
| FR10~FR12(확산·900px·콘솔) | U21 단위·e2e(두 분기·문서 넘침 0·오류 0) | 통과 |
| FR13(샘플) | 저장소 검사·자동 등록 e2e — `demo/` 무변경 | 통과 |
| NFR1(시간·규모) | perf 그룹·분석 규모·간트 perf — 한도 전부 불변 | 통과 |
| NFR2·NFR5(보안·조회 전용) | 닫힌 스키마·해시 불변·GET만·audit 0 | 통과 |
| NFR3·NFR8(접근성·ko/en) | axe 등급 무관 0건 라이트·다크, 문구 쌍 시험 | 통과 |
| NFR7(호환) | `*_REQUIRED_FIELDS` 불변·바이트 동일·단언 수 유지(각 code-summary 표) | 통과 |
| NFR10(묶음) | 진입 703,390B/709,610B + 지연 조각 전부 한도 안 | 통과 |
| 추적(인텐트 수준) | `cross-unit-traceability.md` — pass true, uncovered 0 | 통과 |

## CI와 fix-forward 기록 (team.md Way of Working)

- 단위 커밋 7개 + 기록 커밋 7개가 `main`에 순서대로 올랐고, U15(메모리 40MB 재협의·측정 안정화)·U19(지연 경로 첫 변환 허용)·U21(아래) 외에는 전부 첫 CI에서 녹색.
- **U21 CI 빨강 1회 → `fcf8c1f`로 fix-forward**: Linux 글꼴에서 히어로 카드 148px(한도 144px). 사이드바 접힘(U21)이 1280px 히어로를 4열로 만든 것이 원인 — 히어로 최소 열 폭 240→300(900~1599 구간이 시안 10절의 2×2가 됨), U18 e2e는 900 기본 상태(접힘)를 재도록 절차만 수정(단언 불변). 로컬 verify 통과 확인 뒤 푸시했고, 그 커밋의 CI 결과를 이 요약의 승인 전에 확인한다.

## 남은 것

- `fcf8c1f`의 GitHub Actions 녹색 확인(진행 중) → 시연 태그 **`v0.3.0`**은 team.md 규칙대로 **CI가 통과한 커밋에만** 붙인다.

## Assumptions & Open Questions

- 없음.
