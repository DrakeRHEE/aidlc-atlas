# 디자인 시스템 대응 — 화면 재구성·플러그인

> 입력: `mockups.md`, `interaction-spec.md`, `inception/requirements-analysis/requirements.md`(FR1~FR14, NFR3, NFR10), 지난 인텐트 `261104-value-visualization/inception/refined-mockups/design-system-mapping.md`(공통 의미 색 — 그대로 이어 씀), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(`@cloudscape-design/components` 설치본, 새 의존 없음).

## 1. 화면 요소 → Cloudscape 부품

| 화면 요소 | 부품 | 메모 |
|---|---|---|
| 앱 틀·사이드바 | `AppLayout`, `SideNavigation` | 지금 그대로. 사이드바에서 계층 트리를 뺀다 |
| 탐색 트리 페인 | 직접 그린 트리(WAI-ARIA tree) + 크기 조절 손잡이 | 지난 U1 탐색 트리 부품을 본문으로 옮김. Cloudscape에 트리 부품이 없다 |
| 탐색 상세 패널 | `SplitPanel`(이미 연결됨, AppLayout의 영역이라 본문 `main` 밖) | 위치(오른쪽·아래)와 크기 조절은 지금 앱 틀 상태를 함께 씀 |
| 패널 전환 버튼 | `Button` variant normal | "시연 가이드로" / "선택한 대상 상세로" |
| 숫자 카드 | 공용 `MetricCard`(앱 틀 시각 부품) | 한 규격. 핵심 지표 카드도 이 틀 위에 스파크라인을 더함 |
| 수 요약 한 줄 | `Box` + 링크 | 카드가 아니라 글자 한 줄 |
| 자세한 숫자 | `ExpandableSection` | 머리에 숫자 개수 |
| 플러그인 탭 | `Tabs` | AI-DLC 플러그인 · 적용 현황 · 사내 도구 · 버전 |
| 플러그인 카탈로그 | `Cards` | 카드마다 이름·버전·설명·작성자·의존·기여 배지 |
| 기여 배지·상태 배지 | 공용 `StatusBadge`/글자 배지 | 기호 + 글자 |
| 적용 현황 표 | `Table` + `Pagination`(50줄) | 지난 적용 현황 표의 칸 구조를 이어 씀 |
| 출처 추가 | `ButtonDropdown` + `Modal` + `FormField`·`Input` | 종류에 "플러그인 폴더" 추가, 입력 오류는 `FormField` errorText |
| 불러오는 중 | 지난 공용 스켈레톤(card·row) | mockups.md 11절 |
| 간트 페이즈 머리 | 직접 그린 SVG 행 + `button`(접기·펼치기) | 지난 U11 간트 위에 묶음만 더함 |
| 플러그인 단계 배지 | 글자 배지 + ⬢ 아이콘(SVG) | 색만으로 구분하지 않음 |
| 추적 사슬 트리·게이지 | 지난 U9 `TraceTree`·`TraceGauge` | 목록 화면 아래로 옮김, FR 게이지 추가 |
| 보고 플러그인 확산 | `Table` | 지난 "규칙 확산" 표와 같은 모양 |
| 빈 상태 | `Box` textAlign center + 링크 | 문구는 interaction-spec.md |
| 읽기 문제 | `Alert` info + `ExpandableSection` | 지난 방식 |

## 2. 색

지난 인텐트의 공통 의미 색(페이즈 범주색 1~5, 상태·판정, 의사결정 종류, 한 줄 값, 모델·에이전트, 중립)을 그대로 쓴다. 이번에 더하는 것은 두 가지다.

| 뜻 | 토큰 | 쓰는 곳 | 색과 함께 쓰는 것 |
|---|---|---|---|
| 플러그인 단계 | Cloudscape 범주색 중 페이즈(1~5)·한 줄 값(6)·모델·에이전트(7~10, 16~20)·종류(11~15)와 겹치지 않는 하나(코드 생성 때 설치본의 실제 값으로 라이트·다크 그래픽 3:1 이상을 확인해 고름) | 간트 플러그인 단계 막대 테두리, ⬢ 아이콘 | 배지 글자 "<플러그인> 플러그인이 추가한 단계" |
| 플러그인 적용 상태 | 지난 상태 토큰 재사용: 켜짐 = 성공(●), 합성됨·꺼짐 = 중립(◐), 미합성 = 중립 테두리(○), 확인 불가 = 주의(?), 버전 다름 = 주의 글자(⚠) | 적용 현황 칸, 프로젝트 플러그인 칸 | 기호 + 상태 글자 |

- 막대 안쪽은 지금처럼 페이즈 색이다. 플러그인 단계는 테두리와 아이콘으로 구분한다. 페이즈 색의 뜻("어느 페이즈")을 그대로 지키기 위해서다.

## 3. 글자 크기·간격

| 요소 | 값 |
|---|---|
| 숫자 카드 라벨 | 12px, 굵게, `colorTextBodySecondary` |
| 숫자 카드 큰 숫자 | 28px 시작, 넘치면 24·20px, `font-variant-numeric: tabular-nums`, 줄바꿈 없음 |
| 숫자 카드 단위 | 큰 숫자의 0.6배 |
| 숫자 카드 보조 | 12px, `colorTextBodySecondary`, 넘치면 다음 줄 |
| 카드 높이 | 최소 96px, 최대 144px(스파크라인 포함), 내용은 자르지 않음 |
| 간트 행 | 한 줄 24px(지난 두 줄 48px) |
| 트리 페인 | 기본 280px, 200~480px로 조절 |

## 4. 새 의존

없다. 위 부품은 모두 이미 설치된 `@cloudscape-design/components`에 있다(`app-layout`, `split-panel`, `cards`, `tabs`, `table`, `expandable-section`, `modal`, `button-dropdown`).

## Assumptions & Open Questions

- [assumption] 플러그인 단계 색 토큰의 정확한 번호는 코드 생성 때 설치본 값으로 대비를 계산해 고른다. 기준(그래픽 3:1, 다른 범위와 겹치지 않음)은 위와 같다.
