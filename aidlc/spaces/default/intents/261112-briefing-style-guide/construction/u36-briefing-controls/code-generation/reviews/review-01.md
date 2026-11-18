## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u11-briefing/briefing/use-briefing.ts:215 (`ask`) and src/web/u11-briefing/briefing/BriefingSlot.tsx:48 (`cancel`) | 미리보기 요청이 아직 `loading`일 때 [취소]·Esc를 누르면 `cancel()`이 `preview`를 null로 만든다. 그런데 뒤늦게 도착한 GET 응답이 `setPreview({kind:'shown'})`을 다시 불러, 사용자가 닫은 모달이 저절로 다시 열린다. [보내기]는 눌러야만 나가므로 발송 안전에는 영향이 없다. 하지만 BR364.3의 "취소는 아무것도 하지 않는다"는 사용자 기대와 어긋나고, 초점도 [만들기]에서 모달로 다시 빼앗긴다. | `ask`가 요청마다 증가하는 세대 번호(ref나 state)를 잡아 두고, 응답이 도착했을 때 세대가 같을 때만 `setPreview`·`setNote`·`reload`를 부르게 한다. `cancel()`은 세대 번호를 올린다. `preview-modal.test.tsx`에 loading 중 취소 → 응답 도착 → 모달이 닫혀 있음을 확인하는 시험을 더한다. | New |
| R-02 | Minor | src/server/u11-briefing/briefing/service.ts:864 and :933 (`now.kind !== policy.kind`) | 편차 11의 "모드가 바뀌면 409" 비교가 `kind`만 본다. 시뮬레이션(`controlled/simulated`)과 실제(`controlled/real`)는 둘 다 kind가 `controlled`라서, await 동안 데이터 모드가 demo ↔ real로 바뀌면 409가 나지 않는다. 그 요청은 새 모드로 작업을 등록한다. 이때 팩은 바뀌기 전 스냅샷에서 만들어졌다. 팩 해시 비교가 대부분 막고, 14단계 `recheck`가 `controlled.mode`와 비교한다. 다만 `controlled.mode`가 이미 새 모드라서 `recheck`는 이 틈을 잡지 못한다. | 비교를 `policy.kind`와 `controlled`의 `mode`까지 함께 보게 한다. 예: `policyKey(p) = p.kind === 'controlled' ? 'controlled:' + p.mode : p.kind`. 같은 변경을 `preview()`(:933)에도 넣는다. 모드가 simulated에서 real로 바뀌는 경우의 시험을 하나 더한다. | New |
| R-03 | Minor | src/server/u11-briefing/briefing/service.ts:340-345, :999 (`controls?`, `enabledFor?`, `{kind:'open'}`) | 편차 3은 sound하다. 앱의 `new BriefingService`는 `main.ts` 한 곳뿐이고 늘 `controls`를 넘긴다. `controls`와 `enabledFor`가 둘 다 없으면 정책은 `off`다. 그래도 `controls` 없이 `enabledFor`만 주고 `options.real`을 함께 주면, 동의·횟수·미리보기 없이 실제 포트를 부르는 경로가 타입상 열려 있다. 시험 전용 경로가 프로덕션 코드에 남는 모양이다. | 지금 고치지 않아도 된다. 대신 `policyOf`의 `open` 분기에서 `options.real !== undefined`이면 `open` 대신 `off`를 돌려주거나 생성자에서 던진다. U33~U35 시험 중 실제 포트를 `enabledFor`로 여는 것이 있으면 `controlledSetup`으로 옮기는 일을 deferred-backlog에 적는다. | New |
| R-04 | Minor | tests/u36-briefing-controls/server/rollback.test.ts:55-86 | 시험 이름과 머리 주석은 "모든 U36 저장 뒤" `briefing.json`을 얼린 U35 규칙으로 읽는다고 하지만, 네 단계를 모두 보낸 뒤 파일을 한 번만 읽는다. 얼린 정규식은 8fc4196의 `settings-rules.ts`와 같다(대조했다). 요구한 "진짜 얼린 복사"는 만족한다. 다만 중간 단계에서 잠깐 나쁜 모양이 되어도 못 잡는다. | 각 PUT 뒤에 `readFileSync`와 `u35Reads`를 하게 하거나, 이름과 주석을 "마지막 상태"로 고친다. | New |
| R-05 | Minor | src/web/u11-briefing/settings/ConsentModal.tsx:3 (header comment); src/web/u11-briefing/settings/BriefingControls.tsx:7 | 주석이 아직 계획의 청크 이름 `briefing-consent`와 `() => import('./ConsentModal.tsx')`를 말한다. 실제는 `briefing-controls` 청크에 `loadBriefingControls = () => import('./BriefingControls.tsx')`이다(편차 2). 메시지 키 접두어 `u11.briefing-consent.`는 같은 이유로 남아 있다. 동작 문제는 없고 읽는 사람을 헷갈리게 한다. | 주석을 `briefing-controls` 청크와 `BriefingControls.tsx` 불러오기에 맞게 고친다. 메시지 키 접두어는 그대로 둬도 된다. 그 경우 주석에 이유를 한 줄 적는다. | New |
| R-06 | Minor | src/web/u11-briefing/briefing/PreviewModal.tsx:67 | 팩 JSON `<pre>`에 인라인 `style={{ maxHeight: '20rem', overflow: 'auto', whiteSpace: 'pre' }}`가 있다. 정적 시험이 보는 hex·font-size·간격 값은 아니라서 통과한다. 하지만 `BriefingSettingsPart` 주석의 "no new CSS value"와 팀 규칙 "값은 토큰 파일에서만"의 취지와 어긋나는 첫 인라인 크기 값이다. | 토큰 파일에 최대 높이 값을 두거나, Cloudscape 컴포넌트(`Box variant="code"` 안의 스크롤 속성)로 바꾼다. 어렵다면 정적 시험 허용 목록 추가 대신 요청자 승인을 한 줄 남긴다. | New |
| R-07 | Minor | src/server/u11-briefing/briefing/service.ts (`FAKE_MODEL_CONFIG`, port.ts:93; 편차 10) | 편차 10은 sound하다. 20,000은 U33의 기존 값이고 U36이 새로 만든 값이 아니다. 다만 NFR 설계가 잰 최악 팩은 약 31,800토큰이라, 시뮬레이션에서는 막히고 실제(40,000)에서는 통과하는 팩이 있다. 시뮬레이션 e2e가 큰 팩의 미리보기·보내기를 시험하려 하면 실제와 다르게 `token-limit`이 나온다. | 코드 요약 편차 10에 "시뮬레이션은 실제보다 상한이 낮다"는 한 줄을 더한다. 시험이 token-limit 경고를 직접 만들 때는 이 낮은 상한을 쓰도록 의도로 남긴다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u36-briefing-controls --coverage.enabled=false` | PASS: 23파일 112개 | 코드 요약 4절의 "U36 단독 23파일 112개"와 같다. 서버 시험은 첫 두 줄에서 `installNoNetwork()`를 부른다(generate-order, logs, rollback, counting에서 확인). |
| `npx eslint src/server/u11-briefing src/web/u11-briefing src/shared tests/u36-briefing-controls` | PASS: 0건 | 경계 규칙(서버 전용 클라이언트, u11-briefing 파일 시스템 금지, 청크 경계)이 지금 트리에서 통과한다. `src/server/u11-briefing`에는 `node:fs`가 없고 파일은 U7 `loadBriefingSamples`가 읽는다. |
| `npx tsc --noEmit -p .` | PASS: 출력 없음 | 타입 오류 없음. |
| `traceability.json` target 존재 확인 | 110개 중 1개 파일 없음 | 없는 것은 NFR12.361(Build and Test의 수동 Bedrock 1회)이다. 코드 요약 8절이 Deferred로 밝힌 항목이라 이상 없다. |
| `package.json`·`package-lock.json` 차이 | 0줄 | 새 의존 없음이 맞다. |
| 전체 `npm run verify`와 e2e | 실행하지 않음 | 빌드 산출물을 쓰는 스크립트라 이 검토의 읽기 전용 조건에 맞지 않는다. 코드 요약의 verify 종료 코드 0, 3,497개, e2e 243개는 제출자가 보고한 값이며, U36 단독 시험·eslint·tsc는 직접 확인했다. |

**초점별 판단**

1. 발송 안전: 확인했다. `generate`는 `await buildPack` 뒤 `gateOf`(동의, 횟수, 토큰), `reserve`, 작업 등록(`start`)까지 await 없이 한 구간에서 처리한다. 그래서 `limit-1`에서 두 키가 동시에 와도 두 번째는 `count-limit`으로 막힌다. `persist`는 `send`의 defer 안에 있다. (13) `recheck`는 모드, 켜짐, 동의, 받는 곳을 같은 tick에서 한 번 읽고 작업이 시작할 때 값과 비교한다. (14)는 `job.port`·`job.model`을 쓴다. 이 전까지 `job.port.generate`가 불리지 않고, AWS 자격 증명 해석은 실제 포트 안에서만 일어난다. 원장 쓰기 실패는 `release`, `service-error`로 끝나며 포트를 부르지 않는다. 합류한 POST도 같은 `finish` 결과를 본다. `abortBeforeSend`는 이유 여섯 모두에서 작업을 인덱스에서 빼고 예약을 풀고 다시 쓴다.
2. 세기: `wasNotSent` 허용 목록 셋이 코드와 맞는다. `BriefingCredentialsError`는 `gateway-errors.ts:13-18`과 `bedrock-client.ts:62,71`, `BriefingClientLoadError`는 `real-port.ts:23,46`, 빈 프로필의 `credentials`와 null 이름은 `bedrock-client.ts:152`에 있다. 서버가 거절한 이름(`UnrecognizedClientException` 등)은 `safeErrorName`이 이름을 남기므로 센다. `codeOfResponse`는 `credentials`를 만들지 않는다. 그래서 `credentials`와 null 이름의 조합은 빈 프로필뿐이다. 창, 시계 앞당김, 200개 자르기, 가지치기 산식은 맞다. 창의 시작 시각은 밖이고 지금은 안이며 `nextAt`과 일치한다.
3. 동의와 설정: `briefing.json`은 `settings.save(parts.recipient)`만 쓰고 키 4개를 유지한다. 제어 값은 `briefing-controls`에만 쓴다. 닫힌 PUT 분리, `consentFor`와 PUT 뒤 값의 비교(`consent-stale`), 빈 프로필 400, 쓰기 순서(`briefing` 다음 `briefing-controls`)가 설계와 맞는다. 둘째 쓰기가 실패하면 받는 곳만 바뀌어 동의가 `needs-renewal`이 되고, 다음 발송은 `recheck`의 `consent`에서 멈춘다. `SECTION_OWNERS` 두 줄은 있다. 동의 기록의 세 텍스트에는 비밀 값 검사가 있다.
4. 시뮬레이션 플래그: `briefingModeOf`가 real이면 플래그를 무시하고, `portFor`는 demo면 가짜 포트만 쓴다. 실제 포트는 `dataMode === 'real'`에서만 쓰여 시뮬레이션에서는 불러오지 않는다.
5. 개인정보·로그: 미리보기의 `pack`은 `built.pack`이고, 이것이 작업의 `pack`이다. 해시 비교가 같은 팩임을 보장한다. 새 로그 여덟 줄의 필드는 `BRIEFING_U36_LOG_FIELDS`로 고정되고, `errorFields`는 안전한 이름과 코드만 남긴다. `logs.test.ts`가 지어낸 레코드 글자가 새지 않음을 확인한다.
6. 샘플: 샘플 문장은 `verifyBriefing`으로 현재 데모 팩에 검증한다. `u7-demo/briefing-samples.ts`가 파일을 읽고, 파서는 순수 파일이다.
7. 웹: 카드 머리(배지는 `info`, `actions`는 메타와 다시 만들기, 설명 없음), 중립 판정 배지, 버린 수 상시 표시, React 글자만 쓰는 점을 확인했다. 청크 경계는 `import()`가 `settings/boundary.tsx`에만 있고, 새 청크의 파일은 `settings/`의 다른 파일을 타입으로만 가져온다.
8. 시험: 기대값을 옮긴 시험의 전/후 단언 수는 코드 요약 5절 표와 모순되는 단서를 찾지 못했다. e2e는 4782 서버가 시작할 때 데이터 폴더를 지워 `used`가 쌓이지 않는다. 다만 `reuseExistingServer`로 재사용하면 원장이 남을 수 있다.
9. 편차 15개: 위 Minor 3건(편차 3, 10, 11)을 제외한 편차는 모두 sound하다. 편차 4(공유 순수 파일), 7(PUT 필드 이름), 9(`BriefingClientLoadError`)는 코드와 시험이 뒷받침한다.

### Summary

U36은 발송 안전(동기 예약, 지연 쓰기, 한 tick 재확인, 보내지 않은 호출의 예약 반환)과 세기, 동의, 설정 분리가 설계와 맞고, 직접 돌린 U36 시험 112개·eslint·tsc가 모두 통과한다. Critical과 Major는 없다. 남는 것은 미리보기 모달 취소 경합, 모드 비교의 정밀도, 시험 전용 `open` 정책 같은 Minor 6건뿐이라 READY다.
