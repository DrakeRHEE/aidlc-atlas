# 기능 명세 — U11 인텐트 상세 재구성

> 입력: `rules.md`(이 단계, BR84~BR87), `inception/units-generation/{unit-of-work.md, unit-of-work-story-map.md}`(U11: US3.1, US3.2 일부, US4.1, US4.2, US5.1, US5.2, US5.3), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/`(mockups.md 2·6·7절, interaction-spec.md, design-system-mapping.md), `inception/contract-design/contract-summary.md`(C25, C26, C27), `construction/u10-visual-kit/`(공통 색·부품·시간 규칙), 지금 코드 `src/web/u4-decisions-time/`, `src/web/u7-demo/scenes.ts`.
>
> 이 단위가 구현하는 스토리: **US3.1** 수평 간트, **US3.2**(간트·그래프에서 같은 색 쓰기, AC3.2.1의 그 부분), **US4.1** 확대·이동, **US4.2** 단계 경계선·묶음, **US5.1** 탭 다섯(요약 탭의 추적 요약 줄 내용은 U9), **US5.2** 피드 기본값, **US5.3** 시연 장면. ui 단위라 이 명세가 화면 흐름과 상태 전이의 원본이다.

## 1. 흐름

### 1.1 상세 열기와 탭

1. `/intents/:intentKey?tab=…` 진입 → 지난 U4처럼 네 요청(intent, stages, events, outputs)을 한 번에(바뀌지 않음).
2. `tab`을 BR84.1로 정한다. Cloudscape `Tabs`가 탭 다섯(trace는 자리를 채우는 단위가 있을 때만)을 그린다.
3. 사람이 탭을 바꾸면 `history.replaceState`로 `tab`만 바꾸고 `focus`를 지운다.
4. 각 탭 내용은 BR84.2. Cloudscape `Tabs`는 고른 탭만 그린다 — 탭을 다시 열면 그 탭은 처음 상태로 새로 그려진다(그래프 범위·간트 펼침을 들고 있지 않음). 숨은 탭 내용이 DOM에 없어 시연 강조 선택자가 엉뚱한 요소를 잡지 않는다.
5. 탭 없이 `?event=`로 들어오면 의사결정 탭, `?output=`이면 산출물 탭(BR84.1). 상세 안의 모든 이동은 지금 탭을 넘긴다.

### 1.2 타임라인 탭 (간트)

1. 실행 목록 → 줄 만들기(BR85.1): 페이즈 순(checklist의 phase), 같은 페이즈 안 시작 순. Construction 단계는 머리 줄 + 접힌 단위 줄.
2. 시간축 = 첫 시작 ~ max(마지막 끝, now). 막대 = [start, end 또는 now], 안의 대기 = runWaits 구간(빗금).
3. 막대 포커스·마우스 → 툴팁(BR85.2). 막대 누름 → 단계 선택(BR84.4).
4. [표로 보기] → 지난 단계 표(`StageTimeline`)를 그 아래 펼침(같은 값).
5. 실행 0개 → BR85.3 문구.

### 1.3 의사결정 탭 (그래프 + 피드)

1. 처음 범위 = 전체(또는 `focus=first-A`면 BR86.4 — 의사결정 탭이 그려질 때마다 다시 계산).
2. 범위 → 레인별 표시 계산(BR86.1, 순수 함수 `clusterLane`) → SVG 그리기(점은 지난 모양, 묶음은 원 + 개수).
3. 미니맵 = 전체 범위의 결정 밀도 막대 + 보이는 범위 테두리 + 손잡이 둘. 끌기·키보드 → 범위 바꿈(BR86.2) → 2로.
4. 묶음 누름 → 그 구간으로 범위(BR86.2). 점 누름 → 지난 상세 dialog(BR86.6).
5. 단계 경계선(BR86.3)은 범위가 바뀔 때마다 다시.
6. 피드는 그래프 아래, 기본 "사람 결정만"(BR87.1). 단계 선택(BR84.4)과 지난 종류·사람 필터가 함께 걸린다.

### 1.4 산출물 탭

지난 산출물 영역(`StageOutputs`, `data-testid="u4-outputs"`)과 [열기] 패널, 그 아래 자리 `intent.detail.documents`(U6). 바뀌지 않음.

### 1.5 시연 장면

`scenes.ts`에서 장면 3·4·6의 `route`에 query를 더한다(BR87.2). 강조 기능(3초 대기)은 그대로. 끝-끝이 장면 1~8 모두 강조 대상을 찾는지 본다.

## 2. 상태 전이

### 2.1 그래프 보는 범위 (GraphViewport)

```mermaid
stateDiagram-v2
  [*] --> Full: tab=decisions
  [*] --> FocusFirstA: tab=decisions and focus=first-A
  FocusFirstA --> Zoomed: 첫 A가 묶이지 않는 범위
  FocusFirstA --> Full: A 점 없음
  Full --> Zoomed: 확대, 미니맵 끌기, 묶음 누름
  Zoomed --> Zoomed: 확대, 축소, 좌우 이동, 묶음 누름
  Zoomed --> Full: 확대 해제, 축소가 전체에 닿음
  Full --> Empty: 결정 0개
  Empty --> [*]
