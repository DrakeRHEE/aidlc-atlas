# 단위 시험 안내 — u41-screens-reports-cost

## 러너·설정

지금 쓰는 Vitest(server·web)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다. 이 단위에는 perf 시험이 없다. 비용 차트 1초·히트맵 100ms(NFR1.44·1.45, NFR1.411)는 기존 시험과 e2e가 본다.

- **server 프로젝트**(node)의 `.test.ts`: 순수 파일 시험(`cost-view.test.ts`), 대비 시험(`contrast.test.ts`), 문구 쌍 시험(`messages.test.ts`). 파일은 `tests/u41-screens-reports-cost/web/`에 두고, `vitest.config.ts` server include에 `tests/u41-screens-reports-cost/web/**/*.test.ts`를 더한다(U40 선례).
- **web 프로젝트**(jsdom + Testing Library)의 `.test.tsx`: 화면 시험. web include에 `tests/u41-screens-reports-cost/web/**/*.test.tsx`를 더한다.
- e2e는 `tests/e2e/u41-screens-reports-cost/`에 둔다.
- 비용 지연 자리 시험은 실패하는 `load`나 끝나지 않는 `load`를 주입한다(U37 `lazy-decision-graph.test.tsx`, U40 간트 선례). 청크를 기다리는 화면 시험은 `findBy*`를 쓴다.
- 보고·비용 응답은 기존 U5·U8·U13 시험 도우미의 가짜 `fetch`로 준다.
- 그래프 점 글자 시험은 `ShellProvider`가 있는 경우(라이트·다크)와 없는 경우(라이트로 봄)를 함께 돈다.
- 대비 시험은 값을 두 토큰 파일(`semantic-colors.css`, `theme-values.ts`)에서 읽고, 기존 `contrastRatio`를 쓴다(U37 대비 시험 방식).

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u41-screens-reports-cost
npx vitest run --project web tests/u41-screens-reports-cost
npx playwright test tests/e2e/u41-screens-reports-cost
```

첫 시험을 쓰기 전에 앞의 두 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다. 첫 `.ts`·`.tsx` 시험을 쓴 뒤 각각 잡히는지 다시 본다. e2e는 `playwright.config.ts`의 첫 서버(4781)가 `npm run build`를 한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS는 한 곳, `src/web/u5-cost/cost-view.ts`다.

```bash
npx vitest run --coverage tests/u41-screens-reports-cost
```

이 단위가 고치지만 다른 단위가 소유하는 경로는 그 소유 단위 시험만으로 잰다.

```bash
npx vitest run --coverage tests/u13-cost-report-charts   # heat-model.ts, donut-slices.ts
```

`cost-chart-state.ts`·`share-colors.ts` 등 그 밖의 공유 경로가 PATH_TARGETS에 있으면 Step 1에서 소유 단위를 확인해 같은 방식으로 잰다. 각 경로가 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u4-decisions-time tests/u5-cost tests/u7-demo tests/u8-reports-analytics tests/u10-visual-kit tests/u11-intent-detail tests/u13-cost-report-charts tests/u14-polish-fixes tests/u18-metric-cards-dashboard tests/u25-report-chips tests/u27-feed-graph tests/u28-visual-polish tests/u37-style-foundation tests/u38-shared-components tests/u40-screens-intent-detail tests/u46-empty-states tests/u41-screens-reports-cost
npx playwright test tests/e2e/u4-decisions-time tests/e2e/u5-cost tests/e2e/u7-demo tests/e2e/u8-reports-analytics tests/e2e/u11-intent-detail tests/e2e/u13-cost-report-charts tests/e2e/u14-polish-fixes tests/e2e/u18-metric-cards-dashboard tests/e2e/u25-report-chips tests/e2e/u27-feed-graph tests/e2e/u28-visual-polish tests/e2e/u37-style-foundation tests/e2e/u38-shared-components tests/e2e/u46-empty-states tests/e2e/u41-screens-reports-cost
```

