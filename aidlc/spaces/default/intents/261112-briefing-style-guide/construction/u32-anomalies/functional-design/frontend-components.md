# 화면 부품 — U32 u32-anomalies

> 입력: `functional-spec.md` 4절, `rules.md`(BR326.1~326.3), `inception/refined-mockups/interaction-spec.md`(AnomalyList), `inception/contract-design/contract-summary.md`(C48, C59), U30 `useResource`·`LazyPlace`, U37 토큰·정적 시험.

## 1. 부품 계층

```mermaid
flowchart TB
  REG["u11-briefing/register.ts (자리 등록)"]
  REG --> P1["space-detail.briefing → LazyPlace(anomalies)"]
  REG --> P2["intent-summary.briefing → LazyPlace(anomalies)"]
  REG --> P3["dashboard.lead-anomalies → LazyPlace(anomalies)"]
  P1 --> AS["AnomalySlot(scope)"]
  P2 --> AS
  P3 --> AC["AnomalyCount()"]
  AS --> AL["AnomalyList(items, limit 5)"]
  AS --> EL["EnableLink (/settings#briefing)"]
  AL --> AR["AnomalyRow"]
  AS --> R1["useResource('anomalies:'+scope)"]
  AC --> R2["useResource('anomalies:org')"]
```

<!-- Text fallback: u11-briefing 등록 파일이 자리 셋에 LazyPlace로 감싼 부품을 건다. 팀 상세와 요약 탭은 AnomalySlot(목록 + 켜는 링크)이고, 대시보드는 AnomalyCount다. 둘 다 useResource로 C48을 부른다. AnomalyList는 AnomalyRow 줄들을 그린다. -->

## 2. 부품

| 부품 | 속성 | 상태 | 비고 |
|---|---|---|---|
| AnomalySlot | `scope: { spaceKey } \| { intentKey }` | 불러오는 중, 목록, 0건, 일부, 읽지 못함, 실패 | 문맥에서 키를 받는다(C59) |
| AnomalyList | `items: Anomaly[]`, `limit = 5`, `readState` | 접힘(5줄), 펼침(모두) | "모두 보기(n)" 버튼은 `aria-expanded`가 있는 Cloudscape `Button variant="inline-link"`다 |
| AnomalyRow | `anomaly` | — | 심각도 배지(글자 + 의미 색), 종류 이름, 대상 라벨, 근거 값(숫자 + 단위, `atlas-number`), 상세 링크(Cloudscape `Link`, 앱 안 이동) |
| AnomalyCount | 없음 | 불러오는 중, n건, 0건, 읽지 못함, 실패 | 링크는 팀 목록 |
| EnableLink | 없음 | — | "브리핑을 켜려면 설정 >" |

- 직접 CSS는 없다. Cloudscape `Box`·`SpaceBetween`·`Badge`·`Link`·`Button`만 쓴다(U37 정적 시험과 부딪치지 않음).
- 문구는 모두 ko·en 쌍이다. 메시지 접두사는 `u11.anomalies.`다. 종류 이름 여덟, 근거 이름(waitHours 등), 심각도 셋, 상태 문구가 있다.
- data-testid는 다음과 같다.
  - `anomaly-slot`, `anomaly-list`, `anomaly-row`
  - `anomaly-more`, `anomaly-empty`, `anomaly-partial`
  - `anomaly-unreadable`, `anomaly-count`, `anomaly-enable-link`
- 결정 대기 줄에는 행동 버튼이 없다(AC1.4.6). 링크만 있다.

## 3. 상호작용

| 무엇 | 동작 |
|---|---|
| 상세 링크 | 같은 창에서 앱 안 경로로 간다(AC1.1.4). 키보드 Enter로도 간다 |
| 모두 보기 | 펼치면 버튼이 "접기"가 된다. 포커스는 버튼에 남는다 |
| 다시 시도 | `useResource().reload()`. 같은 자리만 다시 부른다 |
| 데이터가 바뀜(셸 dataVersion) | 다시 부른다(U30 규칙) |

## 4. API 연결

| 부품 | 요청 | 답에서 쓰는 것 |
|---|---|---|
| AnomalySlot | `GET /api/v1/anomalies?spaceKey=` 또는 `?intentKey=` | items, total, readState |
| AnomalyCount | `GET /api/v1/anomalies` | total, readState, items의 high 수 |

모르는 심각도·종류 값은 중립 배지와 원래 글자로 그린다(계약 소유 규칙).
