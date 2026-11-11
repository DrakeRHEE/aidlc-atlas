# 빌드·시험 요약 — 가치 파생 지표 + 화면 다듬기 인텐트

> 입력: U22~U28 `nfr-requirements/*.md`(NFR 표 행 전부), U22~U28 `nfr-design/*.md`, U22~U28 `code-generation/{code-generation-plan.md(Testing Contract), unit-test-instructions.md, code-summary.md}`, U29 `functional-design/functional-design-questions.md`(Q1 A — 미룸), `inception/requirements-analysis/requirements.md`(제외·완료 조건 R-10), `aidlc/spaces/default/memory/team.md` Testing Posture, 이 단계의 `test-results.md`·`cross-unit-traceability.md`·`integration-test-instructions.md`·`build-instructions.md`.

## 빌드 상태

**성공.** `npm run build`가 서버와 화면을 만들었다. 이 단계의 모든 명령이 종료 0이다: lint, typecheck, 샘플 감사 검사, 전체 시험+커버리지, 끝-끝 161, 묶음 검사, audit. GitHub Actions는 마지막 커밋 `92eb913`에서 녹색이다(Node 22·24, audit). 준비 사항은 Node 22 이상, `npm ci`, Chromium이다. **새 실행 의존은 없다**(`package.json`·`package-lock.json` 무변경 — 일곱 단위 모두).

## 단위 결과

| 단위 | 결과 |
|---|---|
| U22 visual-kit 가치 부품(델타 칩·빈 상태 부품·값 형식) | 완료 |
| U23 가치 지표 서버(`/value/insights`·`/value/baseline`) | 완료 |
| U24 가치 대시보드 화면 | 완료 |
| U25 히어로·보고 칩 | 완료 |
| U26 추적 "도입 전" | 완료(실측 사례의 요구 충돌은 아래 "남은 결정") |
| U27 피드 묶음·그래프 라벨 | 완료 |
| U28 색 체계·빈 상태 | 완료(코드 생성에서 NFR 요구로 되돌아가 에이전트 8색을 다시 고름 — NFR 요구 Q2 A) |
| U29 시험 수·커버리지 읽기(Could) | **미룸** — 요청자 결정(U29 기능 설계 Q1 A, AC11.1.3). deferred-backlog에 "구조화 파일이 생기면"으로 기록 |

## 만든 시험 종류

| 종류 | 위치 | 어디서 돌았나 |
|---|---|---|
| 단위·통합 | `tests/u22~u28/**` + 지난 `tests/u1~u21/**` 유지(소유 폴더에 더한 시험 포함) | Node(server)·jsdom(web) |
| 끝-끝·접근성(axe 등급 무관 0건)·콘솔 감시 | `tests/e2e/u24~u28/**` + 지난 끝-끝 | Chromium(Playwright), 실제 빌드 서버, `channel: 'chromium'` |
| 성능·규모 | U23 perf(2,000 인텐트), U25 perf(16주 세계 히어로), 기존 perf 그룹 | Node(실제 시계, 한 파일씩) |
| 메모리 | U23 캐시 5MB | Node(`--expose-gc`) |
| 보안·경계 | 닫힌 스키마, 출처 폴더 쓰기 없음, ESLint 경계, 가져오기 경로 규칙, 진입 금지 문구(`checkEntryTexts`), `npm run audit` | Node |

Standard 전략이라 `integration-test-instructions.md`를 만들었다. 성능·보안 시험은 각 단위 시험과 통합 안내에 들어 있어 따로 파일을 두지 않았다.

## 커버리지

