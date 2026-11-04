# 상호작용 명세

> 입력: `ideation/rough-mockups/wireframes.md`·`user-flow.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/practices-discovery/team-practices.md`, `mockups.md`, `design-system-mapping.md`. 형식은 `.claude/knowledge/aidlc-design-agent/component-spec-template.md`를 따른다. 반응형은 데스크톱 전용이라 1280px 이상 기준만 적는다(Q4).

## 데이터 모드 스위치 (DataModeToggle)

| Field | Value |
|---|---|
| Component | DataModeToggle |
| Description | 데모/실제 데이터를 바꾸고 지금 모드를 글자로 늘 보여준다 (US1.5) |
| Category | input |

| State | Description | Trigger |
|---|---|---|
| default | "데이터: 실제" 또는 "데이터: 데모" 글자 표시 | page load |
| loading | 전환 직후 데이터를 다시 읽는 동안 스피너 | toggle |
| error | 새 모드 데이터를 못 읽음 → 알림 + 이전 모드 유지 | read failure |

- 전환해도 지금 화면에 머문다. 지금 보던 항목이 새 모드에 없으면 "이 모드에는 이 항목이 없습니다 — 목록으로"(AC1.5.3).
- 시연 가이드가 열려 있으면 같은 장면에 머문다(AC5.1.2).

| Requirement | Implementation |
|---|---|
| ARIA role | switch (Cloudscape `Toggle`) |
| Keyboard interaction | Tab으로 포커스, Space로 전환 |
| Label / aria-label | "데이터 모드: 데모" / "데이터 모드: 실제" |
| Screen reader | 전환 후 "데모 데이터로 바꿨습니다" 알림 |

## 다시 읽기 (RefreshControl)

| Field | Value |
|---|---|
| Component | RefreshControl |
| Description | 마지막 읽기 시각과 [다시 읽기] (US1.3) |
| Category | feedback |

| State | Description | Trigger |
|---|---|---|
| default | "마지막 읽기 HH:MM" + [다시 읽기] | — |
| loading | 버튼 비활성 + "읽는 중…" | 버튼, 주기, 앱 시작 |
| busy | 이미 읽는 중일 때 다시 누르면 "이미 읽는 중" 짧은 알림, 요청 무시 | 중복 요청 (AC1.3.3) |
| error | "자동 읽기 실패 — 마지막 성공 HH:MM" 알림 유지 | 실패 (AC1.3.4) |

- 끝이 잘린 마지막 줄은 이번 읽기에서 반영하지 않고 "읽지 못한 기록"에도 세지 않는다. 다음 읽기에서 줄이 완성되면 반영한다(사용자 스토리 리뷰 R-05).
- 시연 규모에서 다시 읽기는 10초 안에 끝나야 한다(NFR1).

## 시연 가이드 패널 (DemoGuidePanel)

| Field | Value |
|---|---|
| Component | DemoGuidePanel |
| Description | 3막 8장면을 차례로 안내 (US5.1) |
| Category | navigation |

| State | Description | Trigger |
|---|---|---|
| closed | 보이지 않음 | 기본 |
| open | 장면 제목, 발표 메모, [이전] [다음] [닫기] | [▶ 시연 시작] |
| first / last | 첫 장면에서 [이전] 비활성, 마지막 장면에서 [다음] → [끝내기] | 장면 위치 |
| empty | "이 모드에는 보여줄 데이터가 없습니다" + [데모 켜기] [다음 장면] | 대상 데이터 없음 |

| Requirement | Implementation |
|---|---|
| ARIA role | complementary (분할 패널) |
| Keyboard interaction | Esc 닫기, 패널 안 Tab 순환, 단축키 → (다음) ← (이전) |
| Focus management | 열면 패널 제목으로, 닫으면 [▶ 시연 시작]으로 (AC5.1.3) |
| Screen reader | 장면이 바뀌면 "2막 성과 1/3: 단계별 소요 시간, 강조됨: 단계 타임라인" |

- 장면 목록은 데이터(번호, 막, 화면, 강조 영역, 메모)로 관리한다(`mockups.md` 표).

## 단계 타임라인 (StageTimeline)

| Field | Value |
|---|---|
| Component | StageTimeline |
| Description | 인텐트 단계 칩을 가로로 나열 (US3.1) |
| Category | display / navigation |

| State | Description | Trigger |
|---|---|---|
| default | 칩: 상태 아이콘 + 이름 + "경과 2.2h (대기 0.9h)" | load |
| selected | 칩 테두리 강조 + "선택됨", 아래 영역 걸러짐 | click / Enter |
| empty | "아직 시작한 단계가 없습니다" | 단계 없음 |

- 다시 누르면 선택이 풀리고 전체가 보인다.

| Requirement | Implementation |
|---|---|
| ARIA role | 칩마다 button, aria-pressed |
| Keyboard interaction | Tab으로 칩 이동, Enter/Space 선택 |
| Label / aria-label | "Feasibility, 완료, 경과 1.1시간, 대기 0.4시간" |

