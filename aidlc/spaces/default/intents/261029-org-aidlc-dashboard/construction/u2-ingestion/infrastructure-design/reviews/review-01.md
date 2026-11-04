## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-03
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/infrastructure-design/cicd-pipeline.md > "U2가 더하는 것" 1번(가짜 Git 서버), 2번(TLS 시험) | 가짜 Git 서버와 자체 서명 인증서를 어떻게 만들고 신뢰하는지 설계가 실현 불가능하거나 비어 있다. (a) 2번은 인증서를 "Node `crypto`로 만든다"고 하지만 `node:crypto`에는 X.509 인증서를 만드는 API가 없다(파싱만 가능). 현재 `package.json`에 인증서 생성 의존도 없다. (b) 앱은 `https://`만 받고(NFR2.12) TLS 검증을 항상 켜 둔다(NFR2.13). 따라서 성공 경로(clone/fetch 성공, 302 이동, 401, 지연, 큰 응답)를 시험하려면 앱이 신뢰하는 HTTPS 가짜 서버가 필요하다. 그런데 1번은 서버가 HTTP인지 HTTPS인지, 시험 CA를 어떻게 신뢰시키는지(`NODE_EXTRA_CA_CERTS`는 Node 프로세스 시작 때만 읽힘), `127.0.0.1` 주소용 IP SAN을 어떻게 넣는지 정하지 않았다. 이 상태로는 Code Generation에서 막힌다. | 시험용 인증서 생성 방법을 정한다(예: 개발 의존 `selfsigned` 같은 라이브러리 추가 후 `npm run audit` 영향 확인, 또는 러너의 `openssl`). 신뢰 방법도 정한다(예: Vitest 전역 설정이 포크 시작 전에 `NODE_EXTRA_CA_CERTS`를 임시 파일 경로로 설정하거나, 시험 전용·기본 꺼짐 설정을 두되 프로덕션 경로에서는 불가능함을 시험으로 증명). 인증서에 `IP:127.0.0.1` 또는 `localhost` SAN을 넣고, 인증서 파일은 임시 폴더에만 두며 저장소에 커밋하지 않는다고 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/infrastructure-design/cicd-pipeline.md > "U2가 더하는 것" 7번(시간 기준, `--expose-gc`) | 메모리 시험에 `poolOptions.forks.execArgv`를 쓰라고 했지만, 설치된 Vitest 5.0.5는 `test.poolOptions`가 Vitest 4에서 제거됐다고 경고만 하고 무시한다(`node_modules/vitest/dist/chunks/index.1TqnEahn.js`: "`test.poolOptions` was removed in Vitest 4. All previous `poolOptions` are now top-level options"). 그대로 만들면 `--expose-gc`가 전달되지 않아 NFR1.16·NFR6.22 메모리 시험이 CI와 로컬에서 모두 `global.gc` 없음으로 실패하거나 조용히 건너뛴다. 현재 `vitest.config.ts`는 `test.projects` 구조다. | 최상위 `execArgv: ['--expose-gc']`를 쓰는 별도 Vitest 프로젝트(예: `name: 'memory'`, 해당 시험 파일만 `include`)로 바꿔 적는다. 이 프로젝트가 같은 커버리지 보고서에 합쳐져 80% 기준에 들어가는지도 명시한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/infrastructure-design/traceability.json > coverage | 인프라와 관련된 NFR 일부가 coverage에 없다: NFR9.5(가짜 서버·커버리지 80%·인터넷 미접속), NFR9.6(데모 감사 기록 재현성), NFR6.16~NFR6.19(로그 줄·`/status`·상단 표시줄), NFR7.3·NFR7.4(접근성). 본문(cicd-pipeline, monitoring-design)에는 대부분 내용이 있으나 추적 파일에는 없어 누락처럼 보인다. | NFR9.5·NFR9.6은 cicd-pipeline.md, NFR6.16~NFR6.19는 monitoring-design.md, NFR7.3·NFR7.4는 `test:e2e` 관문으로 연결하거나 N/A 사유와 함께 coverage에 추가한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/infrastructure-design/monitoring-design.md > Metrics "마지막 성공 시각" / Alerts | "마지막 성공 시각이 자동 주기 × 2 이내여야 한다"는 임계값이 있으나, 넘었을 때 알림 행이 Alerts 표에 없다("다시 읽기 실패" 행은 예외 또는 전부 실패 때만). 자동 읽기가 조용히 멈추는 경우(타이머 중단 등)는 알림이 없다. | 임계값 초과 시 상단 표시줄 문구(예: "자동 읽기 멈춤")를 Alerts에 추가하거나, 이 지표가 정보용임을 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u2-ingestion/infrastructure-design/cicd-pipeline.md > "비밀 값" | U1 cicd-pipeline.md는 "U2에서 토큰이 필요하면 GitHub Secrets에 `AIDLC_ATLAS_`로 넣는다"고 했고, U2는 가짜 서버로 이를 대체한다. U2 문서는 "U1 그대로"라고 쓰면서 이 한 군데는 U1 문구와 달라진다는 점을 명시하지 않았다. | "U1의 Secrets 계획은 U2에서 쓰지 않는다"는 한 줄을 추가해 U1 문서를 읽는 사람이 혼동하지 않게 한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 확인: 설치된 Vitest 버전·`poolOptions` 처리 | 5.0.5, `poolOptions` 제거 경고 | 두 번째 Major 근거 |
| 직접 확인: NFR 목록 대조(nfr-requirements 대 traceability.json) | NFR9.5, 9.6, 6.16~6.19, 6.3, 6.7, 7.3, 7.4 누락 | Minor 근거(6.3·6.7은 U1에서 이어받는 항목) |
| 직접 확인: 저장소 내 실제 데이터 | 이 단계 산출물에는 사내 데이터가 없음. 합성 기록은 임시 폴더, 데모 감사 기록은 고정 시드 생성기 | 문제 없음 |

### Summary

NFR 매핑, 로컬 전용 구성, 무료 실행 시간(푸시당 약 13~16분, 30회 약 480분), 데이터 폴더 격리, 비밀 값 없는 CI, 실제 사내 데이터 배제는 U1·NFR 설계와 일관되고 타당하다. 다만 Major 2건(인증서 생성·신뢰 방법 미정, 설치된 Vitest 5에 없는 설정 이름)은 Code Generation에서 바로 막히므로 승인 전에 고치기를 권한다. 규칙상 Major 2건 이하이므로 판정은 READY다.
