# 단위 시험 안내 — U10 공통 시각 부품

> 입력: `code-generation-plan.md`(Step 1~21, Testing Contract test-after·standard), `nfr-requirements/tech-stack-decisions.md`(NFR1.1, NFR9.1~9.3), team.md Testing Posture.

## 시험 도구와 설정

- Vitest 4개 프로젝트(지금 그대로): U10 시험은 **server**(node: 색 일치·대비·CSS, 시간 함수, 성능, 형식, 설정, 경계 린트, 묶음 검사)와 **web**(jsdom + Testing Library: 부품) 프로젝트에 들어간다. Step 1에서 두 프로젝트의 `include`에 `tests/u10-visual-kit/...` 글롭을 더한다.
- 끝-끝: Playwright(chromium) + `@axe-core/playwright`, 공용 도우미 `tests/e2e/helpers/axe.ts`(Step 16).

## 이 단위 시험 돌리기

시험 실행기 확인(Step 2, 첫 시험 파일 전에 돌릴 수 있음):

```bash
npx vitest run tests/u10-visual-kit
```

U10 시험 전부(Step 19):

```bash
npx vitest run tests/u10-visual-kit
```

U10 범위 커버리지(따로 — 이 명령만 커버리지 기준으로 끝날 수 있다):

```bash
npx vitest run tests/u10-visual-kit --coverage
```

U10이 바꾸는 끝-끝(색 변수 확인과 axe 도우미가 들어간 U1 spec):

```bash
npx playwright test tests/e2e/u1-walking-skeleton
```

## 기대 커버리지

- **`src/shared/time-rules/**` 95%**(경로별 기준, 소유자 목록에 u10 포함): U10 범위 커버리지 명령이 확인한다.
- **전체 80%**(프로젝트 기준): Build and Test가 전체 시험으로 확인한다. U10 범위 실행에서 이 기준만으로 0이 아닌 값으로 끝나고 선택된 시험이 모두 통과했다면, 그것은 실패한 시험이 아니라 결과에 그렇게 적는다.
- **VisualKit 폴더**(`src/web/app-shell/visual/**`): 경로별 기준은 없다. 범위 실행의 줄 커버리지를 코드 요약에 적고 80% 미만이면 시험을 더한다(NFR9.3).

## 시험 양 (Standard: 부품마다 5~8개)

| 파일 | 수 |
|---|---|
| `tests/u10-visual-kit/server/semantic-colors.test.ts` | 8 |
| `tests/u10-visual-kit/server/time-rules-additions.test.ts` | 14 |
| `tests/u10-visual-kit/server/time-rules-perf.test.ts` | 1 |
| `tests/u10-visual-kit/server/format.test.ts` | 6 |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 5 |
| `tests/u10-visual-kit/server/lint-boundaries.test.ts` | 6 |
| `tests/u10-visual-kit/server/check-bundle-entry.test.ts` | 4 |
| `tests/u10-visual-kit/web/{sparkline,trace-gauge,status-badge,decision-kind-badge,hero-metric-card,avatar-skeleton}.test.tsx` | 6+5+5+5+7+5 |
| `tests/e2e/u1-walking-skeleton/skeleton.spec.ts`에 더함 | 1 |

## 대역(mock)과 시험 데이터

- 대역은 거의 없다: 순수 함수와 부품이라 실제 입력을 넣는다. 부품 시험은 앱 틀의 `ShellProvider`(언어·테마)를 시험용으로 감싼다(기존 web 시험의 setup 그대로).
- 시간 함수 시험은 `now`를 인자로 넘긴다(시계 대역 없음). 시간대는 고정 이름(Asia/Seoul, America/New_York, America/Santiago).
- 성능 시험 데이터는 고정 시드로 만든 지어낸 실행·사건(사람 이름 없음).
- 색 일치 시험이 읽는 실제 파일은 설치본 `node_modules/@cloudscape-design/components/internal/base-theme/styles.scoped.css`뿐이다. 실제 사내 데이터는 쓰지 않는다(project.md).
