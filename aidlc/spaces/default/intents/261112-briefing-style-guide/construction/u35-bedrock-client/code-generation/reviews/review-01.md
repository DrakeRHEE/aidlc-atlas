## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/server/u11-briefing/briefing/bedrock-client.ts > createBedrockPort, clientOf (편차 3) | 연결 제한 5초가 없다. 설치된 SDK의 기본 처리기는 HTTP/2 `NodeHttp2Handler`이고(client-bedrock-runtime dist-cjs/index.js 약 2108행) 이 처리기에는 `connectionTimeout` 옵션이 없다. 연결이 응답 없이 멈추면 `timeout` 코드가 60초 뒤에야 나온다. 중단 신호는 연결 단계에도 듣고, 서비스 감시 타이머가 `timeoutMs + WATCH_EXTRA_MS`에서 작업을 끝내므로 호출이 영원히 매달리지는 않는다. 위험은 막힌 망에서 최대 60초를 기다리는 것뿐이다. 보안·정확성 영향은 없다. | 지금은 받아들일 만하다. 편차 3의 "수동 1회 때 확인"을 Build and Test 점검표에 실제 항목으로 넣고, 다음 단위가 `nodeHttp2ConnectOptions`(timeout)로 줄일 수 있는지 deferred-backlog에 남긴다. | New |
| R-02 | Minor | src/server/u11-briefing/briefing/service.ts > generate()와 join()(편차 7), tests/u35-bedrock-client/server/service-model.test.ts > 82~105행 | 설계 RD-6은 "설정이 바뀌었으면 합류하지 않고 새 키의 작업을 만든다"고 적었는데, 구현은 (범위, 언어)당 작업 하나라는 U33 색인 때문에 합류한다. 끝난 항목의 model·비용·키가 서로 맞는다는 BR352.1의 뜻은 `job.model`·`job.port`로 지켜지고, 시험(설정을 바꿨다가 되돌린 뒤 항목 확인)도 그것을 증명한다. 그러나 합류하는 POST 자체(설정이 바뀐 뒤의 요청이 옛 키의 작업에 붙는 경우)를 다루는 시험은 없다. 이때 카드는 작업이 끝난 뒤 새 키 기준으로 "아직 없음"이 되어 사용자가 한 번 더 눌러야 하는데, 이 동작이 어디에도 적혀 있지 않다. | RD-6의 해당 문장을 실제 동작(합류, 새 설정의 브리핑은 다음 요청에서 새 키로)에 맞게 고치고, 합류 요청의 응답과 작업 끝난 뒤 상태를 확인하는 시험을 하나 더한다. | New |
| R-03 | Minor | tests/u33-briefing-thread/server/check-bundle-briefing.test.ts > 73~82행 | 기대값을 옮기면서 `briefing-settings`가 들어간 오류는 모두 거른다. 이유는 시험용으로 만든 빌드에 그 청크가 없기 때문인데, 걸러내는 범위가 넓어서 `briefing-settings` 청크가 정말 틀렸을 때의 오류도 이 시험에서는 보이지 않는다. 단언 수는 그대로지만 확인하는 내용은 조금 줄었다. | 만든 빌드에 `briefing-settings` 청크를 더하거나, "청크가 없다"는 정확한 오류 문장 하나만 거른다. | New |
| R-04 | Minor | tests/u35-bedrock-client/server/no-account-ids.test.ts > SCAN_TIMEOUT_MS (편차 16) | 시험 제한을 기본 5초에서 60초로 올렸다. 저장소 전체(약 3,300개 파일)를 읽는 입출력 훑기라 시간 NFR 시험이 아니라는 설명은 맞다. 다만 저장소가 커질수록 느려지고, `git ls-files`에 기대므로 git이 없는 사본에서는 실패한다. 팀의 "제한 값을 올리지 말고 측정을 안정시킨다" 관행과 결이 다르므로 요청자 눈에 보이게 해 두는 편이 좋다. | 편차 16을 요청자 승인 항목으로 표시하고, 가능하면 `git ls-files` 결과 중 텍스트 확장자만 읽도록 줄인다. | New |
| R-05 | Minor | tests/u35-bedrock-client/fixtures/no-network.ts > installNoNetwork | 차단 도우미의 여덟 길과 루프백·IPC 경로·원복은 맞다. 다만 `dns.resolve*`, `dns.Resolver`는 막지 않고, 도우미를 부르는 것은 U35 서버 시험 파일뿐이다(`no-network-coverage.test.ts`가 U35 파일에 한해 강제). 실제 SDK는 `dns.lookup`을 쓰고 모든 U35 시험이 주입 처리기를 쓰므로 지금 새는 길은 없다. 이미 summary 8장에서 backlog 후보로 적었다. | backlog 후보(1)을 그대로 유지하고, U36 전에 서버 프로젝트 `setupFiles`로 넓히는 일을 일정에 올린다. | New |
| R-06 | Minor | src/server/u11-briefing/briefing/bedrock-client.ts > close(), release() | `close()`가 은퇴 칸과 현재 칸을 모두 `destroy()`하고 `retiring`을 비우지만, 진행 중이던 호출이 나중에 끝나면 `release()`가 이미 파괴된 은퇴 칸에서 `destroy()`를 한 번 더 부른다. 서비스가 신호를 먼저 끊으므로 실제 영향은 없고 SDK `destroy()`는 되풀이해도 안전하다. | `close()`에서 은퇴 칸을 `retired = true`, `inFlight`와 무관한 "파괴됨" 표시로 두어 이중 호출을 없앤다(선택). | New |
| R-07 | Minor | src/web/u11-briefing/settings/settings-messages.ts > 'reason.default' | 기본 프로필 거절 문구의 마지막에 마침표가 없다(ko·en 모두). 다른 이유 문구는 마침표로 끝난다. 동작 영향은 없다. | 문구 끝을 맞추고 시험의 기대 문자열도 같이 고친다. | New |

