# 논리 구성 요소 — U10 공통 시각 부품

> 입력: `construction/u10-visual-kit/nfr-requirements/{security-requirements.md, tech-stack-decisions.md}`, `construction/u10-visual-kit/functional-design/`(BR80~BR83, 1.6 색 정의 표), `inception/domain-design/components.md`(VisualKit, TimeRules, U3 숫자 자리 표), `vitest.config.ts`, `scripts/check-bundle.mjs`, `tests/e2e/`(단위별 spec 8개, `helpers/csp.ts`).
>
> 배포 단위는 지금처럼 프로세스 하나다(U10은 그 안의 화면 모듈과 공유 순수 함수). 아래는 NFR 장치가 어느 조각에 붙는지의 지도다.

## 1. 조각 목록

| 조각 | 위치(코드 생성 때 확정) | 실패가 미치는 범위 | 붙는 NFR 장치 |
|---|---|---|---|
| 색 정의 목록(TS, 단일 출처) | `src/web/app-shell/visual/colors.ts` | 모든 화면의 색(잘못되면 대비·뜻이 틀림) | 일치 시험(BR80.3), 대비 시험(NFR3.1), 표 완전성 시험(BR80.1) |
| 색 CSS | `src/web/app-shell/visual/semantic-colors.css`, `main.tsx`에서 import | 모든 화면 | CSS·TS 일치 시험(BR80.5), 끝-끝 계산 값 확인(NFR2.1) |
| 시각 부품 | `src/web/app-shell/visual/*.tsx`(HeroMetricCard, Sparkline, TraceGauge, StatusBadge, DecisionKindBadge, Avatar, Skeleton) | 그 부품을 쓰는 화면 하나(부품은 props만 받음) | 부품 시험(ARIA, NFR3.3·3.4), 글자로만 그리기(NFR2.3) |
| 날짜 형식 | `src/web/app-shell/visual/format.ts` | 시각 글자 | ko·en 시험(NFR8.2) |
| 공개 문 | `src/web/app-shell/visual/index.ts`(VisualKit 문, 다른 단위는 여기만 가져옴) | — | ESLint 방향 규칙(NFR11.1) |
| 시간 규칙 추가 | `src/shared/time-rules/segments.ts`(humanWaitIntervals), 새 `calendar.ts`(weekStartsOf, splitByWeeks, wallClockCell), `index.ts` 내보내기 | 히어로·보고·간트 숫자 | time-rules 시험 95%(NFR9.1), 성능 시험(NFR1.1), 기존 결과 무변경(NFR7.1) |
| 숫자 자리 id | `src/web/u3-hierarchy-people/slots.tsx` | 없음(채우는 단위가 없으면 안 그림) | 타입 검사 |
| 시험 설정 | `vitest.config.ts`(`u\d+`, include, PATH_TARGETS 소유자 목록) | 커버리지 판정 | 설정 시험(NFR9.2) — **U10 코드 생성의 첫 단계** |
| axe 공용 도우미 | `tests/e2e/helpers/axe.ts`, spec 8개가 씀 | 접근성 판정 | 모든 등급 0건(NFR3.2) |
| 묶음 검사 | `scripts/check-bundle.mjs`의 `ENTRY_GZIP_LIMIT` | 진입 묶음 판정 | NFR10.1 |

## 2. 장치 설계

### 2.1 색 일치·대비 시험 (NFR3.1, BR80.3·80.4)

- vitest **node** 환경(서버 프로젝트 쪽)에서 설치본 `internal/base-theme/styles.scoped.css`를 글자로 읽고 rules.md BR80.3 절차(이름 변환 → 해시 변수 하나 찾기 → `body` / `.awsui-dark-mode:not(#\9)` 최상위 블록만 → 다크는 라이트 위 덮어쓰기 → var 사슬 10번 → 못 찾으면 실패)로 원천 토큰 값을 푼다.
- 대비는 WCAG 상대 휘도 공식(지난 U5 NFR7.12 시험 함수 재사용 가능하면 재사용)으로 바탕별 계산.
- 실패 메시지는 `meaning`, `cssVar`, `sourceToken`, 기대·실제 값을 모두 담는다.

### 2.2 다크 전환 확인 (BR80.5, NFR2.1)

- vitest: `semantic-colors.css`를 글자로 읽어 `:root { … }`와 `body.awsui-dark-mode { … }` 블록의 변수→값 표가 TS 목록과 같은지(빠짐·남음 없이).
- Playwright: 기존 U1 끝-끝 spec에 "테마 바꾸기" 단계를 더해, 라이트·다크에서 대표 변수 셋의 계산 값을 확인.

### 2.3 시간 함수 성능 (NFR1.1)

