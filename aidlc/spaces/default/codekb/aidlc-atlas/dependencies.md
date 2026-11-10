# 의존 관계 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 차분 갱신(U15~U21). **런타임 외부 의존은 무변경**(`package.json` 그대로). 외부 패키지 목록과 버전은 `technology-stack.md`에 한 번만 적고, 여기서는 어디서 무엇을 쓰는지와 내부 의존 방향을 적는다.

## 외부 의존: 어디서 쓰는가

| 패키지 | 쓰는 곳 | 비고 |
|---|---|---|
| `fastify`, `@fastify/static` | `src/server/http/app.ts`, `src/server/u*/routes.ts` | 라우트 플러그인 등록 |
| `pino`, `pino-pretty` | `src/server/log.ts` | 같은 스레드 |
| `isomorphic-git` | `src/server/record-reader/git-history.ts`(읽기), `src/server/source-registry/git/sync.ts`(쓰기) | git 프로그램을 실행하지 않음 |
| Node `fs` | `record-reader/safe-fs.ts`(읽기 전용, ESLint로 record-reader 안 유일), `app-settings/`·`source-registry/git/`(쓰기), `u1-walking-skeleton/demo-sources.ts`(폴더 이름 목록), `u6-governance/catalog/demo.ts`·`u7-demo/featured.ts`(샘플 파일 읽기), `source-registry/register.ts`(`stat`·`realpath`), `config.ts`(`package.json` 버전) | 서버 다른 곳은 쓰기 fs 금지 |
| `react`, `react-dom` | `src/web/**` | |
| `@cloudscape-design/components` | `src/web/**`(VisualKit 포함) | 차트 모듈은 `cost-charts` 묶음으로만 |
| `@cloudscape-design/global-styles` | `src/web/main.tsx`, `app-shell/shell-context.tsx` | |
| `react-markdown`, `remark-gfm` | `src/web/u4-decisions-time/markdown/`만(ESLint) | `import()`로만 |
| `jspdf`, `html-to-image` | `src/web/u8-reports-analytics/export/render.ts`만(ESLint) | `import()`로만 |

## 외부 시스템

| 대상 | 방향 | 위치 |
|---|---|---|
| 기록 출처 폴더(샘플 `demo/workspaces/*`, 이 저장소 자신, 등록한 로컬 폴더, U15 플러그인 폴더 — 샘플 `demo/plugins/`) | 읽기 | record-reader |
| Git 호스팅(https만, 토큰은 환경 변수, 같은 출처로만) | 받기(clone/fetch) | source-registry/git |
| `~/.claude/plugins/installed_plugins.json` | 읽기(로컬 출처일 때) | record-reader `extras.ts` |
| 앱 데이터 폴더(저장소 밖) | 읽기·쓰기 | app-settings, source-registry/git |
| 브라우저 | `127.0.0.1` HTTP | http-boundary |

## 서버 내부 의존 (가져오는 쪽 → 가져오는 대상)

```mermaid
flowchart TB
  main["main.ts"] --> settings["app-settings"]
  main --> reread["reread/manager"]
  main --> http["http/app"]
  main --> regs["u1 ... u9 register / routes"]
  reread --> reader["record-reader/index"]
  reread --> snapshot["snapshot"]
  reread --> registry["source-registry"]
  snapshot --> reader
  snapshot --> u3base["u3 directory/base"]
  snapshot --> registry
  u3["u3-hierarchy-people"] --> snapshot
  u3 --> settings
  u4["u4 index"] --> u3dir["u3 directory.ts (C11)"]
  u5["u5 index"] --> u3dir
  u6["u6 index"] --> u3dir
  u6 --> settings
  u7["u7 index"] --> u4
  u7 --> u5
  u7 --> u1demo["u1 demo-sources (SELF_SOURCE_ID)"]
  u8["u8 index"] --> u3dir
  u8 --> u4
  u8 --> u5
  u8 -.->|"구조 형식만 (main이 넘김)"| u6
  u9["u9 index"] --> u3dir
  u9 --> reader
  u4 --> time["shared/time-rules"]
  u8 --> time
```

