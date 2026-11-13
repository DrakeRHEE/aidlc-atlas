# 성능 요구 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/functional-design/functional-spec.md`(1절 흐름, 5절 메모리 목록), `rules.md`(BR326.1 counts, BR327.1), `inception/requirements-analysis/requirements.md`(NFR1, NFR8), `inception/contract-design/contract-summary.md`(C48), 코드 지식 베이스 `technology-stack.md`, 선례 `tests/u23-value-server/server/perf/value-insights.perf.test.ts`(2,000 인텐트 세계, 중앙값, CI ×2), 확정 팀 관행(Testing Posture — 시간 시험은 perf 프로젝트, 한도를 올리지 않고 측정을 안정시킴).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.321 | `GET /api/v1/anomalies`(조직·스페이스·인텐트)는 2,000 인텐트 규모에서 cold 1,000ms·warm 300ms 이하다(NFR1). cold의 정의는 U23 선례와 같다. 이 단위의 목록을 비운 뒤의 요청이고, 재료 모으기(문 호출)·판정·걸러내기·직렬화를 모두 포함한다. U4·U5·U9 문의 자기 슬롯은 첫 요청이 채운 상태 그대로다. 문 슬롯 만들기는 그 문 단위의 성능 요구(각 단위 perf 시험)가 이미 재고 있다. warm은 같은 스냅샷의 다음 요청이다. cold 1,000ms 안에서 판정 몫은 100ms(NFR1.322)이고, 나머지가 문 호출·걸러내기·직렬화다. 모든 슬롯이 빈 맨 첫 요청의 시간은 판정하지 않고 시험 로그에만 적는다(U23과 같음). | perf 프로젝트 시험 한 파일. U23의 2,000 인텐트 세계(`tests/u23-value-server/fixtures/insights-world.ts`의 `heroWorld`와 실제 문)를 쓴다. 한 번 예열한 뒤 5회 재서 중앙값을 한도와 비교한다. cold는 회마다 `clearMemo()`로 이 단위의 목록만 비운다. CI에서는 ×2 |
| NFR1.322 | 순수 판정 `detectAnomalies`는 2,000 인텐트 입력에서 100ms 이하다. 재료 모으기와 걸러내기를 뺀 시간이다. | 같은 perf 파일 안의 따로 잰 구간 |
| NFR1.323 | 응답 크기: 2,000 인텐트 세계의 조직 응답은 1 MB 이하다(U23 선례). 대시보드 개수는 `counts`·`total`만 쓰고, 목록 그리기를 하지 않는다. | perf 파일에서 응답 바이트 단언 |
| NFR1.324 | 기존 화면 한도가 그대로다. 대시보드 첫 표시 3초, 화면 이동 1초, perf 프로젝트 기존 6파일이다. 특이점 자리는 화면을 막지 않는다. 지연 청크와 자기 요청으로 따로 뜨고, 그동안 불러오는 중 줄이 보인다. | 기존 perf·e2e 녹색, 자리 e2e(불러오는 중 → 목록) |
| NFR8.321 | 진입 묶음은 CI 숫자로 709,610B 이하다. 이 단위의 진입 몫은 +600B 이하다. 진입에 들어가는 것은 세 자리(팀 상세, 요약 탭, 대시보드 개수)의 등록과 자리 경계(LazyPlace 감싸개와 `import()` 경로)뿐이다. 근거는 추정이다. 자리 하나에는 감싸개 컴포넌트 이름, `import()` 한 줄, 불러오는 중·실패 문구 키, testid가 들고, 이것이 gzip 뒤 약 200B 이하라고 보아 세 자리면 600B 이하다. U30 기록에는 자리 하나의 진입 몫을 따로 잰 값이 없다. 그래서 NFR Design에서 흉내로 재고, 코드 생성에서 실측한다. 넘치면 문구를 청크로 옮긴다. 지금 여유는 7,822B(U37 뒤, Node 22)이므로 한도와는 거리가 멀다. | `npm run build` 뒤 check-bundle(Node 26·22) 전/후. 코드 요약에 적는다 |
| NFR8.322 | 새 지연 청크 `anomalies`(목록·개수 부품, 문구)는 청크 하나이고 dynamicImports로만 닿는다. 경로 한도의 시작값은 16,384B이고, 실측 뒤 코드 요약에 적는다. | check-bundle 청크 조건과 경로 줄 |

## 메모

- 메모리의 조직 목록은 하나만 둔다. 키는 스냅샷 id와 기준 시각이다(functional-spec 5절). 새 스냅샷이 오면 비우므로 warm 300ms는 이 목록 덕이다. cold는 재료 모으기(U4·U5·U9 문의 슬롯이 이미 데워져 있지 않을 수 있음)를 포함한다.
- 시간 시험은 perf 프로젝트에 두고, 한 번에 한 파일씩 돈다(팀 관행). 흔들리면 한도를 올리지 않고 측정을 안정시킨다.
