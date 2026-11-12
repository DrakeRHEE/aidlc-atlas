# 화면 부품 — U37 u37-style-foundation

> 입력: `functional-spec.md`, `rules.md`(BR371~BR376), `inception/domain-design/components.md`(visual-kit, app-shell), `inception/refined-mockups/design-system-mapping.md`, 지금 코드.
>
> 새 화면이나 새 상태는 없다. 아래는 이 단위가 새로 두거나 고치는 부품과 파일, 그리고 그 파일이 무엇을 받고 무엇을 지키는지다.

## 1. 새로 두는 것

| 부품·파일 | 자리 | 역할 | 지키는 것 |
|---|---|---|---|
| `tokens.css` | `src/web/app-shell/visual/` | 간격 7·글자 넷(크기·줄 높이) 변수. 진입 CSS에 한 번 불러온다(semantic-colors.css와 같은 자리) | BR371.1, 진입 묶음 몫(NFR) |
| `tokens.ts` | `src/web/app-shell/visual/` | 같은 값의 표(`SPACE`, `TYPE`). 시험과 정적 시험만 읽는다 | BR371.1·371.2·376.3 |
| 정적 스타일 시험 | `tests/u37-style-foundation/server/` | 판정 함수(순수)와 저장소 전체 검사 | BR376.1·376.2 |
| 새 색 변수 | `semantic-colors.css`(+ `theme-values.ts` 표) | shell·tooltip·그림 중립·데이터 중립·사람 레인 8·초점·강조 | BR374.1~374.4 |

## 2. 고치는 부품 (겉모양만, 속성과 동작은 그대로)

| 부품 | 파일 | 바뀌는 것 | 속성·data-testid |
|---|---|---|---|
| TopBar 설정 버튼 | `u2-ingestion/TopBar.tsx` | ⚙ 글자를 `iconName="settings"`로 | 그대로 |
| 상단 표시줄 조작 요소·스위치 | `u2-ingestion/u2.css`, `app-shell/top-bar.css` | 색 → shell 변수, 간격·글자 → 토큰, 전환 제거, 스위치 켜짐 → `--atlas-shell-interactive` | 그대로 |
| AdoptionBadge | `app-shell/visual/AdoptionBadge.tsx` | 'version-diff' 기호 ⚠ → `Icon name="status-warning" size="small"` | 그대로 |
| 추적 글리프·배지 | `app-shell/visual/colors.ts`, u9 메시지, 그 배지를 그리는 부품 | ⚠ 기호 → Icon status-warning, ⏸ 기호(trace.deferred·verdict.unverified) → Icon status-pending | 문구 키 그대로(값의 기호만 지움) |
| 시연 시작 버튼 | `u7-demo/messages.ts`, 상단 표시줄 시연 버튼·첫 화면 안내 시작 버튼 | 문구의 ▶를 지우고 `iconName="caret-right-filled"` | 접근성 이름 = 문구, data-testid 그대로. 문구 단언 시험 약 10곳은 기대값만 고침 |
| 히어로 숫자·단위 | `app-shell/visual/visual-kit.css` | 32/40, 좁은 폭 24/30, 단위 body | 그대로 |
| 칩·작은 기호·툴팁·불러오는 중 칸 | `visual-kit.css` | 11px → small, 색 → 변수, 깜빡임 제거, 화면 읽기 전용 글자 clip-path 방식 | 그대로 |
| 간트·그래프·마크다운 | `u4-decisions-time/u4.css` | 위치 값 → 크기 변수, 작은 값 → 토큰, 13·11px → body·small, 툴팁 색 → 변수 | 그대로 |
| 의사결정 그래프 | `u4-decisions-time/graph/GraphParts.tsx`·`DecisionGraph.tsx` | 사람 레인 8색 → `--atlas-g-person-n`(style 칠), 흰 테두리·글자 → 그림 중립 변수, 축·레인 글자 → small 크기 | 그대로 |
| 비용 막대 | `u5-cost/format.ts` | 파랑 → `--atlas-g-data-neutral`, 바탕 → `--atlas-g-data-track` | 그대로 |
| 추정 금액 숨김 글자 | `u5-cost/EstimateAmount.tsx` | `margin: -1px` 제거, clip-path 방식 | 그대로 |
| 품질 탭 | `u8-reports-analytics/QualityTab.tsx` | 리뷰 → 데이터 중립, NOT-READY → 나쁨, 지적 → 주의 | 그대로 |
| 내보내기 렌더러 | `u8-reports-analytics/export/render.ts` | WHITE → theme-values.ts 상수 | 그대로(지연 청크) |
| 시연 | `u7-demo/u7.css`, `u7-demo/highlight.ts` | 색 → 변수, 간격 → 토큰, 18px → body 굵게 | 그대로 |
| 추적 화면 인라인 style | `u9-traceability/TraceTree.tsx`·`TraceListPage.tsx`·`TraceTab.tsx` | 날 길이 → `var(--atlas-space-*)` | 그대로 |
| 히트맵 칸 글자 | `u8-reports-analytics/heatmap/ActivityHeatmap.tsx` | `'12px'` → `var(--atlas-font-small-size)` | 그대로 |
| 사람·비용 페이지 | `u3-hierarchy-people/PeoplePage.tsx`, `u5-cost/CostPage.tsx` | 붙은 컨테이너를 `SpaceBetween size="l"`로 | 그대로 |
| 그 밖의 CSS | `u1-walking-skeleton/u1.css`, `u3-hierarchy-people/u3.css` | 표 안 값 → 토큰 `var()` | 그대로 |

