# 코드 요약 — u23-value-server

> 승인된 17단계 계획을 그대로 구현했다. 아래 "계획과의 편차"에 적은 4건 외에는 계획·설계와 같다.
> 측정값은 전부 이 기계에서 실제로 돌려 얻은 값이다(모든 시험 데이터는 지어낸 값 — NFR4.231).

## 만든 것

새 서버 폴더 `src/server/u10-value-insights/`(계획이 고정한 8파일)와 새 계약 파일 하나:

| 파일 | 성격 | 책임 |
|---|---|---|
| `leverage.ts` | 순수 | 지렛대 배수·available, 직전 8주 비교 델타 4상태(BR211.1·216.1~216.3) |
| `scale.ts` | 순수 | 규모 묶음 조립, 추적 없음 분기, 시험 지표 함께-있거나-없음, 추적 게이지 합(BR212.1~212.3) |
| `savings.ts` | 순수 | 절감 4상태·누적 범위 수식·센트 half-up·근거 6항목(BR213.1~213.3·213.7~213.9) |
| `lead.ts` | 순수 | 리드 조각 5종 성립 판정과 단서 코드(BR214.2~214.5) |
| `assurance.ts` | 순수 | 보증 4항목 집계(실명 승인·지적 처리의 필드 조건, pct 백분율, 분모 0)(BR215.1~215.6) |
| `baseline-store.ts` | 저장 | 기준선 검증(순수)·모드별 구역 조회·저장, 샘플 기본값(BR213.4~213.6) |
| `index.ts` | 조립 | 단위의 문: 캐시 슬롯(조직 1 + 인텐트 LRU 20), 앞 번호 문 각 1회 호출, 스냅샷 일관성 재시도(5회→409), 범위 규칙(BR217.1~217.5) |
| `routes.ts` | 경계 | `GET /value/insights`·`GET·PUT /value/baseline`, 라우트마다 `no-store`, 닫힌 질의·본문, 오류 매핑(C40·C41) |
| `src/shared/contracts/value-insights.ts` | 계약 | C40·C41 모양과 자기 `VALUE_INSIGHTS_REQUIRED_FIELDS` — 기존 계약 파일·기존 필수 필드 목록 불변(NFR7.231) |

바꾼 기존 파일: `src/shared/contracts/index.ts`(새 계약 내보내기 한 줄), `src/server/app-settings/index.ts`(구역 소유자 표에 `baseline`·`baseline-demo` 추가), `src/server/u8-reports-analytics/index.ts`(C44 접점 타입 `CoreMetrics`·`CoreMetricsDoor` 추가), `src/server/u8-reports-analytics/value-metrics/index.ts`(`ValueMetrics.coreMetrics()`·`currentWeekStart()` 추가), `src/server/main.ts`(U8 생성 결과를 변수로 받아 새 단위에 전달 + 라우트 등록, 기준선 저장소에 logger), `eslint.config.js`, `vitest.config.ts`. 검토 대응으로 설계 문서 두 곳도 고쳤다: `functional-design/rules.md`의 BR217.1(키 성분)과 `inception/contract-design/contract-summary.md`의 C40(키 성분·보증 기간·범위 항목 raw)·C41(400 코드·사유).

## 구현 결정 (설계가 코드 계획에 넘긴 것들)