## 참여자별 의사결정 그래프 (DecisionGraph)

| Field | Value |
|---|---|
| Component | DecisionGraph |
| Description | 사람별 레인에 참여·대기 구간과 결정 점 (US2.12, US2.13) |
| Category | display |

| State | Description | Trigger |
|---|---|---|
| default | 레인, 단계 띠, 실선·점선, 점, 라벨 | load |
| focus / selected | 점 테두리 강조 + 선택 정보 줄 갱신 | Tab / click / Enter |
| collapsed | 상위 8명 + "기타 N명" | 참여자 9명 이상 |
| expanded | 모든 레인 | "기타" 선택 |
| empty | "아직 기록된 의사결정이 없습니다" | 결정 없음 |
| filtered | 선택한 단계·사람만 | 타임라인 칩, 필터 |

| Prop | Type | Required | Default | Description |
|---|---|---|---|---|
| lanes | object[] | yes | — | 사람(이름, 근거, 색), AI 레인, 미확인 레인 |
| events | object[] | yes | — | 시작, 대기 시작, 결정 시각, 종류, 단계, 원문 링크 |
| showLabels | boolean | no | true | 시간 라벨 표시 |
| maxLanes | number | no | 8 | 접기 전 최대 레인 수 |

| Requirement | Implementation |
|---|---|
| ARIA role | img(전체 설명) + 점마다 button |
| Keyboard interaction | Tab으로 점을 시간순 이동, Enter 선택, "기타" 레인도 Enter로 펼침 |
| Label / aria-label | "kim@, Intent Capture, 승인, 경과 2.1시간, 대기 0.9시간" |
| Contrast ratio | 레인 색·점 3:1 이상(두 테마), 글자 4.5:1 |
| Screen reader | 같은 내용의 표(사람, 단계, 결정, 시각, 경과, 대기)를 [표로 보기]로 제공 |
| Focus management | 선택 후 [피드에서 열기]로 이동하면 해당 피드 항목으로 포커스 |

- 시간 계산: 참여 구간 = 질문을 받은 시각(없으면 단계 시작) → 답한 시각, 대기 = 승인 대기 시작 → 결정. 시각은 이 컴퓨터 시간대로 표시.

## 이벤트 피드 (EventFeed)

| State | Description | Trigger |
|---|---|---|
| default | 최신 20건, [더 보기] | load |
| expanded | 질문 원문·선택지·답변 원문·리뷰 처리·산출물 링크 | 항목 Enter / click |
| filtered | 종류·사람·단계로 걸러짐 | 필터 |
| empty | "이 조건의 기록이 없습니다" | 결과 없음 |

- 원문은 글자로만 보여준다(마크업 실행 안 함, AC2.10.3).
- 외부 링크(산출물 열기)는 이 컴퓨터의 파일을 여는 링크이며 새 창.

## 사내 도구 카탈로그 폼과 삭제 확인 (CatalogForm, DeleteConfirm)

| State | Description | Trigger |
|---|---|---|
| default | 이름*, 도구*, 하니스별 제공, 설명, 문서 링크 | [등록] / [수정] |
| error | 필드 아래 "이름을 입력하세요", 다른 입력 유지 | 저장 시 검증 실패 |
| saving | [저장] 비활성 + 스피너, 두 번 눌러도 한 번만 저장 | 저장 |
| confirm-delete | 대화상자 "jira-sync를 삭제할까요? 적용 현황의 열도 사라집니다." | [삭제] |

| Requirement | Implementation |
|---|---|
| Focus management | 대화상자 열면 [취소]에 포커스, 닫으면 [삭제] 버튼으로 복귀, Esc = 취소 |

## 플러그인 적용 현황 표 (PluginMatrix)

| State | Description |
|---|---|
| on | "● 켜짐 (하니스)" — 성공 상태 |
| installed-off | "◐ 설치됨·꺼짐 (하니스)" — 경고 |
| not-applied | "○ 미적용" — 비활성 |
| unknown | "? 확인 불가" + 누르면 이유 팝오버 — 오류 |

- 칸 하나하나가 표 셀이며, 화면 낭독기는 "aidlc-atlas, jira-sync, 켜짐, Claude Code"로 읽는다.

## 상단 검색 (GlobalSearch)

- 2글자부터 제안. 묶음: 조직 / 프로젝트 / 팀 / 인텐트 / 사람. 마지막 줄 "의사결정에서 '…' 찾기" → S6(AC2.7.2).
- 키보드: ↑↓ 이동, Enter 열기, Esc 닫기.

## 테마·언어 전환 (ThemeSwitch, LanguageSwitch)

- 바꾸면 즉시 반영, 화면·스크롤 위치 유지, 앱을 다시 켜도 유지(AC1.7.3).
- 움직임 줄이기 설정을 켠 사용자에게는 전환 애니메이션이 없다.

## Assumptions & Open Questions

None.
