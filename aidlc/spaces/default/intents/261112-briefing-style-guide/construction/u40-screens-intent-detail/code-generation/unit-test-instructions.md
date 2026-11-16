# 단위 시험 안내 — u40-screens-intent-detail

## 러너·설정

지금 쓰는 Vitest(server·web)와 Playwright를 그대로 쓴다. 새 러너와 새 의존은 없다. 이 단위에는 perf 시험이 없다(화면 시간 한도는 기존 시험과 e2e가 본다).

- 순수 파일 시험(`phase-progress.ts`, `axis-ticks.ts`), CSS 나누기 시험, 문구 쌍 시험은 **server 프로젝트**(node)의 `.test.ts`다. 파일은 `tests/u40-screens-intent-detail/web/`에 두고, `vitest.config.ts` server include에 `tests/u40-screens-intent-detail/web/**/*.test.ts`를 더한다(U27 선례).
- 화면 시험은 **web 프로젝트**(jsdom + Testing Library)의 `.test.tsx`다. web include는 `*.test.tsx`를 이미 찾는다.
- e2e는 `tests/e2e/u40-screens-intent-detail/`에 둔다.
- 간트 지연 자리 시험은 실패하는 `load`를 주입한다(U37 `lazy-decision-graph.test.tsx` 선례). 청크를 기다리는 화면 시험은 `findBy*`를 쓴다.
- 지렛대·추적 칸 시험은 C40·C15 응답을 가짜 `fetch`로 준다(기존 U9·U24 시험 도우미).

## 이 단위 시험 실행 (단위 한정 명령)

```bash
npx vitest run --project server tests/u40-screens-intent-detail
npx vitest run --project web tests/u40-screens-intent-detail
npx playwright test tests/e2e/u40-screens-intent-detail
```

첫 시험을 쓰기 전에 앞의 두 명령이 빈 폴더에서 "no test files"로 끝나는지 확인한다. 첫 `.ts`·`.tsx` 시험을 쓴 뒤 각각 잡히는지 다시 본다. e2e는 `playwright.config.ts`의 첫 서버(4781)가 `npm run build`를 한다.

경로 커버리지는 아래 명령으로 잰다. 이 단위가 소유하는 PATH_TARGETS 두 곳은 `src/web/app-shell/visual/phase-progress.ts`, `src/web/u4-decisions-time/graph/axis-ticks.ts`다.

```bash
npx vitest run --coverage tests/u40-screens-intent-detail
```

이 단위가 고치지만 다른 단위가 소유하는 경로는 그 소유 단위 시험만으로 잰다.

```bash
npx vitest run --coverage tests/u17-gantt-plugin-stages   # gantt-groups.ts
npx vitest run --coverage tests/u9-traceability           # tree-model.ts
npx vitest run --coverage tests/u24-value-dashboard       # insights-view.ts
npx vitest run --coverage tests/u18-metric-cards-dashboard # MetricCard.tsx
```

각 경로가 95% 이상이어야 한다. 단위 한정 실행에서 전체 80% 임계값만 실패하면 시험 실패가 아니다. 그 사실을 결과와 함께 적는다.

## 코드 생성 중의 회귀 확인

```bash
npx vitest run tests/u1-walking-skeleton tests/u2-ingestion tests/u4-decisions-time tests/u6-governance tests/u7-demo tests/u9-traceability tests/u10-visual-kit tests/u11-intent-detail tests/u13-cost-report-charts tests/u14-polish-fixes tests/u17-gantt-plugin-stages tests/u18-metric-cards-dashboard tests/u19-explorer-master-detail tests/u20-trace-chain tests/u24-value-dashboard tests/u26-trace-before tests/u27-feed-graph tests/u32-anomalies tests/u37-style-foundation tests/u38-shared-components tests/u46-empty-states tests/u40-screens-intent-detail
npx playwright test tests/e2e/u1-walking-skeleton tests/e2e/u3-hierarchy-people tests/e2e/u4-decisions-time tests/e2e/u6-governance tests/e2e/u7-demo tests/e2e/u9-traceability tests/e2e/u11-intent-detail tests/e2e/u14-polish-fixes tests/e2e/u17-gantt-plugin-stages tests/e2e/u18-metric-cards-dashboard tests/e2e/u19-explorer-master-detail tests/e2e/u21-polish-spread tests/e2e/u24-value-dashboard tests/e2e/u27-feed-graph tests/e2e/u32-anomalies tests/e2e/u38-shared-components tests/e2e/u46-empty-states tests/e2e/u40-screens-intent-detail
```

