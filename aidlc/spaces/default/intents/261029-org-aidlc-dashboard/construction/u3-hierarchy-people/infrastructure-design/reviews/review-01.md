## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/infrastructure-design/cicd-pipeline.md > U3가 더하는 것 5. 데모 매핑표 검사 | 기존 데모 검사 시험(`tests/u1-walking-skeleton/server/demo-data.test.ts`)은 `DEMO_ROOT`(`demo/workspaces`) 아래 파일만 훑는다. `demo/people-mapping.json`은 그 밖이라 "대상에 더한다"만으로는 자동으로 검사되지 않고, 시험 코드에 별도 경로 검사가 필요하다. 또 같은 시험의 "조직 2개 + 미분류, 프로젝트 3개…" 집계는 `workspaces` 폴더만 세므로 영향은 없다. | 시험이 `demo/people-mapping.json`을 이메일(`example.com` 등)·URL 허용 규칙으로 따로 읽어 검사한다고 적고, 코드 생성 때 그렇게 만든다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/infrastructure-design/cicd-pipeline.md > U3가 더하는 것 2. 끝-끝 시험 | U3 끝-끝 시험은 조직 지정·매핑표 저장을 실제로 하는데, `playwright.config.ts`의 `E2E_DATA_DIR`는 U1·U2·U3 시험이 한 번 실행 안에서 같이 쓴다(실행마다 비움). 시험이 어느 모드(데모/실제)로 저장하는지, 시험 끝에 구역 파일을 되돌리는지가 적혀 있지 않아 시험 순서에 따라 대시보드 숫자(미분류 1개 등)가 달라질 수 있다. | 끝-끝 시험이 데모 모드 구역(`*-demo`)만 쓰고 각 시험이 끝에 원래 상태로 되돌리거나 U3 시험이 마지막에 도는 것을 명시한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u3-hierarchy-people/infrastructure-design/infrastructure-specification.md > Deployment / 자원 크기 | 매핑표 구역 파일 상한 2MB(`bodyLimit`)가 U2 구역 읽기 창구(`readParsedSection`)의 파일 크기 한도와 맞는지 이 문서에서 확인하지 않았다(U2 문서에서 구역 파일 크기 한도를 찾지 못함). | 코드 생성 전에 U2 창구에 구역 파일 크기 상한이 있는지 확인해 2MB 이상이거나 상한이 없다고 한 줄 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 대조(vitest.config.ts, playwright.config.ts, package.json, demo-data.test.ts, .prettierignore) | include 변경 3곳(server/web/memory)과 server `exclude` 추가가 현재 구성과 맞고 `lines: 80`은 유지됨. `demo/`는 prettier 제외라 새 JSON이 포맷 검사에 걸리지 않음 | CI 변경은 실현 가능 |
| traceability.json 대조 | 인프라 관련 NFR이 OK 또는 근거 있는 N/A로 모두 매핑됨(자원 없음 등) | 누락 없음 |

### Summary

U3은 새 프로세스·포트·외부 연결이 없고 CI 변경(vitest include, e2e 경로, 기존 시험의 경로만 바꾸기와 `expect` 수 유지, 개인 정보 로그 시험)도 U1·U2와 일치하며 실제 사내 데이터는 들어가지 않는다. 코드 생성을 막는 항목은 없고 위 세 가지는 명확화 수준이다. 참고로 `.github/workflows/`는 아직 없고 U1이 뒤의 CI 단계로 미뤄 둔 것이라 U3의 문제는 아니다.

READY