```

글 설명: 보는 범위는 전체·확대 두 상태이고, `focus=first-A`가 있으면 의사결정 탭이 그려질 때마다(다시 열기·장면 다시 재생 포함) 첫 A 범위로 들어간다. 결정이 없으면 빈 상태다. 탭을 바꾸면 범위는 버려지고 다시 열 때 처음 상태다.

### 2.2 간트 단위 줄

머리 줄 하나마다 접힘 ↔ 펼침(버튼, aria-expanded). 처음엔 모두 접힘(AC3.1.1).

### 2.3 피드 보기

"사람 결정만" ↔ "전체 보기". 처음엔 사람 결정만(AC5.2.1). 다시 상세에 들어오면 다시 사람 결정만.

## 3. 엔티티 관계

U11은 저장하는 엔티티가 없다(ui 단위). 쓰는 모양은 지난 C5 응답(StageRun, DecisionEvent, StageChecklistItem)과 U10 VisualKit의 SemanticColor, 화면 안 상태 GraphViewport(components.md, IntentDetailScreens 소유)뿐이다.

```mermaid
erDiagram
  StageRun ||--o{ GanttBar : "그려짐"
  DecisionEvent ||--o{ GraphMark : "점 또는 묶음 안"
  GraphViewport ||--|{ GraphMark : "보이는 범위"
  SemanticColor ||--o{ GanttBar : "phase 색"
```

글 설명: 단계 실행 하나가 간트 막대 하나, 의사결정 사건이 그래프 표시(점 또는 묶음의 일원)가 되고, 보이는 범위가 어떤 표시가 그려질지 정한다. 막대 색은 공통 색 정의의 페이즈 색이다.

## 4. 규칙 요약

rules.md의 BR84(탭 틀), BR85(간트), BR86(그래프), BR87(피드·시연·색). 표는 rules.md 요약 절과 같다.

## 5. 인수 기준 대응

| AC | 규칙 |
|---|---|
| AC3.1.1 | BR85.1 |
| AC3.1.2 | BR85.2, BR85.4 |
| AC3.1.3 | BR85.1 |
| AC3.1.4 | BR85.3 |
| AC3.2.1(간트·그래프) | BR87.3 |
| AC3.2.2 | U10 몫(대비 시험) — 여기서는 N/A |
| AC4.1.1 | BR86.2, BR86.7 |
| AC4.1.2 | BR86.2, BR86.5 |
| AC4.2.1 | BR86.3 |
| AC4.2.2 | BR86.1, BR86.2 |
| AC4.2.3 | BR86.1 |
| AC4.2.4 | BR86.6 |
| AC4.2.5 | BR86.6 |
| AC5.1.1 | BR84.1 |
| AC5.1.2 | BR84.2, BR84.5, BR84.6(추적 요약 줄 내용은 U9) |
| AC5.1.3 | BR84.3 |
| AC5.2.1 | BR87.1 |
| AC5.3.1 | BR87.2, BR86.4 |

## Assumptions & Open Questions

- 요약 탭의 비용 숫자는 새 자리 `intent.detail.cost`(U5가 채움, BR84.6)로 받는다. 자리 표를 정한 C26에 이 id를 더하는 변경으로 기록했다(contract-summary.md C26 — 이 단위에서 더함). 이 단위가 `SLOT_OWNERS`에 `'intent.detail.cost': 'u5-cost'`를 더하고 U5 화면 등록에 작은 부품 하나를 더한다(기존 `/cost/summary?level=intent&key=`, 새 API 없음).
- [assumption] 단계 선택(?stage=)은 지난 U4처럼 그래프·피드·산출물을 함께 거른다. 탭이 나뉘어도 이 동작은 유지하고, 걸린 상태를 각 탭 머리에 보인다(BR84.4).
- [assumption] 지난 U4 그래프의 점 밀기(POINT_GAP 16)는 BR86.1의 묶음·합침으로 바뀐다. 지난 위치·키보드 시험(점마다 Tab 정지) 기대값은 이유를 남기고 값만 고친다(team.md, 확인 수 유지).
