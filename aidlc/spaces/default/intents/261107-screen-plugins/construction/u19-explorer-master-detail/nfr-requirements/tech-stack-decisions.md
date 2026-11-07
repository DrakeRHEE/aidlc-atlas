# 기술 선택 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `functional-design/`(frontend-components.md 포함), `inception/requirements-analysis/requirements.md`(NFR3·NFR7·NFR8·NFR9·NFR10), C36, `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`, `vitest.config.ts`(PATH_TARGETS 25곳), team.md.

| ID | 결정 | 이유 |
|---|---|---|
| NFR10.192 | 새 실행 의존 0개. 트리는 기존 Cloudscape `TreeView`, 패널은 기존 `SplitPanel`·`AppLayout`, 공유 저장은 React 내장 `useSyncExternalStore`. `ExplorerDetailPanel`은 `React.lazy` + 고정 `import()`(기존 지연 차트 방식)로 지연 묶음 | NFR10, FD 전제 |
| NFR11.192 | 코드 위치: 앱 틀 확장은 `registry.ts`·`shell-context.tsx`·`ShellLayout.tsx`, 탐색은 `u1-walking-skeleton/{ExplorerPage.tsx, ExplorerDetailPanel.tsx(새), explorer-panel-state.ts(새)}`, 가이드는 `u7-demo/{guide-state.tsx, TopBarControls.tsx}`(+ `RoleSelect.tsx`·`role.ts`·`shared/contracts/demo.ts`의 RoleId 삭제) | NFR11, components.md |
| NFR9.191 | 시험: Vitest web — 공유 저장·useAvailable, 열기 규칙(사용자 선택·이력 복원·같은 대상 재선택), 전환 버튼 조건, running 분리(✕가 시연을 끝내지 않음), BR121.5 대체 규칙, 역할 제거(AC14.1.2), **실패 격리(검토 m1): 진행 중 수 질의 실패·플러그인 자리 실패 시 오류가 패널 안에만 보이고 트리·목록은 그대로**. 끝-끝 — `tests/e2e/u19-explorer-master-detail/`: AC1.1.1~AC1.2.3 흐름, F6, 시연 8장면 재확인, 선택 없음·없는 키, 패널 1초 경과 단언(NFR1.191), axe. 시험 폴더 `tests/u19-explorer-master-detail/{web,server}/`를 `vitest.config.ts` include에 추가. 기존 시험 이동은 FD 7절 표(단언 수 유지) | team.md, NFR7, construction.md Error Handling |
| NFR9.192 | 경로별 95%: 새 순수 로직 파일 `src/web/u1-walking-skeleton/explorer-panel-state.ts`를 `PATH_TARGETS`에 [u19-explorer-master-detail] 소유로 추가(25 → 26곳). **앱 틀의 owner 판정·인계 로직(BR121.1·121.5 — 가장 틀리기 쉬운 규칙)은 순수 함수로 분리해**(예: `app-shell/split-panel-owner.ts`) 같이 95% 대상에 넣을지 코드 생성에서 실측으로 정하고 결과를 코드 요약에 적는다(검토 m3). `ExplorerDetailPanel`은 화면 부품이라 전체 80%로 덮음 | NFR9, team.md 소유 단위 규칙 |
| NFR7.191 | 호환(전용 행): 서버 응답 모양 불변(기존 응답 모양 시험 통과). 시연 8장면·장면 선택자(`project-space-table` 포함) 유지. 기존 `/projects`·`/spaces`·`/intents` 화면 불변. 시험 이동은 파일별 전후 단언 수를 코드 요약 표에 기록 | NFR7, team.md |
| NFR3.191 | 접근성: 탐색 화면 axe 등급 무관 0건, 라이트·다크 × (선택 없음·선택됨·전환 버튼 보임) 조합. 트리 WAI-ARIA 키 유지, F6 왕복, 패널 머리·전환·닫기 버튼 키보드 도달, aria-live polite 알림 1회. **다중 등록·aria-live 영역은 모든 화면의 앱 틀에 들어가므로**(검토 m4) 기존 화면 axe 시험(패널 닫힘 상태의 빈 live 영역 포함)이 그대로 통과함을 확인 — 기존 axe 시험들이 ShellLayout 전체를 검사하므로 이 영역을 실제로 거친다 | NFR3, team.md axe 규칙 |
| NFR8.191 | 새 문구 ko·en: `u1.panel.*`(머리·전환·안내·없는 키), `u7.panel.switchToGuide`. 역할 문구 키(`u7.role.*`) 삭제는 ko·en 동시 | NFR8 |

## Assumptions & Open Questions

- [assumption] F6 키는 jsdom에서 keydown 합성으로, 끝-끝에서 실제 키 입력으로 각각 확인한다. 끝-끝의 축은 `tests/e2e/u19-explorer-master-detail/`에 모으고, 기존 u1·u7 끝-끝은 FD 7절 표대로 값만 옮긴다.