- **프로젝트:** 줄 **97%**(기준 80%), 문장 95.12%, 분기 86.34%, 함수 95.21%.
- **경로별 95% 기준:** 32곳에서 **48곳**으로 늘었다(U22~U28이 16곳 추가 — 신설 순수 파일, 실측 100%). 기준 값은 바꾸지 않았다. 소유 단위 규칙(공유 경로의 시험은 소유 단위 폴더에)을 지켰다.
- 시험 수: Vitest **358파일 2,203개**, 끝-끝 **161개** — 실패·건너뜀 0. 직전 인텐트는 306파일 1,787개, 끝-끝 133개였다.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-COV | Testing Contract(scope `classic`), team.md | 줄 커버리지 80% 이상 | 97% | `npm test` 종료 0(test-results.md) | build-and-test | Met |
| TC-PATH | team.md, `vitest.config.ts` PATH_TARGETS | 경로별 95%, 기준 값 불변 | 48곳 전부 95% 이상 | `npm test` 종료 0 | build-and-test | Met |
| TC-AXE | team.md Testing Posture | axe 등급 무관 0건, 라이트·다크 | 0건(U22~U28의 새·바뀐 화면 전부) | `npm run test:e2e` 161 통과 — **Chromium(실제 브라우저 엔진)** | build-and-test | Met |
| TC-ASSERT | team.md(기대값 이동 규칙) | 단언 수 유지, 이유 기록 | 이동한 기존 시험 전부 유지 또는 증가 | U22~U28 code-summary 이동표 | code-generation | Met |
| TC-STRAT | Testing Contract(Standard) | 부품마다 5~8 시험, 경계 통합 시험, 요구된 e2e·성능·보안 | 단위별 시험·통합·e2e·perf·memory | test-results.md 단위 명령 표 | build-and-test | Met |
| TC-SCOPE | Testing Contract scope floor | 기존 스위트 녹색 | 2,203 + 161 통과 | `npm test`·`npm run test:e2e` | build-and-test | Met |
| TC-CI | Testing Contract("CI execution before merge") | — | GitHub Actions가 푸시마다 돌았고 마지막 커밋 녹색(참고) | test-results.md CI 표 | — | N/A — the plan runs no CI Pipeline |
| NFR1.231~1.240 | U23 nfr-requirements | `/value/insights` cold 1s·warm 300ms, baseline 100ms, 캐시 적중 재계산 없음, 출처 재읽기 없음, 캐시 5MB, LRU 20, 2,000 규모, 선형 | 한도 안 | U23 perf·memory 시험 통과 | build-and-test | Met |
| NFR1.241~1.242 | U24 | 대시보드 3초·이동 1초 불변, insights 요청 방문당 1회 | 불변·1회 | U24 web 시험(요청 수), e2e | build-and-test | Met |
| NFR1.251~1.253 | U25 | 히어로 U12 한도(500ms·1s·200ms·12배) 불변, 요청 수 불변, 보고 계산 불변 | 한도 안(16주·8주 세계) | U25 perf, U12 hero-scale, charts-scale | build-and-test | Met |
| NFR1.261~1.263 | U26 | 새 읽기 없음, 기존 perf 불변, 2,000 규모 | 불변 | 기존 trace-scale·U26 시험 | build-and-test | Met |
| NFR1.271~1.273 | U27 | 선형 계산, applyRange 중앙값 로컬 30ms·CI 60ms 불변 | 한도 안 | `graph-perf.test.ts`(npm test 안) | build-and-test | Met |
| NFR1.281 | U28 | 기존 화면 한도 불변, 새 요청 없음 | 불변 | 기존 perf·e2e, 대체 줄 화면 시험 | build-and-test | Met |
| NFR2.2xx(221·222·231~236·241·251·261·262·271·281) | 각 단위 | 새 데이터 노출 없음, 닫힌 스키마, 글자 자식만 | 충족 | 단위 보안 시험·코드 검토(각 code-summary) | code-generation | Met |
| NFR3.221·222·241·251·252·261·271·281 | 각 단위 | axe 0건 라이트·다크, 키보드·읽기 프로그램 | 0건 | e2e(Chromium) | build-and-test | Met |
| NFR3.282 | U28 | 에이전트 8색: 대비 3:1, 모델·서로·고정 의미 색과 ΔE ≥ 10, 값 겹침 0 | 대비 3.0099/3.7279, ΔE ≥ 10.7609·20.7084·10.8811, 겹침 0 | `tests/u28-visual-polish/server/agent-colors.test.ts` | code-generation | Met |
| NFR4.2xx | 각 단위 | 시험 데이터는 지어낸 값만 | 충족 | 시험 데이터 검토(code-summary) | code-generation | Met |
| NFR5.231·232·251·281 | U23·U25·U28 | 출처 폴더 쓰기 없음, 기준선은 앱 데이터 폴더만 | 충족 | U23 baseline-store 시험, 코드 검토 | code-generation | Met |
| NFR6.2xx | 각 단위 | 분모 0·데이터 없음·기준선 미입력·지연 조각 실패에서 던지지 않고 안내·생략 | 충족 | 단위 시험(오류 경계·빈 응답), e2e 묶음 적재 차단 | build-and-test | Met |
| NFR7.2xx | 각 단위 | 기존 숫자 의미·계산·응답 모양 불변(선택 필드만), 단언 수 유지 | `*_REQUIRED_FIELDS` 불변, 이동표 | 계약 시험, code-summary | code-generation | Met |
| NFR8.2xx | 각 단위 | 새 문구 ko·en 쌍, 키 겹침 0 | 충족 | 문구 표 시험 | code-generation | Met |
| NFR9.2xx | 각 단위 | 줄 80%·경로별 95%, 신설 순수 파일 등재 | 48곳 통과 | `npm test` | build-and-test | Met |
| NFR10.221~281 | 각 단위 | 새 실행 의존 0, 진입 709,610B 한도 불변, 단위 몫 안 | 의존 0, 진입 CI 708,832B(로컬 708,244B) | `check:bundle`(로컬·CI), test-results.md Node 버전 차이 | build-and-test | Met |
| NFR11.2xx | 각 단위 | 경계 규칙(ESLint)·형식 해석 위치·공용 부품 한 곳 | 충족 | `npm run lint`, 경계 시험 | build-and-test | Met |
| REQ-R10 | requirements.md 제외·완료 조건(검토 R-10) | Bedrock 연동 경영 브리핑 제외 항목이 deferred-backlog에 남음 | 남김 | `aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md` "인텐트 261109-value-metrics에서 미룬 항목" 1행 | build-and-test | Met |
| FR11.2 | requirements.md | 구현 곤란 시 미루고 "구조화 파일이 생기면"으로 남김 | 남김(요청자 확정) | deferred-backlog 2행, U29 Q1 A | build-and-test | Met |
| TRACE | 단계 10 | 덮이지 않은 ID 0 | 0(126개) | `cross-unit-traceability.md` | build-and-test | Met |

