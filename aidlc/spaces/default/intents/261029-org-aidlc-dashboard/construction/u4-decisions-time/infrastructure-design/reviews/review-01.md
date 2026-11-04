## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/infrastructure-design/cicd-pipeline.md > "U4가 더하는 것" 5. 묶음 크기 관문 (그리고 infrastructure-specification.md > Deployment 화면 묶음 행) | `check-bundle.mjs`는 "첫 화면 청크가 U3 빌드 때보다 커지지 않았는지"를 확인한다고 쓰지만 (a) 비교 기준(U3 크기)을 어디에 저장하는지 정해져 있지 않고, (b) U4는 인텐트 상세·의사결정·찾기·그래프 화면을 주 묶음에 더하므로 첫 화면 청크는 정상적으로 커져서 이 관문은 처음 돌릴 때 반드시 실패한다. (c) 마크다운 청크를 찾는 방법이 없다: `vite.config.ts`에는 `manualChunks`나 이름 규칙이 없어 파일명이 해시이고, "청크에 `react-markdown` 표식 문자열 없음"은 압축(minify) 뒤에는 패키지 이름이 남지 않을 수 있어 신뢰할 수 없다. (d) `package.json`의 `verify`에는 별도 빌드 단계가 없는데 "verify의 빌드 뒤에 넣는다"고만 쓰여 있어 어디에 연결되는지 모호하다. | 관문을 검증 가능한 형태로 다시 쓴다: 마크다운 청크는 동적 import 지점에서 이름을 고정(예: `chunkFileNames` 또는 `/* webpackChunkName */` 대응)하거나 소스에 유일한 식별 문자열을 두어 찾는다. "커지지 않음" 대신 주 묶음 gzip 상한 숫자나 "주 묶음 청크가 `react-markdown`·`remark-gfm` 모듈 코드를 포함하지 않음"(예: 분석 결과의 모듈 목록 기준)으로 바꾼다. `check-bundle`을 `package.json` 스크립트(`check:bundle`)와 `verify`·CI 작업의 어느 단계에 붙이는지 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/infrastructure-design/cicd-pipeline.md > "U4가 더하는 것" 7. 고정 시험 입력 (`tests/u4-decisions-time/fixtures/real-shape/`) | `npm run lint`는 `prettier --check .`를 돌리는데 `.prettierignore`에는 `demo/`만 있고 시험 고정 입력 폴더가 없다. 실제 기록 형식을 흉내 낸 `.md`·`.json`·`.jsonl` 조각(일부러 깨진 줄, 공백 모양 포함)은 Prettier 검사에서 실패해 `lint` 관문을 막을 가능성이 높다. 설계가 이 충돌을 다루지 않는다. | 고정 입력 폴더를 `.prettierignore`에 추가하는 일을 CI 설계(또는 코드 생성 계획)에 명시한다. 데모 검사 시험이 이 폴더를 대신 검사한다는 점과 함께, 지어낸 데이터만 쓴다는 확인(이메일·URL 허용 규칙)을 같은 곳에 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/infrastructure-design/traceability.json > upstream_ids / coverage | 이 단계 문서가 NFR9.11(새 의존 둘, 허용 라이선스, audit 높음 이상 0, 청크 한도)을 근거로 적는데 `upstream_ids`와 `coverage`에는 NFR9.11이 없다(NFR2.28만 있음). 라이선스·audit·청크 한도는 이 단계의 핵심 관문이다. | `NFR9.11`을 `upstream_ids`와 `coverage`에 추가하고 대상을 cicd-pipeline.md 1번·5번 항목으로 연결한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/infrastructure-design/cicd-pipeline.md > 4. 끝-끝 시험 (256KB·1MB 산출물) | 시험이 큰 파일을 "임시 워크스페이스에 만든다"고 하는데, `playwright.config.ts`의 서버는 데모 데이터만 읽도록(`ATLAS_DEMO_SELF=off`) 고정된 상태에서 그 임시 워크스페이스를 어떤 경로(U2 소스 등록 API인지, 서버 시작 전 `ATLAS_DATA_DIR` 준비인지)로 앱에 보이게 하는지 쓰여 있지 않다. 또 "인텐트 상세 1초"의 문장이 "이 저장소 자신의 인텐트 ... 대신"으로 시작해 무엇을 재는지 읽기 어렵다. | 임시 워크스페이스를 등록하는 방법을 한 줄로 정하고(쓰기 요청이면 Origin 규칙 포함), 1초 측정 대상을 데모 워크스페이스의 고정 기록 하나로 문장을 정리한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/infrastructure-design/cicd-pipeline.md > 2. Vitest 설정 | 현재 `vitest.config.ts`의 `server` include는 U3처럼 `web` 폴더의 DOM 없는 `.test.ts`(메시지 묶음 시험)도 받는다. U4 항목에는 `tests/u4-decisions-time/web/**/*.test.ts`가 없어, 화면 쪽 순수 규칙 시험을 `.ts`로 쓰면 어느 프로젝트에서도 돌지 않는다. | `server` include에 `tests/u4-decisions-time/web/**/*.test.ts`를 더하거나 모든 화면 쪽 시험을 `.tsx`로 쓴다고 정한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 파일 대조 (`vitest.config.ts`, `playwright.config.ts`, `package.json`, `eslint.config.js`, `.prettierignore`, `vite.config.ts`, `scripts/`) | 위 4개 항목에서 불일치 확인 | `check-bundle.mjs`는 아직 없고(`scripts/`에 3개 파일뿐), `.github/workflows/`도 아직 없음(U1 문서대로 CI 단계에서 만든다. 지적 아님) |
| 다른 단위 sibling 읽기 | 하지 않음 | U3 `infrastructure-design`만 참조 |

### Summary

U4는 프로세스·포트·저장·나가는 연결을 더하지 않고 의존 둘과 지연 로딩 청크만 더하므로, 인프라 NFR(NFR1.40, NFR2.23~2.28, NFR9.10~9.11)은 대부분 구체 설정이나 정당한 N/A로 매핑되어 U1~U3과 일관된다. 다만 묶음 크기 관문은 지금 문구로는 첫 실행에서 실패하거나 검증이 불가능하므로, 위 Major 둘은 코드 생성 전에(늦어도 CI 작업 만들 때) 고쳐야 한다.

READY
