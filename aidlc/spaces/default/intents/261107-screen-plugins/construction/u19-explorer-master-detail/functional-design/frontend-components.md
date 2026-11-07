# 화면 부품 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단계의 `functional-spec.md`(BR119~BR122), `inception/refined-mockups/{mockups.md 1절, interaction-spec.md}`, C36, 지금 코드 `src/web/u1-walking-skeleton/{ExplorerPage.tsx, ExplorerTree.tsx, IntentDetailHeader.tsx, use-explorer-data.ts}`, `src/web/app-shell/{registry.ts, shell-context.tsx, ShellLayout.tsx}`, `src/web/u7-demo/{guide-state.tsx, GuidePanel.tsx, TopBarControls.tsx, RoleSelect.tsx, role.ts}`.

## AppShell (고침 — C36 확장, 전부 선택 필드)

| 항목 | 내용 |
|---|---|
| `registry.ts` | `SplitPanelRegistration`에 `id?: string`, `useAvailable?: () => boolean`(훅 — 등록 단위의 프로바이더 안에서 실행), `switchLabel?: string`(문구 키) 추가 |
| `shell-context.tsx` | `SplitPanelState`에 `activeOwner: string \| null` 추가, `open(owner?: string)` 서명 확장. 없으면 첫 등록(지금 동작) |
| `ShellLayout.tsx` | `useSplitPanelProps`: 등록 여러 개 중 activeOwner의 것을 그림. 머리에 전환 버튼(다른 쪽 `useAvailable()` true일 때만, 가려진 쪽의 `switchLabel`), aria-live polite 한 줄(BR121.3). 등록 하나뿐이면 지금과 같은 화면 |
| 경계 | 앱 틀은 단위 이름을 모른다 — id는 등록이 주는 불투명 문자열. web-u1·web-u7은 서로 가져오지 않음 |

## ExplorerMasterDetail (고침, web-u1)

| 부품 | 내용 |
|---|---|
| `ExplorerPage.tsx` | 트리를 `navigation`에서 본문 좌측 페인으로(기본 280px, 크기 조절). 사이드바는 공용 메뉴. 본문 오른쪽은 지금 인텐트 목록. 선택 없음 안내·없는 키 한 줄(BR119.3). 분할 패널 등록(`id: 'u1-explorer'`, `switchLabel: 'u1.panel.switchToDetail'`). 사용자 선택마다 `open('u1-explorer')` 직접 호출(기능 명세 1절 규칙) |
| 공유 저장(새, web-u1 `explorer-panel-state.ts`) — **검토 M4 반영** | 작은 외부 저장(`useSyncExternalStore`): ExplorerPage가 검증된 선택(수준·키·이름)과 패널에 필요한 데이터 조각(트리 집계 값, 목록 total·행, IntentDetail)을 써 넣고, `ExplorerDetailPanel`과 `useAvailable`이 읽는다 — 패널이 같은 데이터를 중복 요청하지 않음. ExplorerPage가 내려가면 비워져 `useAvailable()`이 false(어느 화면에서든 던지지 않음). "선택 있음" = 저장에 검증된 선택이 있음(없는 키 not-found는 선택 없음) |
| `ExplorerDetailPanel`(새, web-u1) | 수준별 요약(기능 명세 2절 표 — 필드·출처 확정): MetricCard 숫자, 진행 중 수 질의(`status=in-flight`의 `meta.page.total`, 범위당 1회)와 프로젝트 플러그인 칸(지금 숫자 자리 부품 — 자리가 스스로 요청, 글자 U16 몫)만 패널 자체 요청, 나머지는 공유 저장 재사용. 팀·인텐트 목록, `[전체 상세 보기 →]`. 로딩 카드 스켈레톤, 패널 안 오류는 패널 안에만. 진입 묶음 여유가 작아 지연 불러오기로 감싸는 전제(확정은 NFR 단계) |
| `ExplorerTree.tsx` | 이동만(코드 변화 최소). Space 보완·TreeView 키 유지(BR120.1) |
| F6(BR120.2) | ExplorerPage 수준의 keydown: 트리 → 패널 머리 포커스, 패널 → 트리 선택 항목 포커스 |
| test id | 기존 `explorer-tree`·`explorer-*-detail-link` 유지, 새 `explorer-detail-panel`, `explorer-no-selection`, `explorer-not-found` |
| 문구 | `u1.panel.*`, 안내·없는 키 문구 ko·en(EmptyStates 문구 그대로) |

## DemoGuide (고침, web-u7)

| 부품 | 내용 |
|---|---|
| `guide-state.tsx` — **검토 M2 반영** | 새 상태 `running`(시작 true, [끝내기]·마지막 장면 false)을 패널 열림과 분리해 둔다. 패널 등록 `id: 'u7-demo'`, `useAvailable: () => running`, `switchLabel: 'u7.panel.switchToGuide'`. `start()`의 `panel.open()`을 `open('u7-demo')`로 바꾸고 **`move()`에도 `open('u7-demo')` 호출을 더한다**(지금은 start만 염). `isOpen` 소비처 교체: TopBarControls의 "진행 중"·`aria-pressed` → `running`; 제목 포커스·닫힘 시 `stopHighlight`·시작 버튼 포커스 복귀 → `running && activeOwner === 'u7-demo'` 기준(✕는 running을 끄지 않음 — BR121.5). `useRole`·`ROLE_HOMES` 이동과 `GuideState.role`·`setRole` 제거(BR122.2) |
| `TopBarControls.tsx` | `RoleSelect` 제거(BR122.1). 나머지 버튼 순서·동작 유지. 가이드 버튼의 눌림 상태는 `running` |
| `RoleSelect.tsx`·`role.ts`·`src/shared/contracts/demo.ts`의 `RoleId`·`ROLE_IDS` | **삭제 확정**(서버 미사용 확인 — 검토 Minor). `ROLE_STORAGE_KEY`도 지움(읽지 않으니 불필요). 역할 문구 키(`u7.role.*`) ko·en 제거 |
| 장면 | `scenes.ts` 변경 없음(`act`는 장면 묶음 이름). 8장면 끝-끝 유지 |

## 안 바꾸는 것

- 서버·API 전부. 기존 `/projects/<키>`·`/spaces/<키>`·`/intents/<키>` 화면. 인텐트 목록·범위 필터. 장면 선택자(`project-space-table` 포함). 플러그인 칸 글자(U16), 추적 글자(U20).

## Assumptions & Open Questions

- [assumption] 패널 머리 글자는 "조직 · <이름>"/"프로젝트 · <이름>" 꼴(시안 1.1절). 머리 키는 등록의 `header` 문구 키 + 동적 이름(기존 header 처리 방식 안에서 해결, 코드 생성에서 확정).