1. **C44 핵심 지표 접점의 실제 지점**(NFR 설계 R-05): `ReportsAnalytics`가 아니라 **핵심 지표 계산부**인 `value-metrics/index.ts`의 `ValueMetrics`에 메서드 `coreMetrics(now?)`를 더하고, 그 응답 타입(`CoreMetrics`·`CoreMetricWindow`)과 문 타입(`CoreMetricsDoor`)을 **U8의 문 `u8-reports-analytics/index.ts`에 선언**했다(ESLint가 U23에 허용하는 유일한 U8 파일). `coreMetrics`는 히어로와 같은 주 창(`heroWeeks`)·같은 계산(`computeWeeks`)·같은 시간 상수(`MS_PER_HOUR`)로 **최근 8주와 직전 8주**의 사람 시간·경과 시간·추적 분자/분모를 준다 — 그래서 지렛대 배수와 히어로 "사람 차례 %"가 어긋날 수 없고(BR211.2), 보증 ①은 기존 추적률 그대로다(BR215.1). 히어로 응답·히어로 캐시·U8 라우트는 건드리지 않았다.
2. **완료 단위 수의 정의**(BR212.1이 "기존 서버 값의 재조합"만 정하고 수식은 열어 둔 부분): 기존 서버에 "완료 단위" 집계가 없어, **기록된 실행이 하나 이상이고 그 단위의 실행이 모두 `approved`인 (인텐트, 단위) 쌍**을 완료로 센다(진행·수정·승인 대기 실행이 하나라도 남아 있으면 세지 않는다). U4 실행 배열 한 번 순회(O(n) — NFR1.239).
3. **보증 ④ 사슬 연결률의 게이지 선택**(BR215.4가 "U9의 기존 집계"만 정함): U9 목록 행의 **상위 FR 게이지**(`topFr.numerator / topFr.denominator`)를 그대로 쓴다 — 목업의 "요구 사슬 연결률"이 요구사항(상위 FR) 수준의 주장이고, 규모 묶음이 상위/하위 FR을 따로 이미 내보내므로 같은 수가 두 뜻으로 쓰이지 않는다. 절감의 `topFrMet`도 같은 게이지의 분자다(BR213.1과 같은 원천).
4. **리드 문장 조각의 범위**(BR214.1 ↔ BR212.1의 긴장): BR214.1이 금지하는 것은 "문장과 바로 아래 카드 숫자가 어긋나는 것"이므로, **히어로 카드와 같은 수를 쓰는 세 조각(사람 개입·비용·결정)은 최근 8주 창**으로 읽고(U8 `coreMetrics`의 창 날짜로 U5 기간 비용을 묻는다), 히어로에 대응 카드가 없는 두 조각(**인원·완료 인텐트**)은 규모 묶음과 같은 **누적** 값을 쓴다 — 목업 1절의 리드 문장 "인텐트 6건 완료"와 규모 행 "완료 인텐트 6"이 같은 수인 것과 일치한다. 인텐트 범위에서는 다섯 조각 모두 그 인텐트의 값이다(BR217.5).
5. **인텐트 범위의 추적률**: 그 범위에는 히어로 수가 없으므로, 히어로와 **같은 술어**(U4 문의 `isHumanDecision`)와 같은 분자 조건(personId 있음)으로 그 인텐트의 이벤트를 한 번 순회해 계산한다 — 새 판정 규칙이 아니라 기존 술어의 재사용이다.
6. **GET 경로는 쓰기를 하지 않는다**(NFR 설계 R-01): 조회는 검증 없는 원시 구역 읽기(`readSection`)와 자체 파싱(`parseBaseline`)만 쓴다. 손상·모양 위반은 **미입력(unset)**으로 보고 파일을 그대로 둔다 — 시험이 "손상 파일을 둔 뒤 GET → 응답 unset + 파일 이름 불변 + `recovered()` 비어 있음"으로 고정한다. 쓰기(PUT)는 기존 `updateSection`을 써서 원자 쓰기·구역 직렬화·격리를 모두 받는다.
7. **`no-store`는 라우트마다**(NFR 설계 R-02): 공유 `onSend`가 달지 않으므로 네 응답(insights GET, baseline GET·PUT, 검증 거절 400)에 모두 라우트가 직접 단다. 시험이 네 경우를 각각 단언한다.
8. **캐시 키와 슬롯**(검토 R-01로 고침): `스냅샷 id | 매핑 버전 | 현재 모드 기준선 updatedAt | 데이터 모드 | org·주 시작일`(인텐트 범위는 `intent·인텐트 키`) — `index.ts`의 `cacheKeyOf`. 매핑 버전은 U4 view의 `mappingVersion`, 주 시작일은 U8 문에 새로 둔 `currentWeekStart(now)`(히어로 캐시 키의 주 성분과 같은 함수)다. 매핑 버전을 알려면 U4 view가 필요하므로 **적중 확인 전에 U4 view를 한 번 기다린다**(같은 슬롯이면 이미 가진 슬롯이 그대로 와서 가볍다). 그래서 적중 요청도 U4 문은 1회 읽고, 나머지 네 문은 읽지 않는다. 조직 슬롯 1개 + 인텐트 슬롯 LRU 20개, 쓰기 경로는 캐시를 손대지 않는다(cache-aside).
9. **보증 카드의 항목별 기간**(검토 R-04): 조직 범위에서 ① 결정 추적률은 히어로 추적률 그대로라 **최근 8주**(BR215.1 — 히어로 카드와 같은 숫자여야 함), ② 실명 승인·③ 지적 처리·④ 사슬 연결률은 **누적**(기록된 모든 게이트 승인·처분, U9 사슬 전체)이다. ②③을 8주로 줄이지 않은 이유: U9 연결률(④)은 8주 창을 주지 않아 어차피 누적이고, ②③은 "감사 가능성"의 근거로 쌓인 기록 전체를 셀 때 뜻이 있다(8주 안에 승인이 몇 건 없으면 비율이 크게 흔들린다). 인텐트 범위는 넷 다 그 인텐트 전체다. 화면(U24)이 기간을 표기할 수 있게 계약 파일에 `ASSURANCE_ORG_PERIODS`(항목 → `recent-8-weeks | cumulative`)를 두고 계약 요약(C40)에도 적었다.
10. **절감 근거의 범위 항목**(검토 R-07): 마지막 basis 항목(`savings.scope.cumulative | intent`)은 이름(labelKey)만 뜻이 있고 `raw`는 **늘 0**, 화면은 그 항목의 raw를 그리지 않는다(계약 주석·C40 설명에 명시).
11. **리드 인원 조각**(검토 R-08): 활동 인원 0명이면 다른 셈 조각과 같게 `available=false`다.
12. **읽을 수 없는 기준선 파일**(검토 R-06): ENOENT가 아닌 읽기 오류(EACCES·EISDIR 등)는 잡아서 "저장된 값 없음"으로 본다 — 실제 모드는 unset, 샘플 모드는 손상 파일과 같게 지어낸 기본값 — 그리고 구역 이름과 오류 코드만 담은 `baseline-unreadable` 경고 한 줄을 남긴다(경로·값 없음). 쓰기는 하지 않는다. 기준선 파일 하나 때문에 C40 응답 전체가 500이 되지 않는다.

