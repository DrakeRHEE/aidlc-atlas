# 기능 명세 — u22-value-kit

> 입력: `inception/units-generation/unit-of-work.md`(U22 — library)·`unit-of-work-story-map.md`(이 단위의 스토리: US5.1, US5.2, US10.1, US10.2, US10.3), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C43), `inception/refined-mockups/mockups.md`·`interaction-spec.md`, 이 단위의 `entities.md`·`rules.md`.
>
> 이 단위는 화면 데이터가 없는 공용 표시 부품(library)이라 흐름은 "입력 → 표기"의 순수 변환이다. 구현 스토리: US5.1(칩 규격), US5.2(색 기준 — 칩 쪽), US10.1(빈 상태 부품 쪽), US10.2·US10.3(형식 함수).

## 워크플로 (원천)

### W1. DeltaChip 렌더 흐름 (US5.1·US5.2)

1. 입력: `delta`(C43 Delta 모양), `periodLabel?`, `noteText?`.
2. BR201.2로 상태 표기를 정한다 — up `▲ +{pct}%` / down `▼ -{pct}%` / none `— 변화 없음` / new `— 신규`. `periodLabel`이 있으면 `({periodLabel})`을 덧붙인다.
3. BR201.3으로 색을 정한다 — goodDirection 없음·none·new → 중립, state=goodDirection → 긍정, 불일치 → 주의. 색 참조는 BR204.1의 변수 3종만.
4. BR201.4로 접근성 표기를 더한다 — 기호는 장식 처리, 상태 뜻은 ko·en 글자.
5. `noteText`가 있으면 BR201.5의 정보 아이콘을 붙인다 → W2.

### W2. 단서 펼침 상태 전이 (US5.1 — AC5.1.2)

```
[닫힘] --(아이콘 클릭/Enter/Space)--> [열림: noteText 표시]
[열림] --(Esc/바깥 클릭/다시 누름)--> [닫힘: 포커스는 아이콘으로 복귀]
```

### W3. EmptyState 렌더 흐름 (US10.1)

1. 입력: `title`, `description`, `action?`, `positive`.
2. 규격 구성(BR202.1): 제목 → 한 줄 설명 → 행동 버튼(있을 때만).
3. `positive=true`면 ✓ 톤 변형(BR202.2) — 아이콘은 장식, 문구가 뜻을 전달.

### W4. 형식 함수 (US10.2·US10.3)

- `moneyWhole(cents, currency)`: BR203.1 — 버림 후 통화 형식. 예: 297616, USD → `$2,976`.
- `hoursWithDays(hours)`: BR203.2 — `561` → `561h (23.4일)` (en: `561h (23.4 days)`).
- 둘 다 **새 함수 추가**이고 기존 함수·호출처 불변(BR203.3).

## 상태 기계

수명 주기 엔티티가 없다 — 유일한 상태 전이는 W2의 펼침(열림/닫힘)이며 위에 전부 적었다.

## 파생 보기 — 엔티티 관계

엔티티 없음(`entities.md`의 원천 블록이 `entities: []`). 값 객체 Delta·EmptyStateSpec은 입력 모양이며 관계가 없다 — ER 다이어그램은 해당 없음.

## 파생 보기 — 규칙 요약

`rules.md`에서 파생: 칩(BR201.1~201.5 — 수신·표기·색·접근성·펼침), 빈 상태(BR202.1~202.2 — 규격·✓ 톤), 형식(BR203.1~203.3 — 버림·일 병기·기존 불변), 색 변수(BR204.1). 상세와 원천은 `rules.md`.

## 경계·비범위

- 이 단위는 데이터를 모른다(visual-kit 경계 BR83.2) — API 호출·어댑터(periodDeltaToDelta)는 소비 단위(U24·U25) 몫.
- 빈 상태의 화면 적용 3곳은 U28, 칩의 화면 적용은 U24·U25. 이 단위는 부품과 함수만 낸다.
- 색 변수의 값 바인딩(어느 Cloudscape 토큰인지)은 기존 colors.ts 체계를 따르고, 화면 전반의 변수 승격은 U28.

## Assumptions & Open Questions

- 없음.