## 예상 시험 (약 60 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| web/cost-view.test.ts | `toCents` 반올림, `costShell` 세 갈래(기록 없음·0·가격 모름만 있음), `rankingShare` 소수 한 자리·<0.1%·0%·합계 0 이하·없음·음수·묶음 0~100 | ~10 |
| U13 heat-model 시험(옮김·더함) | `heatStep` 경계 0·20%·20%+1·40%·…·100%, max 0·1·2·3·5·100, `heatStepRanges` 범위·빈 단계 null | 기존 수 이상 |
| U13 donut-slices 시험(바꿈) | 이름 있는 조각 6, 범주 5·6·7·12, 기타 합 = 나머지 합, 센트, 금액 없는 행, `centsOf` 다시 내보냄 | 기존 수 이상 |
| U5 format 시험(더함) | `<synthetic>` ko·en, 비슷한 이름 그대로 | ~2 |
| web/contrast.test.ts | 히트맵 단계 다섯 × 두 모드(배경 ≥ 3.0, 단계 1 ≥ 3.1, 이웃 ≥ 1.3, 단계 3~5 글자 ≥ 4.5), 점 글자 아홉 × 두 모드 ≥ 4.5 | ~4 |
| web/messages.test.ts | 새 문구 ko·en 쌍, 자리 채움 이름, 지운 키 없음 | ~3 |
| web/export-dropdown.test.tsx | 항목 넷·순서, 상황 여섯, 포털 자리·자리 없음, 숨긴 알림 줄 위치, 끝난 뒤 포커스, 다른 탭에서 없음 | ~8 |
| web/report-numbers.test.tsx | 기간 요약 metric·`minColumnWidth`·스켈레톤, 직전 기간 대비 display, 3366% → 크게 늘어남과 정확한 값 | ~4 |
| web/heatmap.test.tsx | `data-step`·채움 변수, 단계별 숫자, title 위치, 포커스 줄, 범례 다섯·범위·해당 없음, 머리 h2, 토글 전환·격자 hidden·포커스 단추, 불러오는 중·실패·빈 상태 토글 없음 | ~10 |
| web/cost-containers.test.tsx | `costShell` 세 갈래 그림, 상태 표 여섯 줄, 기본 도넛·표 전환·함께 안 보임, 청크 실패·불러오는 중에도 비중 표, 제목 h2 하나·비중 표 머리 없음, 자리마다 시험 id, `<synthetic>` 행, Grid 칸 | ~10 |
| web/ranking.test.tsx | 열 순서·고정 열·맥락 보조 줄, 막대 `aria-hidden`·글자, `width` 60%·`overflow-wrap` | ~6 |
| web/mark-text.test.tsx | 라이트·다크·제공자 없음에서 결정 점·묶음 원 글자 fill 변수, 자율 점 그대로 | ~3 |
| U10 vitest-config 시험(바꿈·더함) | PATH_TARGETS 72, U41 한정 실행 include | 기존 수 이상 |
| e2e: reports-cost.spec.ts | B1~B6(보고 1440·다른 탭·비용 기본·표 보기·900 긴 이름·`unpriced-only`), axe 12 | 6 |

## 커버리지 목표

- 새 순수 파일 하나(`cost-view.ts`): PATH_TARGETS 95%, 소유 `u41-screens-reports-cost`. 이 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다.
- 공유 경로(이미 PATH_TARGETS에 있는 것): 소유 단위 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 시험 데이터는 데모 데이터와 지어낸 응답뿐이다. 실제 사내 데이터를 쓰지 않는다. 가짜 응답의 이름(긴 인텐트·맥락·모델 이름, `<synthetic>`)은 지어낸 것이고, 목록을 코드 요약에 적는다(NFR2.415).
- e2e는 `page.route`로 비용 응답(`unpriced-only`, 긴 이름)과, 데모에 다섯 단계가 다 없을 때 활동 응답을 바꾼다. 비용 청크(`**/assets/cost-charts-*.js`)를 잠시 붙잡아 불러오는 중 상태를 볼 수 있다. 언어·테마는 `GET /settings` 가짜 응답과 `PUT /settings` 가로채기로 바꾼다(U39·U40 명세 방식). 4781 서버의 설정은 바뀌지 않는다.
- 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`)를 쓴다. `chooseSetting`은 쓰지 않는다(서버 설정을 바꾸기 때문).
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 내보내기 시험은 지금처럼 파일 받기를 가로채고, 파일을 저장소 안에 남기지 않는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다.
