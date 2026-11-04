# 코드 생성 계획 — U4 의사결정과 시간

## Summary

- Builds: 의사결정 이벤트와 단계 실행(실제 감사 기록 형식, Construction 단계 × 단위), 공유 시간 규칙 모듈, 인텐트 상세(타임라인·참여자별 그래프·피드·산출물 + 꾸민 마크다운 보기), 의사결정 찾기, 대시보드·프로젝트·팀 숫자 자리, 기록 읽기 넓히기
- Touches: 새로 `src/shared/time-rules/**`, `src/server/u4-decisions-time/**`, `src/web/u4-decisions-time/**`, `scripts/check-bundle.mjs`, `tests/u4-decisions-time/**`, `tests/e2e/u4-decisions-time/**`; 바꿈 `src/server/record-reader/{audit,state,intent-extras,types,index}.ts`(U2), `src/server/u3-hierarchy-people/directory.ts`(C11 `peopleView`), `src/shared/contracts/**`, U1 탐색 화면·U3 `paths.ts`의 인텐트 링크, `src/server/main.ts`, `package.json`(react-markdown·remark-gfm, `check:bundle`), `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `.prettierignore`, `README.md`, 영향받는 U1~U3 시험의 기대값
- Tests: Vitest 단위·통합 약 130개(구성 요소 20개 × 3~8개, 시간 규칙 속성 시험·실제 형식 고정 입력·성능·메모리·마크다운 악성 입력 포함) + Playwright 끝-끝 8개, U1~U3 시험 329개는 기대값·주소만 바꿔 그대로 통과

## 입력과 방식

> 입력: `construction/u4-decisions-time/functional-design/`(entities.md, rules.md BR26~BR35, functional-spec.md W17~W21), `construction/u4-decisions-time/nfr-requirements/`(tech-stack-decisions.md 등), `construction/u4-decisions-time/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `construction/u4-decisions-time/infrastructure-design/`(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md), `inception/contract-design/contract-summary.md`(C5, C9, C11, C12, C13, C14), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`, U1~U3 코드(`src/**`, `tests/**`), 이 저장소의 실제 감사 기록(형식만 참고, 내용은 옮기지 않음).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 다른 단위 파일을 바꾸는 것(설계에서 정한 것만): U2 record-reader 넓히기(BR34.1~BR34.3, 더하기만), U3 C11 `peopleView`(NFR6.35), U1 탐색 화면 [인텐트 상세] 링크와 U3 `hitHref` 인텐트 주소, 사람의 파일 `.prettierignore`에 고정 입력 폴더 한 줄, 영향받는 기존 시험의 기대값·주소(확인 수는 줄이지 않음). 계획 작성 중 이 폴더에 남은 임시 파일 `_head.tmp`·`_steps.tmp`·`_u3plan.tmp`는 Step 1에서 지운다.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)\n- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).\n- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:e8035f40ac69659d050516d32264c57494c60a7a35f607150d87bce8356aebdc",
  "contract_sha256": "sha256:a9bf2f001b3b78e9cee0ff656fbd6e631dea2b2136e1b9421bbdd5e1b7955ca0"
}
```

## 단계

### Step 1: 틀, 의존, 다른 단위 창구, 운영 설정
- [x] 이 폴더의 계획 작성용 임시 파일(`_head.tmp`, `_steps.tmp`, `_u3plan.tmp`)을 지운다
- [x] `npm install react-markdown@^10 remark-gfm@^4` 실행, lock 갱신. 새 패키지와 하위 패키지 license 필드(MIT·ISC·BSD·Apache-2.0) 확인 결과를 기록
- [x] `src/server/u3-hierarchy-people/directory.ts`: C11에 `peopleView(): Promise<{ snapshotId, mappingVersion, resolve(projectKey, cloneId): CloneResolution }>`(U3 `cache.people()`의 같은 상태에서 열쇠와 동기 resolve)
- [x] `src/shared/contracts/`: `decisions.ts`(C5 `StageRun`·`DecisionEvent`·`Totals`·`OutputContent`·`DecisionQuery`·`IntentOutputs`, 계약 변경 표대로) + `REQUIRED_FIELDS`, `records.ts`(`stageChecklist` mode·phase, `codeChanges`)
- [x] `eslint.config.js`: time-rules 입구(`src/shared/time-rules/index.ts`)만 import 허용, `src/web/u4-decisions-time/markdown/` 밖에서 `react-markdown`·`remark-gfm` import 금지, `src/shared/time-rules/**`에 `Date.now`·인자 없는 `new Date()` 금지 선택자, `src/server/u4-decisions-time/**`에 RegExp 금지(같은 파일 블록은 기존 패턴을 모두 다시 적음)
- [x] `vite.config.ts`: `build.manifest: true`, `manualChunks`로 마크다운 패키지를 `markdown` 청크에. `.prettierignore`에 `tests/u4-decisions-time/fixtures/real-shape/` 한 줄(기존 줄은 그대로)
- [x] 폴더 틀: `src/shared/time-rules/`, `src/server/u4-decisions-time/{timeline/,index.ts,routes.ts,register.ts}`, `src/web/u4-decisions-time/{timeline/,graph/,feed/,outputs/,markdown/,slots/,register.ts}`

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: `server` include에 `tests/u4-decisions-time/server/**/*.test.ts`(memory 제외)·`tests/u4-decisions-time/web/**/*.test.ts`, `web` include에 `tests/u4-decisions-time/web/**/*.test.tsx`, `memory` include에 `tests/u4-decisions-time/server/memory/**/*.test.ts`. 커버리지 `thresholds`에 `'src/shared/time-rules/**': { lines: 95 }` 추가, 전체 `lines: 80` 그대로(낮추지 않음)
- [x] `tests/u4-decisions-time/fixtures/`: `real-shape/`(실제 형식을 줄인 지어낸 감사 기록 조각: Construction 단위 실행·늦게 찍힌 코드 생성 단위 사건·UNIT_STARTED보다 먼저 기록된 계획 승인·Autonomous 단위 끝 승인, 글로 쓴 답, 질문별 답 + 요약, 지적 처리 두 형식, 같은 초 #9·#10, AC2.12.1·AC3.1.1 입력, 옛 형식), `timeline-builder.ts`(작은 스냅샷 인텐트 만들기), `synth-timeline.ts`(설계 한계 규모, 시드 고정, U3 `synth-directory.ts`를 넓힘)
- [x] 빈 시험 한 개로 `npx vitest run tests/u4-decisions-time`이 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — 기록 읽기 넓히기 구현 (BR34.1~BR34.3, NFR5.6, NFR6.36, NFR6.39, NFR11.6)
- [x] `record-reader/audit.ts`: 읽는 사건에 UNIT_STARTED·UNIT_COMPLETED(Stage·Unit 필수, 없으면 broken-line)·PLAN_APPROVAL_RECORDED(Stage 필수) 추가. 필드는 원문 그대로
- [x] `record-reader/state.ts`: Stage Progress의 `### <PHASE> PHASE` 묶음과 `- [<표식>] <stage> — <EXECUTE|SKIP>` 줄 → `stageChecklist: [{ stage, mark, mode, phase }]`(기존 currentStage 등은 그대로)
- [x] `record-reader/intent-extras.ts`(또는 index.ts): stageOutputs의 `construction/<unit>/code-generation/source-manifest.json`을 safe-fs로 256KB까지 읽어 `codeChanges: [{ unit, writes }]`(writes 배열 길이만), 깨지면 ReadIssue(unreadable-file)

