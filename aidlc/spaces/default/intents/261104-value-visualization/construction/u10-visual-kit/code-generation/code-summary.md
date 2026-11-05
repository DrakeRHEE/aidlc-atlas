# 코드 요약 — U10 공통 시각 부품

> 입력: `code-generation-plan.md`(Step 1~21, 승인됨), `unit-test-instructions.md`, `construction/u10-visual-kit/functional-design/`·`nfr-requirements/`·`nfr-design/`·`infrastructure-design/`, `inception/contract-design/contract-summary.md`(C24·C25·C26). 커밋은 아직 하지 않았다.

## 만든 것·바꾼 것

| 구분 | 파일 |
|---|---|
| 새 시간 규칙 | `src/shared/time-rules/calendar.ts`(weekStartsOf, splitByWeeks, wallClockCell) |
| 바꾼 시간 규칙 | `src/shared/time-rules/segments.ts`(`Interval` 내보내기, `humanWaitIntervals` 추가 — 기존 함수 무변경), `index.ts`(내보내기 추가) |
| 새 VisualKit | `src/web/app-shell/visual/`: colors.ts(색 정의 단일 출처, 모델·에이전트 9색), semantic-colors.css(`--atlas-{g\|t}-*`, `:root`·`body.awsui-dark-mode`), visual-kit.css(부품 배치), messages.ts(`u10.visual.*` ko·en), format.ts, Sparkline, TraceGauge, StatusBadge, DecisionKindBadge, HeroMetricCard, Avatar, Skeleton, index.ts(공개 문) |
| 앱 틀 | `src/web/main.tsx`(global-styles 바로 뒤 semantic-colors.css import), `src/web/app-shell/messages.ts`(VisualKit 문구를 ko·en 카탈로그에 합침) |
| 숫자 자리 | `src/web/u3-hierarchy-people/slots.tsx`(`dashboard.hero`, `intent.detail.trace`, `intent.detail.traceSummary`) |
| axe 위반 수정(모양 그대로) | `src/web/u1-walking-skeleton/IntentList.tsx`(목록 Header `headingTagOverride="h1"`), `src/web/u4-decisions-time/timeline/StageTimeline.tsx`·`outputs/StageOutputs.tsx`(h4 → h3 + `fontSize="heading-s"`) |
| 설정 | `vitest.config.ts`(`pathTargets` 순수 함수·소유자 목록·`u\d+-`·u10 include), `eslint.config.js`(`WEB_RESTRICTED_PATHS`/`PATTERNS` 상수로 뽑아 visual 블록에서 재사용 + router·registry·ShellLayout·api·다른 단위·fetch/XMLHttpRequest/WebSocket 금지), `scripts/check-bundle.mjs`·`.d.mts`(`entryGzipBytes`, `ENTRY_GZIP_LIMIT`) |
| 새 시험 | `tests/u10-visual-kit/`(server 8, web 6 + render 도우미, helpers/cloudscape-tokens.ts), `tests/e2e/helpers/axe.ts` |
| 바꾼 시험 | e2e spec 8개(axe 도우미), u1 skeleton.spec.ts에 색 변수 시험 1개 |

새 실행 의존 0개(`package.json` 무변경). CSP·바인딩 무변경. 지운 파일 없음.

## 주요 결정

