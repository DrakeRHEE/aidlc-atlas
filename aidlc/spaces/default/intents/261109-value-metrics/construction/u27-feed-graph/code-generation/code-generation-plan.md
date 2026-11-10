# 코드 생성 계획 — u27-feed-graph

## Summary

- Builds: 의사결정 피드 연속 묶음(FeedGroupRow + feed-groups 순수 계산, A·R·D 비묶음, 필터 전 판정·묶음 원자) + 그래프 단계 라벨 겹침 처리(label-visibility 순수 계산, 숨김+툴팁, 포커스 그룹 — BR251~253)
- Touches: src/web/u4-decisions-time/{feed/feed-groups.ts(신설),feed/FeedGroupRow.tsx(신설),feed/DecisionFeed.tsx,graph/label-visibility.ts(신설),graph/DecisionGraph.tsx,messages.ts}, vitest.config.ts(include+PATH_TARGETS 2), tests/u27-feed-graph(신설), 기존 피드·그래프 시험 갱신, tests/e2e/u27-feed-graph(명세 1)
- Tests: 단위·통합 약 37개(묶음 키 전수·라벨 탐욕·토글·pinned-open·필터 원자·재계산 없음·role 구조) + e2e 1명세(getBBox 조건 검사·axe 라이트/다크·watchProblems)

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14에 이어 직전 인텐트에서 U15~U21도 시험과 함께 끝냈다(지금 시험 파일 306개·단위/통합 시험 1,787개, 끝-끝 시험 133개·명세 파일 21개). 이번에도 이 방식을 바꾸자는 요청은 없다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 `PATH_TARGETS` 경로별 95%, **지금 32곳** — 직전 인텐트에서 22 → 32곳으로 늘었고, 신설 순수 파일들은 100%로 들어왔다)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (직전 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (직전 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 \"심각·중대 0건\"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 직전 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (직전 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 직전 인텐트에서 실측 시험이 늘자 **perf 프로젝트를 분리해 파일을 한 번에 하나씩 돌리는 장치(`fileParallelism: false`, 지금 시간 시험 4파일)**가 더해졌다 — 같은 원칙(제한은 그대로, 측정을 안정화)의 연장이다. (직전 Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- **끝-끝 공용 헬퍼(직전 인텐트에서 추가된 장치)**: `tests/e2e/helpers/`에 공용 헬퍼가 모였다 — `problems.ts`의 `watchProblems`(콘솔 오류·페이지 오류·4xx/5xx 응답을 0건으로 단언; 경고는 `watchWarnings`로 기록만), `navigation.ts`의 `ensureNavigationOpen`(1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다), 그리고 기존 `axe.ts`·`csp.ts`·`settings.ts`. 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21 명세가 선례). 이번 인텐트의 새 화면·바꾼 화면도 같은 헬퍼로 검사한다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음 703,390B / 한도 709,610B(여유 6,220B)** — 이번 인텐트가 화면을 더하면 이 여유 안에서 움직이거나, 직전 인텐트처럼 지연 청크로 나눠야 한다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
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
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:55dfd3b88a46b2d26e9a609b65a95b8c06a65085991d32f337cdf74b5a1e6b82",
  "contract_sha256": "sha256:f7a92c5ae74abb7577d03aa4acc197f72940c18e40233371ac945dce074c4f26"
}
```

## 계획 단계 (test-after — 층 구현 뒤 같은 단위에서 그 층 시험)

비즈니스 로직 층(순수 계산 2파일)과 화면 층(피드·그래프)이 해당하고, 저장·API 층은 이 단위에 없다. 러너는 기존 Vitest(server·web) + Playwright.

- [x] Step 1. 러너·설정 준비: `vitest.config.ts` — server include에 `tests/u27-feed-graph/web/**/*.test.ts`, web include에 `tests/u27-feed-graph/web/**/*.test.tsx` 등록, PATH_TARGETS에 `feed/feed-groups.ts`·`graph/label-visibility.ts`를 기존 형식(95% 기준, 소유 `u27-feed-graph`)으로 등재(실측 100%는 code-summary 기록 — NFR 설계). 설정 시험 기대값(경로 수 34→36 등) 갱신은 기대값만·이유 기록. 단위 한정 명령 확인
- [x] Step 2. 묶음 계산 구현: `src/web/u4-decisions-time/feed/feed-groups.ts` — 기본 제외만 적용된 시간순 목록에서 (kind, stage, unit, personKey) 연속 2건 이상·묶음 대상 종류(A·R·D 제외)만 묶음(BR251.1~251.2), 묶음 필터 통과 판정(≥1 멤버 — BR251.3), 빈 목록·null 키에 던지지 않음(NFR6.271)
- [x] Step 3. 묶음 계산 시험: `tests/u27-feed-graph/web/feed-groups.test.ts` — 키 4성분 각각의 끊김, A·R·D 비묶음, 연속 1건, 끼인 이벤트로 같은 이름 묶음 연속, 필터 판정, 경계 입력 (약 12개)
- [x] Step 4. 피드 화면 구현: `FeedGroupRow.tsx`(배지/답변 기록 문구+건수+단계, button+aria-expanded, ko·en 문구 — BR251.2·251.4) + `DecisionFeed.tsx`(표시 줄 목록 렌더, 묶음 계산 useMemo 의존은 `detail.events`뿐 — 필터는 묶음 위 표시 판정, 묶음 키=첫 eventId, ?event= 묶음·대상 줄 펼침, 대상 위치·더 보기 셈=표시 줄 순번 — BR251.3~251.5, NFR1.271) + `messages.ts`(ko·en)
- [x] Step 5. 피드 화면 시험: `feed-group-row.test.tsx`(약 7개) + `decision-feed-groups.test.tsx`(필터 원자·재계산 없음·대상 위치·더 보기 — 약 5개)
- [x] Step 6. 라벨 계산 구현: `src/web/u4-decisions-time/graph/label-visibility.ts` — 입력 (경계 x 좌표, 현지화된 이름, 글자 크기·여유 간격 상수), 왼쪽부터 탐욕 판정(추정 박스+여유 — BR252.1~252.2), 경계 0·1개에 던지지 않음
- [x] Step 7. 라벨 계산 시험: `label-visibility.test.ts` — 교차 숨김·비교차·여유·ko/en 길이 차·경계 0·오른쪽 끝 (약 7개)
- [x] Step 8. 그래프 화면 구현: `DecisionGraph.tsx` — 라벨 레이어(role=group + button 계열 히트 영역 + roving tabindex + 화살표·Esc, 범위 변경 시 roving 복구·툴팁 닫기 — BR252.3~252.4), 기존 `<g role="img">`·`<title>`·room 잘림 은퇴, 호출은 applyRange 밖 별도 memo(의존 layout+언어 — NFR1.272~273), 색은 `--atlas-g-*`만, 툴팁 계층은 기존 포커스 체계와 일관
- [x] Step 9. 그래프 화면 시험: `graph-labels.test.tsx` — role 구조·roving·화살표·Esc·언어 재계산·은퇴 확인 (약 6개)
- [x] Step 10. 기존 시험 갱신: 그래프 `tests/u11-intent-detail/web/graph-a11y.test.tsx`(u4-graph-boundary·title·잘림·role=img 단언 → 새 구조 확인) + 피드 영향 확인·갱신(`tests/u4-decisions-time/web/detail.test.tsx`, `tests/u11-intent-detail/web/feed-default.test.tsx`·`detail-tabs.test.tsx`, `tests/u14-polish-fixes/web/kind-badge.test.tsx`, e2e `decisions.spec.ts`·`detail-tabs.spec.ts`·`polish.spec.ts` — 각 fixture에 같은 키 연속 2건 이상이 있는지 확인) — 단언 수 유지, 이유는 code-summary에
- [x] Step 11. e2e: `tests/e2e/u27-feed-graph/feed-graph.spec.ts` — 묶음 접힘/펼침·?event= 묶음 열림, 라벨 숨김·툴팁·포커스 그룹, getBBox 교차 검사(숨은 ≥1 첫 화면·보이는 ≥2 두 상태·1280px·첫 화면+확대·ko·en — `big-intent` fixture 후보 확인, 여유 간격은 CI Linux 글꼴에서도 0건), axe 라이트·다크, `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`, 시연 피드·그래프 장면 동작
- [x] Step 12. 단위 범위 시험 실행 + `npm run verify` 완주 — 기존 시험 전부 녹색, 진입 묶음 실측(U27 몫 +1,500B gzip 이하, 한도 709,610B·직전 703,720B — 넘치면 라벨 툴팁 계층 지연 로드 + check-bundle 진입 정적 경로 확인)
- [x] Step 13. 문서·추적: code-summary.md(결정·실측 — 순수 2파일 커버리지 100% 확인·묶음 바이트·기대값 갱신 이유·편차), source-manifest.json, traceability.json(AC8.x·BR25x·NFRx.27y → 실제 파일)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 2·3 | US8.2 (AC8.2.1·8.2.2) — BR251.1~251.3, NFR6.271 |
| 4·5 | US8.2 (AC8.2.1·8.2.3) — BR251.3~251.5, NFR1.271·NFR8.271 |
| 6·7 | US8.1 (AC8.1.1) — BR252.1~252.2, NFR6.271 |
| 8·9 | US8.1 (AC8.1.2) — BR252.3~252.4, NFR1.272~273·NFR3.271 |
| 10 | AC8.2.3·AC6류 불변 — BR253.2, NFR7.271 |
| 11 | AC8.1.1~2·AC8.2.x 끝-끝, NFR3.271 |
| 12·13 | 검증·추적 의무, NFR9.271·NFR10.271 |

## Assumptions & Open Questions

- 없음.