### Step 4: 데이터 층 — 시험
- [x] `tests/u4-decisions-time/server/record-reader-ext.test.ts`: UNIT_*·PLAN_APPROVAL_RECORDED 읽힘과 필드 보존, Unit 빠진 UNIT_* → broken-line, Stage Progress 표식 여섯 가지·SKIP·phase, 모르는 표식 원문, source-manifest writes 수, 깨진 manifest → unreadable-file 1, 읽기 전후 해시 같음(NFR5.6) — 7개
- [x] U2 시험 전체가 그대로 통과(NFR6.36)

### Step 5: 업무 논리 층 — 시간 규칙 구현 (BR28, BR35.1, C12, NFR6.33, NFR8.4, NFR11.5)
- [x] `src/shared/time-rules/{segments,totals,lanes,format,index}.ts`: `participationSegments(runs, events, now)`(BR28.1·BR28.2, 겹침 합치기, 대기 구간에서 work 자르기, 0 미만 자르기), `stageTotals`, `intentTotal`(완료 실행만), `laneSummary`, 시간 글자(`0h`, `0.1h 미만`, 소수 첫째, 합은 반올림 전)

### Step 6: 업무 논리 층 — 시간 규칙 시험
- [x] `tests/u4-decisions-time/server/time-rules.test.ts`: AC2.12.1(1.2h + 0.9h, '경과 2.1h (대기 0.9h)'), AC3.1.1(4.1h, 대기 1.6h), 진행 중 단계 now까지·합에서 빠짐, 대기 둘(변경 요청 후 다시 대기), 겹치는 work 합치기, 끝이 시작보다 이름 → 0, 표시 규칙(0h·0.1h 미만·반올림 전 합), `TZ` 두 가지 같은 값(NFR8.4) — 8개
- [x] `tests/u4-decisions-time/server/time-rules.property.test.ts`: 무작위 500조(시드 고정) — 구간 ≥ 0, 사람 work + wait ≤ 낀 실행 경과 합, 같은 입력 같은 출력 — 3개