## CI와 fix-forward 기록 (team.md Way of Working)

- 단위 커밋과 기록 커밋이 U22~U28 순서로 `main`에 올랐다. U22~U27은 첫 CI에서 녹색이었다.
- **U28 CI 빨강 1회 → `92eb913` "CI fixes: …"로 fix-forward했다.**
  - 원인: CI(Node 22·24)가 진입을 709,804B로 재 한도 709,610B를 넘었다. 로컬 Node 26은 같은 파일을 709,233B로 쟀다. gzip 구현 차이로 약 580B 차이가 난다.
  - 수정: 화면이 쓰지 않는 색 hex 표를 진입에서 빼 `theme-values.ts`로 옮겼다. 공개 함수와 보이는 색은 그대로다. 진입에 토큰 표가 다시 들어오면 실패하는 검사를 더했다.
  - 결과: CI 진입 708,832B(여유 778B). 한도는 바꾸지 않았다.

## 진입 묶음 몫 기록

| 단위 | 몫(로컬 기준, NFR10.x) | 실측 |
|---|---|---|
| U22·U23 | 몫 배분 전(한도 안 실측) | 703,390B → 703,696B(+306B) |
| U27 | +1,500B | +1,227B |
| U24 | +2,500B | +2,485B |
| U25 | +1,200B | +831B(덜 쓴 369B는 U28이 씀) |
| U28 | +600B (+U25의 369B) | 709,233B(+952B — 369B 중 352B 사용) → CI 수정 뒤 708,244B |
| U29 | +200B | 미룸 — 쓰지 않음 |

## 요청자에게 남은 결정 (게이트에서)

1. **U26 — 실측 두 사례와 "도입 전" 정의의 충돌(R-11).** AC6.2.1은 실측 두 사례가 "도입 전"으로 보이기를 기대했다. 그러나 두 사례 모두 실제로 단위 코드 생성 추적 파일을 갖고 있어, 확정 정의(BR241.1·BR241.3)대로 traced다. 읽기 문제는 0건이다. 코드는 승인된 규칙대로 두었다. 끊김을 줄 단위로 완화하려면 정의나 판정 규칙(단위별 판정, 끊김 원인 구분 등)을 다시 정해야 한다.
2. **U23 — 절감 0 이하일 때 근거(basis)를 보내지 않는 서버 동작과 BR223.1("근거 펼침 유지")의 불일치.** 화면은 basis가 오면 그리므로, 서버를 고칠지 규칙을 고칠지 정해야 한다(U24 code-summary).

## 참고로 남기는 것

- **히어로 시간 시험 여유:** U25 뒤 8주 세계 히어로가 캐시 없음 223ms/500ms, 캐시 35.7ms/200ms다. CI에서 흔들리면 한도는 그대로 두고 측정을 안정시킨다(예: perf 프로젝트로 옮겨 한 파일씩).
- **U23 열린 메모 두 건:**
  - 같은 주 안에서 진행 중 실행의 경과 시간만 늘면 U23 지렛대·리드가 히어로보다 조금 늦게 따라간다. 캐시 키에 시각을 넣지 않은 대가다.
  - 읽을 수 없는(EACCES) 기준선 파일은 실제 모드에서 unset, 샘플 모드에서 기본값으로 답한다.
- **기능 설계 추적의 고아 ID 3건**(U22 BR202.1, U23 BR215.6, U27 BR30.3): 판정에는 영향이 없다(`cross-unit-traceability.md`).
- **미룬 항목**은 `deferred-backlog.md`의 새 표에 9행으로 옮겼다. Bedrock 브리핑, U29, U28 범위 밖 목록(그래프 사람 레인 색, 설정 스위치 색, 모델 4번 다크 겹침, 품질 탭·비용 막대·틀 색, 나머지 빈 상태 약 27곳, 인텐트 목록 쪽 범위 밖), AC10.3.1 히어로 적용 범위 축소다.

## 준비 상태

- **build-ready:** 예.
- **test-ready:** 예. 모든 목표가 Met이고 실패·건너뜀은 0이다.
- **deployment-ready(로컬 시연):** 예. 시연 태그 **`v0.4.0`**은 team.md 규칙대로 CI가 통과한 커밋에만 붙인다. 이 단계의 기록 커밋을 푸시한 뒤 CI 녹색을 확인하고 붙인다.

## Assumptions & Open Questions

- 위 "요청자에게 남은 결정" 두 건은 게이트에서 요청자가 정한다. 기록만 남기고 이 단계에서 코드를 바꾸지 않았다.
