# 단위 시험 안내 — u46-empty-states

## 러너·설정

지금 쓰는 Vitest와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다.

- 자리 표·문구 표 시험은 U28 시험 두 파일(`tests/u28-visual-polish/server/{empty-state-places,empty-state-messages}.test.ts`)이고 **server 프로젝트**(node)에서 돈다. 이 단위는 새 server 시험 파일을 만들지 않는다.
- 화면 시험 `.test.tsx`는 **web 프로젝트**(jsdom + Testing Library)에서 돈다. 새 시험은 `tests/u46-empty-states/web/`에 둔다. `vitest.config.ts` web include에 한 줄을 더한다(계획 Step 1).
- e2e는 `tests/e2e/u46-empty-states/`에 둔다(Chromium channel, 샘플 모드).
- jsdom은 외부 CSS를 계산하지 않는다. 그래서 대비와 제목 순서 같은 접근성은 e2e axe(라이트·다크)에서 단언한다.

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project web tests/u46-empty-states
npx vitest run --project server tests/u28-visual-polish/server/empty-state-places.test.ts tests/u28-visual-polish/server/empty-state-messages.test.ts
npx playwright test tests/e2e/u46-empty-states
```

첫 시험을 쓰기 전에 첫 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다(include 등록 확인). e2e는 `playwright.config.ts`가 직접 `npm run build`를 한다.

경로 커버리지: 이 단위가 소유하는 PATH_TARGETS 경로는 없다(57 그대로). 이 단위가 고치는 `src/web/app-shell/empty-states/empty-state-places.ts`는 u28 소유이므로 소유 단위 시험만으로 잰다.

```bash
npx vitest run --coverage tests/u28-visual-polish
```

`empty-state-places.ts`가 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 묶음 측정

```bash
npm run build
node scripts/check-bundle.mjs
npx -y node@22 scripts/check-bundle.mjs
```

판정은 Node 22 숫자다. 진입(+900B 목표, 한도 709,610B), `empty-states path` 줄(4,096B, 절반·다 넣은 뒤 두 번), 다른 지연 청크 다섯 줄을 본다.

## 코드 생성 중의 회귀 확인

대상은 `functional-spec.md` 5절 목록의 파일이다.

```bash
npx vitest run tests/u4-decisions-time/web tests/u11-intent-detail/web tests/u21-polish-spread/web tests/u13-cost-report-charts/web tests/u6-governance/web tests/u16-plugin-adoption/web tests/u1-walking-skeleton/web tests/u3-hierarchy-people/web tests/u28-visual-polish tests/u37-style-foundation tests/u8-reports-analytics/web tests/u5-cost/web
npx playwright test tests/e2e/u11-intent-detail tests/e2e/u21-polish-spread tests/e2e/u13-cost-report-charts tests/e2e/u6-governance tests/e2e/u28-visual-polish
```

## 예상 시험 (약 38 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| web/intent-detail.test.tsx | 그래프, 간트, 타임라인, 산출물: test id 안의 `empty-state`/`empty-state-fallback`, 제목 = 지금 문구 | ~5 |
| web/reports.test.tsx | 병목 두 표(`<표 id>-empty`), 품질, 조직 비교, 규칙, 확산, 히트맵 | ~7 |
| web/cost.test.tsx | 몫 막대 둘, 도넛 둘, 일별 | ~5 |
| web/governance.test.tsx | 문서(두 키), 카탈로그, 폴더 없음·카드 없음, 도입, 상태 프로젝트 둘, 사내 상태, 버전, 링크 둘(S5) | ~8 |
| web/orgs-project.test.tsx | 미분류 없음 ✓ + "좋은 상태", 지정 없음, 프로젝트 요약, 팀 없음 | ~5 |
| web/explorer.test.tsx | 인텐트 목록 두 키, 기록 없음, h1 하나·h2 없음(S6) | ~4 |
| web/lazy-states.test.tsx | S4 늦춘 청크 → fallback → kit, 실패 → fallback 남음·다른 자리 그대로·콘솔 인자 셋, 쪽 범위 밖 그대로 | ~4 |
| e2e: empty-states.spec.ts | 닿는 자리 × 라이트·다크 axe 0건(`empty-state`·`empty-state-title`을 기다린 뒤), 링크 둘, 조직 탐색 h1 | ~6 |

U28 시험 두 파일에는 새 자리·문구의 기대값을 더한다(위 수와 별도, 단언 수는 늘 뿐 줄지 않음).

## 커버리지 목표

- `empty-state-places.ts`: PATH_TARGETS 95%, 소유 `u28-visual-polish`. 소유 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 화면 시험은 각 화면의 빈 응답을 `apiGet` 가짜나 부품 속성으로 만든다. 청크 늦춤·실패는 U28 시험이 쓰는 청크 가짜 방식을 따른다.
- 청크가 온 뒤를 보는 시험은 `empty-state`가 나타날 때까지 기다린다(`findByTestId`). 청크 전을 보는 시험은 `empty-state-fallback`을 본다.
- e2e는 샘플 모드 데이터와 `page.route` 가짜 응답만 쓴다. 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`·`settings.ts`)를 쓴다.
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델을 부르지 않는다.