### Step 7: 업무 논리 층 — 이벤트·단계 실행·색인 구현 (BR26.1~BR26.9, BR27.1~BR27.3, BR32.1, BR33.1~BR33.4, NFR1.35, NFR1.37~NFR1.39, NFR1.42, NFR1.44, NFR6.34, NFR6.35, NFR6.38, NFR6.40)
- [x] `src/server/u4-decisions-time/timeline/options.ts`(BR26.4), `dispositions.ts`(BR26.9 두 형식, 상태 글자), `merge.ts`(BR26.2 10분 창·`\n` 마지막 조각·GATE_REJECTED), `events.ts`(BR26.1 종류·글자·자동 승인, BR26.3 파일 훑기로 단계·단위, BR26.5 원문, BR26.7 시각→파일→순번 숫자, BR26.8 질문 창), `runs.ts`(BR27.1, BR27.2 단계 × 단위·늦은 단위 사건 보정·단위 끝 승인·겹쳐 세지 않음·옛 기록 대체, BR27.3 표식)
- [x] `timeline/build.ts`: 동기 순수 함수 `buildTimeline(intent, resolve)` → `{ runs, events, outputs, meta: { unplacedEvents, brokenDispositions } }`, 항목 단위로 감싸 실패해도 계속, `timeline-slow`/`timeline-built` 로그 줄(수와 시간만)
- [x] `index.ts`: 열쇠 (snapshotId, mappingVersion) 색인 하나 — `peopleView()` 먼저 await → snapshotId 확인 → 조회 → 없으면 동기로 만들기(사이에 await 없음). 요청한 인텐트만 먼저 만들고 전체 색인은 찾기·숫자 첫 요청 때 같은 Map을 채워 완성. 최신순 점 배열, 찾기 정규화 글자(전체), 인텐트별 합계(사람 A·R·a / AI RV / 참여자)

