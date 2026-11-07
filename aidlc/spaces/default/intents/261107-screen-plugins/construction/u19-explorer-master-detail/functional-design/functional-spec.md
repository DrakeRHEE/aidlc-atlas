# 기능 명세 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단계의 `functional-design-questions.md`(질문 없음, F6 확정), `inception/user-stories/stories.md`(US1.1~US1.4, US14.1), `inception/refined-mockups/mockups.md`(1절·10절·11절)·`interaction-spec.md`, `inception/contract-design/contract-summary.md`(C36), `inception/units-generation/unit-of-work.md`(U19), `inception/requirements-analysis/requirements.md`(FR1·FR14), `inception/domain-design/components.md`(AppShell·ExplorerMasterDetail·DemoGuide), 지금 코드(ExplorerPage·ExplorerTree·shell-context·guide-state·role.ts·scenes.ts).
>
> 이 단위는 화면과 앱 틀만 바꾼다(서버·API 변경 없음). 맡는 스토리: **US1.1~US1.4, US14.1**. 규칙 번호는 U18(BR118)에 이어 **BR119부터**다. 화면 전용(ui) 단위라 엔터티는 없고 이 문서가 규칙의 원본이며, 부품 상세는 `frontend-components.md`에 있다.

## 1. 탐색 화면 흐름 (BR119)

```
/explore (선택 없음)                          /explore?orgKey=…&projectKey=…
┌메뉴(사이드바: 메뉴만)┐┌ 본문 ──────────────┐   ┌ 본문 ──────────┐┌ 분할 패널(오른쪽/아래) ┐
│ 대시보드 …          ││ 조직 탐색           │   │ 트리 │ 인텐트   ││ 프로젝트 · orders [✕] │
│                     ││ ┌트리 페인┐┌안내+   │   │ ●선택│ 목록     ││ ([시연 가이드로])      │
│                     ││ │          ││인텐트 │   │      │(범위 필터)││ 숫자 카드·팀 목록      │
│                     ││ └──────────┘└목록──┘│   │      │          ││ [전체 상세 보기 →]     │
└─────────────────────┘└─────────────────────┘   └──────┴──────────┘└───────────────────────┘
```

1. `/explore`를 열면 계층 트리는 **본문 좌측 전용 페인**(기본 280px, 크기 조절 가능)에 있고, 사이드바에는 메뉴만 있다(BR119.1, AC1.1.1). 트리 오른쪽은 지금처럼 고른 범위로 걸러진 인텐트 목록이다.
2. 트리에서 대상을 고르면 **분할 패널**이 열리고(넓은 화면 오른쪽, 좁은 화면 아래 — Cloudscape 기본), 그 대상의 요약이 보인다(BR119.2). 수준별 내용과 "전체 상세 보기" 링크는 2절.
3. 선택이 없으면 패널은 닫혀 있고, 목록 위에 "트리에서 조직·프로젝트·팀·인텐트를 고르면 상세가 보입니다" 안내 한 줄이 있다(BR119.3, AC1.1.6).
4. 주소의 키가 실제로 없으면 오류 알림 없이 선택 없음 상태 + "찾을 수 없는 대상입니다" 한 줄이다(BR119.3, AC1.2.3).
5. 선택 상태는 지금 주소 질의(`?orgKey=&projectKey=&spaceKey=&intentKey=`) 그대로이고, 주소로 열면 같은 선택·패널이 보이며 뒤로·앞으로 가기가 선택을 따라간다(BR119.5, AC1.2.1·AC1.2.2).

### 상태 전이와 열기 규칙 (첫 검토 M3 반영)

| 상태 | 들어오는 길 | 나가는 길 |
|---|---|---|
| none(선택 없음, 패널 닫힘) | `/explore` 열기, 없는 키 | 사용자 선택 → selected |
| selected(패널 열림) | 사용자 선택, 키 있는 주소 첫 로드, 뒤로·앞으로 | 다른 대상 선택(내용 교체), 패널 ✕(선택 유지, 패널만 닫힘 — 이력 항목 아님), 선택 없는 주소로 이동 → none |
| not-found | 없는 키 주소 | 사용자 선택 → selected |

