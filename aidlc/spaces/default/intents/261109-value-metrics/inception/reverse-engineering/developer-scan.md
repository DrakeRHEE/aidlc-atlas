# Developer Scan — Reverse Engineering (261109-value-metrics)

**Collaborator:** aidlc-developer-agent

## 1. 스캔 기준과 1차 자료

- 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`(`4311326`), 2026-11-09, **차분 갱신**(2026-11-07 전체 스캔 위에 직전 인텐트 261107-screen-plugins의 U15~U21이 바꾼 절만 고침; 전면 재작성 아님).
- 1차 자료: U15~U21 단위 커밋 메시지(`git log eb73a4a..HEAD`), 각 단위의 `construction/<unit>/code-generation/code-summary.md`(U19는 전문), Build and Test 기록(`build-and-test-summary.md`), 그리고 코드 전문 읽기 14경로 — U15~U21의 새 순수·해석 파일 9개(`plugins.ts`, `harness-plugins.ts`, `adoption/judge.ts`, `plugin-attribution.ts`, `gantt-groups.ts`, `trace-state.ts`, `plugin-spread.ts`, `explorer-panel-state.ts`, `split-panel-owner.ts`) + `records.ts`(C30 절) + `registry.ts` + `slots.tsx` + `vite.config.ts` + `vitest.config.ts`.
- 게시: 스테이징 → `codekb-scope-diff --check` VALID → `codekb-publish` 성공. Scope of Analysis는 STALE 저장 규칙대로 `kind: partial`(이번 런의 14경로·구성 요소 10개), 이전 전체 스캔 `./`는 shallow로 강등.
- 실측 수치(Build and Test 기록, 커밋 `4311326`): Vitest 306파일 1,787개, e2e 133개(명세 21), 줄 커버리지 96.74%, 경로별 95% 기준 32곳, `npm audit`(high) 0, 진입 묶음 703,390B/709,610B.

## 2. codekb 9개 파일별 갱신 요지

`aidlc/spaces/default/codekb/aidlc-atlas/`:

- **business-overview.md** — 화면 표에 U15~U21 반영(대시보드 재배치, 탐색 마스터-디테일, 간트 플러그인 단계, 플러그인 탭 4개, 보고 플러그인 확산, 추적 not-yet). 플러그인 카탈로그를 "사내 도구 + AI-DLC(플러그인 폴더·judge.ts)" 두 갈래로. "이번 인텐트와 맞닿는 업무 사실"을 가치 지표 데이터 원천 단락으로 교체.
- **architecture.md** — 새 모듈·지연 청크 8그룹·분할 패널 C36·두 갈래 판정 반영. 해소된 개선 기회 4건 정리, U6 index 크기와 "가치 지표는 U8 value-metrics 패턴" 권고 추가. 상호작용 다이어그램 2·3·4 갱신.
- **code-structure.md** — 343파일·약 52,300줄·시험 306·e2e 명세 21. record-reader 19파일, u4/u6/u8/u9와 화면 쪽 새 파일·폴더, 순수 파일·지연 묶음 목록 갱신, demo에 `plugins/`·`studio`.
- **api-documentation.md** — C30~C39 추가(경로 57→58: `GET /aidlc-plugins`). `kind=aidlc`(C33), `composed-disabled`, C35 간트 귀속, C38 `traceState`, C39 `plugin-spread`, C36 분할 패널 여러 등록.
- **component-inventory.md** — 구성 요소 이름은 유지한 채 17개 절 갱신(record-reader 플러그인 읽기, U6 AI-DLC 판정·지연 슬롯, U8 분석 5종, U9 trace-state, visual-kit 색 28·배지 2개·MetricCard 한 규격, web-u1 마스터-디테일, u7 역할 삭제, demo·test-suites 수치).
- **code-quality-assessment.md** — 실측 수치 반영(96.74%·32곳·703,390B), ESLint 경계 34개·억제 6건, 450줄 초과 파일 13개, 해소된 부채 신호 3건 정리, 시간 제한 시험 원칙(U15 40MB NFR 수정 예외 포함).
- **dependencies.md** — 런타임 의존 **무변경 확인 기록**. 화면 단위 가져오기 표 재측정. "이번 인텐트가 닿는 의존 경로"를 가치 지표 원천 6경로로 교체.
- **technology-stack.md** — 확인만: `package.json` 무변경(`git diff b4c9bec..HEAD -- package.json` 비어 있음). 기준 커밋 줄만 갱신.
- **reverse-engineering-timestamp.md** — Run Record(2026-11-09, 커밋 `4311326`, 차분 갱신 범위 요약)와 새 Scope of Analysis 블록(fingerprint 민트 값 그대로).

## 3. 가치 파생 지표의 데이터 원천 확인

이번 인텐트가 쓸 원천은 **전부 서버가 이미 계산하고 있고, 기록 파일의 새 해석(record-reader 확장)은 필요 없다**:

| 원천 | 위치 | 노출 |
|---|---|---|
| 사람 차례·경과·대기 | `src/shared/time-rules/`(C12) + `u4-decisions-time/timeline/`(StageRun 대기 구간) | `/intents/:key/stages`, `/decisions/totals` |
| 비용 | `u5-cost/ledger/`(센트 정수 합, 기간·범위·비중) | `/cost/*`, U5 문(`summary`·`weekly`·`daily`·`intentCosts`) |
| 의사결정·지적 처리(dispositions) | `u4-decisions-time/timeline/dispositions.ts`, `DecisionIndex` | `/decisions/*` |
| 추적 사슬·상태 | `u9-traceability/chain/` + U20 `trace-state.ts`(`none`/`not-yet`/`traced`) | C15·C17 `traceState` |
| 거버넌스·플러그인 채택 판정 | `u6-governance/rules/` + U16 `adoption/judge.ts` | U6 문 `view()`·`aidlcAdoption`(C34) |
| 플러그인 단계 귀속 | U17 `timeline/plugin-attribution.ts`(C35) | `/intents/:key/stages`의 `pluginAttribution`·`meta.pluginStages` |

U8 `value-metrics/`(핵심 지표 4개 + 8주)가 이런 값을 묶는 기존 선례이므로, 새 파생 지표는 U8 패턴(순수 계산 + snapshotId 슬롯 + no-store)을 따르는 것이 자연스럽다. U8은 U6를 직접 가져오지 않고 `main.ts`가 넘긴 구조 형식으로 받는 규칙도 유지해야 한다.

## 4. 이번 인텐트와 맞닿는 코드 품질·위험

- **`server/u6-governance/index.ts` 1,242줄** — 사내 도구 판정과 U16 AI-DLC 지연 판정이 한 파일. 거버넌스 쪽 값을 더 쓰게 되면 나눌 후보.
- **보고 비교 카드 글자 겹침 버그**(인텐트 브리프 1.1) — U21 범위 밖이어서 미해결로 남아 있음. 이번 인텐트에서 보고/비교 화면을 만지면 함께 볼 것. 이번 스캔에서는 코드 위치를 특정하지 않았다(화면 재현 필요).
- **히어로 델타 표기 부재** — 대시보드 히어로 카드(U12/U18)는 8주 추이 스파크라인은 있으나 직전 기간 대비 증감(델타) 표기가 없다. `HeroMetricCard`와 `/reports/trend`(U13)의 증감 계산이 재료.
- **탐색 트리 요청 수**(1 + 조직 + 프로젝트)와 **요청 훅 여러 벌**(U3·U4·U6·U9·U1·U5·U8) — 새 지표 화면이 훅을 하나 더 만들기 전에 재사용을 먼저 검토.
- 묶음 한도 여유가 작다: 진입 703,390B/709,610B(여유 약 6.2KB). 새 지표 화면·차트는 기존 패턴대로 지연 청크(`vite.config.ts` groups + `check-bundle.mjs` 동시 등록)로.

## Assumptions & Open Questions

- [assumption] "보고 비교 카드 글자 겹침 버그(브리프 1.1)"와 "히어로 델타 표기 부재"는 이번 인텐트 브리프가 전달한 항목을 그대로 옮긴 것이며, 이번 스캔에서 화면 재현으로 확인하지는 않았다(델타 부재는 `HeroMetricCard.tsx`·`HeroSlot.tsx` 코드 확인과 일치).
