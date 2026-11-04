# 시험 결과 — AIDLC Atlas

> 실행: 2026-11-04, macOS, Node 26.13.0, Playwright Chromium. 입력: `build-instructions.md`, `integration-test-instructions.md`, U1~U8 `code-generation/unit-test-instructions.md`.

## 빌드

| 명령 | 종료 | 결과 |
|---|---|---|
| `npm ci` | 0 | 설치 완료 |
| `npm run build` | 0 | `dist/` 서버·화면 |
| `npm run lint` | 0 | ESLint 오류 0, Prettier 통과(처음 한 번은 조정자의 작업 파일 때문에 실패 — 아래 "이 단계에서 고친 것" 3) |
| `npm run typecheck` | 0 | tsconfig 셋 오류 0 |
| `npm run demo:audit:check` | 0 | "demo audit logs match the generator" |
| `npm run check:bundle` | 0 | markdown 46.8KB, report-export 106.3KB, 내보내기 경로 129.7KB(기준 150KB), 진입 421.0KB(gzip), 진입에서 정적으로 안 닿음 |
| `npm run audit` (`npm audit --audit-level=high`) | 0 | 높음·심각 0, moderate 15(eslint 계열 개발 의존) |

## 단위 시험 (단위마다 한 번, 같은 명령은 한 번만)

| 단위 | `npx vitest run tests/<unit>` | `npx vitest run tests/<unit> --coverage` | 단위 경로 기준 |
|---|---|---|---|
| u1-walking-skeleton | 0 · 84 통과 | 종료 1 · 84 통과, 원인은 전체 80% 기준뿐(31.09%) → 통과로 셈 | 없음 |
| u2-ingestion | 0 · 122 통과 | 종료 1 · 122 통과, 전체 80% 기준뿐 → 통과로 셈 | 없음 |
| u3-hierarchy-people | 0 · 126 통과 | 종료 1 · 126 통과, 전체 80% 기준뿐 → 통과로 셈 | 없음 |
| u4-decisions-time | 0 · 115 통과 | 종료 1 · 115 통과, 전체 80% 기준뿐 → 통과로 셈 | time-rules 줄 99.41% (≥95) |
| u5-cost | 0 · 98 통과 | 종료 1 · 98 통과, 전체 80% 기준뿐 → 통과로 셈 | ledger 줄 100% (≥95) |
| u6-governance | 0 · 122 통과 | 종료 1 · 122 통과, 전체 80% 기준뿐 → 통과로 셈 | rules 줄 98.33% (≥95) |
| u7-demo | 0 · 61 통과 | 종료 1 · 61 통과, 전체 80% 기준뿐 → 통과로 셈 | 없음 |
| u8-reports-analytics | 0 · 73 통과 | 종료 1 · 73 통과, 전체 80% 기준뿐 → 통과로 셈 | calc 줄 98.52%, export 넷 100% (≥95) |

단위 범위 커버리지 명령은 그 단위의 시험만 돌리므로 프로젝트 전체 80% 기준만으로 종료 1이 된다. 출력에서 선택된 시험이 모두 통과했고 그 기준이 유일한 원인이며, 그 명령 뒤에 이어 도는 단계가 없다(단독 `npx vitest` 명령). 그래서 통과로 센다. 단위 경로 기준은 그 단위 실행에서 따로 확인했다.

## 전체 시험

| 명령 | 종료 | 결과 |
|---|---|---|
| `npm test` (`vitest run --coverage`, 프로젝트 전체 커버리지) | 0 | 142 파일, 801 통과, 실패·건너뜀 0. 줄 95.93%, 문장 93.62%, 분기 83.71%, 함수 93.24%. 경로 기준 다섯 통과(time-rules 99.42, ledger 100, rules 98.33, U8 calc 98.52, U8 export 100) |
| `npm run test:e2e` | 0 | 60 통과(Chromium, `npm run serve` 실제 빌드). 단위별: U1 6, U2 7, U3 8, U4 8, U5 7, U6 8, U7 7, U8 9 |
| `npx playwright test tests/e2e/<unit>` (단위마다) | 모두 0 | 위 단위별 수와 같음 |
| `npm run verify` (마지막, 이 단계에서 고친 뒤) | 0 | lint → typecheck → 샘플 기록 검사 → 801 통과 + 커버리지 → 끝-끝 60 → 묶음 검사 |
| `tests/u8-reports-analytics/server/real-scale.test.ts` (이 단계에서 더함, 세 번) | 0 | 실제 U3·U4·U5·U6 + U8, 인텐트 2,000개: 첫 요청 129·112·120ms, 두 번째 16·15·16ms (NFR1.63 기준 2초·1초) |

## 실패 내용

마지막 실행에 실패한 시험은 없다.

## 이 단계에서 고친 것 (단계 안 수정, 기준값은 낮추지 않음)

1. **단위 범위 커버리지가 다른 단위의 경로 기준으로 실패하던 문제**: 예전 `vitest.config.ts`는 모든 실행에 경로 기준 다섯을 걸어, 예컨대 U1 단위 실행이 U5 ledger 6.2%로 실패했다. 그 경로는 U1 시험이 다루지 않으므로 의미 없는 실패다. 경로 기준마다 가진 단위를 적고(`PATH_TARGETS`), 단위 범위 실행(`vitest run tests/<unit>`)에는 그 단위가 가진 기준만 건다. 전체 실행에는 다섯 모두 걸린다. 값(95%, 전체 80%)은 그대로다.
2. **U4 단위 실행에서 time-rules 81.87%**: U8이 C12에 더한 기간 함수의 시험이 U8 폴더(`tests/u8-reports-analytics/server/time-rules.test.ts`)에 있어 U4 단위 실행이 그 함수들을 덮지 못했다. C12는 U4 모듈이고 95% 기준도 U4의 것이므로 그 시험을 `tests/u4-decisions-time/server/time-rules-period.test.ts`로 옮겼다(내용 그대로, U8 도우미 대신 같은 한 줄 함수). U4 단위 실행 99.41%. U8 단위 시험 수는 80 → 73, U4는 108 → 115(전체 801 그대로).
3. **Prettier가 조정자의 작업 파일에서 실패**: 이 단계의 증거 파일을 저장소 안 임시 폴더에 두었다가 Prettier 검사에 걸렸다. 파일을 옮기고 다시 돌려 통과했다(코드 문제 아님).
4. **NFR1.63 실제 측정이 없던 것(U8 코드 리뷰 지적)**: `real-scale.test.ts`를 더해 실제 U4·U5로 첫 요청을 잰다.

## Assumptions & Open Questions

None.