### 확인한 것 (지적 없음)

- **인증 고정(SD-2)**: 설치된 SDK를 읽어 확인했다. `httpAuthSchemeProvider`가 sigv4 하나만 돌려주므로 bearer 옵션이 후보에 오르지 않는다. 기본 bearer 신원 조회(`fromEnvSigningName` 대체 경로, index.js 2095행)는 `token`이 있으면 불리지 않고, `noBearerToken`은 늘 던진다. `authSchemePreference: ['sigv4']`는 환경 변수 읽기도 막는다. 실제 SDK 시험(`bedrock-client.test.ts`, `aws-env.ts`)은 `AWS_AUTH_SCHEME_PREFERENCE=httpBearerAuth`, `AWS_BEARER_TOKEN_BEDROCK`, `AWS_PROFILE=default`, 환경 키, 엔드포인트·리전 변수를 모두 지어낸 값으로 둔 채 서명이 `AWS4-HMAC-SHA256`이고 자격 범위가 설정 프로필·설정 리전이며 `Bearer` 0건임을 확인한다. 프로필이 없고 토큰만 있을 때는 요청이 0건이고 `BriefingCredentialsError`다. 시험이 주장을 실제로 증명한다.
- **오류 처리**: `fixedCredentialsError`는 공급자 오류를 고정 이름·고정 메시지로 바꾼다. `safeErrorName`은 이름만 읽고 모양 검사(`SAFE_NAME`)를 거치며, 메시지·`cause`·`$response`는 어디서도 읽지 않는다. `codeOfResponse`는 `stop_reason`을 내용보다 먼저 본다. `briefing-job-done`의 키는 OD-1의 11개와 정확히 같고(`service.ts`의 `...numbers`), `errorName`·프로필·리전·모델 id는 로그에 없다(`service-model.test.ts`가 키 목록과 표본 0건을 검사).
- **요청 본문(SD-4)**: 지시문은 `system`, 팩과 언어는 사용자 글 하나(JSON)로 분리된다. `toWireSchema`는 허용 목록이며 깊이마다 적용되고, `properties`의 속성 이름은 거르지 않는다. 프로필 이름은 본문에 없고 시험이 0건을 확인한다. 엔드포인트는 리전 정규식(`[a-z0-9-]`)을 거친 값으로만 만들어져 호스트가 바뀔 수 없다.
- **클라이언트 칸(RD-7)**: 키가 바뀌거나 자격 증명 오류가 나면 은퇴시키고 `inFlight`가 0이 될 때 `destroy`한다. 다른 범위의 진행 중 호출은 끊기지 않으며 시험이 이를 확인한다.
- **service.ts**: 완료 때 `job.model`·`job.port`를 쓰고, 비용은 한 번 계산해 버전 2 항목에 저장한다. 버전 1 항목은 비용 null로 읽고 다시 쓸 때 버전 2가 된다. 샘플 모드는 가짜 설정·포트 그대로다.
- **설정 저장소·라우트**: 키 꼴(접근 키 id, 40자 이상 비밀 문자열, 알려진 토큰 값)을 모양 검사보다 먼저 거절하고 거절한 값은 응답·로그에 나가지 않는다. 일부 PUT, 모르는 필드 400, 샘플 409, `no-store`, 다른 Origin 403(공유 경계)을 시험이 확인한다. 깨진 섹션은 섹션 저장소가 이름을 바꾸고 기본값으로 시작한다.
- **ESLint·vite**: 정적 가져오기 금지 정규식은 `src/` 전용 블록에만 붙고 시험은 제외된다. web-u2 정규식은 `settings/boundary.tsx` 하나만 연다(`settings/../briefing/...` 같은 우회도 막힌다). vite의 `anomalies` 그룹은 `settings/`만 뺀다. 다른 단위의 경계·청크를 약하게 만든 곳은 찾지 못했다. 경계 메시지 52 → 54는 시험이 세고 있다.
- **화면**: 글자는 모두 React 글자 자식이고 새 CSS 값이 없다. 링크와 문구는 ko·en 쌍이 있고, 필드 오류는 `FormField errorText`로 붙는다.
- **README·.gitignore**: 계정 번호 자리는 `<account-id>`뿐이고 `"Resource": "*"`가 없다. 세 부분 정책은 SD-6과 같고 `no-account-ids` 시험이 지킨다. 요청자의 참고 문서는 ignore되어 있고 이 검토에서도 열지 않았다.
- **기존 시험의 기대값 이동**: 읽은 diff(logs, boundaries, lint-boundaries, check-bundle-*)는 단언 수가 그대로이고 바뀐 이유가 주석에 있다. 위 Minor 하나(check-bundle-briefing)만 범위가 넓다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 시험·빌드·npm 명령 | 돌리지 않음 | 지시에 따라 읽기만 했다. 코드 요약의 `npm run verify` 종료 0, 3,313개 단위·통합과 232개 e2e, 커버리지 97.27%, PATH_TARGETS 81곳 95% 이상, `npm audit` high 이상 0건은 요약의 주장이며 이 검토가 다시 실행해 확인한 것이 아니다. |
| 설치된 SDK 읽기 | `client-bedrock-runtime/dist-cjs/index.js` 2036·2081·2095·2108행 | 인증 세 겹 고정이 실제 SDK의 선택 경로와 맞는다. 기본 처리기가 HTTP/2임(편차 3의 근거)도 확인했다. |

### Summary

Critical 0, Major 0, Minor 6이다. 인증 고정, 오류·로그에 원문이 새지 않는 것, 요청 본문 분리, 클라이언트 수명, 설정 저장소·라우트, 경계 규칙이 설계와 맞고 시험이 주장을 실제로 증명한다. 남은 것은 연결 제한 없음(편차 3)과 RD-6 합류 동작 차이(편차 7)를 문서·시험으로 닫는 일, 좁힐 수 있는 시험 몇 곳이다.
