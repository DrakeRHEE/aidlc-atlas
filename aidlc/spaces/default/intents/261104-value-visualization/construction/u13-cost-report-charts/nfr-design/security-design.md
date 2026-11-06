# 보안 설계 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-requirements/security-requirements.md`(NFR2.41~NFR2.44, NFR4.41, NFR5.41, NFR11.41), `observability-requirements.md`(NFR2.45), `construction/u13-cost-report-charts/functional-design/{rules.md, frontend-components.md}`, 지금 코드 `src/server/u5-cost/routes.ts`·`src/server/u8-reports-analytics/routes.ts`(querystring 스키마 + attachValidation, ReportInputError, `run()`), `eslint.config.js`(서버 단위 블록, U8 `calc/**` 시계 금지, 웹 블록, `react/no-danger`).

## 1. 경로 입력 (NFR2.41)

- `/cost/daily`: 지난 `/cost/summary` 스키마에서 `page`를 뺀 것(level enum, key maxLength 4096, from·to date 형식). U5 경로는 모르는 쿼리 이름을 400이 아니라 버린다(지난 `removeAdditional` 그대로 — U8 경로와 다름을 명시). from·to 둘 다 있고 366일 넘으면 400(field `to`). 모르는 key 404.
- `/reports/trend`·`/reports/activity`: 지난 `periodQuery` 스키마 + activity는 `humanOnly: { type: string, enum: ['true','false'] }`. 다른 시간대 400(지난 checkPeriodQuery). 400은 details.fields 이름만.
- 세 경로 모두 `reply.header('cache-control', 'no-store')`(U8 `/metrics/hero`와 같은 방법 — U5 경로에는 처음 거는 것).

## 2. 응답·로그 (NFR2.42, NFR2.44, NFR2.45)

- 응답 타입(`src/shared/contracts/`)은 날짜·수·금액 글자만. 모델·에이전트 이름은 도넛이 지난 summary 응답에서 가져오므로 새 경로에는 없다.
- trend·activity는 지난 U8 `run(kind, req, work)`로 감싸 report-built·report-slow·report-invalid-input·report-retry-exhausted 줄을 같은 모양으로(kind만 trend·activity). daily는 http 경계 줄만(지난 U5 경로에 요청별 줄이 없음 — `cost-built`·`cost-slow`는 묶음 만들기 줄).

## 3. 화면 (NFR2.43)

- Cloudscape 차트는 이름을 글자로 그린다(범례·툴팁·ariaLabel). 히트맵·증감·스파크라인은 React 글자. `dangerouslySetInnerHTML` 없음(ESLint `react/no-danger`).
- 지연 import 경로는 고정 글자(`import('./charts/CostCharts.tsx')`) — 요청 값으로 경로를 만들지 않는다.

## 4. 경계 (NFR5.41, NFR11.41)

- `calc/inputs.ts`(최소 구조 타입 `TimelineSource`를 자기 안에 둠 — index.ts 타입 import 없음)는 `src/server/u8-reports-analytics/calc/` 안이라 지난 `calc/**` 블록(시계 금지)과 U8 서버 블록(쓰기 fs·네트워크 금지, U4는 index.ts로만)을 그대로 받는다 — intentsOf·auditTimesOf는 시계를 읽지 않으므로 맞다.
- U5 화면 `charts/**`는 U8 화면을, U8 화면 `heatmap/**`·`TrendLine`은 U5 화면을 가져오지 않는다(지난 웹 블록). 경계 린트 시험 `tests/u13-cost-report-charts/server/lint-boundaries.test.ts`: (가) `calc/inputs.ts`에서 `Date.now()` → 오류, (나) U5 `charts/`에서 U8 화면 가져오기 → 오류, (다) U8 `heatmap/`에서 U5 화면 → 오류.

## 5. 시험 데이터 (NFR4.41)

`charts-world.ts`는 지어낸 값만 만들고 저장소에 기록 파일을 쓰지 않는다. 샘플 데이터는 바꾸지 않는다.