- CSS 변수 이름은 `--atlas-{g|t}-<뜻의 '.'를 '-'로>`(예 `--atlas-g-kind-A`), 모델·에이전트는 `--atlas-g-model-1..9`. 모두 같은 TS 목록·CSS 파일에 있고 일치·대비 시험을 받는다.
- 색 일치 시험은 설치본 Cloudscape 테마 CSS를 BR80.3 절차(이름 변환 → 해시 변수 하나 → `body`/다크 최상위 블록만 → 다크 덮어쓰기 → var 사슬 → 못 찾으면 실패)로 읽는 시험 도우미(`tests/u10-visual-kit/helpers/cloudscape-tokens.ts`)를 쓴다.
- 부품 style prop에는 `var(--atlas-…)` 참조만, 배치는 `visual-kit.css`. 배지 기호는 글자색(4.5:1), 테두리는 그래픽색.
- `colorChartsStatusNeutral` 허용 공유는 status·neutral·kind(autonomous만)로 시험한다 — functional-spec 1.6이 kind.autonomous를 허용 공유로 적어 그것을 따랐다(BR80.1 글은 status·neutral만 적음 → 아래 "계획·설계와 다른 점").
- 부품은 문구 카탈로그(useT)만 읽으므로 부품 시험은 실제 카탈로그 + I18nProvider로 감쌌다(안내문의 "ShellProvider"와 다름).

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u10-visual-kit` | 14 파일, 83개 통과 |
| `npx vitest run tests/u10-visual-kit --coverage` | `src/shared/time-rules/**` 줄 100%(250/250, 95% 기준 통과), `src/web/app-shell/visual/**` 줄 100%(135/135). 전체 80% 기준만 범위 실행이라 8.67%로 끝남 — 시험 실패가 아님(안내문대로) |
| `npx playwright test tests/e2e/u1-walking-skeleton` | 7개 통과 |
| `npm run verify` | 종료 코드 0(린트·형식, 타입, 샘플 감사 기록, 시험, 끝-끝 61개, 묶음 검사 ok) |
| `npm test`(전체) | 156 파일, 884개 통과, 전체 줄 커버리지 96.01% |
| 성능(NFR1.1) | 약 180ms(데이터 생성 포함), 한도 200ms(CI 400ms) |

실행하지 않은 시험: 없다(GitHub Actions는 푸시 뒤 같은 `verify`를 다시 돈다).

## 진입 묶음 (NFR10.1·10.3)

| 항목 | 바이트(gzip level 9) |
|---|---|
| 기준값(2026-11-05, 커밋 b4cb379, U10 전 빌드) | 678,890 (진입 JS 431,065 + rolldown-runtime 431 + 진입 CSS 247,394) |
| `ENTRY_GZIP_LIMIT` | 709,610 (= 678,890 + 30,720) |
| U10 뒤 | 680,555 |
| U10 증가분 | +1,665 (안내 몫 8KB 안) |

## 접근성 (axe 모든 등급)

- 새로 드러난 위반 2종 8건, 모두 moderate. 화면 구조 변경 불필요, 20건 이하라 이 단위에서 고쳤다.
  - `/explore` `page-has-heading-one`(u1·u2·u3 spec, 라이트·다크): IntentList 목록 제목을 h1 태그로(모양 그대로).
  - U4 인텐트 상세 `heading-order`(화면 2 × 테마 2): StageTimeline 페이즈 제목 h4 → h3(글자 크기 heading-s 유지). StageOutputs 단계 제목도 같은 방식(앞 수정 뒤 다음 위반이 될 자리).

## 기존 시험 기대값 변경과 이유 (team.md 규칙)

- e2e spec 8개의 serious·critical 필터를 공용 `axeViolations`(등급 거르기 없음)로 바꿈 — 이유: BR83.4·NFR3.2, team.md "axe 모든 등급". 같은 화면·같은 테마·같은 횟수. 단언 수 그대로(u1 3, u2 4, u3·u4·u5·u6·u7·u8 각 1). u1·u2는 원래 화면마다 단언이라 그대로 두었다.
- 시험 제목의 "serious or critical"을 "of any impact"로 바꿈(뜻이 바뀌었으므로).
- U4 web·e2e 시험 중 h4를 기대한 것은 없었다.

## 계획·설계와 다른 점

1. **시험 파일 하나 더함**: `time-rules-unchanged.test.ts`(5개). U10 범위 실행에도 time-rules 95% 기준이 걸리는데 새 함수 시험만으로는 46.8%였다. 기준은 낮추지 않고, 기존 내보내기 전부를 손 계산 값으로 확인하는 회귀 시험(BR81.5·NFR7.1)을 더했다. 처음부터 모두 맞았다.
2. **서머타임 벡터**: 칠레는 일요일 자정을 건너뛰어 "월요일 0시 없음"을 보일 수 없어, 그 경우는 Asia/Tehran 2021-03-22(01:00 시작)로 확인했다. Santiago 9월 벡터(주 경계·건너뛴 시각의 칸)는 그대로.
3. **C25 props 늘림**: HeroMetricCard에 선택 prop `status`('ready'·'loading'·'error'·'no-cost', 기본 'ready')를 더했다. interaction-spec의 상태 7개 중 데이터로 알 수 없는 셋을 나타낼 prop이 없었다. empty·zero-cost·partial-gap은 props에서 유도. 더하는 변경이라 C25 소유 규칙 안(주인 U10)이다.
4. **Sparkline aria-label**: C25 props에 주 날짜가 없어 "{label}: 7주 전 0.18, …, 이번 주 진행 중 0.22"로 읽는다(값은 소수 2자리).
5. **허용 공유**: 위 "주요 결정"의 kind.autonomous — BR80.1 글에 kind를 더할 일이다(functional-spec 1.6과 맞춤).
6. ESLint visual 블록에 fetch·XMLHttpRequest·WebSocket 전역 금지를 더했다(NFR2.2를 더 강하게 — 설계보다 엄격).

## 코드 리뷰 뒤 고친 것 (READY, Minor 3)

1. `scripts/check-bundle.mjs`: 진입이 JS 파일을 하나도 못 찾으면 0바이트로 통과하지 않고 실패한다(빌드 모양이 바뀐 경우). 시험 1개 더함(`check-bundle-entry.test.ts`, 5개). CSS가 없는 경우까지 막으면 기존 U8 묶음 시험의 가짜 매니페스트(CSS 없음)가 깨져서 JS 기준으로 정했다.
2. `functional-design/rules.md` BR80.1: 허용 공유에 kind.autonomous를 더해 1.6 표와 맞췄다(코드 변경 없음).
3. `inception/refined-mockups/interaction-spec.md` HeroMetricCard props에 `status`를 기록했다(U12가 계약만 보고도 알도록).

다시 돌린 `npm run verify`: 통과(끝-끝 61개, 묶음 680,555 / 한도 709,610).
