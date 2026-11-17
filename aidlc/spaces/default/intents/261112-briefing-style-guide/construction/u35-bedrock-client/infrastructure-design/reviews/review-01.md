## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-17
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/infrastructure-design/cicd-pipeline.md > 4절 바깥 호출과 비밀 (세 파일은 커밋하지 않는다) | 계정 번호가 든 참고 자료 `knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md`(23행에 12자리 계정 번호와 `default` 프로필)가 추적되지 않은 채 있다. 같은 폴더의 형제 파일은 모두 git이 추적하고, `.gitignore`에는 이 파일도 `.aidlc-scratch/`도 `.DS_Store`도 없다. 이 팀은 `aidlc/` 트리를 통째로 커밋하는 관행이고, 막는 장치는 사람이 기억하는 것뿐이다. 팀 관행은 기억이 아니라 도구로 막는 것이다. README 문서 시험(2절 문서 단계)의 12자리 0건 단언도 README만 본다. 그래서 이 파일이 `git add -A`로 들어가면 아무것도 막지 못한다. | (1) 커밋 전에 이 파일에서 계정 번호를 지우거나(가림) 저장소 밖으로 옮기거나 `.gitignore`에 올린다. (2) 커밋 직전 단계에 `git ls-files`로 추적되는 파일 가운데 12자리 숫자 ARN을 찾는 검사를 한 줄 넣는다. 아니면 문서 시험이 `aidlc/` 아래 추적 파일도 훑게 한다. (3) `.aidlc-scratch/`와 `.DS_Store`도 같은 방식으로 막는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/infrastructure-design/traceability.json > upstream_ids, coverage | NFR 설계가 다루는 ID 가운데 이 표에 없는 것이 있다. NFR2.361(`briefing-job-done` 줄), NFR2.362(잘림 알기), NFR2.359(로그에 원문 없음), NFR12.352(수동 1회 기록), NFR1.352, NFR1.354, NFR10.353, NFR2.357, NFR8.353, NFR8.354다. 앞의 넷은 모니터링 설계가 직접 맡는 내용이다. `monitoring-design.md`는 OD-1~OD-4를 입력으로만 적고, 줄마다 NFR ID를 붙이지 않았다. 그래서 추적 표로 로그 키·잘림·수동 기록이 어디서 덮이는지 따라갈 수 없다. | 빠진 ID마다 coverage 줄을 더한다. 인프라가 맡지 않는 값은 사유를 적어 `N/A`로 둔다. `monitoring-design.md` 표의 줄마다 해당 NFR ID를 붙인다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/infrastructure-design/cicd-pipeline.md > 1절 3단계 | U34 CI 재실행 단계에 대비가 모자라다. 단계표(2절)에는 이 단계가 없다. 결제를 못 고쳤을 때와 녹색이 아닐 때 어떻게 할지 적히지 않았다. 끝났는지 기다리는 방법도 없다. 워크플로가 `concurrency: cancel-in-progress`이므로, 재실행이 도는 중에 푸시하면 취소될 수 있다. 재실행은 U34 커밋을 시험할 뿐이고 U35를 시험하지 않는다. | 2절 표에 이 단계를 넣고 명령은 `gh run rerun <id>`와 `gh run watch <id> --exit-status`로 적는다. 판정은 다섯 작업 녹색이다. 결제 문제가 안 풀렸거나 빨간색이면 U35를 커밋하지 않고 요청자에게 묻는다. 푸시는 재실행이 끝난 뒤에 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/infrastructure-design/cicd-pipeline.md > 2절 묶음 단계 | 진입 판정선 "기준선 + 300B"를 도구가 강제하지 않는다. `ENTRY_GZIP_LIMIT`은 709,610B 그대로다(`scripts/check-bundle.mjs` 41행). 사람이 재서 판단한다. 숫자로 적힌 것은 기준선 704,747B뿐이다. | 판정선을 숫자로 적는다(704,747 + 300 = 705,047B, Node 22·24). 코드 요약에 실측과 대조한다고 못 박는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/infrastructure-design/cicd-pipeline.md > 2절 SDK 읽기 단계 | 서버 전용 표지 후보(`AmazonBedrockFrontendService`, `credential_process`)는 아직 확인하지 않았다. 후보가 없을 때 다른 글자를 고른다는 말뿐이고, 고르는 기준이 없다. 둘 다 `dist-cjs`에 있고 웹 빌드에 0건이어야 한다는 조건, 화면 안내 문구와 겹치지 않아야 한다는 조건을 단계의 판정 기준으로 올리는 것이 좋다. | 판정 기준으로 (1) 두 패키지에 있음, (2) 웹 빌드 모든 JS에 0건, (3) 화면 문구와 안 겹침을 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u35-bedrock-client/infrastructure-design/cicd-pipeline.md > 2절 문서 단계 | 문서 단계는 `npm test`에 들어 있는 시험이라 따로 도는 단계가 아니다. 시험 이름과 위치가 적히지 않았다. | 시험 파일 경로를 적거나 시험 단계에 합친다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 대조: `.github/workflows/ci.yml` | `npm ci`, `npm run audit`(= `npm audit --audit-level=high`), Node 22·24, `AWS_*`·자격 증명 없음 | 새 의존 둘은 `npm ci`로 들어가고 audit 단계와 맞는다. `@aws-sdk/client-bedrock-runtime` 3.1170.0의 Node 요구는 일반 지식으로 20 이상으로 본다. 레지스트리에는 묻지 않았다. 22·24에 문제없다. "CI에 AWS 자격 증명 없음"은 `ci.yml`과 맞는다. CI 설정을 안 바꾼다는 판단은 타당하다. |
| 직접 대조: `scripts/check-bundle.mjs`, `vitest-config.test.ts`, `eslint.config.js` | `BRIEFING_LIMIT_BYTES` 16,384, `ENTRY_GZIP_LIMIT` 709,610, 개수 시험 73, 경계 메시지 52 | 설계가 적은 현재값과 모두 일치한다. 81로의 갱신은 개수 시험에 이미 적혀 있다. |
| 직접 대조: NFR 설계(성능·신뢰성·보안) | 비용 14·48센트, 지역 1.1배, 본문 약 75KB, 최악 묶음 71,050B, RD-4 버전 1·2 갈래, SD-6 세 부분 정책 | 인프라 3절·4절·5절은 NFR 설계와 일치한다. 모니터링의 금지 항목(오류 이름·프로필·리전·모델 id·원문)은 project.md Forbidden보다 더 엄격해서 어긋나지 않는다. |
| 계정 번호 검색 | `construction/u35-bedrock-client/` 아래 12자리 숫자 0건 | 설계 문서 자체는 깨끗하다. 새는 길은 추적되지 않는 참고 자료 파일 하나다(Major 1). |

### Summary

인프라 설계는 CI 설정을 바꾸지 않는 판단, 최소 권한 세 부분 정책, 비용·되돌리기·모니터링이 NFR 설계와 맞고 실행할 수 있다. 막아야 할 것은 둘이다. 하나는 계정 번호가 든 추적되지 않는 참고 자료 파일이 `.gitignore`나 검사 없이 기억에만 기대 커밋에서 빠진다는 점이다. 다른 하나는 추적 표가 NFR 설계의 ID 가운데 모니터링 관련 ID를 빠뜨렸다는 점이다. 둘 다 고치기 쉬워서 고치고 승인하기를 권한다.
