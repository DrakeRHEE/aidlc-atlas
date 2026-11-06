# 성능 요구사항 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/functional-design/{rules.md BR95.1~BR98.1, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1 화면 이동 1초·대시보드 첫 표시 3초, NFR10 진입 묶음·차트 화면 나눠 불러옴), `inception/contract-design/contract-summary.md`(C21~C23), `construction/u9-traceability/code-generation/code-summary.md`(진입 묶음 700,015B, 한도 709,610B, 여유 9,595B), 지난 U8 규모 시험(`tests/u8-reports-analytics/server/{scale.test.ts, real-scale.test.ts}` — 인텐트 2,000개, 첫 요청 2초·같은 스냅샷 1초, analytics 캐시 있음 100ms).
>
> 세부 NFR 번호는 U13 몫 x.41~x.50을 쓴다. 모자라면 가까운 항목에 문장을 더한다.

## 시험 데이터와 재는 범위

- **데이터**: 지난 U8 real-scale 시험의 실제 구성(`tests/u8-reports-analytics/fixtures/u8-setup.ts`의 `u8App` — 진짜 U3·U4·U5, 지난 U5 `synthWorld` 인텐트 2,000개·감사 항목 약 20,000건)을 바탕으로, U13 도우미가 감사 항목을 인텐트당 30건(총 약 60,000건, 7일 × 24시에 고르게 + 업무 시간에 몰리게 섞음)으로 늘리고 단계 끝난 날을 지금 기준 400일 안에 흩는다(daily 366일이 채워지게). 지어낸 값.
- **U4·U5는 진짜 구현**이다(U12처럼 대역이 아님) — trend가 부르는 U5 summary 열 번이 1.5초에 들어간다. 첫 요청(U4 색인·U5 묶음 만들기)은 재는 범위 밖이고 예열 한 번이 그것을 치른다.
- **기간**: trend·activity는 지난 보고 기본 기간(지난주)과 8주, daily는 from·to 둘 다 준 366일.
- **재기**: 서버 = fastify inject 시작부터 응답 본문까지. 예열 1회 뒤 5회 중앙값(캐시 없음은 매번 캐시를 비움 — 시험 문 `clearCache()`). 화면 = 페이지 안 `performance.now()` + MutationObserver(구간은 각 줄에). `CI=true`면 모든 한도 두 배.
- **전환 기준**: 코드 생성 첫 측정에서 trend 캐시 없음이 1.5초를 넘으면 주별 값을 열 번 summarize 대신 한 번 훑어 주 칸에 나눠 담는 방식으로 바꾼다(한도는 그대로).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.41 | `/reports/trend`: 인텐트 2,000개에서 캐시 없음 로컬 1.5초(CI 3초), 같은 키 캐시 있음 100ms(CI 200ms) 이하. 계산은 지금·직전·8주 열 기간의 summarizePeriod — U4 색인·U5 묶음은 이미 만들어진 상태에서 잰다(첫 요청 비용은 지난 U8 규모 시험이 잼) | node 규모 시험 |
| NFR1.42 | `/reports/activity`: 캐시 없음 로컬 500ms(CI 1초), 캐시 있음 50ms(CI 100ms). 감사 항목 시각 한 번 훑기 + 칸 계산 | node 규모 시험 |
| NFR1.43 | `/cost/daily`: 366일 기간에서 로컬 200ms(CI 400ms) 이하(U5 묶음 만들어진 상태). 단계 비용 한 번 훑어 날짜 Map에 더함 | node 규모 시험 |
| NFR1.44 | 화면: 비용 화면·보고 화면을 연 뒤 지연 묶음과 차트가 그려질 때까지 1초(CI 2초) 이하(샘플 모드). 기간을 바꾼 뒤 차트가 새 값으로 바뀌기까지 1초 이하 | 끝-끝 시험 |
| NFR1.45 | 화면 그리기: 응답이 도착한 순간(fetch 대역이 아닌 실제 응답 — `page.waitForResponse` 시각)부터 히트맵 168칸 또는 선 그래프 366점이 문서에 다 생길 때까지(MutationObserver) 각각 100ms(CI 200ms) 이하, 3회 중앙값. 지켜지지 않으면 LineChart는 점 수를 줄이지 않고 측정 구간을 첫 그려짐까지로 바꾼 이유를 코드 요약에 남긴다 | 끝-끝 시험 |
| NFR10.41 | 진입 묶음: U13 몫 어림 1.5~2.5KB, 상한 3KB(여유 9,595B 중 나머지 약 6.5KB는 U14 몫으로 남김). 3KB를 넘으면 새 문구를 지연 묶음으로 옮김(BR98.1). 차트 조각 `cost-charts`·`report-charts`는 진입에서 dynamicImports로만 닿음 — `check:bundle` 새 검사. 합계는 `ENTRY_GZIP_LIMIT`(709,610B) | `npm run verify` 묶음 검사, 코드 요약 |
| NFR10.42 | 지연 묶음 크기: 조각 이름은 `vite.config.ts` `codeSplitting.groups`(지난 markdown·report-export와 같은 방식)로 `cost-charts`·`report-charts`를 붙인다. 한도는 "그 조각 + 그 조각이 정적으로 끌고 오는, 진입이 닿지 않는 조각들의 합"(지난 report-export 전체 경로 검사와 같은 정의): `cost-charts` 경로 150KB(gzip) 이하, `report-charts` 경로는 첫 측정값 + 50% 여유로 조여 상수로 둔다(상한 50KB). `check-bundle.mjs`에 조각별 한도 상수를 따로 둔다. `cost-charts`가 150KB를 넘으면 도넛과 선을 조각 둘로 나눈다 | `check:bundle` |

## Assumptions & Open Questions

- [assumption] trend의 캐시 없음 1.5초는 열 기간 summarizePeriod가 각각 지난 U8 summary와 같은 비용(같은 스냅샷 1초 한도 안, 실제 수십~수백 ms)이라는 어림이다. 코드 생성이 재서 넘으면 주별 계산을 한 번 훑기로 묶는 방식으로 바꾼다(한도는 그대로).
- [assumption] Cloudscape PieChart·LineChart의 gzip 크기는 아직 재지 않았다(이 프로젝트 첫 사용). 150KB 안을 가정하고 코드 생성 첫 단계에서 잰다.
