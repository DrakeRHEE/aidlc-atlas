**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### 범위와 확인한 것

주 검토 대상은 `cicd-pipeline.md`이고, 같은 폴더의 `infrastructure-specification.md`, `monitoring-design.md`, `traceability.json`을 함께 봤다. 코드 현실과 대조한 항목은 다음과 같다.

- `package.json`의 `verify` 사슬: `lint` → `typecheck` → `demo:audit:check` → `npm test` → `test:e2e` → `check:bundle`. 문서의 순서와 같다.
- `.github/workflows/ci.yml`: Node 22·24 매트릭스, `npm run verify`, 별도 `npm audit` 작업. 문서의 "바뀌지 않음"과 맞다.
- `playwright.config.ts`: `testDir: 'tests/e2e'`(재귀). `webServer`가 `npm run build`를 먼저 돌린다.
- `vitest.config.ts`: `PATH_TARGETS`와 include 목록.
- `scripts/check-bundle.mjs`: `CHART_CHUNKS` 구조.
- `src/` 아래 `RoleId`와 `atlas.role` 사용처: `web/u7-demo/{role.ts, guide-state.tsx}`와 `shared/contracts/demo.ts`뿐이다. `src/server`에는 없다.

(1) `verify` 사슬 일치, (3) 추적성 상태, (4) team.md 적합성(단위당 커밋 한 번, fix-forward, 워크플로 파일 불변, 직전 push Actions 확인)은 모두 방어 가능하다.

### Critical

없음.

### Major

없음.

### Minor

1. **단계 0이 낡은 산출물을 잴 수 있다** (`cicd-pipeline.md` > 단계 표 순서 0). `node scripts/check-bundle.mjs`는 `dist/web/.vite/manifest.json`을 읽는다. 이 파일은 `npm run build`나 e2e의 `webServer`가 만든다. `verify` 안에서는 e2e가 빌드를 먼저 해서 문제가 없다. 그러나 구현 중간 실측은 빌드 없이 돌면 이전 빌드를 잰다. 977B 여유를 일찍 확인한다는 목적이 약해진다. 조치: 단계 0 명령을 `npm run build && node scripts/check-bundle.mjs`(또는 `npm run build && npm run check:bundle`)로 적는다.

2. **`CHART_CHUNKS` 확장이 기존 시험의 값만이 아니라 시험 재료(fixture)에 영향을 준다** (`cicd-pipeline.md` > Assumptions & Open Questions, 단계 1의 bundle 항목). `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts`는 `good()` 재료로 `errors`가 `[]`임을 단언하고, `lines[0]`·`lines[1]`을 각각 cost-charts·report-charts 줄로 단언한다. `CHART_CHUNKS`에 `explorer-panel`이 들어가면 이 재료에 해당 청크가 없을 때 `expected one chunk named "explorer-panel", found 0`이 생긴다. 줄 순서와 개수도 바뀐다. 문서는 "기대값만 고친다"고만 적는다. 실제로는 재료에 청크를 추가하거나 순회 대상을 분리해야 한다. `tests/u10-visual-kit/server/check-bundle-entry.test.ts`와 `tests/u8-reports-analytics/server/check-bundle.test.ts`도 같은 영향권인지 확인이 필요하다. 조치: 영향받는 시험 파일 목록과 "재료 보강, 단언 수 유지"를 명시한다. 그리고 `explorer-panel` 전용 통과·누락·정적 도달 시험을 U19 폴더에 추가한다고 적는다. team.md는 시험 약화를 금지하므로, 단언 수가 줄지 않음을 코드 요약에 남기는 조항도 필요하다.

3. **서버 무변경 확인 명령이 새 파일과 스테이징을 놓친다** (`cicd-pipeline.md` > 단계 표 순서 2, `infrastructure-specification.md` > 배포 대상 첫 문단). `git diff --name-only`는 스테이징 전의 추적 파일 변경만 보여준다. 새 파일(untracked)이나 이미 스테이징된 변경은 빠진다. U18 선례도 같은 표현이다. 이 단위는 새 파일 4개와 삭제를 포함하므로 허점이 더 크다. 조치: `git add` 뒤 `git diff --cached --name-only`, 또는 `git status --porcelain`으로 바꾼다.

4. **e2e 시험 추가에 따른 실행 시간 여유가 적혀 있지 않다** (`cicd-pipeline.md` > 단계 3, `ci.yml`의 `timeout-minutes: 30`). 새 e2e는 라이트·다크 × 3 상태 axe, 패널 1초 경과 단언(예열 포함), 8장면 재확인, 이동된 기존 시험을 더한다. 현재 CI 소요와 30분 한도 사이 여유가 문서에 없다. 조치: 직전 push Actions의 `verify` 소요를 확인하는 단계(예: `gh run list`로 소요 시간)를 단계 2에 한 줄 더하거나, 30분 한도에 닿지 않는다는 판단 근거를 적는다.

5. **롤백의 "양방향 안전" 근거가 시험으로 고정돼 있는지 문서에 없다** (`infrastructure-specification.md` > 되돌리기, `traceability.json` NFR2.193). 이 단위의 `atlas.role` 저장 값은 읽지도 쓰지도 않으므로, 옛 버전으로 돌아가면 값이 그대로 읽힌다는 주장은 코드 구조상 맞다. 다만 이 주장은 "새 버전이 그 키를 지우거나 덮어쓰지 않는다"에 의존한다. 상위 설계의 storage 불변 시험이 이를 확인하므로, 추적성 대상(`target`)에 그 시험을 명시하는 편이 좋다. 현재는 "rollback note covers leftover values both ways"처럼 문서 안 서술만 가리킨다.

### 추적성 상태 평가

`traceability.json`의 OK 6건과 N/A 5건은 방어 가능하다. N/A는 모두 "인프라 없음, 규칙은 nfr-design에 있음"으로 이유가 적혀 있다. OK는 각각 `check:bundle`, `verify`·Actions, 서버 경로 불변, 샘플 데이터 불변, 저장소 읽기 중단, 쓰기 위치 없음이라는 구체 근거를 가진다. 위 소견 2는 NFR10.191 행의 근거(`CHART_CHUNKS` 한도)를 더 단단히 하는 보강이다. 상태를 바꿀 사유는 아니다.

### 요약

이 단위는 화면 전용이고 새 인프라, 새 의존, 워크플로 변경이 없다. `verify` 사슬, e2e 재귀 탐색, `PATH_TARGETS` 증가, 서버 무변경 확인, 단위당 단일 커밋과 fix-forward 흐름이 모두 코드 현실 및 team.md와 맞는다. 남은 것은 `check-bundle` 시험 재료 영향 범위, 중간 실측 명령의 빌드 선행, 서버 무변경 확인 명령 정확도 같은 마무리 소견이며 구현을 막지 않는다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
