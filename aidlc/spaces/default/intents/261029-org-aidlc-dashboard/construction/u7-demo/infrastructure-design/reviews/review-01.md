## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### 전체 평가

U7 인프라 설계 세 문서와 traceability.json은 전반적으로 건전하다. "프로세스·포트·저장·나가는 연결·실행 의존을 더하지 않는다"는 주장은 실제 코드와 맞는다. `GET /demo/featured` 하나와 앱 틀 자리 외에 인프라 변화가 없다. 사용하는 Cloudscape `SplitPanel`·`LiveRegion`·`Select`는 이미 설치된 `@cloudscape-design/components`에 들어 있어 `package.json` 변경이 없다. `127.0.0.1`만 바인딩하는 점과 `permissions: contents: read` 유지도 U1~U6과 일관된다. traceability.json의 `upstream_ids` 21개는 nfr-requirements와 nfr-design의 NFR ID 집합과 정확히 같고 누락과 초과가 없다.

결함은 Critical이 없고 Major 두 건이다. 둘 다 코드 생성 때 `npm test`와 `demo:audit:check`가 곧바로 잡아낼 종류이고, 설계 문서 몇 줄을 보강하면 풀린다. Major가 둘 이하이므로 READY로 판정하되, 아래 두 건은 승인 전에 반영하기를 권한다.

확인한 내용은 다음과 같다.

