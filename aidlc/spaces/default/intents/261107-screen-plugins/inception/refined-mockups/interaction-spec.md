# 상호작용 명세 — 화면 재구성·플러그인

> 입력: `mockups.md`, `design-system-mapping.md`, `inception/user-stories/stories.md`(US1~US14), `inception/requirements-analysis/requirements.md`, `.claude/knowledge/aidlc-design-agent/component-spec-template.md`(부품 명세 형식), 지난 인텐트의 `inception/refined-mockups/interaction-spec.md`(HeroMetricCard·TraceGauge·TraceTree·GanttTimeline — 그대로 이어 씀).

## 키보드 한눈에 보기

| 화면 | 키 | 동작 |
|---|---|---|
| 탐색 트리 | ↑↓ / → ← / Home·End / Enter·Space | 이동 / 펼침·접음(첫 자식·부모로) / 처음·끝 / 고르기(상세 패널 열림) |
| 탐색 트리 → 상세 | F6(후보, Functional Design에서 확정) | 포커스를 상세 패널 머리로, 다시 F6이면 트리의 그 대상으로 |
| 분할 패널 | Tab | 머리의 전환 버튼 → 닫기 → 내용 |
| 대시보드 자세한 숫자 | Enter·Space | 펼침·접음 |
| 플러그인 탭 | ← → | 탭 이동(Cloudscape Tabs 기본) |
| 간트 페이즈 머리 | Enter·Space | 그 페이즈 접기·펼치기 |
| 추적 사슬 트리 | 지난 TraceTree 그대로 | — |

## ExplorerMasterDetail (탐색 마스터-디테일)

| Field | Value |
|---|---|
| Component | ExplorerMasterDetail |
| Description | 본문 왼쪽 계층 트리와, 고른 대상의 상세를 보이는 분할 패널 |
| Category | navigation / layout |

### States

| State | Description | Trigger |
|---|---|---|
| default(선택 없음) | 트리만 보이고 패널 닫힘, 안내 한 줄 | 주소에 키 없음 |
| selected | 트리에서 대상 굵게, 패널에 상세 | 트리 고르기 또는 주소의 키 |
| loading | 패널 안 스켈레톤(card·row) | 상세 요청 중 |
| error | 패널 안 "불러오지 못함" + 다시 시도 | 요청 실패 |
| not-found | 패널 대신 "찾을 수 없는 대상입니다" 한 줄 | 주소의 키가 없음 |
| guide-front | 패널에 시연 가이드, 머리에 "선택한 대상 상세로" | 마지막에 시연 가이드를 엶, 또는 시연 장면이 탐색으로 옴 |
| detail-front | 패널에 상세, 머리에 "시연 가이드로" | 마지막에 대상을 고름. 시연 가이드가 앞일 때 트리에서 골라도 이 상태가 된다 |

- 전환 버튼은 시연이 진행 중이고 고른 대상도 있을 때만 보인다. 시연이 아니면 패널에는 상세만 있다.
- 패널 내용이 바뀌면 aria-live polite로 "패널: <대상 이름> 상세" 또는 "패널: 시연 가이드"를 한 번 알린다.

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| selection | `{ orgKey?, projectKey?, spaceKey?, intentKey? }` | yes | 주소에서 | 주소와 같은 값 |
| panelOwner | `'detail' \| 'guide' \| null` | yes | 마지막에 연 쪽 | Q1 A 규칙 |

### Responsive Behaviour

| Breakpoint | Behaviour |
|---|---|
| 900px 미만 | 트리와 목록이 위아래, 패널은 아래(Cloudscape 기본 동작) |
| 900~1599px | 사이드바 접힘(`[≡]`로 열기), 패널 위치는 Cloudscape 기본 동작(FR1.2) |
| 1600px 이상 | 트리와 목록이 나란히, 패널 오른쪽 |

- 고르면 `history.pushState`로 주소가 바뀐다(뒤로 가기 = 앞 선택). 패널을 닫아도 선택은 주소에 남고, 다시 고르면 열린다.

## MetricCard (숫자 카드 한 규격)

| Field | Value |
|---|---|
| Component | MetricCard |
| Description | 라벨 / 큰 숫자 / 보조 세 줄의 숫자 카드. 모든 화면이 이것만 씀 |
| Category | display |

### States

| State | Description | Trigger |
|---|---|---|
| default | 세 줄 | 값 있음 |
| loading | Skeleton card(같은 높이) | 요청 중 |
| empty | 큰 숫자 자리에 "—", 보조에 이유 글자 | 값 없음 |
| link | 라벨이 링크 | href 있음 |

### Props / Inputs

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| label | string | yes | — | 라벨 |
| value | string | yes | — | 숫자 글자(형식은 부르는 쪽) |
| unit | string | no | — | 단위(숫자보다 작게) |
| secondary | string | no | — | 보조 정보 |
| href | string | no | — | 라벨 링크 |

- 높이: 최소 96px, 최대 144px(스파크라인 포함). 내용은 자르지 않는다.
- 넘침 규칙: 큰 숫자 줄은 줄바꿈하지 않는다. 들어가지 않으면 28 → 24 → 20px로 줄이고, 그래도 넘치면 보조를 다음 줄로 보낸다.

## PluginCatalogCard

| Field | Value |
|---|---|
| Component | PluginCatalogCard |
| Description | 플러그인 폴더에서 읽은 매니페스트 하나 |
| Category | display |

| State | Description | Trigger |
|---|---|---|
| default | 이름·버전·설명·작성자·의존·기여 배지·더하는 단계 또는 덧붙이는 핵심 단계·폴더 | 매니페스트 읽음 |
| name-differs | 이름 옆에 "(폴더 <이름>)" | 폴더 이름 ≠ `name` |
| duplicate | 같은 이름 카드가 둘, 각자 폴더 이름 | 두 폴더에 같은 이름(비교 기준은 Functional Design) |