- **사용자 선택 행동**(트리 클릭, 본문 인텐트 목록 링크, 팀 패널의 인텐트 링크)은 언제나 `open('u1-explorer')`를 직접 부른다. `navigate()`가 같은 주소라 바로 반환해도(같은 대상 재선택) 패널은 이 호출로 다시 열린다. 트리에는 인텐트 노드가 없으므로 인텐트 선택은 목록·패널 링크로 일어나고, 트리 선택 표시는 그 팀 노드에 남는다(스펙의 "트리에서 고르면"은 "트리·목록에서 고르면"으로 읽는다).
- **주소 복원과 이력 이동**(키 있는 첫 로드, 뒤로·앞으로)은 `open('u1-explorer')`를 부르지 않는다. 대신: `activeOwner`가 `u7-demo`(시연 진행 중)가 **아니면** 선택 복원과 함께 패널을 연다(AC1.2.1 성립). `u7-demo`면 상세는 뒤에 머물고 전환 버튼으로 닿는다(뒤로 가기가 시연 가이드를 가로채지 않음 — "마지막에 연 쪽"은 사용자 행동 기준).
- 뒤로·앞으로로 다른 대상이 복원되면 열린 패널의 내용이 그 대상으로 바뀌고, ✕로 닫아 둔 상태였다면 위 복원 규칙대로 다시 열린다. 선택 없는 항목으로 돌아가면 패널이 닫힌다.

## 2. 패널 내용 (BR119.2, AC1.1.5 — 필드와 출처를 수준마다 확정. 첫 검토 M1 반영)

| 수준 | 항목 | 출처(계약 필드·요청·집계) |
|---|---|---|
| 조직 | 프로젝트 수 | 트리 데이터 `projectsByOrg[orgKey].length`(이미 받은 응답, 새 요청 없음) |
| 조직 | 팀 수 | 트리 집계: 그 조직 프로젝트들의 `spacesByProject[p].length` 합(새 요청 없음 — 지난 조직 상세 화면은 없으므로 AC1.1.5의 "프로젝트·팀·인텐트 수"는 이 집계가 원본) |
| 조직 | 인텐트 수 | 본문 목록과 같은 요청(`GET /intents?orgKey=…`)의 `meta.page.total`(재사용, 새 요청 없음) |
| 프로젝트 | 팀 수 | 트리 `spacesByProject[projectKey].length` |
| 프로젝트 | 인텐트 수 | 본문 목록 응답 `meta.page.total`(재사용) |
| 프로젝트 | 진행 중 수 | `GET /intents?projectKey=…&status=in-flight`(기존 상태 필터 BR21.1)의 `meta.page.total` — **범위당 추가 요청 1개**(새 API 아님, 기존 질의 값) |
| 프로젝트 | 플러그인 칸 | 지금 프로젝트 상세의 숫자 자리 부품 재사용 — 자리가 스스로 요청(프로젝트 상세 화면과 같은 요청). 글자는 U16 몫 |
| 프로젝트 | 팀 목록 | 트리의 `SpaceSummary[]`(이름 + `intentCount`, 새 요청 없음) |
| 팀 | 인텐트 수 | 트리 `SpaceSummary.intentCount` |
| 팀 | 진행 중 수 | `GET /intents?spaceKey=…&status=in-flight`의 `meta.page.total`(추가 요청 1개) |
| 팀 | 인텐트 처음 10개 | 본문 목록 응답 행의 처음 10개(재사용 — 팀을 고르면 본문 목록이 곧 그 팀 인텐트) |
| 인텐트 | 범위·상태·현재 단계(완료면 "✓ 완료 · 끝난 단계 n / m")·페이즈 진행·시작 시각 | `IntentDetailHeader` 부품 재사용(`useExplorerData`가 이미 받는 `IntentDetail` — 새 요청 없음) |
| 공통 | 맨 아래 `[전체 상세 보기 →]` — 기존 `/projects/<키>`·`/spaces/<키>`·`/intents/<키>` 주소(BR119.4, AC1.1.4) | — |

