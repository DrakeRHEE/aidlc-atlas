# 화면 부품 — U46 u46-empty-states

> 입력: `functional-spec.md`(2~4절, 자리 표), `functional-design-questions.md`(Q1~Q3 모두 A), U28 부품 `src/web/app-shell/empty-states/{LazyEmptyState.tsx, EmptyStates.tsx, empty-state-places.ts, empty-state-messages.ts}`, U22 `src/web/app-shell/visual/EmptyStateKit.tsx`(C43).

## 1. 새 부품은 없다

이 단위는 U28 부품을 그대로 쓴다. 바뀌는 것은 자리 표와 문구 표, 그리고 부르는 곳이다.

| 부품 | 바뀌는 것 |
|---|---|
| `empty-state-places.ts` | `EMPTY_PLACE_IDS`에 새 자리 id 24개를 더한다(functional-spec.md 3절 순서). `POSITIVE`에 `orgs.unassigned`를 더한다. `OWN_TITLE`은 그대로다(새 자리는 모두 'fallback'). 머리 주석의 자리 수를 고친다 |
| `empty-state-messages.ts` | 새 설명 24쌍(`u1.shell.empty.<id>.description`, ko·en) |
| `LazyEmptyState.tsx`·`EmptyStates.tsx`·`EmptyStateKit.tsx` | 바꾸지 않는다 |

## 2. 부르는 모양

```tsx
// illustrative
<LazyEmptyState
  place="reports.quality"
  fallback={t('u8.quality.empty')}   // today's wording: the title, and the line before/without the chunk
  testId="u8-quality-empty"          // existing test id, or the new one of the place table
/>
```

- 표의 `empty` 칸: `empty={<LazyEmptyState … />}`. 지금 글자만 넘기던 칸(병목, 품질, 조직 비교, 몫 막대, 조직 지정 둘, 프로젝트 요약)은 부품으로 바뀐다.
- 차트의 `empty` 칸(도넛, 일별): `empty={<LazyEmptyState … />}`.
- 구역 전체를 바꾸던 `Box`(그래프, 간트, 타임라인, 산출물, 규칙, 확산, 히트맵, 도입, 상태 내부, 버전, 팀 없음, 기록 없음): 그 `Box`를 `LazyEmptyState`로 바꾼다. 감싸던 `Container`는 그대로 둔다.
- 이미 있던 행동: 이번 27곳에는 버튼 행동이 없고 링크 둘만 있다(AI-DLC 카탈로그 폴더 없음의 설정 링크, 사내 상태의 "카탈로그로" `u6-status-to-catalog`). `LazyEmptyAction`은 버튼을 그리므로, 링크를 행동으로 옮기면 href와 새 탭 열기가 없어진다. 그래서 두 링크는 빈 상태 바로 아래에 지금 그대로 둔다. 링크 시험의 기대값은 바뀌지 않는다(검토 Minor).
- 한 코드 위치가 여러 표를 그리는 곳(병목, 몫 막대, 도넛)은 test id를 `<표 id>-empty`로 정한다. 그래서 같은 화면에 같은 id가 둘 생기지 않는다.
- 글자는 모두 React 글자 자식이다. 문구 키는 지금 키 그대로 쓴다.

## 3. 상호작용·접근성

- 행동 버튼이 있는 자리는 지금처럼 키보드로 쓸 수 있다(Enter·Space).
- ✓ 톤 자리(`orgs.unassigned`)는 장식 ✓(aria-hidden)와 화면 읽기 글자 "좋은 상태"(`u10.visual.empty.positive`)가 함께 있다. 색만으로 뜻을 전하지 않는다.
- 제목은 강조 글자이고 제목 요소(h)가 아니다(U22 부품). 그래서 빈 상태가 새 제목 요소를 만들지 않는다. 다만 조직 탐색 "기록 없음"은 지금 `Box variant="h2"`(h2 요소)라, 바꾸면 그 h2가 없어진다. 페이지 h1(U38)은 그대로라 제목 순서는 깨지지 않는다. axe와 제목 순서는 시험으로 확인한다.

## 4. 문구

새 문구는 설명 24쌍뿐이다. 모두 `empty-states` 청크 안에 있어 진입에 들어가지 않는다. 제목은 지금 각 화면의 문구 키 그대로다.
