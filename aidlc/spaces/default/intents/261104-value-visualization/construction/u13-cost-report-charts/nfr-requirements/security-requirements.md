# 보안 요구사항 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/functional-design/{rules.md BR95.1·BR96.1·BR97.1, frontend-components.md}`, `inception/requirements-analysis/requirements.md`(NFR2, NFR4, NFR5, NFR11), `inception/contract-design/contract-summary.md`(C21~C23), 지금 코드 `src/server/u5-cost/routes.ts`·`src/server/u8-reports-analytics/routes.ts`(querystring 스키마 + attachValidation, INVALID_INPUT), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`.
>
> 새 표면: 읽기만 하는 경로 셋. 새 파일 읽기 없음 — 이미 읽은 스냅샷의 U4·U5·U8 값만 쓰므로 NFR2의 파일 크기 상한·경로 안전 규칙은 이 단위에 해당하지 않는다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.41 | 입력 검사: `/cost/daily`는 level·key·from·to만(지난 /cost/summary 검사 + from·to 둘 다 주었는데 366일 넘으면 400), `/reports/trend`는 from·to·timeZone만, `/reports/activity`는 from·to·timeZone·humanOnly만(boolean 글자 "true"·"false"만). 모르는 쿼리 400, details.fields 이름만(값 되돌리지 않음), 다른 시간대 400 | 경로 시험 |
| NFR2.42 | 응답 내용: 수·날짜·모델·에이전트 이름(지난 /cost/summary가 이미 주는 것)만. 사람 이름·이메일·personId·인텐트 이름 없음. cache-control no-store(세 경로 모두) | 경로 시험 |
| NFR2.43 | 화면: 모델·에이전트 이름은 Cloudscape 차트의 글자(범례·툴팁·aria)로만 들어가고 HTML로 해석하지 않는다. 히트맵·증감·스파크라인 글자는 React 글자. CSP·바인딩 그대로, 새 외부 자원 없음(차트는 SVG) | 화면 시험(마크업 글자 모델 이름), 끝-끝 CSP 0건 |
| NFR2.44 | 로그: 지난 http-boundary·report 줄 규칙(경로 틀·상태·ms·수만). 쿼리 값·이름 없음 | 경로 시험 |
| NFR4.41 | 시험 데이터는 지어낸 값. 샘플 데이터는 바꾸지 않는다 | 코드 리뷰, 지난 저장소 검사 |
| NFR5.41 | 조회 전용: 새 경로와 계산은 읽기만 | ESLint(서버 단위 쓰기 금지 — 지난 규칙) |
| NFR11.41 | 경계: U8 `calc/inputs.ts`는 U8 안에서만 쓰이고(ReportsAnalytics·ValueMetrics), U5 화면은 U8을, U8 화면은 U5를 가져오지 않는다. 지연 묶음 진입 파일은 자기 단위 폴더 안 | ESLint, 경계 린트 시험 |