## 예상 시험 (약 70 + e2e 1명세)

| 파일 | 내용 | 수 |
|---|---|---|
| web/phase-progress.test.ts | 다섯 순서, 대소문자·공백, 다섯 밖 버림·개수, 없음 = Skipped, 모르는 상태 = Pending, 빈 맵, 간트 묶음과 같은 맞춤 | ~8 |
| web/axis-ticks.test.ts | 눈금 셋 위치, 48시간 이상 날짜, 미만 시각, 날짜 바뀜 날짜+시각, `title`, 겹침이면 ½만, ko·en | ~8 |
| web/css-split.test.ts | 진입 CSS에 간트 전용 클래스 없음, 툴팁·피드 클래스 있음 | ~2 |
| web/messages.test.ts | 새 문구 ko·en 쌍, 자리 채움 이름, 지운 키 없음 | ~3 |
| U9 tree-model 시험(옮김) | `summaryCell` top·rest·not-yet·unknown | 기존 수 이상 |
| U24 insights-view 시험(더함) | `leverageCell` 있음·없음·0 이하·형식 | ~4 |
| U18 MetricCard 시험(더함) | metric 클래스, 숫자 span의 test id, 단위 형제, 두 줄 자리, 속성 없음 = 지금 DOM | ~5 |
| web/header.test.tsx | 칸 넷·순서·값, 단계 띠 다섯·글자·화면 읽기 하나·색 토큰, classic, 빈 맵, 다섯 밖 없음, ko·en | ~8 |
| web/summary-kpi.test.tsx | 칸 수·순서(등록), 칸마다 상태, 숫자·단위, 두 줄 자리, 참여자, 지렛대·규모 나뉨, C40 1회, 추적 라벨 링크, not-yet, 다시 시도 포커스, 버전 줄 | ~14 |
| web/gantt.test.tsx | 지연 자리 상태·포커스, 머리 유지, 범례, 아이콘, 표 전환·상태 유지, 기타 중립, 장면 6 실패, 콘솔 | ~10 |
| web/graph-feed.test.tsx | 세로 점선 0·라벨 줄 눈금, 눈금 title, 표 전환, 피드 머리 순서·굵기·배지, 묶음 칩·아이콘 | ~10 |
| e2e: intent-detail.spec.ts | B1~B6, 900px·응답 지연 재기, 키보드 | ~8 |

## 커버리지 목표

- 새 순수 파일 둘: PATH_TARGETS 95%, 소유 `u40-screens-intent-detail`. 이 단위 시험만으로 95% 이상이고, 실측을 코드 요약에 적는다.
- 공유 경로(이미 PATH_TARGETS에 있는 것): 소유 단위 시험만으로 95% 이상이다. 소유 목록은 바꾸지 않는다.
- 프로젝트 전체 줄 커버리지 80%는 Build and Test가 전체 시험으로 확인한다.

## 모킹·시험 데이터

- 시험 데이터는 데모 데이터와 지어낸 응답뿐이다. 실제 사내 데이터를 쓰지 않는다.
- e2e는 `page.route`로 C40(지렛대)·C15(추적) 응답을 500·없음·늦은 응답으로 바꾸고, `**/assets/gantt-*.js`를 잠시 붙잡는다. 언어·테마는 `GET /settings` 가짜 응답과 `PUT /settings` 가로채기로 바꾼다(U39 명세 방식). 4781 서버의 설정은 바뀌지 않는다.
- 기존 공용 헬퍼(`watchProblems`·`ensureNavigationOpen`·`axe.ts`)를 쓴다. `chooseSetting`은 쓰지 않는다(서버 설정을 바꾸기 때문).
- 기존 시험의 기대값을 옮길 때는 단언 수를 유지하고 이유를 코드 요약에 적는다.
- 시험과 CI는 바깥 모델·네트워크를 부르지 않는다.
