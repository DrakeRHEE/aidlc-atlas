# 기능 설계 질문 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: `inception/units-generation/unit-of-work.md`(U19), `unit-of-work-story-map.md`(US1.1~US1.4, US14.1), `inception/user-stories/stories.md`(AC1.1.1~AC1.4.2, AC14.1.x), `inception/refined-mockups/{mockups.md 1절·10절·11절, interaction-spec.md}`, `inception/requirements-analysis/requirements.md`(FR1·FR14), `inception/contract-design/contract-summary.md`(C36), 지금 코드 `src/web/u1-walking-skeleton/{ExplorerPage.tsx, ExplorerTree.tsx}`, `src/web/app-shell/{shell-context.tsx, registry.ts, ShellLayout.tsx}`, `src/web/u7-demo/{guide-state.tsx, role.ts, TopBarControls.tsx, scenes.ts}`.
>
> 묻지 않고 정해 두는 것(앞 단계에서 이미 정함):
> - 패널 겹침 규칙: **마지막에 연 쪽이 패널을 쓴다**. 전환 버튼은 두 내용이 다 있을 때만 머리에 보인다(시안 1.3절, 시안 단계 Q1 A). 시연 장면이 이동할 때는 가이드가 다시 열리므로 가이드가 앞에 온다.
> - 패널 내용(AC1.1.5): 시안 1.1절의 수준별 목록 그대로(조직: 프로젝트·팀·인텐트 수 / 프로젝트: 팀·인텐트·진행 중 + 플러그인 칸 + 팀 목록 / 팀: 인텐트 수·진행 중 수 + 인텐트 처음 10개 / 인텐트: 상태·현재 단계·시작 시각·핵심 숫자).
> - 역할 상자 제거(FR14): 위 표시줄의 역할 고르기와 `atlas.role` 읽기·`ROLE_HOMES` 이동을 없앤다.
> - 선택 없음·없는 키 문구(AC1.1.6·AC1.2.3): 시안 11절·EmptyStates 그대로.

## Questions

없음. 이 단위의 열린 결정 두 가지는 이렇게 확정한다(둘 다 기술 선택이라 요청자 결정이 필요 없다):
- **AC1.3.2의 키 = `F6`** (interaction-spec의 후보 그대로): 트리에서 F6이면 상세 패널 머리로, 패널에서 F6이면 트리의 고른 대상으로 포커스가 돌아온다. 패널 머리의 전환·닫기 버튼은 Tab 순서로 닿는다(패널 안 포커스 이동은 지금 Cloudscape 동작).
- **AC1.4.1의 우선 규칙 = 마지막에 연 쪽**(이미 시안 Q1 A로 결정됨 — 여기서는 확인만).

## Assumptions & Open Questions

- [assumption] Cloudscape `TreeView`(지금 ExplorerTree)가 WAI-ARIA 트리 키보드(화살표·Home·End·펼침)를 이미 제공하므로 AC1.3.1은 트리를 본문 페인으로 옮겨도 그대로 성립한다(Space 보완 코드 유지).
