## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T13:16:04Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-requirements/performance-requirements.md > NFR1.1 및 "측정 조건"; tech-stack-decisions.md > 명령 `npm start` | NFR1.1은 "시작부터 요청을 받을 때까지 3초 이내"이고 끝-끝 시험이 "실행부터 `/health` 200까지" 잰다. 그런데 tech-stack-decisions.md는 `npm start`가 화면 빌드(Vite + Cloudscape)와 서버 컴파일을 먼저 한다고 정의한다. 질문 Q1도 "화면을 빌드해 서버가 함께 띄움"이라고 한다. 측정 조건은 "화면을 빌드한 뒤(`npm start`)의 상태"라고 해 빌드를 뺀 것처럼 읽히지만, NFR10.1은 `npm start` 한 명령으로 뜨는 것을 요구한다. 빌드가 포함되면 3초는 달성할 수 없고, 빠지면 `npm start`가 무엇을 하는지 모순이다. 목표가 어느 구간을 재는지 정해지지 않아 검증 불가능하다. | 시작 시간 목표를 "빌드 산출물이 이미 있을 때 서버 프로세스 시작부터 `/health` 200까지"로 구간을 못 박는다. 아니면 `npm start`(빌드 포함)와 빌드 없는 기동 명령(예: `npm run serve`)을 나누고, 시험이 어느 명령을 재는지 적는다. NFR10.1의 "명령 하나"와의 관계도 함께 정리한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-requirements/security-requirements.md > NFR2.6 확인 방법; tech-stack-decisions.md > 명령 `npm run verify` | NFR2.6은 `npm audit --audit-level=high`가 "`npm run verify`에 포함"된다고 하지만, tech-stack-decisions.md의 `verify`는 lint → typecheck → test → test:e2e만 나열하고 audit이 없다. 서로 어긋나 보안 검사가 실제로는 어디서도 돌지 않을 수 있다. 또 `npm audit`은 네트워크와 매번 바뀌는 권고 데이터에 의존한다. 코드를 안 바꿔도 `main`의 Actions가 빨개질 수 있고, 오프라인 로컬 `verify`는 실패한다. 이 위험에 대한 규칙이 없다. | `verify` 정의에 audit 단계를 넣거나, audit을 별도 명령/CI 단계로 분리하고 두 문서를 일치시킨다. 오프라인 로컬에서의 처리(건너뜀 또는 실패)와 신규 권고로 CI가 깨졌을 때의 처리 방침(예: 근거를 적은 예외 목록)을 정한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-requirements/reliability-requirements.md > NFR6.1, NFR6.2, NFR10.x (시간 제한 없음); security-requirements.md > 위협 모델 | 상위 요구사항 NFR6은 "느리거나 멈춘 호출에는 시간 제한"을 요구한다. U1은 BR2.1에 따라 출처마다 Git 하위 프로세스로 origin을 읽고, BR4.5에 따라 스냅샷이 다 만들어진 뒤에야 서버가 요청을 받는다. 그런데 신뢰성 요구에는 Git 호출이나 폴더 읽기 하나가 멈췄을 때(네트워크 드라이브, 잠금, 대화형 프롬프트 대기)의 시간 제한이 없다. 하나만 멈춰도 앱이 아예 뜨지 않아 NFR6.1("한 출처의 실패가 다른 출처를 막지 않음")과 NFR10.1이 깨진다. 보안 쪽에도 신뢰할 수 없는 워크스페이스 폴더에서 Git을 실행하는 위협(저장소 설정으로 인한 외부 명령 실행, 소유자 불일치, 프롬프트)이 위협 모델에 없다. | 출처 하나당 읽기 시간 상한(예: Git 호출 N초, 출처 전체 M초)을 정하고, 초과 시 그 출처만 `failed(timeout)`으로 처리하며 나머지는 계속 읽도록 요구한다. Git 하위 프로세스 규칙(셸 미사용, 프롬프트 끔, 외부 명령 실행 설정 무력화 또는 설정 파일 직접 읽기)을 위협 모델과 보안 요구에 더한다. 시험도 함께 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-requirements/reliability-requirements.md > NFR11.1; tech-stack-decisions.md > 린트·포맷 | NFR11.1의 확인 방법은 "기록 파일 경로·형식을 다루는 코드를 막는 경계 규칙"인데, ESLint가 의미 수준으로 이를 판별할 수 없다. 기술 스택 표에도 경계 규칙을 위한 플러그인이나 `no-restricted-imports` 설정이 없다. `src/server/**/record-reader`라는 경로도 저장소 모양(`src/*/u<n>-*`)과 맞는지 불분명하다. 정적 서빙, 설정 읽기 같은 정당한 파일 접근과 구분할 기준이 없다. | 막을 대상을 기계적으로 정의한다(예: `record-reader` 밖에서 `node:fs`/`node:child_process`와 기록 형식 모듈 import 금지, 허용 예외 목록). 해당 ESLint 설정(`no-restricted-imports` 또는 경계 플러그인)을 기술 스택 결정에 적고 모듈 경로를 확정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-requirements/tech-stack-decisions.md > 런타임; nfr-requirements-questions.md > 답변 메모 | 질문 답변 메모는 "22·24·26 모두에서 같은 명령이 돌아야 한다"고 하지만, CI는 LTS 24만 돌린다고 하고 `engines: >=22`의 하한(22)과 26을 검증하는 요구가 없다. 지원 범위를 주장하면서 확인 수단이 없다. | CI 매트릭스(22, 24, 그리고 26 또는 "26은 로컬에서만")를 요구로 적거나, 지원 범위를 실제로 검증하는 버전으로 좁힌다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-requirements/performance-requirements.md > 측정 조건, NFR1.2~NFR1.5; security-requirements.md > NFR2.3, NFR2.5 | (1) 시간 목표는 "개발용 노트북"에서 재는 것으로 정의했는데 `verify`는 GitHub Actions에서도 같은 시험을 돌린다. CI 러너에서 임계값이 불안정해지는 문제를 다루지 않았다. (2) NFR2.3은 비GET 요청에서 `Origin`이 없을 때의 동작을 정하지 않는다. (3) NFR2.5의 `default-src 'self'`가 Cloudscape(인라인 스타일/스타일 주입)와 `npm run dev`(Vite HMR)에서 화면을 깨뜨리는지 확인한다는 요구가 없다. | CI에서의 시간 시험 기준(여유 배수 또는 로컬 전용)을 정한다. `Origin` 누락 시 거부/허용을 명시한다. 끝-끝 시험이 CSP 위반 콘솔 오류 0건을 확인하도록 요구에 더하고, 필요하면 `style-src` 예외 범위를 문서화한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-requirements | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | NFR1~NFR11이 모두 traceability.json에 매핑되어 형식상 문제 없음. 위 Major 세 건은 이 도구가 보지 못하는 내용상의 모순과 누락이다. |

### Summary

NFR ID 추적은 완결되고 대부분의 목표가 수치와 시험 방법을 갖췄지만, 시작 시간 3초 목표가 빌드를 포함하는 `npm start`와 충돌하고, NFR2.6의 audit이 `verify` 정의에 없으며, 멈춘 Git/폴더 읽기에 대한 시간 제한이 없어 앱이 뜨지 않을 수 있다(Major 3건). 이를 바로잡기 전에는 개발자가 추측 없이 구현·검증할 수 없다.