- **시안 1.1절과 다른 점(의도된 축소)**: 인텐트 패널의 "핵심 숫자(경과·사람 차례·비용)"는 넣지 않는다. AC1.1.5가 확정한 목록(상태·현재 단계·시작 시각)에 없고, 지난 화면 머리(`IntentDetailHeader`)에도 없는 값이라 "같은 값" 원칙과 충돌하며, 전체 상세 보기 링크가 그 숫자로 이끈다. 이 표가 AC1.1.5의 "정확한 항목 목록"이다.
- 모든 숫자 카드는 MetricCard(U18 규격)다. 값의 뜻·계산은 바꾸지 않는다(NFR7). 진행 중 수의 뜻은 지금 `/intents` 상태 필터와 같다.
- 패널 불러오는 중은 카드 스켈레톤, 패널 안 요청 오류(진행 중 수·플러그인 칸)는 패널 안에만 보인다(시안 11절).

## 3. 분할 패널 공유 (BR121, C36)

앱 틀의 등록·열기 확장(모두 **선택 필드·인자** — 없으면 지금 동작 그대로):

- `SplitPanelRegistration`에 `id?`, `useAvailable?()`, `switchLabel?`을 더한다. 등록은 이제 여러 개일 수 있다(web-u1 탐색 상세 `u1-explorer`, web-u7 시연 가이드 `u7-demo`). `activeOwner`는 `useSplitPanel()`이 노출한다(상태 자체는 지금처럼 ShellProvider가 쥐되, 계약 C36 문구대로 `SplitPanelState` 모양 `{open,size,position}`은 그대로 둔다 — 검토 Minor 반영).
- `useSplitPanel().open(owner?)`: **마지막에 `open`을 부른 쪽(activeOwner)이 패널을 쓴다**(BR121.1). 인자가 없거나, 문자열이 아니거나(기존 `onClick={panel.open}` 꼴의 클릭 이벤트 보호), 등록에 없는 id면 첫 등록으로 취급한다(지금 동작). 참고: 등록 수집이 파일 경로 순이라 "첫 등록"은 이제 `u1-explorer`다 — 가이드 호출부는 전부 `open('u7-demo')`로 바뀌므로 동작 차이가 없고, 기존 핸들러 직접 전달 호출부는 `() => open(…)`으로 고친다(7절 표).
- 전환 버튼(BR121.2): 다른 쪽 등록의 `useAvailable()`이 true일 때만 패널 머리에 보인다 — 상세를 보는 중이면 `[시연 가이드로]`, 가이드를 보는 중이면 `[선택한 대상 상세로]`(`switchLabel` 키). 누르면 `activeOwner`가 바뀐다.
- `useAvailable` 정의(검토 M2·M4 반영):
  - 탐색(`u1-explorer`) = **검증된 선택이 있을 때**: 주소 키가 아니라 트리·데이터에 실제로 있는 선택이다(없는 키 not-found는 선택 없음 → 전환 버튼 없음). `/explore` 밖에서는 ExplorerPage가 내려가 공유 저장이 비므로 false다. 훅은 어느 화면에서든 던지지 않고 false를 돌린다.
  - 가이드(`u7-demo`) = **`running`(시연 진행 중)**: 패널 열림(`isOpen`)과 분리된 가이드 자체 상태다. 시작으로 true, [끝내기]·마지막 장면 종료로 false. 위 표시줄 버튼의 "진행 중"·`aria-pressed`와 가이드 포커스 효과는 `running`(과 activeOwner)이 기준이고, `isOpen`을 더 이상 그 뜻으로 쓰지 않는다.