## 실측값

### 시험 수와 결과

| 실행 | 결과 |
|---|---|
| `npx vitest run --project server tests/u23-value-server` | **99개 통과**(9파일: routes 23, baseline-store 18, assurance 13, leverage 11, savings 11, lead 9, scale 7, lint-boundaries 4, hero-consistency 3) |
| `npx vitest run --project perf tests/u23-value-server` | **3개 통과 — 연속 11회 실행 전부 통과**(아래 성능 표) |
| `npx vitest run --project memory tests/u23-value-server` | **1개 통과** |
| 이 단위가 더한 시험 | **103개**(server 99 + perf 3 + memory 1) + 기존 설정 시험에 U23 범위 시험 1개 추가 |
| `npm run verify` | **exit 0** (검토 수정 뒤 재실행: lint·prettier, 타입 검사 3구성, 샘플 감사 기록 검사, 단위·통합 시험 + 커버리지, 끝-끝 133개, 묶음 크기 검사) |

> 검토 R-02 정정: 처음 요약의 "server 92개(lint-boundaries 5개)·합계 96개"는 잘못 센 수였다. 수정 전 실제는 server 91개(lint-boundaries 4개)·합계 95개였다. 다섯 번째 경계 시험은 의도한 것이 아니라 셈 실수였으므로 시험을 더하지 않고 수를 바로잡았다. 위 표는 검토 수정 뒤의 실측이다.

### 커버리지 (단위 한정 실행 실측, `coverage/coverage-summary.json`)

| 경로 | 줄 커버리지 | 기준 |
|---|---|---|
| `leverage.ts` | **100%** | PATH_TARGETS 95%(이 단위 소유, 목표 100%) |
| `scale.ts` | **100%** | 같음 |
| `savings.ts` | **100%** | 같음 |
| `lead.ts` | **100%** | 같음 |
| `assurance.ts` | **100%** | 같음 |
| `baseline-store.ts` | 100% | (PATH_TARGETS 대상 아님) |
| `routes.ts` | 100% | 같음 |
| `index.ts` | 96.52% | 같음 |

단위 한정 실행은 전체 임계값(80%)을 당연히 비켜간다(다른 단위 소스가 안 돌아서) — 시험 안내가 적은 그대로이고, 전체 판정은 `npm test`(verify 안)에서 한다. **검토 수정 뒤 verify 안의 전체 실행 줄 커버리지는 96.85%**(13,202/13,630줄 — 바닥 80%, 구문 94.91%·분기 85.79%·함수 94.9%)이고, 경로별 기준 39곳이 모두 통과했다(전체 실행에서 U23 8파일 모두 100%).

### 성능·메모리 (설계 한도 그대로, 기존 2,000 인텐트 fixture)