- **AC1.4.1 서버 시험 가능성**: 가능하다. `listDemoSources(tempRoot, { includeSelf: true })`와 `listDemoSources(APP_ROOT, { includeSelf: false })` 결과를 합쳐 `loadSnapshot`에 넘기는 방식은 U3 `fixtures/app.ts`의 `demoSnapshot`과 같은 경로다. `listDemoSources`는 `demo/workspaces`가 없으면 `ENOENT`를 삼키므로 임시 루트에서도 안전하다. 임시 `.git/config` origin은 `remote.ts`의 "마커 → 루트 자신의 .git/config origin" 순서와 맞는다. 이 프로젝트는 Vitest `server` 프로젝트에서 `ATLAS_DEMO_SELF=off`로 돌지만 시험이 출처 목록을 직접 만들므로 영향이 없다.
- **e2e 실제 모드 전환과 복구**: 가능하다. U2 `ingestion.spec.ts`가 이미 "출처 없는 실제 모드(`u2-first-run`) → 샘플로 복귀" 흐름을 쓰고, `reset()`이 `PUT /api/v1/settings`로 `dataMode: 'demo'`를 되돌리며 `/status`를 poll한다. U7이 같은 `beforeEach`·`afterEach` 복구를 쓰는 방식은 타당하다. Playwright는 시험마다 새 브라우저 컨텍스트를 만들므로 localStorage 오염은 실제로는 생기지 않는다.
- **무료 실행 시간**: 월 2,000분 안이라는 결론은 맞다. 다만 아래 Minor를 참고한다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/cicd-pipeline.md > "U7이 더하는 것" 7. 기존 시험 고치기 (그리고 nfr-design/performance-design.md NFR6.61 목록과 같은 범위) | 기존 시험 영향 목록이 가장 넓게 퍼지는 변화를 빠뜨렸다. billing 워크스페이스는 인텐트 둘과 스페이스·`intents.json`·`aidlc-state.md`를 더하므로 "인텐트 수"가 바뀐다. 목록은 "프로젝트·워크스페이스 수, 하니스 목록, 제외 건수, 확인 불가 칸, 버전 분포"만 적었다. 실제로 영향받는 곳: (a) `tests/u2-ingestion/server/demo-audit.test.ts`의 `DEMO_INTENTS` 길이 6과 개수 단언, (b) `tests/u1-walking-skeleton/server/demo-data.test.ts`의 워크스페이스 목록 `['insights','orders','sandbox']`, 팀 5, 상태 6, 진행 중 4, 상태 파일 6, `intents.json` 4개, (c) `org-directory.test.ts`의 스페이스 5와 `intentCount` 합 6, `routes.test.ts`의 8과 6, (d) 끝-끝 `skeleton.spec.ts`와 `ingestion.spec.ts`의 `rows toHaveCount(6)` 약 14곳, billing이 demo-platform이면 `toHaveCount(3)`(demo-platform 필터)도 바뀜, (e) `hierarchy.spec.ts`의 대시보드 카드 `intents` 6과 `in-flight` 4. 이 목록이 "코드 생성 요약에 남길 목록"의 기준이 되므로 빠지면 수정 범위를 과소평가한다. | 영향 목록에 "인텐트·스페이스·상태 수(6→8 등)와 필터 결과 수" 범주를 추가하고 위 파일을 이름으로 적는다. 생성기를 `DEMO_INTENTS` 길이와 상태별 개수 단언도 같이 고친다고 명시한다. 어림으로 적은 "시험 5파일·끝-끝 3파일"은 '데모' 글자 기준일 뿐임을 구분해서 쓴다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/cicd-pipeline.md > "U7이 더하는 것" 3. 샘플 데이터 (`scripts/make-demo-audit.mjs`의 DEMO_INTENTS) | `generateDemoAudit()`는 시드 하나(`makeRandom(SEED)`)에서 나온 난수 흐름을 모든 인텐트와 클론이 순서대로 공유한다. clone ID도 같은 흐름에서 뽑는다. 따라서 billing 인텐트를 `DEMO_INTENTS`의 끝이 아닌 곳에 넣으면 그 뒤 모든 기존 감사 기록의 내용과 clone ID가 바뀐다. 그러면 `demo/people-mapping.json`에 박힌 `cloneLinks` clone ID 5개와 U3 `demo-mapping.test.ts`, 기존 감사 기록 파일명이 한꺼번에 깨진다. 문서는 "billing 둘을 더하고"라고만 해서 이 제약이 없다. 또 "people-mapping.json(billing 클론 한 줄)"은 billing clone ID가 `npm run demo:audit`를 한 번 돌린 뒤에야 알려지므로, 두 작업의 순서도 정해야 한다. | 계획에 "billing 항목은 `DEMO_INTENTS` 맨 끝(sandbox 뒤)에 붙인다. 앞 항목의 clone ID·파일은 바뀌지 않아야 하며 `demo:audit` 뒤 `git diff`로 기존 파일 변화 0을 확인한다"를 적는다. 작업 순서는 생성기 항목 추가 → `demo:audit` → 생성된 billing clone ID를 매핑표에 연결 → `demo:audit:check`로 적는다. 가능하면 `demo-audit.test.ts`에 "기존 clone ID 고정" 단언을 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/cicd-pipeline.md > 6. 끝-끝 시험 | 장면 이동 1초·강조 3초 단언에 CI 시간 한도 배수를 쓴다는 말이 없다. U1·U2 끝-끝은 `CI=true`일 때 한도를 두 배로 둔다(`FACTOR`). 같은 규칙이 없으면 GitHub 러너에서 흔들릴 수 있다. 또 "localStorage 역할을 지운다"는 `page`가 필요한 `afterEach`여야 하는데 이 점이 적혀 있지 않다(실제로는 컨텍스트가 시험마다 새로 만들어져 안전하다). | "CI에서는 U2와 같이 시간 한도 2배"를 적는다. 역할 지우기는 `page.evaluate`로 하거나 새 컨텍스트에 맡긴다고 한 줄 적어 의도를 분명히 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/cicd-pipeline.md > 무료 실행 시간 | `verify`는 Node 22·24 두 개가 돌아간다(U1 설계). U7이 `verify`를 1분 늘리면 청구 시간은 약 2분 늘어야 하는데 "푸시당 17~22분 → 18~23분"으로 1분만 올렸다. 또 장면 8개 이동 대기에 라이트·다크 axe까지 더하면 1분보다 클 수 있다. 결론(30번이면 월 2,000분 안, 1,600분 경계 미만)은 바뀌지 않는다. | 어림을 "verify 둘 × 약 1~2분 → 푸시당 약 19~25분, 30번이면 약 720분"으로 고치고 첫 실행 뒤 실측으로 다시 적는다고 쓴다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/monitoring-design.md > Metrics & KPIs 첫 줄, Logs & Tracing | 측정 원천이 `demo-featured` debug 줄인데 앱 기본 로그 수준은 info라 기본 실행에서는 이 줄이 보이지 않는다. 임계값에는 캐시 없음 1초만 있고, NFR1.61의 캐시 있음 100ms는 빠졌다. 측정되는 곳이 통합 시험이지 로그가 아니라는 점도 구분되어 있지 않다. | "debug 줄은 로그 수준을 debug로 올렸을 때만 보인다"와 켜는 방법(설정의 로그 수준)을 적고, 임계값 칸에 "캐시 있음 100ms(통합 시험), 없음 1초"를 둘 다 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/infrastructure-specification.md > Deployment 화면 묶음 / cicd-pipeline.md > 관문 | "`check:bundle` 관문 그대로"이지만 이 스크립트는 `markdown` 청크 크기(150 KB gzip)와 진입 묶음의 정적 import 금지만 본다. U7이 `SplitPanel`·`LiveRegion`·시연 패널을 진입 묶음에 넣어도 이 관문은 진입 묶음 증가를 전혀 감지하지 못한다. 현재 진입 묶음이 이미 1.4MB(raw)다. | "진입 묶음 증가는 `check:bundle`이 측정하지 않는다. 빌드 출력의 크기를 코드 생성 요약에 적는다" 정도로 사실대로 적는다. 관문처럼 읽히지 않게 한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/infrastructure-design/cicd-pipeline.md > 앞머리 "흐름과 작업 두 개(`verify`, `audit`)는 그대로다" | 저장소에는 아직 `.github/workflows/`가 없다(U1 설계는 "뒤의 CI Pipeline 단계에서 만든다"고 적었다). 따라서 "그대로"는 설계상의 흐름을 가리킨다. 이 단위의 CI 변경은 전부 `npm run verify` 안(`vitest.config.ts`·`eslint.config.js`·`playwright` 스펙·생성기)에 들어가므로 워크플로 파일 변경은 필요 없고 문제는 아니다. 다만 이 사실이 드러나지 않는다. | "U7의 CI 변경은 모두 `npm run verify` 안에 있고 워크플로 YAML 변경은 없다"를 한 줄 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability 비교(upstream_ids 대 nfr-requirements·nfr-design ID 집합) | 차이 0 | 21개 ID가 양쪽과 정확히 일치한다. 목표 문구의 항목 번호(`cicd-pipeline.md 1`, `6`, `7`)도 실제 항목과 맞다. |
| 실제 설정 대조(`vitest.config.ts`, `playwright.config.ts`, `package.json`) | 일치 | include 확장·경로 기준 없음(전체 80, time-rules·u5 ledger·u6 rules 95 그대로)·`ATLAS_DEMO_SELF=off`·`E2E_DATA_DIR` 설명이 코드와 맞는다. `verify` 스크립트에 `demo:audit:check`가 이미 있다. |
| 기존 시험 영향 검색(인텐트·워크스페이스·카드 수) | 목록에 없는 단언 다수 | Major 1번 근거. |
| `make-demo-audit.mjs` 검토 | 공유 난수 흐름 | Major 2번 근거. `--check`는 생성 결과와 파일 차이, 생성되지 않은 파일 모두를 보고하므로 billing 추가 자체는 지원된다. |

### Summary

인프라 사실관계(새 프로세스·포트·저장·연결·의존 없음, 로컬 전용)와 추적성은 맞고, AC1.4.1 서버 시험과 e2e 모드 전환·복구도 구현 가능하다. 다만 기존 시험 영향 목록이 인텐트·스페이스 수 변화를 빠뜨렸고, 생성기에 billing을 넣는 위치·순서가 정해지지 않아 기존 clone ID와 매핑표가 깨질 위험이 있다. 이 둘은 코드 생성 전에 문서에 반영하면 되는 수준이라 READY로 판정한다.

### Assumptions & Open Questions

None.
