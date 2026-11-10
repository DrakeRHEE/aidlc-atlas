# 화면 부품 설계 — u27-feed-graph

> 입력: `functional-spec.md`(W1~W3), `inception/refined-mockups/interaction-spec.md`(FeedGroupRow·GanttStageLabelTooltip), 기존 코드(`src/web/u4-decisions-time/feed/DecisionFeed.tsx` 325줄, `graph/DecisionGraph.tsx`·`layout.ts`). 전부 web-u4 안의 확장 — 새 공용 부품·새 폴더 없음.

## 부품 계층

```
IntentDetailPage (기존)
└─ DecisionFeed (확장)
   ├─ feed-groups.ts (신설 — 순수 묶음 계산)
   ├─ FeedGroupRow (신설 — 묶음 한 줄, feed/ 안)
   └─ (기존) ExpandableSection 개별 줄 — 변경 없음
└─ DecisionGraph (확장)
   ├─ label-visibility 계산 (layout.ts 또는 신설 순수 파일 — 코드 계획이 기존 layout.ts 구조에 맞춰 확정)
   └─ 라벨 포커스 그룹 + 히트 영역 + 툴팁 (DecisionGraph 내부)
```

## FeedGroupRow (신설)

| 항목 | 값 |
|---|---|
| Props | `kind: string`(a/RV/답변 기록 — A·R·D는 이 부품을 쓰지 않음), `events: DecisionEvent[]`(연속 묶음 — 필터 전 원본에서 (kind, stage, unit, personKey) 연속으로 생성), `expanded: boolean`, `onToggle`, `stage·unit`(머리 표기) |
| 상태 | collapsed / expanded / single(1건 — 렌더하지 않고 개별 줄) / pinned-open(`?event=` — 묶음과 그 안의 대상 줄 둘 다 펼침) — functional-spec 상태 전이. 펼침 상태의 키는 묶음 첫 이벤트의 eventId |
| 접힘 줄 | 종류 배지(KindBadge 재사용) + 건수 + 단계명(stageText 재사용). **답변 기록(letter 없음 — KindBadge가 그리지 않음)은 배지 대신 `u4.kind.answer-record` 문구**(FD 검토 R-02, 기존 RowHeader 선례) |
| 접근성 | 토글 button + `aria-expanded`, Enter/Space, 스크린 리더 "답변 12건, practices-discovery, 접힘/펼침"(답변 기록은 "답변 기록 N건, …") |
| 문구 | ko·en 둘 다 messages에(건수 표기 `u4.feed.group` 류 신설 키) — NFR8 |

## feed-groups.ts (신설 — 순수)

- 입력: 기본 제외만 적용된 시간순 `DecisionEvent[]`. 출력: 표시 줄 목록(개별 줄 | 묶음) — 같은 **(kind, stage, unit, personKey)** 연속이면서 묶음 대상 종류(A·R·D 제외)인 2건 이상을 묶음으로(BR251.1 — NFR 검토 R-07로 이 줄의 낡은 키 표기를 바로잡음).
- 필터 판정 보조: 묶음이 활성 필터(종류·사람·범위·단계 선택)를 통과하는지(≥1 멤버) 판정하는 순수 함수 포함.
- 던지지 않음 — 빈 목록·단일 종류 전체 등 경계 입력에 그대로 동작.

## 그래프 라벨 (DecisionGraph·layout 확장)

| 항목 | 값 |
|---|---|
| 배치 계산 | 순수 — boundary 전체 이름의 추정 박스(+여유 간격, FD 검토 R-07)를 왼쪽부터 탐욕 판정, 앞의 보이는 라벨과 교차하면 hidden (W2) |
| 보이는 라벨 | 전체 이름(잘림 없음), 오른쪽 끝 넘침만 잘라냄 — 기존 `boundaryText` room 잘림 은퇴 |
| 숨긴 라벨 | 경계 점선 유지 + 투명 히트 영역 |
| 역할 구조 | 기존 경계 `<g role="img">`·네이티브 `<title>` 은퇴(FD 검토 R-05 — role=img 안의 포커스 하위 요소는 axe 위반, `<title>` 기본 툴팁이 새 툴팁과 겹침). 라벨 레이어 = role=group(aria-label 안내) + 경계마다 포커스 가능한 히트 영역(aria-label=단계명) |
| 툴팁 | 호버/포커스 시 단계명 전체 — 구현 계층(Popover/오버레이)은 기존 그래프 포커스 체계와 일관되게 코드 계획이 확정 |
| 키보드 | 라벨 영역 전체 = 하나의 Tab 정지점(포커스 그룹), 좌우 화살표로 경계 이동(보임·숨김 모두), Esc 닫기 — roving tabindex 방식. 줌 단축키는 그룹이 처리하지 않음. 범위 변경 시 roving 밖이면 범위 안 첫 경계 + 툴팁 닫기(BR252.4) |
| 스크린 리더 | 히트 영역 `aria-label`=단계명, 그룹 안내 문구(ko·en) |

## API 연동

- 없음 — 기존 detail-context의 이벤트·선택 상태만 소비. 서버 호출·계약 변경 0.

## Assumptions & Open Questions

- [assumption] 순수 계산 파일의 정확한 이름·위치(feed-groups.ts, 라벨 가시성 계산의 layout.ts 내 함수 vs 분리 파일)와 PATH_TARGETS 등재 여부는 NFR 설계·코드 계획이 확정한다 — 책임 배분(순수 계산과 렌더 분리)은 이 문서가 고정한다.
