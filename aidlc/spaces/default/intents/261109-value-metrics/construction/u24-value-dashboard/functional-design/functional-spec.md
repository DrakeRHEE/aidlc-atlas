# 기능 명세 — u24-value-dashboard

> 입력: `inception/units-generation/unit-of-work.md`(U24)·`unit-of-work-story-map.md`(13행), `inception/user-stories/stories.md`(AC — US1.2·1.3·2.1·2.2·3.1·3.3·4.1·4.2·7.1·7.2·10.2·10.3·12.1), `inception/requirements-analysis/requirements.md`(FR1~4·7·10·12), `inception/domain-design/components.md`(ValueInsightsScreens·ADR-002·003), `inception/contract-design/contract-summary.md`(C40~C43), `inception/refined-mockups/mockups.md` 0.4·1·2·5·11·12절. UI 단위라 이 문서가 상호작용 워크플로·상태 전이의 자기완결 원천이고, 표기·검증 규칙은 `rules.md`(BR221~228)가 원천이다. 이 단위는 US1.2·1.3(화면 몫)·US2.1·2.2·US3.1·3.3·US4.1·4.2·US7.1·7.2·US10.2·10.3(적용 몫)·US12.1을 구현한다.

## 워크플로 (원천)

### W1 — 데이터 흐름 (BR227)

1. **u10 전용 요청 훅**이 `GET /value/insights`(대시보드: 조직 범위, 요약 탭: `?intentKey=`)와 `GET /value/baseline`(설정 섹션)을 부른다 — 모듈 수준 캐시로 같은 범위의 중복 요청을 합쳐 u10 발행 조직 insights는 화면당 1회(리드·보증·절감·규모 행 공유 — BR227.1), 부품별 독립 스켈레톤은 유지(같은 응답을 기다리는 표시).
2. 화면은 계산하지 않는다 — 서버 verdict(state·available·note)와 raw를 U22 형식 함수(moneyWhole·hoursWithDays)·DeltaChip으로 형식화만 한다.
3. 요청 실패·404·409는 그 부품 안의 오류 문구(리드 문장은 블록 생략)로 떨어진다 — 화면 전체는 정상(NFR6).

### W2 — 리드 문장 조립 (US3, BR221)

1. C40 `lead.fragments`의 available=true 조각을 고정 순서(기간 → 인원 → 완료 → 개입률 → 비용 → 결정·추적)로 ko·en 템플릿에 끼운다 — LLM 없음, "최근 8주" 고정.
2. note=partial-trace → "결정 N건 · 추적률 p%", note=cost-caveat → 기존 단서 표기. 핵심 수치 강조. 금액 센트 생략·시간 일 병기.
3. 전 조각 공백 → 블록 생략(안내 없음 — questions 확정 3).

### W3 — 거버넌스 보증 카드 (US4, BR222)

1. 네 항목을 "라벨 p% [기간] → 링크" 행으로 — pct 정수 half-up, 기간은 ASSURANCE_ORG_PERIODS 표기(① 최근 8주, ②③④ 누적).
2. available=false 행은 "집계 대상 없음" 보조 글자. 링크: 찾기(/decisions) ×3, 추적(/trace) ×1.

### W4 — 절감 추정 카드 (US2.2, BR223)

상태 전이(서버 state가 유일한 분기 신호):

```mermaid
stateDiagram-v2
    [*] --> unset: 기준선 미입력
    [*] --> estimated: 입력됨·양수
    [*] --> currency_mismatch: 통화 불일치
    [*] --> non_positive: 0 이하
    unset --> estimated: 기준선 저장(다음 응답)
```

<!-- Text fallback: 서버 savings.state 4값으로 분기 — unset(안내+설정 버튼), estimated(금액+[추정] 배지+근거 펼침), currency-mismatch(환산 없는 안내), non-positive(안내+배지+근거 펼침 유지). 기준선 저장 후 재요청으로 상태가 바뀐다. -->

### W5 — 기준선 설정 폼 (US2.1, BR224)

