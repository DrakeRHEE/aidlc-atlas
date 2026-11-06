## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-06
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-requirements/performance-requirements.md > "시험 데이터와 재는 범위", NFR1.41~NFR1.43 | 시험 데이터와 재는 범위가 아직 절반만 정해져 있다. (1) `syntheticWorld`는 인텐트당 감사 항목이 2개뿐이라(`tests/u8-reports-analytics/fixtures/synthetic.ts` 143행) 2,000개여도 4,000건이다. 문서는 "감사 항목 시각을 모든 종류를 섞어 만든다"고만 하고 총 개수를 적지 않아, activity 500ms가 4,000건에서 재는지 수십만 건에서 재는지 알 수 없다. (2) U12 `hero-scale.test.ts`는 U4·U5 문을 대역(doubles)으로 두고 "U12 몫만" 쟀다. trend는 U5 summary를 열 기간(지금·직전·8주) 부르는데, 이 호출이 실제 U5 계산인지 대역인지, 1.5초에 들어가는지 적혀 있지 않다. (3) trend·activity를 재는 기간(기본 기간인지 366일인지), daily의 366일을 채우는 단계 종료일 분포, 예열(warm-up) 횟수와 통계(중앙값/최솟값)가 없다. 근거도 약하다: 지난 규모 시험의 "같은 스냅샷 1초"는 요청 한 번의 한도라, 열 번 부르면 이 한도 안에서 상한이 10초까지 갈 수 있다. 1.5초는 문서 스스로 [assumption]이다. 지난 U12·U9 리뷰가 지적한 부분과 같다 | NFR1.41~NFR1.43에 다음을 적는다. 감사 항목 총 수(예: 인텐트당 N개 → 총 M건)와 실행 종료일 분포(daily용으로 366일 이상 걸치게). trend·activity를 재는 기간. U4·U5 문이 실제 구현인지 대역인지(U5 summary 열 번이 1.5초에 들어가는지). 예열 횟수와 통계 방식. 이 값을 코드 생성 첫 측정에서 확인하고, 넘으면 "주별 한 번 훑기"로 바꾼다는 전환 기준을 숫자로 둔다 | New |
| R-02 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-requirements/performance-requirements.md > NFR10.42, NFR10.41 / tech-stack-decisions.md > NFR10.43 | 지연 묶음 한도 150KB / 50KB의 재는 방법이 정해져 있지 않다. (a) 지금 `scripts/check-bundle.mjs`는 이름이 `markdown`·`report-export`인 조각만 알고, `LIMIT_BYTES` 하나(150KB)를 공유한다. `cost-charts`·`report-charts` 조각 이름을 빌드에서 어떻게 붙이는지(예: manualChunks), 한도 상수를 어떻게 나누는지가 기술 선택에 없다. (b) Cloudscape PieChart·LineChart는 내부 공유 조각을 끌고 올 수 있어, 조각 하나만 재면 과소 측정된다. U8 `report-export`는 렌더러 조각과 합산한 "전체 경로" 검사가 있었는데 이쪽은 없다. (c) 150KB를 넘을 때의 대안이 없다. (d) 50KB는 순수 함수·TrendLine·히트맵 크기로는 실제의 수 배라 회귀를 잡기 어렵다. 150KB 자체는 지난 markdown·report-export 한도와 같은 값이라 타당하다 | 조각 이름 붙이기와 한도 상수를 NFR10.42에 적고, 한도는 "그 조각 + 진입이 정적으로 닿지 않는 정적 import 조각의 합"으로 정의한다. 150KB 초과 시의 대안(예: 도넛·선을 조각 둘로 나눔)을 한 줄 더한다. 50KB는 첫 측정 뒤 실제 크기에 맞춰 조이거나 이유를 적는다 | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-requirements/performance-requirements.md > NFR10.41 | 진입 묶음 여유 9,595B(= 709,610 − 700,015, U9 코드 요약과 일치)는 U13 뒤 단위 `u14-polish-fixes`(unit-of-work-dependency.md 83행)도 같이 쓴다. U13의 지연 전환 기준이 4KB라 최악이면 U14 몫이 약 5.5KB 남는다. 이 배분이 어디에도 적혀 있지 않다 | 4KB 기준을 U14 몫과 함께 정당화하거나(예: U13 몫 상한 3KB), U14가 쓸 몫을 남긴다고 한 줄로 적는다 | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-requirements/tech-stack-decisions.md > NFR9.42 and vitest.config.ts PATH_TARGETS | PATH_TARGETS 이야기는 대체로 현재 설정과 맞다. 맞는 것: `u5-cost/ledger/**`, `u8-reports-analytics/calc/**`, `time-rules/**`는 이미 소유자에 u13이 있다. `value-metrics/**`는 지금 `['u12-dashboard-hero']`뿐이라 "소유자에 u13을 더함"이 필요하고 문서도 그렇게 적었다. 새 세 파일(`donut-slices.ts`, `trend-format.ts`, `heat-model.ts`)은 설정에 아직 없어 줄을 더해야 한다. 빠진 것: (1) 소유자에 u13이 있는 `calc/**`는 U13이 바꾸지 않는 `bottleneck.ts`·`quality.ts`·`org-comparison.ts`·`rule-spread.ts`를 품고 있다. `vitest run tests/u13-cost-report-charts`로 단위 범위를 돌리면 이 95% 기준이 U13 시험만으로 채워지는지 문서가 말하지 않는다(`ledger/**`·`time-rules/**`도 같다). (2) 옮기는 `calc/inputs.ts`는 `calc/` 밖이면 어떤 95% 기준에도 안 들어간다. (3) include는 `{server,web}`로 적었지만 server 프로젝트(`.test.ts`)와 web 프로젝트(`.test.tsx`)는 따로 나열되는 형식이다 | NFR9.42에 단위 범위 실행에서 `calc/**`·`ledger/**`·`time-rules/**` 기준을 채울 시험(예: 지난 U8 시험 포함 여부) 또는 "전체 실행으로 확인"을 적는다. `calc/inputs.ts` 위치와 기준 여부를 정한다. include에 server `.test.ts` 줄과 web `.test.tsx` 줄을 따로 쓴다고 적는다 | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u13-cost-report-charts/nfr-requirements/performance-requirements.md > NFR1.45 | 히트맵 168칸·선 366점을 "각각 100ms 안에 그림"을 끝-끝에서 MutationObserver로 재는 것은 재는 시작·끝 시점이 정의되어 있지 않다(데이터 도착부터? 렌더 호출부터?). Cloudscape LineChart 366점은 100ms가 빠듯할 수 있고, 이 줄에는 NFR1.44에 있는 CI 두 배 규칙이 명시되지 않았다(범위 절의 총칙은 있음). 흔들리는 시험이 될 위험 | 재는 구간(응답 도착 후 첫 그려짐까지)을 적고, CI 두 배를 이 줄에도 적는다. 지켜지지 않으면 다음 시험으로 대체할 기준(예: 중앙값 3회)을 둔다 | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 세부 번호 범위 점검(7개 파일 직접 확인) | PASS | NFR1.41~47, NFR2.41~45, NFR3.41~42, NFR4.41, NFR5.41, NFR6.41~44, NFR7.41, NFR8.41~42, NFR9.41~42, NFR10.41~43, NFR11.41~42 모두 x.41~x.50 안. 겹침 없음 |
| 상위 NFR 포함 점검(traceability.json 대 requirements.md NFR1~NFR11) | PASS | 11개 모두 OK이며 target ID가 실제 문서의 ID와 일치 |
| 진입 묶음 산술(check-bundle.mjs `ENTRY_GZIP_LIMIT` = 678,890 + 30,720) | PASS | 709,610. U9 코드 요약의 700,015와 여유 9,595와 일치 |
| 기능 설계 대조(BR95.1~BR98.1, C21~C23) | PASS | 366일 규칙(둘 다 주면 400, 하나면 clipped), 캐시 키 최근 8개, 한 스냅샷 읽기·409, 시간대 400, no-store 모두 일치. 어긋난 곳 없음 |
| PATH_TARGETS 대 vitest.config.ts | 부분 일치 | 위 Minor(PATH_TARGETS)의 일치·불일치 참조. `value-metrics/**`에 u13 추가 필요하다는 서술은 정확 |
| 코드·시험 실행 | 실행하지 않음 | 이 단계는 문서 검토이고 읽기 전용 지시라 규모 시험은 돌리지 않았다. 수치의 실현 가능성은 코드 생성 첫 측정에서 확인된다 |

### Summary

수치(trend 1.5초/100ms, activity 500ms, daily 200ms, 화면 1초)는 구조상 실현 가능하고 상위 NFR, 번호 범위, 기능 설계, 진입 묶음 산술과 모두 맞다. 다만 시험 데이터 규모(감사 항목 수, 날짜 분포)와 U4·U5 문이 대역인지 여부가 비어 있어 trend·activity 수치를 아직 재현 가능하게 검증할 수 없다(Major 1건). 지연 묶음 한도의 측정 방식과 PATH_TARGETS 단위 범위 실행 같은 Minor 4건은 코드 생성 전에 보강하면 좋다. Major가 2건 이하이고 Critical이 없어 READY.