글 설명: 각 단위는 앞 번호 단위의 문(U3는 `directory.ts`, U4~U7은 `index.ts`)만 가져온다. U1~U3는 U5 파일을, U1~U5는 U6 파일을, U1~U6은 U7 파일을, U1~U7은 U8 파일을 가져오지 않는다(ESLint). U9는 record-reader `index.ts`와 U3 `directory.ts`만 가져오고 U4~U8을 가져오지 않는다. U8은 U6 파일을 가져오지 않고 자기 안에 적은 구조 형식으로 `main.ts`가 넘긴 `Governance`를 받으며(점선), U7의 `loadReportPeriod` 결과도 `main.ts`를 거쳐 받는다. U7은 U1의 `SELF_SOURCE_ID`를 가져온다. 고리(순환)는 없다.

## 화면 내부 의존 (단위 폴더 사이, 가져오는 횟수)

| 가져오는 단위 | app-shell | api | 다른 단위 |
|---|---|---|---|
| u1-walking-skeleton | 22 | 2 | u3(2: `ProgressCell`, 자리 재사용) |
| u2-ingestion | 11 | 3 | — |
| u3-hierarchy-people | 50 | 5 | u1(6: `scope.ts` 등), u2(2: `store.ts`) |
| u4-decisions-time | 39 | 1 | u1(1: `IntentDetailHeader`), u3(6: `slots`, `use-request`, `paths` 등) |
| u5-cost | 34 | 2 | u3(3) |
| u6-governance | 35 | 2 | u3(6: `use-request` 등) |
| u7-demo | 15 | 2 | u3·u4·u5·u6 각 1(`paths.ts`) |
| u8-reports-analytics | 42 | 4 | — |
| u9-traceability | 19 | 2 | — |

(2026-11-09 재측정: 상대 가져오기 `from '…'` 수. U15~U21로 U1·U3·U6·U8이 늘었다.)

글 설명: 화면 쪽에는 서버처럼 번호 순서 규칙이 없고, U1 ↔ U3가 서로 가져온다(U1 `IntentDetailHeader` → U3 `ProgressCell`, U3 → U1 `scope.ts`). ESLint가 막는 것은 U4 → U5·U6·U9 화면, U9 → 다른 단위 화면, U8 → U5 화면, VisualKit → 앱 틀의 messages·shell-context 밖, VisualKit 밖의 `awsui-value-large` 리터럴(U18), 그리고 `src/server` 전체다. 공유는 `src/shared`만.

## 공유 모듈 의존

- `src/shared/contracts/` ← 서버 전부와 화면 전부. 실행 의존 없음.
- `src/shared/time-rules/` ← 서버 U4·U8(`value-metrics` 포함), 화면 U4(간트·그래프)·U8. `index.ts`로만.

## 이번 인텐트(261109-value-metrics)가 닿는 의존 경로

가치 파생 지표의 원천은 전부 기존 경로다. 새 지표는 아래 문(door)들을 조합하면 된다.

- **시간(경과·대기·사람 차례)**: 감사 기록 → record-reader `audit.ts` → server-u4 `timeline/`(StageRun 대기 구간) → `shared/time-rules`(C12) → `/decisions/totals`·`/intents/:key/stages`. U8 `value-metrics/`가 이미 이 값으로 핵심 지표(사람 비중·자동화율)를 만든다.
- **비용**: STAGE_COMPLETED 비용 필드 → server-u5 `ledger/` → `/cost/*`, U5 문(`summary`·`weekly`·`daily`·`intentCosts`) ← U7·U8.
- **의사결정·지적 처리**: server-u4 `DecisionIndex`(`timeline/dispositions.ts`) → `/decisions/*`, U4 문 ← U7·U8.
- **추적 사슬·상태**: 추적 파일 → record-reader `trace.ts` → server-u9 `chain/` + `trace-state.ts`(U20 `traceState`) → `/intents/:key/trace`·`/trace/intents` → web-u9.
- **거버넌스·플러그인 채택**: snapshot(`pluginFolders`, `HarnessRecord` 플러그인 필드) → server-u6 `rules/`·`adoption/judge.ts` → U6 문 `view()`·`aidlcAdoption`(C34) ← U8(`calc/org-comparison.ts`, `plugin-spread.ts`). U8은 U6 파일을 직접 가져오지 않고 `main.ts`가 넘긴 구조 형식으로 받는다(점선 규칙 유지).
- **플러그인 단계 귀속**: stage-graph 플러그인 노드 → server-u4 `timeline/plugin-attribution.ts`(C35) → `/intents/:key/stages` → web-u4 `gantt-groups.ts`·`GanttTimeline.tsx`.