### Step 8: 업무 논리 층 — 시험
- [x] `tests/u4-decisions-time/server/events.test.ts`: 종류·글자 매핑, 자동 승인은 agent·세지 않음, 승인 화면 답 합치기(`\n` 마지막 조각, Request Changes→GATE_REJECTED), 글로 쓴 답 = QUESTION_ANSWERED가 a, 질문별 답 + 요약 = a 셋 + 답변 기록, 한 요약이 질문 여럿, 단계·단위 다시 계산(Plan Target 포함), 같은 초 #9·#10 순서 — 8개
- [x] `tests/u4-decisions-time/server/dispositions-options.test.ts`: 실제 형식 status 넷 + 모르는 값, 데모 형식 note, 깨진 JSON → D 없음·승인 유지, 승인마다 D 하나 'D n', Options JSON·쉼표·쉼표 든 문장·빈 조각 — 6개
- [x] `tests/u4-decisions-time/server/runs.test.ts`: 되돌아온 단계 실행 둘, 대기·변경 요청·승인, 단계 × 단위 실행, 늦게 찍힌 코드 생성 단위 사건 → 시작 = 앞 실행 끝, 단위 끝 승인(사람·자동), Construction STAGE_* 겹쳐 세지 않음, 옛 기록 대체, 상태 파일 표식·SKIP·없는 기록 — 8개
- [x] `tests/u4-decisions-time/server/index.test.ts`: 두 번째 요청 캐시, 스냅샷·매핑표 바뀌면 새로(NFR6.35), `peopleView` 직후 매핑표 저장을 끼워도 옛 열쇠에 새 이름 없음, 찾기 조건·최신순·20개씩·`includes`만, 합계 사람/AI 따로·참여자(미확인 포함), 최근 5건 — 6개
- [x] `tests/u4-decisions-time/server/perf.test.ts`: 가장 큰 인텐트 캐시 있음/없음(NFR1.35), 찾기(NFR1.37), totals(NFR1.38), recent(NFR1.39) — 5개 (CI 2배 여유)
- [x] `tests/u4-decisions-time/server/memory/timeline.memory.test.ts`: 설계 한계 규모 U4 색인 60MB 이하(gc 뒤 세 번 최소값, NFR1.42), 상세·찾기가 같은 이벤트 객체(NFR1.44) — 2개
- [x] U3 `tests/u3-hierarchy-people/server/cache.test.ts`에 `peopleView` 열쇠·결과 일치 시험 2개

### Step 9: API 층 구현 (C5 + outputs·content·totals, BR31.2 서버 쪽, NFR2.24, NFR2.26, NFR2.27, NFR6.40)
- [x] `src/server/u4-decisions-time/routes.ts`: `GET /intents/:intentKey/stages`, `/events`(stage·unit·personId 거르기, meta 수), `/outputs`(단계·단위별 문서, 유닛 수·코드 변경 수·문서 수, 승인 대기 표시), `/outputs/content?path=`(정확한 경로 Set, `openInside`, `truncated = size > 1MB`, UTF-8 경계 자르기, `no-store`, 404·400에 path 없음), `/decisions/search`(스키마 q 200·날짜·page·kind 글자, `details.fields`), `/decisions/recent`, `/decisions/totals`(범위 하나, `perIntent`). `register.ts`, `src/server/main.ts`에 등록

### Step 10: API 층 — 시험
- [x] `tests/u4-decisions-time/server/routes.test.ts`(Fastify inject): stages·events·outputs 모양(`REQUIRED_FIELDS`), 없는 인텐트 404, 찾기 400 사유와 본문에 q 없음, totals·recent, 응답 머리글 — 6개
- [x] `tests/u4-decisions-time/server/content.test.ts`: 목록 안 경로 200, 목록 밖·`..`·절대 경로 404 + 본문에 path 없음, 밖을 가리키는 심볼릭 링크 404, 2MB 한글 파일 → truncated + 깨진 글자 없음, 리뷰 사본 열림 — 5개
- [x] `tests/u4-decisions-time/server/privacy-log.test.ts`: debug에서 찾기·열기·상세 뒤 로그에 시험 원문·이름·이메일·cloneId·경로 0건(NFR2.27) — 2개
- [x] `tests/u4-decisions-time/server/fixtures-check.test.ts`: `real-shape/` 모든 파일이 이메일·URL 허용 규칙(지어낸 이름, example.com) — 1개

