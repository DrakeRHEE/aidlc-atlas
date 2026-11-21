# 빌드·시험 요약 — 특이점·브리핑·스타일 가이드 인텐트

> 입력: U30~U46 `nfr-requirements/*.md`(NFR 표 행)·`nfr-design/*.md`, U30~U46 `code-generation/{code-generation-plan.md(Testing Contract), unit-test-instructions.md, code-summary.md}`, `inception/requirements-analysis/requirements.md`(NFR12 검증 기록), `aidlc/spaces/default/memory/team.md` Testing Posture, 이 단계의 `test-results.md`·`screen-captures.md`·`cross-unit-traceability.md`·`integration-test-instructions.md`·`build-instructions.md`.

## 빌드 상태

**성공.** 3차 실행(`06aca4a`)에서 이 단계의 모든 명령이 통과했다. 단위 한정 커버리지 실행의 종료 1은 프로젝트 전체 80% 기준만이 원인이라 통과로 셌다(test-results.md). 끝-끝은 264/264다. 되돌아간 것은 두 번이다. Loop-back 1(U42 설정 너비 e2e, U35 소유 경로 기준 — `210bba6`)과 Loop-back 2(실제 Bedrock 답이 `invalid-output` — 지시문에 출력 제한을 적음, U33 `06aca4a`)다. 그 뒤 실제 Bedrock 확인이 `done`으로 통과했다. **새 실행 의존은 U35의 서버 전용 Bedrock 클라이언트 둘뿐이다**(요청자 U35 NFR Q2 A).

## 단위 결과

| 단위 | 결과 |
|---|---|
| U30 공용 헬퍼 | 완료 |
| U31 읽기 견고함 | 완료 |
| U32 특이점 | 완료(추적표 AC1.3.2 줄을 이 단계에서 고침 — cross-unit-traceability.md) |
| U33 브리핑 줄기 | 완료(Loop-back 2: 지시문 출력 제한·판 u33-2·u44-2, 막힌 규칙 이름 로그) |
| U34 개인정보 | 완료 |
| U35 Bedrock 클라이언트 | 완료(NFR12.351은 이 단계의 1회 확인) |
| U36 브리핑 통제 | 완료(NFR12.361은 이 단계의 1회 확인) |
| U37 스타일 기반 | 완료 |
| U38 공용 부품 | 완료 |
| U39 셸·대시보드 | 완료 |
| U40 인텐트 상세 | 완료 |
| U41 보고·비용 | 완료 |
| U42 목록·설정 | 완료(Loop-back 1: 시험 두 파일, 앱 코드 그대로) |
| U43 팀 상황·용어 | 완료(NFR12.432는 캡처 표) |
| U44 조직 브리핑 | 완료 |
| U45 보고 내보내기·차이 | 완료 |
| U46 빈 상태 | 완료 |

## 만든 시험 종류

| 종류 | 위치 | 어디서 돌았나 |
|---|---|---|
| 단위·통합 | `tests/u30~u46/**` + 지난 `tests/u1~u29/**` 유지 | Node(server)·jsdom(web) |
| 끝-끝·접근성(axe 등급 무관 0건, 라이트·다크)·콘솔 감시 | `tests/e2e/u31~u46/**` + 지난 끝-끝 | **Chromium(실제 브라우저 엔진, Playwright)**, 실제 빌드 서버 둘 |
| 성능·규모 | perf 프로젝트 10파일(U31·U32·U33·U34 포함, U44·U45 줄은 U33 perf 파일) | Node(실제 시계, 한 파일씩) |
| 보안·개인정보·경계 | 바깥 호출 0(`installNoNetwork`), 가명·실명 0건, ESLint 경계 56, 진입 금지·서버 전용 글자, `npm run audit` | Node |
| 스타일 가이드 6장 | 정적·대비 시험(U37·U28·U38), e2e(U39·U41), 캡처 전/후 표 | Node·Chromium·사람 |

Standard 전략이라 `integration-test-instructions.md`를 만들었다. 성능·보안 시험은 각 단위 시험과 통합 안내에 들어 있어 따로 파일을 두지 않았다.

## 커버리지

