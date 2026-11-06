# 단위 시험 안내 — U9 요구사항 추적

> 입력: `code-generation-plan.md`(Step 1~17, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.31~NFR1.40, NFR9.31·9.32), `nfr-design/{performance-design.md 7절, logical-components.md 3절}`, `infrastructure-design/cicd-pipeline.md` 2절, team.md Testing Posture.

## 시험 도구와 설정

- Vitest: U9 시험은 **server**(node: 읽기·제한 도구·사슬·게이지·nodePath·경로·캐시·미리 만들기·규모·경계 린트·샘플 데이터, 그리고 화면 순수 함수 `web/*.test.ts`), **web**(jsdom + Testing Library: 탭·트리·요약 줄·목록 `web/*.test.tsx`), **memory**(forks, `--expose-gc`: `server/memory/*.test.ts`) 프로젝트에 들어간다. Step 1에서 include·exclude를 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e`) + U10 공용 `axeViolations`·기존 `watchCsp`.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 2):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts
```

U9 시험 전부(Step 15):

```bash
npx vitest run tests/u9-traceability
```

U9 범위 커버리지(따로 — 이 명령만 커버리지 기준으로 끝날 수 있다):

```bash
npx vitest run tests/u9-traceability --coverage
```

U9 끝-끝:

```bash
npx playwright test tests/e2e/u9-traceability
```

U9가 기대값을 고칠 수 있는 기존 시험(따로 확인):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts tests/u11-intent-detail tests/u2-ingestion tests/u4-decisions-time
```

## 기대 커버리지

- **경로별 95%**: `src/server/record-reader/trace.ts`, `src/server/u9-traceability/chain/**`, `src/web/u9-traceability/tree-model.ts`(소유자 u9). U9 범위 커버리지 명령이 이 셋을 잰다.
- U9 범위 실행에는 소유자 목록에 u9가 든 다른 기준과 전체 80%도 걸려, 선택된 시험이 모두 통과해도 그 기준 때문에 0이 아닌 값으로 끝날 수 있다. 그것은 실패한 시험이 아니라 결과에 그렇게 적고, 그 기준들은 Build and Test가 전체 `npm run verify`로 확인한다.

## 시험 양 (Standard: 부품마다 5~8개)

| 파일 | 수 |
|---|---|
| `tests/u9-traceability/server/contracts.test.ts` | 4 |
| `tests/u9-traceability/server/demo-trace-data.test.ts` | 4 |
| `tests/u9-traceability/server/trace-limit.test.ts` | 6 |
| `tests/u9-traceability/server/read-trace.test.ts` | 8 |
| `tests/u9-traceability/server/parse-trace.test.ts` | 6 |
| `tests/u9-traceability/server/parse-matrix.test.ts` | 6 |
| `tests/u9-traceability/server/read-status.test.ts` | 2 |
| `tests/u9-traceability/server/{stage-state, links, nfr, gauges, node-path, chain-states, demo-chains}.test.ts` | 6 + 8 + 6 + 8 + 6 + 6 + 3 |
| `tests/u9-traceability/server/{routes, trace-index, prebuild, lint-boundaries}.test.ts` | 8 + 8 + 5 + 4 |
| `tests/u9-traceability/server/trace-scale.test.ts` | 4 |
| `tests/u9-traceability/server/memory/trace-memory.test.ts` | 2 |
| `tests/u9-traceability/web/{tree-model, status-meaning}.test.ts` | 8 + 4 |
| `tests/u9-traceability/web/{trace-tab, trace-tree, summary-line, trace-list}.test.tsx` | 8 + 8 + 4 + 6 |
| `tests/e2e/u9-traceability/trace.spec.ts` | 6 |

## 대역(mock)과 시험 데이터

- 읽기 시험은 임시 폴더에 작은 기록을 직접 쓰고 진짜 `createSafeFs`로 읽는다(루트 밖 링크는 `fs.symlink`). stat 크기와 실제 크기가 다른 경우·느린 읽기는 SafeFs 대역.
- 사슬 시험은 IntentTraceRecords 객체를 직접 만들어 넣는다(AC1.1.4·AC1.1.5 고정 입력). 지난 인텐트 대조 시험은 저장소의 `aidlc/spaces/default/intents/261029-org-aidlc-dashboard/` 기록을 읽기만 한다(이 저장소 자신의 기록이라 실제 사내 데이터가 아님).
- 경로·서비스 시험은 SnapshotStore 대역(get()의 snapshotId를 바꿔 가며)과 DirectoryQuery 대역, 옵션 `watchMs`·`idleMs`를 짧게 주입.
- 규모·메모리 데이터: `tests/u9-traceability/fixtures/trace-world.ts`가 같은 시드로 임시 폴더에 인텐트 2,000개를 실제 형식으로 쓰고(beforeAll 180초), 진짜 `readSources`로 스냅샷을 만든다. afterAll에서 지운다. 저장소에 기록 파일을 커밋하지 않는다(project.md).
- 화면 시험은 api 모듈 대역(fetchTrace, fetchTraceNodes, fetchTraceList).
- 시간 한도: `process.env.CI === 'true'`면 두 배. 규모·메모리 시험은 시험마다 60초 한도.