1. 설정 화면 "조직 기준선" 섹션(기존 항목 재구성 없음): 단가 숫자+통화 셀렉트(USD·KRW), 상위 FR당 시간. 현재 값은 GET으로 채우고 로드 중 입력 비활성.
2. blur 검증 → 인라인 오류·저장 비활성. 저장 = PUT 1회(저장 중 비활성, 실패 시 오류+입력 보존+재활성). [절감 추정 카드 보기 →] → 대시보드.

### W6 — 대시보드 재배치·자리 (US7, BR225)

1. registry에 C42 자리 확장(card-list 목록 등록 포함 — questions 가정 1), u10 register.ts가 lead(블록)·right-column(보증 10·절감 20)·extra-line을 등록.
2. web-u3 Dashboard: maxContentWidth 1440, 리드 자리를 맨 위에, 2열 그리드 오른쪽을 right-column 목록 + 컴팩트 조직 목록으로 재배치 — U18 요소는 재구성 없이 자리만 이동. 900px 미만 1열(왼쪽 먼저).
3. DetailedNumbers(접힌 "자세한 숫자")에 규모 행 자리(`dashboard.detailed.scale-row`)를 두고 u10이 채운다(BR226.2 — 머리글 count 불변, C42 자리 목록에 추가 기록).

### W7 — 요약 탭 지렛대 줄 (US1.3, BR226.1)

1. web-u4 SummaryTab의 기존 경과 줄 아래에 intent-summary.extra-line 자리 — u10의 LeverageLine이 SlotContext.intentKey로 그 인텐트의 C40을 요청해 한 줄을 그린다.
2. 조각 생략 규칙: leverage.available=false → 지렛대 조각 생략, 규모 없음 → 규모 조각 생략, 전부 없으면 줄 생략. 기존 경과 줄 불변.

### W8 — 샘플 동등 (US12, BR227.2)

모드 분기 없는 같은 렌더 경로 — 샘플 기준선·조각으로 같은 문장·카드. 시험 fixture는 전부 지어낸 값.

## 상태 전이

- 부품 공통(목업 12절): loading(스켈레톤) → loaded | error(부품 안 문구) | empty(각 BR의 생략·안내 규칙).
- SavingsCard: W4의 4상태. BaselineSettingsSection: idle → validating(blur) → saving(비활성) → saved | failed(보존+재활성).

## 경계·비범위

- 히어로 4카드의 칩·보조 문구 교체는 **U25**(web-u8) — 이 단위는 히어로를 건드리지 않는다. 빈 상태 3곳·색 승격은 U28.
- 새 폴더는 `src/web/u10-value-insights/` 하나. web-u3(재배치·자리 제공·규모 행)·web-u4(자리 제공)·web-u2(섹션 직접 배치)·app-shell registry(스키마 확장)만 변경.
- 서버·계약 파일 변경 없음(C40·C41은 U23이 구현 완료). 기존 숫자·표기 불변(BR228.1).

## 상류 AC 갱신 (FD 확정의 귀결)

- **AC7.2.1**: 본문 최대 폭은 **1440px**(목업 Q3 A — ShellLayout 선택 속성으로 대시보드만).
- **AC3.1.4**: 기간은 "최근 8주" 고정(목업 Q4 A) — 문장에 "최근 8주:"로 명시된다.
- **AC3.2.1**: partial-trace의 추적률 p는 같은 응답 assurance의 decision-trace.pct(같은 8주 창, 정수 half-up — FD 검토 R-02).
- **AC3.2.5**: 전 조각 공백이면 리드 문장 블록을 그리지 않는다(생략 — 안내 아님).
- **AC2.2.3**: 절감 카드의 위치는 대시보드 오른쪽 열 — 설정 링크의 목적지도 대시보드.
- **AC2.2.4**: 0 이하는 금액 대신 안내 + [추정] 배지 + 근거 펼침 유지(값 그대로 보이기 아님, 숨기기도 아님).
- **AC2.1.1**: 라벨은 "상위 FR(요구사항)당 전통 개발 소요 시간(추정)", 통화 목록 USD·KRW(목업 Q7 A).
- **AC1.3.1**: 히어로 방식은 보조 문구 교체(U25 몫) — 이 단위의 몫은 요약 탭 줄과 대시보드 배치.

## Assumptions & Open Questions

- questions 파일의 가정 2건(card-list 최소 확장, testMetrics 분기 보류) — 승인 게이트에서 확인된다.