- **프로젝트:** 줄 **97.42%**(기준 80%), 문장 95.74%, 분기 88.24%, 함수 95.72%.
- **경로별 95% 기준:** 48곳에서 **94곳**으로 늘었다(U30~U46이 46곳 추가). 전체 실행과 소유 단위 실행 모두 통과다. 기준 값은 바꾸지 않았다.
- **시험 수:** Vitest **601파일 3,710개**, 끝-끝 **264개** — 실패·건너뜀 0(3차). 직전 인텐트 끝은 358파일 2,203개, 끝-끝 161개였다.

## 요청자 결정 (이 단계)

| 묻은 것 | 답 | 메시지 |
|---|---|---|
| 실제 Bedrock 1회 확인 1단계: 가명 사실 묶음 하나를 Bedrock으로 보내도 되는가 | A. 확인함 — 이번 1회와 고른 가명 묶음 하나에만 | e5e2fb23 |
| 호출 방법 | A. 요청자가 최신 앱 화면에서 직접(미리보기를 보고 [보내기]) | e5e2fb23 |
| 프로필 | A. 전용 최소 권한 프로필을 만들어 씀(team.md·NFR12 그대로) | 10fb4b6c |
| 프로필 목록 메뉴 | A. 지금 '프로필 이름' 칸으로 충분, 목록 메뉴는 다음에(deferred-backlog) | 10fb4b6c |
| U42 고친 계획(Loop-back 1) | Approve Plan | c5f797e5 |
| U42 시험 수정 커밋 | A. 커밋·푸시(`210bba6`) | 88214e7f |
| 전용 프로필을 이 단계가 만들고 진행 | 현재 CLI 계정에 `atlas-briefing` 생성, 앱 설정·동의 | 84053114 |
| 첫 실제 호출 승인 | A. 조직 전체 묶음으로 지금 보냄 | ea11c499 |
| U33 고친 계획(Loop-back 2) | Approve Plan | 5ccedfe5 |
| 둘째 실제 호출 승인, U33 수정 커밋 | A. 지금 보냄, A. 확인 호출 뒤 커밋·푸시(`06aca4a`) | 3344a14a |
| 캡처 확인 | A. 확인함 — 기준에 맞음 | 7593564f |
| 실제 Bedrock 1회 확인 시점 | A. 지금 하고 숫자를 알려 줌 | 88214e7f |

## 실제 Bedrock 1회 확인 (team.md Q3 B 네 단계)

| 단계 | 내용 | 결과 |
|---|---|---|
| 1 | 회사 데이터를 Bedrock으로 보내도 되는지 요청자 확인 | 확인함(2026-11-20, e5e2fb23) — 이번 1회와 고른 가명 묶음 하나에만 |
| 2 | 요청자가 실제 데이터 사실 묶음 하나를 고름(가명 기본값) | 조직 전체 묶음(ea11c499, 3344a14a). 사람 사실이 없어 가명 0, 이름이 대화에 들어오지 않음 |
| 3 | 호출 직전 요청자가 그 자리에서 승인 | 1차 승인 ea11c499, 고친 뒤 2차 승인 3344a14a |
| 4 | 기록: 모델 ID·리전·토큰 수·추정 비용·결과 코드·버린 문장 수만 | 아래 표 |

| 호출 | 모델·리전 | 입력·출력 토큰 | 추정 비용 | 결과 코드 | 버린 문장 | 시간 |
|---|---|---|---|---|---|---|
| 1(승인 ea11c499, 사실 33) | `global.anthropic.claude-opus-5-5` · us-east-1(global) | 3,931 · 1,407 | 5센트 | `invalid-output` | 0 | 19.4s |
| 1-다시(6초 뒤 화면 [다시 시도]로 보임 — 이 단계가 보내지 않음) | 같음 | 3,931 · 1,743 | 6센트 | `invalid-output` | 0 | 21.4s |
| 2(Loop-back 2 뒤, 승인 3344a14a, 사실 36) | 같음 | 4,335 · 1,425 | 5센트 | `done`(문장 13개 남음) | 1 | 17.6s |