## 3. 부품 사이 흐름

```mermaid
flowchart TB
  subgraph entry["진입 CSS"]
    TOK["tokens.css"]
    SEM["semantic-colors.css"]
  end
  VK["visual-kit 부품·CSS"] --> TOK
  VK --> SEM
  SCR["화면 단위 CSS·TSX (u1~u9)"] --> TOK
  SCR --> SEM
  subgraph tests["시험 (진입 밖)"]
    TT["tokens.ts"]
    TV["theme-values.ts"]
    ST["정적 스타일 시험"]
  end
  ST --> TT
  ST -->|"훑음"| VK
  ST -->|"훑음"| SCR
```

<!-- Text fallback: 진입 CSS에는 tokens.css와 semantic-colors.css가 있다. visual-kit 부품과 화면 단위 CSS·TSX는 이 두 파일의 변수만 쓴다. 시험 쪽의 tokens.ts·theme-values.ts는 진입에 들어가지 않는다. 정적 스타일 시험은 tokens.ts를 읽고 visual-kit과 화면 단위 소스를 훑는다. -->

## 4. 상호작용·접근성

- 바뀌는 상호작용이 없다. 키보드 순서, 포커스 링 위치, 접근성 이름, aria 문구는 그대로다.
- 포커스 링 색은 변수로 옮길 뿐 값은 같다. 다크에서도 대비를 지킨다(C6).
- 새 아이콘은 모두 aria-hidden 장식이다. 뜻은 옆 글자가 전한다(C2).
- 불러오는 중 칸은 움직이지 않는다. 화면 읽기 프로그램은 기존 문구로 알린다.
- axe는 라이트·다크 모두 0건이다(C1). 바뀐 색(스위치 켜짐, 데이터 중립, 사람 레인)은 대비 시험(그래픽 3:1)으로 확인한다.

## 5. 시험이 보는 것

| 시험 | 내용 |
|---|---|
| 토큰 단위 시험 | tokens.ts ↔ tokens.css 값 일치, 단계 이름 7·7, 스타일 가이드 표 값 |
| 정적 스타일 시험 | 판정 함수 표본(통과·실패), 저장소 전체 0건, 허용 목록 빈 배열과 머리 주석 |
| 색 단위 시험 | 새 변수 ↔ theme-values.ts 일치, 사람 레인·모델 4번 조건 (a)~(e), 충돌 셋 해소, 데이터 중립 대비 |
| 기존 시험 | 바뀐 기대값(히어로 글자 크기, 색 변수 이름, 아이콘 자리)은 이유를 적고 단언 수를 유지 |
| e2e | 대시보드·비용·사람 컨테이너 세로 간격 20px 이상(라이트·다크), axe 0건 |
