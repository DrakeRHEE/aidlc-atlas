# 화면 부품 설계 — u24-value-dashboard

> 입력: `functional-spec.md`(W1~W8), `rules.md`(BR221~228), `inception/contract-design/contract-summary.md`(C42·C43), `inception/refined-mockups/interaction-spec.md`, 기존 코드(`app-shell/registry.ts`, `u3-hierarchy-people/{Dashboard,DetailedNumbers,slots}.tsx`, `u4-decisions-time/SummaryTab.tsx`, `u2-ingestion/SettingsPage.tsx`).

## 부품 계층

```
src/web/u10-value-insights/ (신설 폴더 — ValueInsightsScreens)
├─ register.ts            — C42 자리 등록(lead·right-column 10/20·extra-line) + messages
├─ use-value-insights.ts  — 요청 훅(insights 조직/인텐트·baseline — 기존 use-request 패턴)
├─ LeadSentence.tsx       — W2 (dashboard.lead 블록)
├─ GovernanceAssuranceCard.tsx — W3 (right-column order 10)
├─ SavingsCard.tsx        — W4 (right-column order 20)
├─ BaselineSettingsSection.tsx — W5 (web-u2가 직접 배치)
├─ LeverageLine.tsx       — W7 (intent-summary.extra-line, SlotContext.intentKey)
├─ ScaleRow.tsx           — BR226.2 (dashboard.detailed.scale-row — 규모 행 값·testMetrics 조각)
├─ lead-template.ts       — 순수: 조각 → ko·en 문장 조립(BR221)
└─ messages.ts            — ko·en (`u10.value.` 하위 접두사만 — u10.visual.은 앱 틀 소유, FD 검토 R-09)
```

## 자리·주인 변경 (C42)

| 파일 | 변경 | 비고 |
|---|---|---|
| `app-shell/registry.ts` | C42 스키마 확장 — card-list 자리의 목록 등록 타입({order, component} 배열, 낮은 order 먼저·동률은 등록 수집 순서) 추가; 기존 `slots`(단일) 불변. **C42 대응표**: registration-item.render(ctx) ↔ 기존 SlotComponent(SlotProps.context — intentKey는 context.intentKey), block 자리 중복 등록은 수집 때 오류(FD 검토 R-03) | 스키마 소유 registry, 최소 확장 |
| `app-shell/ShellLayout.tsx` | 선택 속성(최대 폭) 추가 — 대시보드만 1440 전달, 다른 화면 불변(FD 검토 R-06) | 반경에 포함 |
| `u3-hierarchy-people/slots.tsx` | SLOT_OWNERS에 `dashboard.lead`·`dashboard.right-column`·`intent-summary.extra-line`·`dashboard.detailed.scale-row`(전부 u10 — FD 검토 R-04) + card-list 렌더 도우미(ListSlot, slots.tsx 안) | 채우지 않은 자리는 안 그림(기존 원칙) |
| `u3-hierarchy-people/Dashboard.tsx` | BR225.1 순서 재배치 + 최대 폭 1440 전달 + 오른쪽 열(목록 자리 + OrgTable 그대로 이동 — FD 검토 R-07) | U18 요소 재구성 금지 — 이동만 |
| `u3-hierarchy-people/DetailedNumbers.tsx` | 규모 행 **자리**(`dashboard.detailed.scale-row`) 추가 — 값·조각은 u10 부품이 채움(FD 검토 R-01), 머리글 count 불변(FD 검토 R-10) | 기존 행 불변 |
| `u4-decisions-time/SummaryTab.tsx` | 경과 줄 아래 `intent-summary.extra-line` NumberSlot(기존 intent.detail.* 패턴) | 기존 줄 불변 |
| `u2-ingestion/SettingsPage.tsx` | BaselineSettingsSection 직접 배치(기존 항목 재구성 없음) | 화면→화면 허용 방향(ADR-002) |

## 주요 부품 명세

| 부품 | 핵심 | 접근성 |
|---|---|---|
| LeadSentence | available 조각 템플릿 조합(lead-template 순수), 강조 `<strong>`, 전 공백 생략 | 문장은 일반 텍스트 블록 — 추가 role 없음 |
| GovernanceAssuranceCard | 4행(pct half-up + 기간 표기 + 링크), 빈 분모 보조 글자 | 링크는 기존 Link 부품, 행별 라벨 ko·en |
| SavingsCard | 4상태(BR223.1), [추정] Badge 상시, 근거 ExpandableSection(기존 비용 카드 패턴), 범위 항목 이름만 | 펼침 aria-expanded(기존 패턴) |
| BaselineSettingsSection | FormField ×2 + Select(통화) + 저장 Button, blur 인라인 오류, 저장 중 비활성·실패 보존 | 가시 라벨, 오류는 FormField errorText |
| LeverageLine | "사람 Nh → Mh (d일) 분량 · ×k   완료 단위 · FR · NFR Met" 한 줄, 조각 생략 규칙 | 기존 요약 줄과 같은 텍스트 체계 |

- 형식화는 U22의 moneyWhole·hoursWithDays·DeltaChip만(BR221.3·C43). 새 색 참조는 `--atlas-g-*`만. 기록에서 온 글자는 React 글자 자식으로만.

## API 연동

- `GET /api/v1/value/insights` — **u10 전용 훅의 모듈 수준 캐시**가 같은 범위 키의 중복 요청을 합친다(FD 검토 R-01·R-05 확정): 조직 범위는 u10 부품 4곳(리드·보증·절감·규모 행)이 공유해 **u10 발행 1회**, 인텐트 범위는 LeverageLine이 intentKey로 1회. U25 히어로의 요청은 U25 설계 몫(상한은 u10 발행분 한정). 오류 경로: 404(요약 탭)→줄 생략, 리드 실패→블록 생략, 그 외 부품 실패(409 포함)→부품 안 오류 문구(앱 틀 알림 아님 — 기존 useRequest의 reportError 경로를 쓰지 않는 이유).
- `GET·PUT /api/v1/value/baseline`(설정 섹션). 기존 `{data, meta}` 봉투·오류 모양.

## Assumptions & Open Questions

- 없음 — 공유 방식은 u10 전용 훅의 모듈 캐시로 확정했다(FD 검토 R-01·R-05).
