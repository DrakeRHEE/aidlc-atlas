**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### Major

없음.

### Minor

- 코드 요약 6절 표의 "전/후" 단언 수가 직접 계수와 맞지 않는다. `expect` 출현 수를 HEAD와 작업 트리에서 세어 보면 polish 44→44, ingestion 37→37, trace 49→49, demo 41→41, hierarchy 59→59, explorer 53→53, reports 61→61, top-bar 22→22, first-run-i18n 18→18이다. 표에는 42, 34, 40, 37, 57, 52, 59, 20, 17로 적혀 있다. 전후 증감은 모두 0이라 "단언 수 유지" 결론은 맞다. 다만 표의 절대 수치는 근거가 불명확하다.
- `scripts/check-bundle.mjs`의 플러그인 확산 청크 한도 4,096B(실측 558B). 이 청크는 새로 생겼으므로 첫 한도를 정하는 것이지 기존 한도를 낮추는 것이 아니다. "한도 낮추기 금지"와 충돌하지 않는다. 다만 첫 빌드에서 쓴 임시값 61,440B는 설계상 시작값이다. 4,096B로 확정한 근거(약 7배 여유)를 NFR 문서에도 남기면 좋다.
- `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` 가짜 manifest의 `plugin-spread` 줄은 "over 2 files"를 기대한다(138행). 실측은 1파일이다. 가짜 입력 기준이라 잘못은 아니지만, 코드 주석의 "다섯째 탭"과 요약의 "여섯째 값"이 서로 다르게 적혀 있어 읽는 사람이 헷갈릴 수 있다.

### 확인된 사항

1. BR131.1 두 분기가 코드와 1:1이다. 분기 (a)는 `adopted >= 1`인 쌍만 낸다. 분기 (b)는 `judgeable === 0 && unknownCount > 0`인 조직에 C34 `plugins` 열 목록대로 `adopted 0, judgeable 0` 행을 낸다. 서버는 나누지 않고 정수 셋만 보낸다. 화면의 `spreadRateText`가 `3/4 (75%)`와 `— (분모 0)`을 만든다. 시험은 `spread-tab.test.tsx`에서 두 문구를, `spread-polish.spec.ts`에서 `— (분모 0)` 행을 고정한다. `plugin-spread.ts`는 파일 읽기와 child_process를 쓰지 않는다.
2. 기존 분석은 불변이다. `routes.ts`는 diff가 없고 `takesPeriod`도 무수정이다. `from`/`to`가 오면 400, 알 수 없는 종류는 404, 스냅샷이 다섯 번 어긋나면 409를 낸다. 이 셋은 `spread-route.test.ts`에서 확인된다. `REPORT_REQUIRED_FIELDS`는 기존 목록을 건드리지 않고 `PluginSpreadRow`만 추가한다. `ANALYTICS_KINDS`는 끝에 값만 추가한다. U8은 U6 문(`aidlcAdoption`)만 쓰고, `listProjects()` 앞에서 호출해 "await 없음" 구간을 지킨다.
3. `ensureNavigationOpen`은 "보이면 무동작, 아니면 토글을 눌러 연다"로 구현되어 있다. 일곱 파일(reports.spec 포함)의 호출은 링크 사용 직전이고, reports는 1초 측정 시작 전이다. 단언 수는 모두 동일하다. jsdom `matchMedia` 심은 `matchMedia`가 없을 때만 설치되고 `min-width ≤ 1920px` 질의만 참으로 답한다. 이전 렌더(항상 펼침)와 같은 상태를 재현한다. U21 폭 시험이 양쪽 분기를 따로 덮는다. 관련 웹 시험 26개 파일(137건)을 직접 돌려 통과를 확인했다.
4. U19 900×900 단언 교체는 정당한 이동이다. 사이드바가 접히면 본문이 넓어져 분할 패널이 옆에 열린다. 아래 배치만 보던 `box.y > 450`을 새 배치를 보는 `box.x > 450`으로 바꿨고, 패널 표시·내용 단언은 그대로다. 단언 수가 같고 이유가 시험 주석과 코드 요약 8절에 남아 있다. BR133.2에 맞는다.
5. 청크: vite 그룹(`spread/` 폴더, priority -2)과 `CHART_CHUNKS` 등록이 같은 변경에 들어 있다. u13 가짜 manifest가 확장되었다. `check-bundle-charts.test.ts`는 통과한다.
6. 마지막 읽기는 `secondaryText`로 `[다시 읽기]` 항목에 옮겨졌다. `top-bar-last-read` id는 사라졌고 FD·NFR 설계와 같다. 옮긴 웹 시험과 e2e는 메뉴를 열고 같은 문구(`마지막 읽기`)를 확인한다. `toBe`→`toContain` 두 곳은 항목이 부가 문구를 함께 담게 된 값 변경이다. `Re-read` 확인은 그대로 남아 있어 약화가 아니다.
7. e2e는 `channel: 'chromium'`이다. 900px 시험은 `setViewportSize` 뒤에 `goto`한다. axe는 `expect(found).toEqual([])`로 등급 무관 0건을 단언하고 라이트·다크를 모두 본다.
8. `demo/`, `package.json`, `.github`는 diff가 없다. 실제 사내 데이터 추가 흔적은 없다.
9. 직접 실행: `tests/u21-polish-spread`, `tests/u8-reports-analytics`, `tests/u2-ingestion/web`, vitest-config와 check-bundle-charts 시험을 합쳐 26개 파일, 137건이 모두 통과했다. perf 측정값과 `PATH_TARGETS` 32·100% 주장은 이번 실행으로 다시 계측하지 않았다. 코드 요약의 기록(cold 275–291ms, 한도 1,000ms)을 신뢰했다. 절대 수치의 재현은 `npm run verify`에서 확인하면 된다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/code-generation/code-summary.md > 6절 시험 이동 표 | "전/후" 단언 수의 절대값이 직접 계수와 다르다(예: polish 표 42 vs 실측 44, trace 40 vs 49). 증감은 0이라 결론은 맞다. | 계수 기준을 밝히거나 표의 숫자를 실측으로 바로잡는다. | New |
| R-02 | Minor | scripts/check-bundle.mjs > PLUGIN_SPREAD_LIMIT_BYTES | 새 청크의 첫 한도로 4,096B를 확정했다. 근거는 코드 주석과 요약에만 있다. | 이 값을 NFR 문서에 확정 한도로 옮겨 적는다. | New |
