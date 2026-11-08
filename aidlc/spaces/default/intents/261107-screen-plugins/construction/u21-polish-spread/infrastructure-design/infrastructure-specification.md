# 인프라 명세 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단위의 `nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, observability-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(ReportsAnalytics·ReportsScreens·AppShell — 같은 Node 프로세스·웹 묶음), `inception/contract-design/contract-summary.md`(C39·C34), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U21은 기존 분석 서버에 종류 하나(C39)와 보고 화면에 탭 하나를 더하고, 앱 틀의 좁은 화면 동작을 고친다 — 전부 기존 프로세스 안.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`, 바인딩 `127.0.0.1:4780`(불변) |
| 서버 경로 | **새 경로 모양 없음** — 기존 `GET /analytics/:kind`가 받는 값에 `plugin-spread`만 는다(C39). 404·400(`from`·`to`·`timeZone`)·409·`no-store`는 형제 종류와 같은 코드를 탄다 |
| 읽는 곳·쓰는 곳 | 불변 — 확산 입력은 U16이 계산해 둔 C34 요약뿐(새 파일 읽기 없음, 해시 불변 시험으로 증명). 쓰기 없음 |
| 캐시 | 기존 분석 캐시(키 `snapshotId|kind|from|to|today`, LRU 8)에 종류 하나가 더 들어간다 — 새 캐시 슬롯 없음. U16의 지연 메모는 스냅샷당 한 번만 만들어진다 |
| 웹 묶음 | 진입 한도 709,610B 그대로(U21 시작 재실측 **702,963B**, 여유 6,647B). 확산 탭 본문은 **새 지연 청크 `plugin-spread`**(vite 그룹 + `check-bundle.mjs` `CHART_CHUNKS` 등록을 같은 변경에, 임시 한도 61,440B로 시작해 첫 빌드 실측으로 조임). 진입 순증가 목표 **+1,000B 이하**(강제 기준은 한도) |
| 저장소에 더하는 파일(새) | `src/server/u8-reports-analytics/plugin-spread.ts`(`calc/**` 밖), `src/web/u8-reports-analytics/spread/`(탭 본문 + 지연 경계), 시험 폴더 `tests/u21-polish-spread/{server,server/perf,web}/`·`tests/e2e/u21-polish-spread/`, 공용 e2e 헬퍼 `tests/e2e/helpers/`(새 파일 — `watchProblems` 이사) — 샘플 데이터 추가 없음 |
| 고치는 파일(요지) | `src/server/u8-reports-analytics/{index.ts,routes.ts}`·`src/shared/contracts/reports.ts`·웹 `u8-reports-analytics/{ReportsPage.tsx,paths.ts,messages.ts}`·`src/web/app-shell/ShellLayout.tsx`·`src/web/u2-ingestion/TopBar.tsx`·`src/web/u7-demo/u7.css`(줄바꿈 금지)·`vite.config.ts`·`scripts/check-bundle.mjs`·`vitest.config.ts`·`tests/u10-visual-kit/server/vitest-config.test.ts`(값·이름·주석)·`tests/u8-reports-analytics/fixtures/{u8-setup.ts,synthetic.ts}`·`tests/u8-reports-analytics/server/scale.test.ts`(`setupOf`)·`tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`(가짜 manifest에 새 청크 추가 — 검토 M-2)·`tests/e2e/u14-polish-fixes/polish.spec.ts`(공용 헬퍼로 전환)·사이드바 링크를 쓰는 e2e 여섯 파일(공용 `ensureNavigationOpen` 호출 — 검토 M-1) — 전체는 `nfr-design/logical-components.md` |
| CSP·Host/Origin·비밀 값·새 의존 | 불변·없음(`package.json` diff 비어 있음) |

## 되돌리기

- 직전 `main` 커밋 체크아웃 + 같은 실행 명령(team.md). 데이터 이행 없음 — 확산 줄은 파생 값이라 옛 버전으로 돌아가면 탭과 함께 사라진다(양방향 안전). 캐시는 프로세스 재시작으로 비워진다.

## Assumptions & Open Questions

- 없음.