- **닫기 의미(BR121.5)**: 패널 ✕는 어느 주인이 앞이든 **패널만** 닫는다 — 가이드의 `running`과 탐색의 선택은 유지된다(시연 종료는 [끝내기]·마지막 장면뿐). 다시 열기: 위 표시줄 가이드 버튼(`open('u7-demo')`) 또는 대상 재선택(`open('u1-explorer')`).
- **활성 주인이 가용하지 않게 되면(BR121.5)**: (예: 상세가 앞인 채 `/explore`를 떠남, 가이드가 앞인 채 [끝내기]) 다른 등록의 `useAvailable()`이 true면 `activeOwner`를 그쪽으로 넘기고 패널을 유지, 아니면 패널을 닫는다.
- 내용이 바뀌면 aria-live polite로 한 줄 알린다("패널: <대상 이름> 상세" / "패널: 시연 가이드")(BR121.3).
- 크기·위치는 지금처럼 하나의 공유 값이다(BR121.4).
- 시연 장면 이동마다 가이드가 `open('u7-demo')`를 부른다 — 지금은 `start()`만 패널을 열므로 `move()`에 호출을 **더한다**(검토 확인 사항). 그래서 가이드가 늘 앞에 오고 장면 강조가 가려지지 않는다(AC1.4.2). 가이드가 앞일 때 사용자가 대상을 고르면 `open('u1-explorer')`로 상세가 앞에 오고 머리에 `[시연 가이드로]`가 생긴다(AC1.4.1).

## 4. 키보드 (BR120, AC1.3.1·AC1.3.2)

- 트리: Cloudscape TreeView의 WAI-ARIA 키(화살표 이동, ←→ 접기·펼치기, Home·End, Enter 고르기) + 지금 Space 보완 그대로(BR120.1).
- **F6**(확정, questions 파일): 트리에 포커스가 있고 선택이 있으면 상세 패널 머리로, 패널 안에서 F6이면 트리의 고른 대상으로 돌아온다(BR120.2). 패널 머리의 전환·닫기 버튼과 내용은 Tab 순서.
- 전체 상세 보기·팀/인텐트 목록 링크는 키보드로 도달·동작한다.

## 5. 역할 상자 제거 (BR122, FR14, US14.1)

- 위 표시줄의 역할 고르기 상자(`RoleSelect`)를 없앤다(BR122.1, AC14.1.x).
- `atlas.role` 저장 값을 읽지 않는다: `readStoredRole`·`ROLE_HOMES` 첫 화면 이동을 걷어내고, `/`는 늘 대시보드다(BR122.2, FR14.2). 남은 저장 값은 화면에 영향이 없다.
- 시연 가이드의 장면·진행은 역할과 무관했으므로 8장면은 그대로 동작한다(scenes.ts의 `act`는 역할이 아니라 장면 묶음 이름 — 변경 없음).
- 역할을 고르던 지난 시험은 확인하던 내용 중 남는 것(시연 진행, 위 표시줄 구성)을 새 단언("상자가 없음", 장면 동작)으로 바꾼다. 단언 수 유지, 이유는 코드 요약에(team.md).

## 6. 규칙

규칙의 yaml 원본은 이 단계의 `rules.md`(BR119~BR122)에 있다. 아래는 요약이다.

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR119.1~BR119.5 | 트리 본문 좌측 페인, 패널 상세(수준별 표), 선택 없음·없는 키, 전체 상세 링크, 주소·뒤로 가기 | FR1.1~FR1.3 |
| BR120.1~BR120.2 | 트리 키보드 유지, F6 포커스 이동 | FR1.5 |
| BR121.1~BR121.4 | 마지막에 연 쪽, 전환 버튼 조건, aria-live, 크기·위치 공유 | FR1.4, C36 |
| BR122.1~BR122.2 | 역할 상자·`atlas.role` 읽기 제거, `/`는 대시보드 | FR14 |

