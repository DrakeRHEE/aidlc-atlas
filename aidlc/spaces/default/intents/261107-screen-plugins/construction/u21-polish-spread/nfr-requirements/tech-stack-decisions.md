# 기술 선택·품질 기준 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `functional-design/`, `inception/requirements-analysis/requirements.md`(NFR7 호환, NFR9 품질, NFR10 의존, NFR11 유지보수), team.md(Testing Posture·Code Style), 지금 `vitest.config.ts`(`PATH_TARGETS` 31곳).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR7.211 | 호환: 확장은 **열거 값 추가 하나**(`ANALYTICS_KINDS` + `plugin-spread`)와 **새 경로 응답 하나**(C39)뿐이다. 기존 분석 종류의 응답 모양·계산·`*_REQUIRED_FIELDS`는 불변. `/analytics/:kind`의 404·400 규칙도 불변 | 기존 응답 모양·라우트 시험 그대로 통과(단언 불변) |
| NFR7.212 | 화면 구조는 바꾸되 지난 시험이 확인하던 내용은 새 위치의 시험으로 옮기고 **단언 수를 줄이지 않는다**: FD 4절 표의 파일들(routes 48·scale 6·analytics 19·reports.test.tsx 44·pages 17·i18n 9·top-bar 20·settings-menu 21·ingestion e2e 34·reports e2e 59)과 **위험 항목인 U18 900×900 e2e**를 파일별 전후 단언 수로 기록한다 | 파일별 전후 단언 수 표 + 전체 시험 통과 |
| NFR7.213 | 시연 가이드 8장면과 시연 선택자는 그대로 동작한다(사이드바 초기 접힘이 장면 이동을 막지 않는다) | 장면 e2e 그대로 통과 |
| NFR9.211 | 시험: server — 확산 계산 전 조합·경계·총함수, 두 분기(쓰는 쌍·판정 가능 0), 400·404·409, 두 경로 값 일치, 해시 불변, 규모(2,000×50). web — 탭 다섯·경로·문구, 줄 형식(`3/4 (75%)`·`— (분모 0)`·확인 불가), 빈 상태, 설정 메뉴의 마지막 읽기, 폭 판정 1회·`matchMedia` 없음. e2e — 확산 탭, 900px(문서 스크롤·시작 버튼 한 줄·사이드바 접힘), 콘솔 오류 0건(바뀐 화면 전부), axe 라이트·다크. 폴더 `tests/u21-polish-spread/{server,web}/`·`tests/e2e/u21-polish-spread/` include 추가 | `npm run verify` |
| NFR9.212 | 경로별 95%: 확산 계산 새 파일을 `PATH_TARGETS`에 `u21-polish-spread` 소유로 **더한다**(31 → 32) — 입출력 없는 순수 파일이라 U21 시험만으로 덮을 수 있으므로 **"더한다"가 기본**이다(검토 m-4). 못 덮으면 그 사유와 실측 커버리지를 코드 요약에 적고 요청자와 정한다. `calc/**`의 소유자 목록은 건드리지 않는다 | `vitest.config.ts` + `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수 단언(31 → 32)·시험 이름·주석 표 동기화, U21 단독 실행 커버리지 |
| NFR10.212 | 새 실행 의존 없음. 탭·표는 이미 있는 Cloudscape 부품으로 만든다 | `package.json` diff 비어 있음 |
| NFR11.212 | 코드 위치: 확산 계산 `src/server/u8-reports-analytics/plugin-spread.ts`(새, `calc/**` 밖), 화면 `src/web/u8-reports-analytics/PluginSpreadTab.tsx`(새) + `paths.ts`·`messages.ts`·`ReportsPage.tsx`, 폭 판정 `src/web/app-shell/ShellLayout.tsx`, 마지막 읽기 이동 `src/web/u2-ingestion/{TopBar.tsx,SettingsMenu}`, 계약 `src/shared/contracts/reports.ts`(U21 소유 — C39), **지연 청크 설정 `vite.config.ts`와 묶음 검사 `scripts/check-bundle.mjs`**(검토 M-2 — 탭 본문을 지연시키면 둘 다 고쳐야 한다), 가짜 문 `tests/u8-reports-analytics/fixtures/u8-setup.ts`, 공용 e2e 헬퍼 `tests/e2e/helpers/` | NFR11, components.md |

## Assumptions & Open Questions

- [assumption] 확산 계산 파일 이름(`plugin-spread.ts`)과 탭 부품 이름은 설계에서 확정하되 `calc/**` 밖이라는 점은 unit-of-work가 이미 정했다.