검토 R-03 뒤 측정 방식: 수치마다 **재지 않는 예열 1회 + 측정 5회의 중앙값**을 한도와 비교한다(한도는 그대로). cold는 매 측정 앞에서 두 종류 슬롯을 모두 비운다. 아래는 수정 뒤 **연속 5회 실행**(각 실행 안에서 다시 5회 측정의 중앙값)의 범위다. 그 앞에 같은 파일을 6회 더 돌려 역시 전부 통과했다 — 합계 11회 실행, 실패 0회.

| 항목 | 5회 실행의 중앙값 범위 | 한도(로컬/CI) |
|---|---|---|
| `GET /value/insights` 조직 cold | **170.1 ~ 180.1 ms** | 1,000 / 2,000 ms |
| 같은 경로 warm | **0.6 ~ 0.7 ms** | 300 / 600 ms |
| 응답 바이트(조직) | **1,177 B** | 1 MB |
| `GET /value/insights?intentKey=` cold(두 슬롯 모두 빈 상태) | **0.2 ~ 0.3 ms** | 1,000 / 2,000 ms |
| 같은 경로 warm | **0.1 ms** | 300 / 600 ms |
| 응답 바이트(인텐트) | **1,062 B** | 1 MB |
| `GET /value/baseline` | **0.1 ~ 0.2 ms** | 100 / 200 ms |
| `PUT /value/baseline`(실제 임시 폴더, 원자 쓰기) | **10.0 ~ 11.0 ms**(개별 측정 최대 13.0 ms) | 100 / 200 ms |
| 캐시 전체(조직 1 + 인텐트 20) 힙 증가분 | **0.62 MB** | 5 MB |
| 인텐트 슬롯 수(21회 조회 뒤) | **21개**(= 조직 1 + 인텐트 20, 가장 오래된 것 밀려남) | 상한 20 |

검토자가 본 6회 중 1회 실패는 이 기계에서 재현되지 않았다(수정 전 방식으로 잰 첫 측정은 한 번만 재는 값이었다). 한도에서 가장 가까운 것도 PUT 중앙값 11.0 ms 대 100 ms라, 남은 흔들림은 단발 측정의 우연이었다고 본다 — 중앙값 방식이 그 우연을 막는다. 예비 측정(계획 Step 15)은 이 perf 파일 자체로 먼저 돌려 확인했고, 한도를 올릴 필요가 없었다. 측정 구간 밖(`beforeAll`)에 둔 것은 fixture 생성과 **앞 번호 문이 이미 갖고 있을 상태**(U4 타임라인별 집계, U9 목록 요약)다 — 측정 구간에 든 것은 이 단위의 일: 기준선 구역 읽기, **실제 U8 `coreMetrics`의 두 창 계산(40,000 실행 + 100,000 이벤트)**, 집계·추적 합, 완료 단위 순회, 이벤트 전수 보증 집계, 직렬화.

### 진입 묶음

`check:bundle` 실측 **703,696 B / 한도 709,610 B**(여유 5,914 B — 검토 수정 뒤 재측정도 같은 값; 새 상수 `ASSURANCE_ORG_PERIODS`는 아직 화면이 쓰지 않아 묶음에 들어가지 않는다). 직전 Build and Test 기록(703,390 B)보다 **+306 B**다 — 서버 단위지만 새 계약 파일이 `src/shared/contracts/index.ts`를 통해 화면 묶음에도 들어가고, 그 안의 런타임 상수(`DELTA_STATES`·`LEAD_FRAGMENT_KEYS`·`ASSURANCE_KEYS`·`SAVINGS_STATES`·`BASELINE_CURRENCIES`·`VALUE_INSIGHTS_REQUIRED_FIELDS` 등 C40·C41의 열거 값)가 그 크기다. 이 상수들은 U24·U25 화면이 쓸 값이고, 한도 안이다. 실행 의존은 0이다 — `package.json`·`package-lock.json` 무변경(NFR10.231).

## 자문 검토 1회차 대응 (READY, Major 1 + Minor 7)

검토 파일의 순서대로 R-01~R-08로 부른다.