### Step 11: 화면 층 구현 (BR29~BR33, US2.10~US2.13, US3.1, US3.2, NFR2.23, NFR2.25, NFR7.9~NFR7.11, NFR10.6)
- [x] `src/web/u4-decisions-time/register.ts`: 경로 `/intents/:intentKey`(인텐트 상세), `/decisions`(찾기), 메뉴 "의사결정 찾기", 문구 `u4.*` ko·en, 자리 11개 채우기(BR33.5)
- [x] `IntentDetailPage.tsx`: U1 `IntentDetailHeader` 재사용, 요약 줄(경과·대기 + U5 비용 자리), 자리 그리는 순서(logical-components.md), 주소 `?stage=`·`&unit=`·`?event=`·`?output=`
- [x] `timeline/`: 단계 줄(상태 글자 + 아이콘, 경과·대기, Construction 펼치면 단위 줄), 고르면 거르기
- [x] `graph/`: 순수 함수 `layoutGraph`, SVG(시간 축, 단계 띠·단위 구간, 레인·실선·점선, 점 모양·글자, R 연결선, 8명 + 기타, 미확인 레인 → U3 매핑표, 색 인텐트 전체 고정), 점 `role=button` Tab·Enter·Space·Esc + `Popover` 상세 + [피드에서 열기], [표로 보기] 같은 행 50개씩
- [x] `feed/`: 시각순 줄 200개씩 [더 보기], 종류·사람 거르기, `ExpandableSection` 펼치기(질문·선택지·답 원문·Feedback·지적 처리 상태·[지적 내용 보기]·리뷰 판정·자동 승인·관련 산출물), `\n` → 줄바꿈, 피드 머리 meta 한 줄
- [x] `outputs/`: 단계·단위별 문서 목록, 세 숫자('정보 없음' 포함), '승인 대기', 빈 단계 문구, [열기] → `SplitPanel`(Esc 닫기·포커스 되돌림), 경로 복사
- [x] `markdown/`(동적 import): `SafeMarkdown`(remark-gfm, `rehype-raw`·`skipHtml` 없음), `makeSafeUrl(currentPath, outputPaths)`, `SafeLink`(http(s) 새 창 rel, 앱 안 `followHandler`, 그 밖 글자), `ImageAsText`, 제목 한 단계씩 내림, 256KB 초과·비 .md는 `<pre>` + 안내
- [x] `DecisionSearchPage.tsx`: 거르기 여덟(주소 query 유지), 결과 표 20개씩, 빈 결과 문구, 결과 → `?event=`
- [x] `slots/`: 대시보드 경과·의사결정(사람·AI)·최근 5건, 프로젝트 경과, 팀 목록 경과·참여자 열, 검색 아래 "의사결정에서 찾기"
- [x] U1 탐색 화면 인텐트 머리 옆 [인텐트 상세] 링크, U3 `hitHref` 인텐트 → `/intents/:intentKey`. 모든 원문은 글자로만, 상호작용 요소에 `data-testid`

### Step 12: 화면 층 — 시험
- [x] `tests/u4-decisions-time/web/layout.test.ts`(순수 함수): 레인 순서·8 + 기타·미확인·AI 회색, 색 고정(거르기에 안 바뀜), 점 좌표 겹침 비키기, R 연결선 대상 — 5개
- [x] `tests/u4-decisions-time/web/graph.test.tsx`: 점 글자·모양(AC2.12.2), 라벨 '경과 2.1h (대기 0.9h)', Tab·Enter 상세와 [피드에서 열기](AC2.13.1), 기타 펼치기(AC2.13.2), 미확인 레인 링크(AC2.13.3), 표로 보기 같은 행(AC2.13.4), 레인 하나·빈 그래프(AC2.13.5) — 7개
- [x] `tests/u4-decisions-time/web/detail.test.tsx`: 요약 '경과 4.1h (대기 1.6h)'(AC3.1.1), 진행 중 글자·아이콘(AC3.1.2), 단계 고르기 거르기(AC3.1.3), 피드 펼치기 원문·지적 처리(AC2.10.1·AC2.10.2), `<script>` 답이 글자(AC2.10.3), 사람 거르기(AC2.10.4), `?event=` 펼침(AC2.11.2) — 7개
- [x] `tests/u4-decisions-time/web/outputs.test.tsx`: 문서 목록·세 숫자·[열기](AC3.2.1), 승인 대기(AC3.2.2), 빈 단계(AC3.2.3), 패널 Esc 포커스 되돌림 — 4개
- [x] `tests/u4-decisions-time/web/markdown.test.tsx`: NFR2.23 악성 입력 목록(`<script>`, `<img onerror>`, javascript:·대소문자·앞 공백·탭·엔티티, data:, `//host`, 인코딩 `..`, 역슬래시, 바깥 이미지, 표 셀 HTML) — 실행 0·HTML 글자·이미지 대체 글자, http 링크 rel, 상대 링크 목록 안/밖, `#` 이동, 비 .md 원문 — 8개
- [x] `tests/u4-decisions-time/web/search-slots.test.tsx`: 찾기 거르기 주소 유지·빈 결과·결과 이동, 자리: 의사결정 두 숫자, 최근 5건, 팀 목록 열, "의사결정에서 찾기" 주소(AC2.7.2) — 6개
- [x] `tests/u4-decisions-time/web/i18n.test.ts`: `u4.*` ko·en 키 같음 — 1개
- [x] 영향받는 U1·U3 화면 시험(탐색 링크, `hitHref`)의 기대 주소만 고침(확인 수 유지)

