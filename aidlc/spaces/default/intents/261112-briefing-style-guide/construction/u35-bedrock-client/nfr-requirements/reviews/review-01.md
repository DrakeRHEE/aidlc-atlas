## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/security-requirements.md > NFR9.351 | 판정 방식이 실현 가능한지 불분명하다. "전역 fetch·http를 막고 확인한다"고만 적었다. 지금 저장소에는 vitest setup 파일이 없고(`vitest.config.ts`, `tests/u33-briefing-thread/`에서 막는 장치를 찾지 못함), 시험 중 네트워크를 막는 장치도 없다. AWS SDK v3는 `node:https`를 쓰고 Anthropic SDK는 `fetch`를 쓴다. 전역 `fetch`만 막으면 SDK 쪽 호출을 놓친다. 막는 대상, 설치 위치, 적용 프로젝트(unit·perf·e2e)가 없고 "실제 패키지를 가져오는 시험"이 어느 층에서 막히는지도 없다. 어느 클라이언트를 고르든 이 판정이 성립한다는 보장이 없다. | 시험 전체에 걸린 네트워크 차단을 요구로 적는다. vitest `setupFiles`에서 `globalThis.fetch`, `http.request`, `https.request`, `net.connect`와 `tls.connect`를 던지게 바꾸고, 예외로 쓰는 로컬 127.0.0.1 시험 서버는 허용 목록에 둔다. 적용 프로젝트를 명시하고, 차단 장치 자체를 시험하는 시험 하나를 판정 기준에 넣는다. e2e는 Playwright 서버 프로세스까지 포함하는지도 정한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/security-requirements.md > NFR2.351, NFR2.352 | 핵심 보안 요구의 판정 기준이 자기모순이다. "가짜 SDK·가짜 공급자"로 시험한다고 했는데, 환경 변수 키·`AWS_BEARER_TOKEN_BEDROCK`·`AWS_ENDPOINT_URL`을 무시하는지, 서명(SigV4)과 토큰 머리, 요청 호스트는 실제 SDK 안에서 정해진다. SDK를 가짜로 바꾸면 이 셋은 보이지 않는다. 자격 증명 원천 차단은 FD 검토 Major였는데 이 요구가 그것을 실제로 증명하지 못하는 시험으로 내려왔다. | 판정 기준을 고친다. 실제 SDK 클라이언트를 만들고 요청 처리기(request handler)나 `fetch`를 주입해 서명 후 요청(호스트, `Authorization` 머리 꼴, 토큰 머리 없음)을 가로챈다. 네 환경 변수를 모두 세팅한 상태에서 그 값이 쓰이지 않는다는 것을 단언한다. 이때 NFR9.351의 네트워크 차단과 함께 실제 송신은 0회로 둔다. 가짜 SDK 시험은 오류 이름 대응과 재시도 같은 흐름 확인용으로 한정한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/reliability-requirements.md > NFR6.355 | 지금 app-settings 동작과 어긋난다. `src/server/app-settings/sections.ts`의 `readValidated`는 JSON이 깨졌거나 `schemaVersion`이 다르거나 `parse`가 null을 돌려주면 섹션 전체를 `*.broken-<시각>.json`으로 이름을 바꿔 격리하고 warn 줄을 남긴 뒤 섹션 전체 기본값을 돌려준다. 요구는 "그 필드는 기본값", "꼴 밖 값을 고쳐 쓰지는 않는다, 다음 PUT이 덮어쓴다"고 적었다. 필드 단위 복구가 아니며, 이름 바꾸기도 디스크 쓰기다. 이 요구대로 시험하면 지금 메커니즘에서는 통과하지 못한다. | 두 가운데 하나로 고친다. (a) 지금 동작을 따라 "섹션 전체가 기본값이고 깨진 파일은 이름을 바꿔 보관하며 warn 줄 하나가 남는다"로 적고, 시험 항목에 보관 파일과 로그 줄을 넣는다. (b) 필드 단위 복구를 원하면 `parse`를 관대하게 만든다는 설계를 요구로 적고, 그것이 다른 섹션과 다르게 동작함을 근거로 남긴다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/security-requirements.md > NFR2.359 | "project.md Forbidden을 글자 그대로 지킨다"고 적었지만, 같은 요구가 지금 줄에 이미 있는 `scopeKind`·`lang`·`key`·`dropped`·`ms`를 그대로 둔다(`service.ts`의 `briefing-job-done`). Forbidden은 "토큰 수·비용·결과 코드만"이라 글자대로면 충돌한다. 원문이 아니라는 점은 분명하지만 요구의 문장이 실제와 어긋난다. NFR12.352는 버린 수를 이 줄에서 읽도록 요구하므로 그 필드는 필요하다. | "글자 그대로"를 빼고, 남기는 필드(분류·언어·키 앞 8자·버린 수·시간)는 원문을 담지 않는 계측값이라 허용한다는 판단과 근거를 적는다. 또는 요청자가 Forbidden 규칙의 해석을 확인하게 한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/security-requirements.md > NFR2.354 | IAM 자원 요구가 모호하다. 교차 리전·global 추론 프로필은 추론 프로필 ARN(계정·리전 있음) 외에 기초 모델 ARN이 여러 리전에 걸리고, global 프로필은 리전이 빈 `arn:aws:bedrock:::foundation-model/...` 꼴과 `bedrock:InferenceProfileArn` 조건이 쓰이는 것으로 안다(공식 문서로 확인하지 못했다). "그 프로필이 보내는 기초 모델 ARN"만으로는 개발자가 정책 예를 쓸 수 없다. 반면 "자원 `*` 0건" 검사는 `arn:aws:bedrock:*::foundation-model/...` 같은 리전 와일드카드를 막을지 정해 주지 않는다. | 기본 모델(`global.anthropic.claude-opus-5-5`)에 필요한 자원 꼴을 요구로 적고, 리전 부분 와일드카드를 허용하는지 밝힌다. 정책 문서 검사는 `Resource` 값이 정확히 `*`인지만 보게 하고, 그 정책이 실제 호출에서 충분한지는 Build and Test 1회에서 확인한다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/performance-requirements.md > NFR1.351, NFR1.352 | 판정 방법이 빠졌다. "설정 파일 읽기 0회"는 서비스에 설정 저장소를 주입해 읽기 횟수를 세는 가짜가 필요한데 요구에 없다. "시작 뒤 Bedrock 패키지가 모듈 목록에 없다"는 ESM·vitest에서 직접 볼 수 있는 모듈 목록이 마땅치 않다. | 저장소를 세는 가짜로 읽기 횟수를 센다고 적는다. 동적 가져오기는 시작 시험에서 가져오기 함수를 가짜로 주입해 호출 0회를 보거나, 소스에 정적 `import`가 없음을 ESLint·정적 시험으로 확인한다고 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/performance-requirements.md > NFR8.352, NFR8.354 | 진입 금지 문자열 검사(`checkEntryTexts`)는 진입 묶음 파일만 본다. "어느 청크에도 들어가지 않는다"는 이 검사로 증명되지 않는다. `ENTRY_FORBIDDEN_TEXTS`에는 두 클라이언트 패키지 이름이 이미 있고(U33), 새로 더할 것은 공급자 패키지와 실제 빌드에서 남는 표지 글자다. 새 지연 청크는 `check-bundle.mjs`에 상수와 한도 줄을 더해야 하는데 요구에 그 작업이 없다. | 모든 청크를 훑는 검사로 넓히거나 요구를 "진입에는 없다"로 좁힌다. 새 청크 이름과 한도를 `check-bundle.mjs`에 더하는 것을 요구에 넣는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/tech-stack-decisions.md > NFR7.351 | 선택 기준 (3)~(6)이 측정 가능하지 않다. 예컨대 "설치 크기와 새로 들어오는 패키지 수가 작다"는 임계가 없고, 비교 대상 후보 둘의 승패 규칙(어느 기준이 우선인지)이 없다. 빠진 기준도 있다. 시간 초과 신호가 요청 중단까지 가는지, 구조화 출력이 모델의 effort와 함께 쓰이는지, 다시 보내기를 끌 수 있는지(NFR10.351이 이를 전제한다)가 기준에 없다. | 기준에 "다시 보내기를 0회로 설정할 수 있다"를 추가하고, 설치 크기·새 패키지 수는 두 후보의 상대 비교와 임계(예: 새 패키지 수 최소)를 적는다. 모든 기준이 같으면 어느 쪽을 택하는지 한 줄로 정한다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/nfr-requirements/performance-requirements.md > NFR8.351 | 숫자 근거는 대체로 맞는다. U41 기준 CI 진입 704,755B와 한도 709,610B의 여유는 4,855B이고, 뒤 단위 몫 1,428B를 빼면 약 3,427B로 요구의 "약 3,430B"와 일치한다. 다만 +300B 판정선이 남기는 여유(약 3,130B)는 뒤 단위가 몫을 넘겨 쓰면 흡수된다는 위험이 적혀 있지 않다. | 변경이 필요한 지적은 아니다. 코드 요약에 실측한 진입 숫자를 CI 값(Node 22·24)으로 적게 하고, 뒤 단위 몫을 넘긴 단위가 있으면 그때 다시 따로 정한다고 한 줄 더한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json 대조 | NFR1~NFR12 모두 행 ID로 덮임. 인용한 ID(NFR1.351~357, NFR2.351~362, NFR3.351, NFR4.351, NFR5.351~352, NFR6.351~356, NFR7.351~354, NFR8.351~354, NFR9.351~352, NFR10.351~355, NFR11.351, NFR12.351~352)는 일곱 파일에서 모두 찾았다 | 고아와 끊긴 참조는 없다. NFR10.351~353은 performance, NFR10.354~355는 tech-stack에 있어 분포는 어색하지만 틀리지 않다 |
| 지금 코드 대조 | `sections.ts`의 `readValidated`는 섹션 단위 격리·기본값, `BriefingLog`의 `briefing-job-done`에 `key`·`dropped`·`ms`가 있음, `ENTRY_FORBIDDEN_TEXTS`에 두 패키지 이름이 이미 있음, `BRIEFING_TIMEOUT_MS`는 60,000 | Major 셋과 NFR2.359·NFR8.352 지적의 근거 |
| 실행한 시험 | 없음(NFR 요구 단계라 실행할 시험이 없고, 지시에 따라 바깥 호출도 하지 않았다) | 시험 실행 결과 주장은 하지 않는다 |

### Summary

자격 증명 원천 차단과 U36 전 꺼짐은 요구로 내려왔지만, 가짜 SDK로는 증명되지 않는 판정(NFR2.351·NFR2.352)과 실제로 시험 중 네트워크를 막는 장치가 없는 판정(NFR9.351)이 핵심 보안 요구를 시험 불가로 만든다. 설정 섹션 복구(NFR6.355)는 지금 app-settings 동작과 어긋난다. 세 곳을 고치면 나머지는 Minor 수준이라 구현할 수 있다. 이 검토는 자문이므로 판정은 승인 게이트의 참고용이다.