| ID | 등급 | 지적 | 고친 것 | 확인 |
|---|---|---|---|---|
| R-01 | Major | 캐시 키에 U4 `mappingVersion`과 주 시작일이 없어, 매핑 수정·주 경계 넘김 뒤 히어로와 어긋남 | 키를 `cacheKeyOf`로 바꿔 매핑 버전·주 시작일(조직 범위) 추가, U8 문에 `currentWeekStart(now)` 추가, U4 view를 적중 확인 전에 한 번 읽음(구현 결정 8). `rules.md` BR217.1과 계약 요약 C40의 키 설명도 고침 | `hero-consistency.test.ts` 3개 — **실제 U8 `ValueMetrics`**로 히어로와 U23 값을 나란히 읽어, 매핑 변경 뒤·주 경계 뒤 둘이 같고 다시 계산했음을, 같은 주·같은 버전에서는 슬롯을 재사용함을 단언. `routes.test.ts`에 키 성분별 재계산 시험 1개 추가 |
| R-02 | Minor | 요약의 시험 수가 실제와 다름 | 셈 실수였음을 밝히고 실측으로 바로잡음(위 "시험 수와 결과") | 파일별 `it` 수와 러너 수가 일치(99) |
| R-03 | Minor | perf가 한 번만 재서 흔들림(6회 중 1회 실패) | 예열 1회 + 5회 측정 중앙값, cold는 매번 두 슬롯 비움. 한도 불변 | 연속 11회 실행 전부 통과(위 성능 표) |
| R-04 | Minor | 보증 카드 항목별 기간이 기록되지 않음 | 구현 결정 9로 기록, 계약 파일에 `ASSURANCE_ORG_PERIODS`, 계약 요약 C40에 설명 | `assurance.test.ts`에 시험 1개 |
| R-05 | Minor | C41 문서의 코드명 `VALIDATION`, 사유 `invalid` 미정의, 모르는 필드 이름을 그대로 되돌림 | 계약 요약 C41 400 설명을 `INVALID_INPUT` + 사유 4종(`invalid` 포함)으로 고침, `BASELINE_FIELD_REASONS`에 `invalid` 추가, 모양 위반의 field는 고정 값 `query`·`intentKey`·`body`만 | `routes.test.ts`에 시험 1개(보낸 필드 이름이 응답에 없음) |
| R-06 | Minor | ENOENT가 아닌 읽기 오류가 C40 전체를 500으로 만듦 | `get`이 잡아서 "저장된 값 없음" + `baseline-unreadable` 경고(구현 결정 12), `main.ts`가 logger 전달 | `baseline-store.test.ts`에 EISDIR 시험 1개 |
| R-07 | Minor | 절감 범위 항목의 raw에 FR 수가 다시 들어감 | raw 0 고정, 계약 주석·C40 설명에 "화면은 그리지 않음"(구현 결정 10) | `savings.test.ts`에 시험 1개 |
| R-08 | Minor | 활동 인원 0명이 available=true | 0명이면 false(구현 결정 11) | `lead.test.ts`·`routes.test.ts`의 기대값 갱신(아래) |

검토가 덧붙여 적은 "경계에서 먼저 끝나는 413·415에는 no-store가 없다"는 지적 행이 아니라 점검 메모였고, 공유 경계(C13 — 단위는 경계 훅을 바꾸지 않음)의 동작이라 이번에는 고치지 않았다. 413·415는 본문이 없는 오류 응답이라 저장될 숫자가 없다.

## 기존 시험 기대값을 고친 곳

- `tests/u10-visual-kit/server/vitest-config.test.ts`: PATH_TARGETS 수 기대값 **34 → 39**(이 단위가 순수 5파일을 100%로 등재). 단언 수는 줄이지 않고 **U23 범위 실행 시험 1개를 더했다** — 경로 5곳만 적용되는지, 그리고 **새 시험 폴더가 server·perf·memory 세 프로젝트에 등록됐는지**(NFR 설계 R-05: PATH_TARGETS만으로는 시험이 돌지 않는다)까지 단언한다. 이유: 경로별 기준이 늘어난 것 자체가 바뀐 사실이다.
- 검토 대응으로 **이 단위 자신의** 시험 기대값 셋을 고쳤다(단언 수는 줄이지 않음):
  - `routes.test.ts` "reads each door exactly once…": 적중 요청 뒤 U4 문 호출 수 1 → 2. R-01로 키에 매핑 버전이 들어가 적중 확인에도 U4 view가 필요해졌기 때문이다. 단언 하나(`decisions` 수)를 다섯 문 전체의 호출 수 단언으로 넓혔다 — 나머지 네 문은 여전히 다시 읽히지 않음을 확인한다.
  - `lead.test.ts` 인원 조각: `people: 0` → `available: true, raw 0`에서 `available: false`로(R-08). 단언 수 동일.
  - `routes.test.ts` 빈 범위: 인원 조각 `available: true, raw 0` → `available: false`, "나머지 넷이 false"를 "다섯 다 false + 조각 수 5"로(R-08). 단언 수는 하나 늘었다.