- 1차의 `invalid-output`은 요청 스키마에서 빠진 길이·개수 제한이 지시문에도 없었기 때문이다. U33 Loop-back 2(`06aca4a`)로 고친 뒤 2차가 통과했다(test-results.md Loop-Back Log 2).
- 프로필: 요청자 지시(84053114)로 이 단계가 현재 CLI 계정(`default` = 관리자 IAM 사용자)으로 전용 IAM 사용자 `atlas-briefing`을 만들었다. 권한은 README 정책 그대로 `bedrock:InvokeModel` 세 문장(global 추론 프로필과 그 모델, 리전 조건)의 인라인 정책 하나다. 접근 키는 로컬 프로필 `atlas-briefing`에만 넣었고 출력하지 않았다. `aws iam list-users --profile atlas-briefing`이 AccessDenied임을 확인했다. 계정 번호는 어디에도 적지 않았다.
- 앱 설정(실제 모드): 프로필 `atlas-briefing`, us-east-1, `global.anthropic.claude-opus-5-5`, 켜짐, 동의 기록 있음, 상한 하루 20회(사용 3). 요청자 지시로 이 단계가 API로 설정·동의했다. 응답 원문·사실 묶음·자격 증명·계정 번호는 저장소와 대화에 남기지 않았다.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| TC-COV | Testing Contract(scope `classic`), team.md | 줄 커버리지 80% 이상(프로젝트 전체 실행) | 97.42% | `npm test` 종료 0(test-results.md) | build-and-test | Met |
| TC-PATH | team.md, `vitest.config.ts` PATH_TARGETS | 경로별 95%, 전체 실행과 소유 단위 실행 모두 | 94곳 모두(전체), 단위 한정 실행 27개 경로 오류 0 | test-results.md 단위 명령 | build-and-test | Met |
| TC-AXE | team.md Testing Posture | axe 등급 무관 0건, 라이트·다크 | 0건 | `npm run test:e2e` 264 — Chromium(실제 브라우저 엔진) | build-and-test | Met |
| TC-SCOPE | Testing Contract scope floor | 기존 스위트 녹색 | 3,710 + 264 통과 | `npm test`, `npm run test:e2e`(3차, 잠자기 막음) | build-and-test | Met |
| TC-STRAT | Testing Contract(Standard) | 부품마다 5~8 시험, 경계 통합, 요구된 e2e·perf·보안 | 단위별 server·web·perf·e2e | test-results.md 단위 명령 | build-and-test | Met |
| TC-ASSERT | team.md(기대값 이동 규칙) | 단언 수 유지, 이유 기록 | 각 단위 code-summary 이동표(U42 Loop-back은 `expect.poll` 2개로 47+2=49) | U30~U46 code-summary | code-generation | Met |
| TC-CI | Testing Contract("CI execution before merge") | — | GitHub Actions가 결제 문제로 U34 이후 시작하지 못함(참고) | deferred-backlog CI 행 | — | N/A — the plan runs no CI Pipeline |
| NFR-PERF | U30~U46 NFR1.3xx·1.4xx | 단위마다 정한 시간·규모 한도(CI 여유 2배) | 모두 한도 안(예: 차이 0.1ms/20ms, 직전 있는 done GET 0.9ms/300ms, 조직 GET cold 86.9ms/1,000ms) | perf 다섯 명령, `npm test` 안 perf 프로젝트 | build-and-test | Met |
| NFR-BUNDLE | U30~U46 NFR8.3xx·8.4xx, 도구 한도 | 진입 709,610B, 단위 판정선, 청크 한도, 금지 청크 단언 | 진입 705,371B(Node 22·24, U45 판정선 705,473B), 청크 모두 한도 안, `briefing-report` 경로에 `briefing`·`anomalies` 없음 | check-bundle Node 22·24 | build-and-test | Met |
| NFR-SEC | U30~U46 NFR2.3xx·2.4xx, project.md Forbidden | 기록 원문을 바깥에 안 보냄, 로그에 원문 없음, 시험은 바깥을 부르지 않음, 가명 | 단위 시험 통과(가명·실명 0건, 로그 키 목록, `installNoNetwork`), audit high 0 | 단위 명령, `npm run audit` | build-and-test | Met |
| NFR-A11Y | U30~U46 NFR3.3xx·3.4xx | axe 0, 키보드, 머리 순서 | 0건 | e2e(Chromium) | build-and-test | Met |
| NFR-I18N | U30~U46 NFR4.3xx·4.4xx | 새 문구 ko·en 쌍 | 문구 쌍 시험 통과 | `npm test` | code-generation | Met |
| NFR-CONTRACT | U30~U46 NFR5.3xx·5.4xx | 계약 더하기만, 필수 필드 그대로 | 계약 시험 통과 | `npm test` | code-generation | Met |
| NFR-REL | U30~U46 NFR6.3xx·6.4xx | 실패·막힘·꺼짐에도 화면·내보내기 동작, 되돌리기 | 단위 시험·e2e 통과(꺼짐 PDF 5s 포함) | `npm test`, e2e | build-and-test | Met |
| NFR-DEPS | U30~U46 NFR7.3xx·7.4xx | 허락한 실행 의존만 | U35 둘만, 나머지 단위 0 | `package.json` | code-generation | Met |
| NFR-COV-UNIT | U30~U46 NFR9.3xx·9.4xx | 새 순수 파일 PATH_TARGETS 95% | 94곳 통과 | `npm test`, 단위 한정 실행 | build-and-test | Met |
| NFR-TOKEN | U33~U36·U44 NFR10.3xx·10.4xx | 토큰 상한·비용 어림 | 토큰 최악 20,878(U44) 등 단위 시험 통과 | `npm test` | build-and-test | Met |
| NFR-BOUND | U30~U46 NFR11.3xx·11.4xx | ESLint 경계, 순수 목록 | 메시지 56, `BRIEFING_PURE_FILES` 17 | `npm run lint` | build-and-test | Met |
| NFR12-STATIC | requirements.md NFR12 | 정적 시험(hex·`font-size`·간격)·대비 시험(4.5:1/3:1, 라이트·다크) | 통과(허용 목록 0) | `npm test`(U37·U28·U38) | build-and-test | Met |
| NFR12-E2E | requirements.md NFR12 | 900px 상단 표시줄 한 줄, 컨테이너 간격 ≥ 20px(대시보드·비용·사람) | 통과 | e2e U39·U41 — Chromium | build-and-test | Met |
| NFR12-CAPTURE | requirements.md NFR12, team.md Q11 B | 캡처 전/후 표(샘플 모드, 무시 폴더, 표와 해시) | 전 44장·후 48장, 표와 sha256 | `screen-captures.md` | build-and-test | Met |
| NFR12-CAPTURE-CHECK | stories.md `[캡처 표]` 인수 기준, U43 NFR12.432 | 사람이 캡처를 보고 판정 | 요청자 판정: 기준에 맞음(7593564f). 이 단계가 본 동의 창 칸 이름 줄바꿈은 deferred-backlog | `screen-captures.md` | build-and-test | Met |
| NFR12-BEDROCK | requirements.md NFR12, team.md Q3 B, U35 NFR12.351, U36 NFR12.361 | 실제 Bedrock 1회(네 단계, 숫자만 기록, 전용 최소 권한 프로필) | 네 단계 모두. 고친 뒤 2차 호출 `done`(문장 13, 버림 1, 4,335·1,425토큰, 5센트) | 위 "실제 Bedrock 1회 확인", 앱 로그 `briefing-job-done` 줄 | build-and-test | Met |
| TRACE | 단계 10 | 덮이지 않은 ID 0 | 도구는 NFR12 하나를 덮이지 않음으로 셈(U35·U36·U43이 이 단계로 넘긴 세 하위 항목). 이 단계의 증거로 채워짐(위 두 줄) | `cross-unit-traceability.md` | build-and-test | Met |

## 진입 묶음 몫 기록

| 단위 | 판정선(CI 기준) | 실측(Node 22·24) |
|---|---|---|
| U44 | 705,238B | 704,973B |
| U45 | 705,473B | 705,384B → Loop-back·검토 반영 뒤 705,371B |
| 인텐트 끝 | 도구 한도 709,610B | 705,371B(여유 4,239B) |

## 준비 상태

- **build-ready:** 예.
- **test-ready:** 예. 모든 목표가 Met이고 실패·건너뜀은 0이다. 실제 Bedrock 1회 확인(`done`)과 캡처 표 확인(요청자)도 끝났다.
- **deployment-ready(로컬 시연):** 시연 태그 `v0.5.0`은 team.md 규칙대로 GitHub Actions가 통과한 커밋에만 붙인다. 지금은 결제 문제로 CI가 시작하지 못해 붙일 커밋이 없다.

## Assumptions & Open Questions

- 실제 모드 브리핑은 켜진 채로 두었다(프로필 `atlas-briefing`, 하루 20회 상한, 사용 3). 끄려면 설정 > 브리핑에서 '꺼짐'을 고른다. 전용 IAM 사용자와 접근 키는 요청자 계정에 남아 있다.
