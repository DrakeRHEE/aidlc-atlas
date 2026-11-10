# 화면 부품 — u28-visual-polish

> 입력: 이 단위의 `rules.md`(BR261~263)·`functional-spec.md`, 계약 C43(EmptyState props·cssVars·가져오기 경로), `inception/refined-mockups/{mockups,design-system-mapping}.md`, 기존 코드(`colors.ts`·`semantic-colors.css`·`EmptyStateKit.tsx`·`share-colors.ts`·`donut-slices.ts`).

## 1. 부품 구조

```
visual-kit (진입)
  colors.ts             + ColorRange 'agent', AGENT_COLORS 8개(--atlas-g-agent-1..8, 토큰은 NFR3.282의 8개 이 순서, ALL_THEME_VALUES에 포함), agentColor(index) — BR262.1·262.3
                          (기존 'model-agent'·MODEL_AGENT_COLORS·modelAgentColor 이름은 그대로 — 이제 모델만 뜻함을 주석으로)
  semantic-colors.css   + --atlas-g-agent-1..8 (라이트 :root·다크 body.awsui-dark-mode)
  EmptyStateKit         (U22 — 변경 없음, 이 단위가 처음 화면에 씀 — 지연 묶음 empty-states로만 가져옴)

빈 상태 지연 묶음 empty-states (신설 — BR263.3)
  EmptyStates           열한 곳의 빈 상태 하나를 그리는 부품: 자리 id → 제목·설명·긍정 여부, 화면 언어로 자기 문구 표를 고름(U24 part-messages 선례)
  empty-state-messages  열한 곳의 새 제목·설명 ko·en(화면 접두사 그대로)
  진입 쪽 LazyEmptyState 자리 id·대체 문구(지금 빈 문구)·행동을 받아 React.lazy + Suspense(fallback = 대체 문구 줄) + 오류 경계(실패 시 대체 문구)

web-u5 (진입·지연 cost-charts)
  share-colors.ts       shareColors(rows, side: 'model' | 'agent') — 막대와 도넛이 함께 쓰는 한 규칙(BR262.2)
  charts/donut-slices.ts donutSlices(rows, totalUsd, side) — 색은 shareColors 규칙으로
  ShareBars / CostShareDonut  자기 쪽(side)을 넘김

빈 상태 열한 곳 (각 화면)
  Table empty 슬롯 / 목록 빈 자리에 <LazyEmptyState id fallback action?> — 묶음이 오면 EmptyStateKit
```

## 2. props와 규칙

### 2.1 색

- `agentColor(index)`: 0~7 → `var(--atlas-g-agent-{index+1})`, 그 밖 → 중립색(기존 `modelAgentColor`와 같은 모양).
- `shareColors(rows, side)`: 금액 있는 줄 순서로 그 쪽 색 수(모델 9·에이전트 8)까지 → 그 쪽 색, 나머지 → 중립색. 기존 호출(모델 쪽)은 `side = 'model'`과 같은 결과. 도넛의 이름 붙은 조각 수도 같은 수(기타 조각 규칙 그대로).
- 공용 목록의 새 행에는 글리프가 없다(`series.value`·`model-*`와 같은 성격 — 범례·표 이름이 뜻을 전함).

### 2.2 빈 상태

- `EmptyStateKit`의 props(C43): `title`, `description`, `positive`, `action?` — 문구는 지연 묶음의 `EmptyStates`가 자기 문구 표에서 풀어 넘긴다.
- `LazyEmptyState`(진입): `id`(열한 자리 중 하나), `fallback`(지금 빈 문구 — 기존 키로 화면이 푼 글자), `action?`(그 자리에 있던 행동). 묶음이 오기 전·실패 시에는 `fallback` 한 줄(+ 행동 버튼이 있던 자리는 그 버튼)을 지금과 같은 모양으로 그린다.
- 기존 test id는 부품을 감싸는 `<div data-testid="…">`에(BR263.4) — 대체 줄과 부품 둘 다 그 안에 그린다. 부품 자체의 id(`empty-state`·`empty-state-title`·`empty-state-description`·`empty-state-check`·`empty-state-action`)는 그대로.
- Cloudscape `Table`의 `empty` 슬롯 안에서도, 목록(피드)의 빈 자리에서도 같은 부품.
- 가져오기: `EmptyStateKit`은 지연 묶음 쪽 파일만 가져온다 — 진입 파일이 가져오면 부품이 진입에 들어와 지연 분리가 깨진다(U25 칩 선례). visual-kit `index.ts`의 `EmptyStateKit` 값 재내보내기가 진입에 남기는지는 NFR 단계가 빌드로 확인하고, 남기면 U25처럼 타입만 재내보낸다.

## 3. 접근성

- ✓ 톤은 장식 ✓(`aria-hidden`) + 읽기 프로그램용 좋은 소식 낱말(U22 부품이 이미 함) — 색이나 기호만으로 뜻을 전하지 않음.
- 빈 상태 제목은 강조 글자(제목 요소 아님 — 표 머리글 아래의 문단 계층을 흔들지 않음, U22 부품 그대로).
- 에이전트 8색은 그래픽 대비 3:1(라이트·다크), 모델 색·서로·고정 의미 색과 ΔE ≥ 10, 앱의 다른 변수와 값 겹침 없음, 이름 글자 병기 유지.
- axe 등급 무관 0건, 라이트·다크: 비용 화면(도넛·막대), 사람 화면(두 빈 상태), 조직 탐색 첫 화면, 여덟 곳의 빈 상태.

## 4. 문구 (ko·en)

- 새 문구는 `functional-spec.md` 3절 표 그대로 — 지연 묶음 `empty-states`의 문구 표에 둔다(진입 messages에 더하지 않음 — BR263.3). 키 접두사는 지연 부품이 app-shell에 있으므로 app-shell 접두사 `u1.shell.empty.<자리>.`(NFR 설계에서 확정 — 처음 적은 "화면 접두사"를 바꿈). 키 겹침 검사 밖이므로 접두사 규율은 시험(키 목록 ko·en 쌍·접두사)으로 지킨다(U24 part-messages 선례).
- 기존 빈 문구 키(`u2.settings.sources.empty` 등, 필수 3자리의 `u3.people.unresolvedEmpty`·`u3.people.suggestionsEmpty`·`u1.panel.noSelection` 포함)는 진입에 그대로 남아 대체 문구로 쓰인다 — 뜻·문구 불변, 지우지 않는다. 여덟 곳은 같은 글이 부품의 제목이기도 하다(묶음 쪽 표에 같은 글을 다시 두지 않고, 대체 문구로 넘긴 글자를 제목으로 쓴다).

## Assumptions & Open Questions

- 없음.
