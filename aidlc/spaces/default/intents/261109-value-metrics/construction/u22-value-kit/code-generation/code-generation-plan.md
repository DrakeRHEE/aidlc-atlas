# 코드 생성 계획 — u22-value-kit

## Summary

- Builds: visual-kit 공용 부품 — DeltaChip·EmptyStateKit 컴포넌트, delta-format·value-format 순수 함수, 델타 색 변수 3종(ts·css 쌍), ko·en 문구
- Touches: src/web/app-shell/visual/(delta-format.ts·value-format.ts·DeltaChip.tsx·EmptyStateKit.tsx 신설, colors.ts·semantic-colors.css·index.ts·messages 수정), tests/u22-value-kit/web/, vitest.config.ts(PATH_TARGETS 2곳 추가)
- Tests: 단위 시험 4파일 약 38개(순수 함수 2파일 — NFR6.221 입력→표기 표 전 행, 부품 2파일 — 렌더·aria·키보드·위험 문자), e2e 없음(화면 등장은 U24·U25에서)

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

데이터·저장·API 층이 없는 화면 부품 단위라 계약의 층 목록 중 Business logic(순수 함수)과 Frontend behavior(부품)만 해당한다. 러너는 기존 Vitest(web 프로젝트) — 새 설정 없음.

- [x] Step 1. 러너 확인: 기존 Vitest web 프로젝트가 `tests/u22-value-kit/web/`을 집는지 확인하고 단위 한정 명령을 기록(`unit-test-instructions.md` — 이미 작성됨, 검증만)
- [x] Step 2. 색 변수 3종: `src/web/app-shell/visual/colors.ts`의 `SEMANTIC_MEANINGS`에 `delta.good`·`delta.bad`·`delta.neutral`(변수 `--atlas-g-delta-good/-bad/-neutral`, Cloudscape 토큰 바인딩) 추가 + `semantic-colors.css`에 라이트(`:root`)·다크(`body.awsui-dark-mode`) 값 쌍 추가 — 기존 동등성(BR80.3)·대비(BR80.4) 시험이 새 항목을 자동 검사 (US5.2)
- [x] Step 3. 순수 계산 구현: `src/web/app-shell/visual/delta-format.ts` — NFR6.221 입력→표기 표 전 분기(절댓값 half-up 정수 반올림·state 부호 접두·pct 누락/NaN 폴백·0%·모순 입력)와 state×goodDirection→색 변수 선택, goodDirection 없으면 중립 (US5.1·US5.2, BR201.1~201.3)
- [x] Step 4. delta-format 시험: `tests/u22-value-kit/web/delta-format.test.ts` — 입력→표기 표 전 행 + 색 매핑 전 조합 (약 14개)
- [x] Step 5. 형식 함수 구현: `src/web/app-shell/visual/value-format.ts` — `moneyWhole`(통화 소수 자릿수 표 USD2·KRW0, 0 쪽 절단, 비유한→빈 문자열)·`hoursWithDays`(÷24, half-up 1자리, `.0` 제거, 0/음수/NaN 병기 생략) — 기존 형식 함수 불변 (US10.2·US10.3, BR203.1~203.3)
- [x] Step 6. value-format 시험: `tests/u22-value-kit/web/value-format.test.ts` — 입력→표기 표 전 행 (약 10개)
- [x] Step 7. 문구 키: visual-kit messages에 델타 상태 4종·일 단위·빈 상태 공통 문구 ko·en 추가 (NFR8.221)
- [x] Step 8. DeltaChip 부품 구현: `src/web/app-shell/visual/DeltaChip.tsx` — delta-format 결과 렌더, 기호 aria-hidden, noteText는 Cloudscape Popover(포커스 복귀), periodLabel 괄호 표기, data-testid (US5.1, BR201.4~201.5)
- [x] Step 9. DeltaChip 시험: `tests/u22-value-kit/web/DeltaChip.test.tsx` — 상태 4종 렌더·색 변수 클래스·aria·Popover 키보드(Enter/Space/Esc·포커스 복귀)·위험 문자 글자 그대로·ko/en (약 9개)
- [x] Step 10. EmptyStateKit 부품 구현: `src/web/app-shell/visual/EmptyStateKit.tsx` — 제목+설명+행동(있을 때만), positive ✓ 톤(아이콘 장식), data-testid (US10.1, BR202.1~202.2)
- [x] Step 11. EmptyStateKit 시험: `tests/u22-value-kit/web/EmptyStateKit.test.tsx` — 규격 구성·행동 유무·✓ 톤·위험 문자·ko/en (약 5개)
- [x] Step 12. 노출·품질 게이트: `index.ts` export 추가(기존 export 불변), `vitest.config.ts` PATH_TARGETS에 `delta-format.ts`·`value-format.ts` 2곳 등재(소유 `u22-value-kit`, 95% — 목표 100%)
- [x] Step 13. 단위 범위 시험 실행(아래 명령) 녹색 확인 + `npm run verify`로 번들 실측 — 추가 바이트·잔여 여유를 code-summary에 기록, 한도 709,610B 초과 시 이 단위 안에서 지연 분리 설계로 전환(NFR10.221)
- [x] Step 14. 문서·추적: code-summary.md(결정·실측·미실행 시험 사유), source-manifest.json, traceability.json(AC·NFRx.221·BR20x → 실제 파일)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 2 | US5.2 (AC5.2.1 색 기준), FR9.1 변수 체계 |
| 3·4 | US5.1 (AC5.1.1·AC5.1.3), US5.2 — NFR6.221 표가 기대값 |
| 5·6 | US10.2 (AC10.2.1~2), US10.3 (AC10.3.1~2) |
| 7 | NFR8.221 |
| 8·9 | US5.1 (AC5.1.2 팝오버), NFR2.221·NFR3.221~222 |
| 10·11 | US10.1 (AC10.1.2 — 규격 부품; 화면 적용은 U28) |
| 12 | NFR9.221·NFR11.221 |
| 13 | NFR10.221 |
| 14 | 추적·기록 의무 |

## Assumptions & Open Questions

- 없음.
