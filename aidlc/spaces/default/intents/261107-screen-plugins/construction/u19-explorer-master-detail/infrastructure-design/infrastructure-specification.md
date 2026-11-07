# 인프라 명세 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단위의 `nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(AppShell·ExplorerMasterDetail·DemoGuide — 같은 웹 묶음, 같은 Node 프로세스), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U19는 화면·앱 틀 코드만 바꾼다 — 서버 코드·라우트·읽는 파일·쓰는 곳 전부 그대로(NFR2.191, 커밋 전 `git diff --name-only`에 `src/server/` 없음).

| 항목 | 값 |
|---|---|
| 실행 | `npm start`, 바인딩 `127.0.0.1:4780`(바뀌지 않음) |
| 서버 경로 | 변경 없음. 기존 `/intents` 질의의 기존 파라미터(`status`·`page`)만 더 쓴다 |
| 읽는 곳·쓰는 곳 | 변경 없음. 브라우저 저장은 읽기도 끊는다(`atlas.role` 미사용 — NFR2.193) |
| 웹 묶음 | 진입 한도 709,610B 그대로(여유 977B). 새 지연 청크 `explorer-panel`(vite 그룹 + `CHART_CHUNKS` 한도 등록). 중간 실측 1회 + 최종 순증가 기록(NFR10.191) |
| 저장소에 더하는 파일(새) | `ExplorerPanelBoundary.tsx`·`ExplorerDetailPanel.tsx`·`explorer-panel-state.ts`·`split-panel-owner.ts`와 시험 폴더 — 샘플 데이터 추가 없음(NFR4.191) |
| 고치는 파일(서버 제외) | `app-shell/{registry.ts, shell-context.tsx, ShellLayout.tsx}`, `u1-walking-skeleton/{ExplorerPage.tsx, api.ts}`, `u7-demo/{guide-state.tsx, TopBarControls.tsx}`, `vite.config.ts`, `scripts/check-bundle.mjs`, `vitest.config.ts`, `eslint.config.js`(필요 시), 이동 대상 시험들 — 전체는 `nfr-design/logical-components.md` 부품 지도 |
| 지우는 파일 | `u7-demo/{RoleSelect.tsx, role.ts}`, `shared/contracts/demo.ts`의 RoleId(파일 전체면 파일째) |
| CSP·Host/Origin 검사 | 바뀌지 않음 |
| 비밀 값 | 없음 |
| 새 실행 의존 | 없음(NFR10.192) |

## 되돌리기

- 화면 커밋이라 직전 `main` 커밋 체크아웃 + 같은 실행 명령(team.md). 데이터·설정 이행 없음 — 남은 `atlas.role` 저장 값도 옛 버전으로 돌아가면 그대로 다시 읽힌다(양방향 안전).

## Assumptions & Open Questions

- [assumption] `vite.config.ts`의 `codeSplitting.groups` 추가는 빌드 설정 변경이지 인프라 변경이 아니다(산출물 구조만 바뀜). `check:bundle`이 그 구조를 검사한다.