- 고정 시드로 인텐트 2,000개(실행 15, 사건 40)를 만들고, 순수 함수 호출만 잰다(`performance.now()` 앞뒤). 로컬 목표 200ms, CI 판정 400ms. 지난 U3 성능 시험과 같은 여유 규칙.
- 알고리즘: 실행마다 이벤트를 한 번 훑어 질문 시각을 정렬(기존 `eventsByRun`), 구간을 시작순 정렬 후 한 번 합침(`mergeIntervals`), 주 나누기는 주 경계 8개를 두 포인터로 훑음 — 전체 O(N log N).

### 2.4 시험 설정 순서 (NFR9.2·9.3)

코드 생성 계획에서 `vitest.config.ts` 변경을 첫 단계로 둔다.

- 정규식: `/^tests\/(u\d+-[a-z-]+)/`.
- `PATH_TARGETS` 모양: `ReadonlyArray<readonly [glob: string, owners: readonly string[]]>`. 범위 실행은 `owners`에 그 단위가 있는 기준만 건다. 값: time-rules → [u4-decisions-time, u10-visual-kit, u11-intent-detail, u12-dashboard-hero, u13-cost-report-charts], u5 ledger → [u5-cost, u12-dashboard-hero, u13-cost-report-charts], u6 rules → [u6-governance], u8 calc → [u8-reports-analytics, u12-dashboard-hero, u13-cost-report-charts], u8 export → [u8-reports-analytics].
- 설정 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`): `pathTargets()`를 범위 인자별로 불러 — u10 범위에서 time-rules 기준이 있음, u4 범위에서도 계속 있음, u10 범위에 u6 rules 기준은 없음, 범위 없음(전체)이면 모든 기준. 이를 위해 `pathTargets`를 인자(범위 목록)를 받는 순수 함수로 떼어 내보낸다.
- VisualKit 폴더 줄 커버리지는 범위 실행 결과를 코드 요약에 적고 80% 미만이면 시험을 더한다.

### 2.5 axe 모든 등급 (NFR3.2)

- `tests/e2e/helpers/axe.ts`: `axeViolations(page, label): Promise<string[]>` — `AxeBuilder`로 검사하고 등급 거르기 없이 위반을 "label: 규칙 id (대상 선택자들)" 글자 목록으로 돌려준다. 단언은 하지 않는다.
- 8개 spec은 지금처럼 `findings.push(...await axeViolations(page, '<화면> <테마>'))`로 모은 뒤 마지막에 한 번 `expect(findings).toEqual([])`한다 — 지금의 "모아서 한 번에 보고" 방식과 같은 화면·같은 테마·같은 횟수(확인 수 유지).
- 처음 드러나는 minor·moderate 위반: 이 단위에서 고친다. 한 화면의 구조(배치·부품 교체)를 바꿔야 고칠 수 있는 위반은 그 화면을 맡은 뒤 단위(U11~U14)로 넘기지 않고, 목록(화면, 규칙 id, 이유)으로 요청자에게 보고해 이 단위 안에서 어떻게 할지 정한다. 위반이 20건을 넘으면 고치기 전에 먼저 그 목록을 보고한다.

### 2.6 진입 묶음 한도 (NFR10.1·10.3)

- `check-bundle.mjs`에 이미 있는 순수 함수 `staticReach`(진입에서 정적으로 닿는 묶음)를 써서, 진입(`index.html`, `isEntry`)의 `staticReach` 전체 묶음의 `file`과 각 묶음의 `css` 배열 파일의 gzip 크기를 합친다. 지연 묶음(`dynamicImports`로만 닿는 것)은 넣지 않는다(기존 `markdown`·`report-export` 150KB 검사는 그대로).
- 비교는 기존 `checkChunks` 안의 새 검사 하나로 두고 `ENTRY_GZIP_LIMIT`와 비교한다. gzip 설정은 기존 코드와 같은 level 9이고, 기준값도 같은 함수로 잰다.
- `ENTRY_GZIP_LIMIT` = U10 코드 생성 첫 단계에서 변경 전 빌드로 잰 합계 + 30,720. 상수 옆 주석에 측정 날짜·커밋을 적는다.
- 단위 시험(기존 check-bundle 시험 파일에 더함): 한도 안 → 통과, 한도 초과 → 실패, 지연 묶음은 합계에 안 들어감, 정적 묶음의 css가 합계에 들어감.

## 3. 공유 자원

| 자원 | 같이 쓰는 단위 | 바꿀 때 규칙 |
|---|---|---|
| 색 정의 목록·CSS | U9, U11~U14 | 뜻을 더하는 것은 U10 계약(C25) 변경, 값은 일치 시험이 지킴 |
| time-rules | U4(기존), U11~U13 | 기존 결과 무변경(NFR7.1) |
| `vitest.config.ts`, `eslint.config.js`, `check-bundle.mjs` | 모든 단위 | 나중 단위가 먼저 들어간 `main` 위에서 다시 검사(unit-of-work-dependency.md 규칙) |