## PluginStatusCell (적용 현황 칸)

한 칸은 (1) 적용 상태 한 줄, (2) 버전 표시 한 줄(있을 때), (3) 유형별 덧붙임(있을 때) 순서로 쌓인다.

| 축 | State | 기호 | 글자 |
|---|---|---|---|
| 적용 상태 | 켜짐 | ● | "켜짐 <합성 버전>" (키 없음이면 "켜짐(선택 없음=전부) <합성 버전>") |
| 적용 상태 | 합성됨·꺼짐 | ◐ | "합성됨·꺼짐 <합성 버전>" |
| 적용 상태 | 미합성 | ○ | "미합성" |
| 적용 상태 | 확인 불가 | ? | "확인 불가 — <이유>" (프로젝트 줄 전체 한 칸) |
| 버전 표시 | 버전 다름 | ⚠ | "버전 다름(저작 <버전>)" |
| 버전 표시 | 저작 버전 모름 | ⓘ | "저작 버전 모름" (폴더 없음 또는 폴더에 그 플러그인 없음, AC5.2.2) |
| 유형 덧붙임 | 단계 추가형 | — | "더한 단계: <단계 이름> (<페이즈>)" (AC5.3.1) |
| 유형 덧붙임 | 오버레이형 | ⓘ | "오버레이 효과는 기록에서 확인할 수 없음" (AC5.3.2) |
| 유형 덧붙임 | 둘 다 | — + ⓘ | 위 두 줄을 함께 (AC5.3.3) |
| 유형 덧붙임 | 기타·유형 모름 | ⓘ | "효과는 기록에서 확인할 수 없음" |
| 칸 | 칸 없음 | — | (없음) — 합성 도장도 없고 어느 폴더에도 없는 이름(AC5.1.7) |

- **해당 없음**(`not-offered`, AC5.1.8)은 이 칸의 상태가 아니다. "사내 도구" 탭의 지난 적용 표에서 카탈로그에 없는 항목에 지난 값 그대로 "해당 없음"으로 나온다.
- 칸에 포커스를 두면 툴팁에 판정 근거가 나온다(어느 파일의 무엇). 예: "harness.json plugins에 있음".

## GanttPhaseGroups (간트 페이즈 묶음)

| State | Description | Trigger |
|---|---|---|
| expanded(기본) | 머리 + 그 페이즈 행 | 처음 열기(Q4 A) |
| collapsed | 머리만, 머리에 "(단계 수) · 경과 x h" | 머리 버튼 |
| all-collapsed | 모든 페이즈 접힘 | [모두 접기] |

- 머리는 `button`이고 `aria-expanded`가 붙는다. 접힌 페이즈 행은 표로 보기에서도 함께 숨지 않는다(표는 모든 행).
- 플러그인 단계 행: ⬢ 아이콘, 테두리, 배지 글자. 포커스 툴팁에 "<플러그인> 플러그인이 추가한 단계 · 실행됨/계획됨/(지금 꺼짐)".

## SourceAddPluginFolder (출처 추가 — 플러그인 폴더)

| State | Description | Trigger |
|---|---|---|
| default | 경로 입력, 안내 글 | 메뉴에서 "플러그인 폴더" |
| invalid-empty | FormField 오류 "경로를 입력하세요" | 빈 경로로 추가 |
| invalid-outside | FormField 오류 "출처 루트 밖이라 추가할 수 없습니다" | 지난 경로 안전 규칙 위반(AC4.1.2) |
| invalid-missing | FormField 오류 "폴더를 찾을 수 없습니다" | 없는 폴더 |
| saving | 추가 버튼 로딩 | 저장 요청 중 |

- 심볼릭 링크인 하위 폴더는 읽을 때 건너뛰고 카탈로그 읽기 문제로 하나 센다.
- Esc 또는 취소로 닫히고, 포커스는 `[+ 출처 추가]` 버튼으로 돌아간다.

## EmptyStates (빈 상태 문구)

| 자리 | 문구 |
|---|---|
| 탐색 선택 없음 | 트리에서 조직·프로젝트·팀·인텐트를 고르면 상세가 보입니다 |
| 탐색 없는 키 | 찾을 수 없는 대상입니다 |
| 플러그인 폴더 출처 없음 | 등록된 플러그인 폴더가 없습니다 [출처 설정 →] |
| 폴더에 플러그인 0개 | <폴더 이름>에서 플러그인을 찾지 못했습니다 |
| 합성 기록 없음 | 합성된 플러그인 없음 — 샘플 모드에서 예시를 볼 수 있습니다 |
| 아직 추적 전 | 아직 추적 전 — 코드 생성이 시작되면 사슬이 채워집니다 |
| 채택률 분모 0 | — (분모 0) |
| 추적 파일 없음 | 추적 정보 없음 (지금 문구) |
| 보고 플러그인 확산 데이터 없음 | 합성된 플러그인 없음 |

불러오기·오류 상태는 화면마다 mockups.md 11절 표를 따른다(스켈레톤, 오류 알림 + `[다시 시도]`).

모두 ko·en 두 벌을 둔다.

## Assumptions & Open Questions

- [assumption] 트리 → 상세 포커스 키는 F6을 후보로 둔다(Cloudscape AppLayout 영역 이동 관례). 다른 단축키와 겹치는지는 Functional Design에서 확인한다.
- 같은 이름 플러그인이 두 폴더에 있을 때 저작 버전 비교에 어느 쪽을 쓸지는 Functional Design에서 정한다.