### Step 13: 환경·빌드 설정과 끝-끝 시험
- [x] `scripts/check-bundle.mjs` + `package.json` `check:bundle`, `verify` 끝에 `&& npm run check:bundle`(manifest의 `markdown` 청크 gzip 150KB 이하, 진입 청크 정적 import에 없음)
- [x] `tests/e2e/u4-decisions-time/decisions.spec.ts`(Playwright): 데모 고정 인텐트 상세 1초(NFR1.34), 그래프 Tab·Enter 상세(NFR7.9), 표로 보기, 피드 펼치기 키보드(NFR7.10), 찾기 1분 이야기(AC2.11.3, NFR1.37), 산출물 [열기] 256KB .md 꾸미기 500ms·1MB 원문 글자(NFR1.40, 임시 워크스페이스를 `POST /api/v1/sources`로 등록 → 실제 모드 → 끝에 지우고 데모로), 마크다운 악성 입력 콘솔 CSP 위반 0(NFR2.23), U4 화면 라이트·다크 axe 심각·중대 0 — 8개
- [x] 영향받는 U1~U3 끝-끝 시험의 주소만 고침(확인 수 유지)

### Step 14: 문서와 추적
- [x] `README.md`: 인텐트 상세(타임라인·그래프·피드·산출물), 의사결정 찾기, 시간 정의(참여·대기·완료 단계 합), 자동 진행 승인은 세지 않음, 산출물 보기의 안전 규칙
- [x] `npx vitest run tests/u4-decisions-time`, U1~U3 시험, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 데모 검사, 시험, 커버리지 80%·time-rules 95%, 끝-끝, 묶음 크기)
- [x] `code-summary.md`, `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US2.10 AC2.10.1~AC2.10.4(펼치기 원문·지적 처리, 글자로만, 사람 거르기) | Step 7, 8, 9, 11, 12 |
| US2.11 AC2.11.1~AC2.11.3(찾기 1초, 결과 → 이벤트, 1분 이야기) | Step 7, 8, 9, 11, 12, 13 |
| US2.12 AC2.12.1~AC2.12.4(실선·점선·라벨, 점 글자, 연결선, AI 레인) | Step 5, 6, 11, 12 |
| US2.13 AC2.13.1~AC2.13.5(점 상세, 8 + 기타, 미확인 레인, 표, 빈 그래프) | Step 11, 12, 13 |
| US3.1 AC3.1.1~AC3.1.3(요약 4.1h, 진행 중 글자, 단계 거르기) | Step 3, 5, 6, 7, 8, 11, 12 |
| US3.2 AC3.2.1~AC3.2.3(산출물·세 숫자·[열기], 승인 대기, 빈 단계) | Step 3, 4, 9, 10, 11, 12, 13 |
| US2.1 AC2.1.1의 U4 몫(경과·의사결정 사람/AI·최근 5건) | Step 7, 8, 9, 11, 12 |
| US2.4 AC2.4.1·US2.5 AC2.5.1의 U4 몫(경과, 참여자) | Step 7, 8, 11, 12 |
| US2.7 AC2.7.2("의사결정에서 찾기") | Step 11, 12 |
| 넘기는 기준: 비용 자리 → U5, 플러그인·버전·문서 자리 → U6, 나머지 US2.1·US2.4·US2.5·US2.7 기준 → U3 | — |
