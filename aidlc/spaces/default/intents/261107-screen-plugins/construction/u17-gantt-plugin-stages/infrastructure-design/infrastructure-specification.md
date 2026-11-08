# 인프라 명세 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `nfr-design/{performance-design.md, security-design.md, scalability-design.md, reliability-design.md, logical-components.md}`, `functional-design/functional-spec.md`, `inception/domain-design/components.md`(StageTimeline·IntentDetailScreens·VisualKit — 같은 Node 프로세스·웹 묶음), `inception/contract-design/contract-summary.md`(C35·C30), team.md Deployment(로컬 실행만, `127.0.0.1`, `npm start`).

## 배포 대상

새 인프라는 없다. U17은 기존 타임라인 서버에 스냅샷 파생 귀속 필드 둘(C35)과 간트 화면의 묶음·한 줄 행을 더한다 — 전부 기존 프로세스·기존 묶음 경계 안.

| 항목 | 값 |
|---|---|
| 실행 | `npm start`, 바인딩 `127.0.0.1:4780`(불변) |
| 서버 경로 | **새 경로 없음**. 기존 `GET /intents/:intentKey/stages`에 선택 필드 둘만 추가(`StageRun.pluginAttribution`, `meta.pluginStages` — C35). `/events`·`/outputs` 응답은 불변(귀속은 `Timeline.pluginStages` 자기 필드에 담고 `/stages`에서만 붙임) |
| 읽는 곳·쓰는 곳 | 불변 — 귀속 입력은 U15가 읽어 둔 `pluginStageNodes`뿐(새 파일 읽기 없음, 해시 불변 시험으로 증명). 쓰기 없음 |
| 캐시 | 기존 타임라인 캐시(`IndexSlot.timelines`)에 귀속이 함께 담긴다 — 새 캐시 슬롯·새 요청 없음. 프로세스 메모리뿐 |
| 웹 묶음 | 진입 한도 709,610B 그대로(U17 시작 재실측 701,877B, 여유 7,733B). **새 지연 청크를 만들지 않는다** — 고치는 파일이 모두 기존 경계 안이다. 목표 순증가 +1,500B 이하(강제 기준은 한도) |
| 저장소에 더하는 파일(새) | `src/server/u4-decisions-time/timeline/plugin-attribution.ts`, `src/web/u4-decisions-time/timeline/gantt-groups.ts`, 배지 부품 1개(`src/web/app-shell/visual/`), 시험 폴더 `tests/u17-gantt-plugin-stages/{server,web}/`·`tests/e2e/u17-gantt-plugin-stages/` — 샘플 데이터 추가 없음(U15가 샘플 플러그인 단계를 이미 갖춰 둠) |
| 고치는 파일(요지) | `src/server/u4-decisions-time/{index.ts,routes.ts,timeline/{types.ts,build.ts}}`·`src/shared/contracts/decisions.ts`·웹 `timeline/{gantt-rows.ts,GanttTimeline.tsx}`·간트 `messages.ts`·`src/web/app-shell/visual/{colors.ts,semantic-colors.css,messages.ts}`·`vitest.config.ts`·`tests/u10-visual-kit/server/{vitest-config,semantic-colors}.test.ts`(값만) — 전체는 `nfr-design/logical-components.md` |
| CSP·Host/Origin·비밀 값·새 의존 | 불변·없음(`package.json` diff 비어 있음) |

## 되돌리기

- 직전 `main` 커밋 체크아웃 + 같은 실행 명령(team.md). 데이터 이행 없음 — 귀속은 파생 값이라 옛 버전으로 돌아가면 배지·묶음과 함께 그냥 사라진다(양방향 안전). 캐시는 프로세스 재시작으로 비워진다.

## Assumptions & Open Questions

- 없음.