## 7. 바뀌는 시험 (team.md — 값·위치만, 단언 수 유지, 이유는 코드 요약에)

| 시험 | 지금 쓰임 | 바꾸는 방법 |
|---|---|---|
| `tests/e2e/u1-walking-skeleton/*.spec.ts`, `tests/u1-walking-skeleton/web/*` | 트리가 사이드바(navigation)에 있다는 전제, 본문의 IntentDetailHeader | 트리는 본문 페인에서 같은 단언, 인텐트 상세 머리는 패널 안에서 같은 값 |
| `tests/e2e/u7-demo/demo.spec.ts`(역할 고르기 시험 149·156~173행 부근) | 역할 고르기·`ROLE_HOMES` 이동 | 역할 단언 → "상자 없음"(`u7-role-select` 부재) + 장면 진행 단언, 단언 수 유지 |
| `tests/u7-demo/web/role.test.tsx`, `tests/u7-demo/web/helpers.ts` | `atlas.role` 저장·읽기·이동 | 남는 내용(저장 값이 있어도 화면 무영향, `/`는 대시보드)으로 교체, 단언 수 유지 |
| `tests/u7-demo/web/shell-panel.test.tsx` | 패널 열기(`onClick={panel.open}` 꼴 포함), 단일 등록 전제 | 앱 틀 변경의 직접 시험 — `open('u7-demo')` 경로·다중 등록·전환 버튼으로 같은 내용을 확인, 핸들러 직접 전달은 `() => open(…)`으로 |
| 시연 8장면 끝-끝 | 장면 선택자·진행 | 그대로 통과해야 함(장면 선택자 변경 없음 — 장면 2의 `project-space-table` 포함) |

위 표에 없는 파일에서 트리 위치·역할 상자에 기대는 곳이 코드 생성 중 더 나오면 같은 방법으로 옮기고 코드 요약 표에 더한다.

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 4·Minor 6) 반영: 패널 내용의 필드·출처 확정과 시안 대비 의도된 축소(2절, M1), 가이드 `running`을 패널 열림과 분리하고 닫기·대체 규칙을 정함(3절·BR121.5, M2), 사용자 선택은 `open('u1-explorer')` 직접 호출·이력 복원은 가이드를 가로채지 않음(1절, M3), 탐색 공유 저장과 `useAvailable` 정의(frontend-components.md, M4), `activeOwner` 노출 위치·`open()` 인자 보호·첫 등록 주석·시험 파일명(3절·7절, Minor).
- [assumption] 패널 데이터는 새 API 없이 지금 응답과 기존 질의 값만 쓴다(2절 표). 서버 변경 없음.
- [assumption] 트리 페인의 크기 조절은 CSS `resize` 또는 드래그 핸들 중 구현이 작은 쪽을 코드 생성에서 고른다. 크기 조절은 보조 편의 기능이고 기본 280px로 모든 AC가 성립하므로, 키보드로 크기를 못 바꿔도 동등한 이용이 막히지 않는다(WCAG 실패 아님 — 모든 내용·기능은 키보드로 닿음).
- **결정(검토 Minor 반영)**: `RoleId`·`ROLE_IDS`(`src/shared/contracts/demo.ts`)는 서버가 쓰지 않음을 확인했으므로 **삭제한다**. `role.ts`(ROLE_STORAGE_KEY 포함)·`RoleSelect.tsx` 삭제, `GuideState`의 `role`·`setRole` 필드와 역할 문구 키(`u7.role.*`)도 함께 지운다. API 응답 모양과 무관(NFR7 영향 없음).
- [assumption] 진입 묶음 여유가 작으므로(직전 실측 977B) 패널 내용 부품(`ExplorerDetailPanel`)은 지연 불러오기로 감싸는 것을 전제로 한다 — 확정과 수치는 NFR 단계 몫.