- 그 밖의 기존 시험은 기대값·단언을 하나도 고치지 않았다(verify 전체 녹색). 기존 계약 파일과 기존 `*_REQUIRED_FIELDS`는 불변이고, 기존 응답의 숫자·의미·모양도 그대로다 — 파생 지표는 새 경로·새 계약 파일로만 들어왔다.

## 계획과의 편차 (4건)

1. **C41의 400 코드 이름**: 계약 C41은 검증 실패의 코드를 `VALIDATION`으로 적었지만, 공유 `ErrorCode`는 닫힌 열거(`NOT_FOUND`·`INVALID_INPUT`·`READ_IN_PROGRESS`·`CONFLICT`·`FORBIDDEN_ORIGIN`·`INTERNAL`)이고 C40이 "새 오류 종류 없음"을 못 박았다. 그래서 **`INVALID_INPUT` + `details.fields[{field, reason}]`**(기존 400 모양)으로 냈다. 필드별 사유 코드(`not-a-number`·`not-positive`·`unknown-currency`)는 계약 그대로이고, 모양 위반 사유 `invalid`를 더했다. 검토 R-05에 따라 **계약 요약 C41의 설명도 이 모양으로 고쳐** 문서와 구현이 같다.
2. **닫힌 스키마의 구현 수단**: 계획은 "Fastify 스키마로 여분 필드·형식 위반을 경계에서 거절"이라고 적었지만, Fastify 기본 검사기는 `additionalProperties: false`를 **지우고**(removeAdditional) 타입을 **강제 변환**(coerceTypes)하므로 선언형 스키마로는 거절이 불가능했다. 같은 요구(NFR2.232)를 **라우트의 명시적 닫힘 검사**(원시 질의 이름 검사 + 원시 본문 키 검사)로 만족시키고, 값 검증은 설계대로 순수 함수에 남겼다. 역할 분리(모양 ↔ 값)는 그대로다.
3. **진입 묶음 영향**: NFR10.231은 "서버 단위라 진입 묶음에는 영향 없음"을 예상했으나 새 계약 파일의 열거 상수 때문에 **+306 B**가 생겼다(위 "진입 묶음"). 한도 안이고 의존은 0이다.
4. **`register.ts` 없음**: 계획이 폴더 8파일을 고정했으므로 다른 단위처럼 `register.ts`를 두지 않고, `main.ts`가 `ValueInsights`·`BaselineStore`를 직접 만들고 `u10Routes`를 등록한다(생성 순서는 그대로 — U8이 앞).

## 미실행 시험·남은 것

- **같은 주 안의 시간 흐름**(R-01 수정 뒤에도 남는 좁은 차이 — 지시받은 키 성분 그대로 둠): 히어로는 마지막 주를 요청마다 `now`까지 다시 센다. U23 조직 슬롯은 같은 주·같은 스냅샷·같은 매핑 버전이면 재사용하므로, **기록이 새로 읽히지 않은 채 진행 중인 실행의 경과 시간만 늘어나는** 동안에는 지렛대·리드의 시간이 히어로보다 조금 늦게 따라갈 수 있다. 새 기록이 들어오면 스냅샷 id가 바뀌어 바로 맞춰지고, 주가 바뀌면 키가 바뀐다. 이 차이도 없애려면 키에 날짜(또는 분 단위 시각)를 더해야 하는데, 그러면 warm 적중이 거의 사라져 NFR1.234와 부딪힌다 — 필요하면 요청자와 정할 일로 남긴다.

- **U29(시험 수·커버리지, Could)는 채택되지 않았으므로** 스냅샷에 `testMetrics`가 실리지 않는다. `scale.ts`는 그 조각을 "함께 있거나 함께 없음"으로 다루고(BR212.3) 두 분기 모두 자기 시험으로 덮었지만, **조립(`index.ts`)은 지금 항상 `null`을 넘긴다** — U29를 하게 되면 그 한 줄만 바꾼다.
- C47(`charts.ts`의 `PeriodDelta.goodDirection?`)은 작업 단위가 U25라서 이 단위에서 건드리지 않았다. C40 `Delta.goodDirection`은 이 단위가 채워 보낸다(BR216.1).
- 화면 쪽(리드 문장·보증 카드·절감 카드·기준선 칸)은 U24·U25 몫이다. 이 단위의 끝-끝 시험은 없다(화면이 없으므로) — 기존 끝-끝 133개가 그대로 통과하는 것으로 기존 동작 보존(NFR7.232)을 확인했다.

## Assumptions & Open Questions

- 없음.
