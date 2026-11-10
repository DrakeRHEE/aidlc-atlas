**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T23:25:05Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/nfr-design/security-design.md > 쓰기 범위 (손상 복구를 GET에서 하지 않음); reliability-design.md > 손상 복구 | 이 결정은 기존 app-settings의 동작과 정면으로 부딪힐 수 있는데 설계가 어떤 읽기 함수를 쓸지 정하지 않았다. `readParsedSection`(= `SectionStore.read`)은 손상 파일(JSON 아님·schemaVersion 불일치·모양 위반)을 읽는 순간 `.broken-<시각>.json`으로 이름을 바꾼다(`sections.ts`의 `readValidated`→`quarantine`). 구현자가 자연스럽게 이 함수를 고르면 GET이 쓰기를 하게 되어 NFR5.232가 깨진다. 쓰기 없이 읽는 것은 `readSection`(= `readRaw`)뿐이고, 이것은 파일이 깨졌으면 null을, JSON이 맞고 schemaVersion이 맞지만 모양만 틀린 파일이면 원본 객체를 돌려준다. | 설계에 못 박는다. (1) 조회 경로는 `readSection`으로 읽고 baseline-store의 순수 `parse`로 모양을 검사해, null과 모양 위반을 모두 `unset`으로 안내한다. (2) 저장 경로는 `updateSection`(쓰기 큐 안 읽기-수정-쓰기)을 쓰며 이때 기존 규칙대로 손상 파일 이름 바꾸기가 일어난다. (3) 손상 파일을 둔 채 GET을 반복해도 폴더가 변하지 않는다는 통합 시험을 NFR5.232 대상 행에 적는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/nfr-design/security-design.md > 쓰기 범위·경계 방어; traceability.json > NFR5.232 | NFR5.232는 "GET + 저장 금지 헤더"를 요구하는데, NFR 설계 문서 어디에도 `cache-control: no-store`가 없다. 이 헤더는 공통 경계(`app.ts`의 onSend 보안 헤더)가 아니라 라우트 응답마다 단다(U4 `routes.ts`가 `reply.header('cache-control','no-store')`, U5도 같음). 경계 방어 절의 "공통 경계에서 이미 적용"은 Host·Origin 검사만 맞다. 이 행이 "쓰기 범위(손상 복구)"로만 이어져 있어 헤더가 구현에서 빠질 수 있다. | 세 응답(GET insights·GET baseline·PUT baseline 응답)에 라우트 수준으로 `no-store`를 단다고 설계에 쓰고, traceability의 NFR5.232 행이 이 대목도 가리키게 한다. 응답 헤더 단언을 통합 시험 항목에 넣는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/nfr-design/security-design.md > 경계 방어, 입력 검증; logical-components.md > baseline-store.ts·routes.ts | (a) 본문 크기 상한과 `application/json` 강제는 공통 경계가 아니라 라우트별 옵션이다(U6·U3는 `bodyLimit: MAX_SMALL_BODY_BYTES`와 Fastify 스키마를 라우트마다 단다). 보안 코드를 새로 쓰지 않는다는 문장이 이 부분은 덮지 못한다. (b) "검증은 라우트 경계에서 한 번"이라는 입력 검증 절과, 논리 구성에서 baseline-store가 "조회·검증·저장"을 맡고 routes도 "닫힌 스키마 검증"을 맡는 것이 어긋난다. 또 검증 순수 함수가 PATH_TARGETS 100% 대상(순수 5파일)에도 들지 않는 저장 파일 안에 있다. (c) Fastify 스키마 오류 모양과 "필드별 사유 코드" 응답을 어떻게 맞출지 정해져 있지 않다. | 상한 값(작은 본문 상수 재사용)과 content-type 처리를 라우트 옵션으로 명시한다. 검증 지점을 하나로 정하고(스키마인지 순수 함수인지), 순수 검증이면 PATH_TARGETS 대상 파일로 떼거나 저장 파일의 커버리지 기준을 따로 적는다. 스키마 오류를 사유 코드 응답으로 바꾸는 방식을 한 줄 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/nfr-design/security-design.md > 품질 게이트; logical-components.md > eslint.config.js 행 | ESLint 경계 설계가 한 방향만 말한다. 기존 규칙은 "앞 번호 단위가 뒤 단위를 가져오지 못한다"(`u8Whole`: U1~U7은 U8 파일 금지, `u9OtherUnits`: U9는 U4~U8 서버 파일 금지)와 "문(index.ts)만 가져온다"(`u8U4Door`, `u8U7Door`)를 단위마다 행으로 둔다. 새 폴더(`u10-value-insights`)에 필요한 것은 (1) U1~U9가 새 폴더를 못 가져오는 행, (2) 웹이 새 서버 폴더를 못 가져오는 행(`u8ServerWhole` 선례), (3) 가져올 앞 단위 문의 목록(u3·u4·u5·u6·u8·u9 중 실제로 쓰는 것)과 각 `index.ts`만 허용하는 행, (4) 읽기 전용(파일·네트워크 금지) 행인데, 설계는 "앞 번호 문만"이라고만 쓴다. 폴더 이름이 단위 번호(U23)와 달라 `u[0-9]*-*` 계열 기존 패턴과의 상호작용도 확인되지 않았다. | 경계 행을 위 네 가지로 열거하고, 새 폴더가 실제로 소비하는 문 목록을 정한다. `SECTION_OWNERS`에 올릴 소유자 문자열이 폴더 이름(`u10-value-insights`)과 같아야 함도 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/nfr-design/logical-components.md > main.ts 행·u8 문 행; performance-design.md > 측정 설계 | 기존 코드 구조와 맞춰야 할 세부가 빠져 있다. (a) `main.ts`는 `createU8(...)`를 변수에 담지 않고 `.routes`만 꺼낸다. C44의 핵심 지표 함수(`ValueMetrics`, `U8Unit.hero`)를 쓰려면 이 호출을 변수로 올리는 조립 변경이 필요한데 "기존 순서 유지"라고만 쓰여 있고, u8 `index.ts`(ReportsAnalytics)가 아니라 `register.ts`·`value-metrics/index.ts`가 실제 접점이다. (b) 새 시험 폴더는 `vitest.config.ts`의 server·perf·memory 프로젝트 include/exclude에 직접 등록해야 하는데(U21이 server의 exclude와 perf의 include 양쪽에 올린 선례, perf를 병렬 server 풀에서 빼려는 이유가 team.md에 있음) 설계는 PATH_TARGETS 행만 적는다. | 접점을 `U8Unit`이 내놓는 값(또는 u8 `index.ts`에 새로 노출하는 함수)으로 정하고 main.ts의 호출 변수화를 구성 표에 적는다. vitest 등록(server exclude, perf·memory include)을 `vitest.config.ts` 행에 명시한다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/nfr-design/traceability.json > NFR1.233 행; performance-design.md | `GET·PUT /value/baseline` 100ms 한도(NFR1.233)가 `security-design.md 쓰기 범위`로 이어져 있으나 그 절은 시간·측정을 다루지 않는다. 성능 설계의 측정 절에도 이 경로의 시험(실제 임시 폴더, CI ×2)이 없다. 캐시 키 때문에 `GET /value/insights`마다 기준선 파일을 한 번 읽는 비용(디스크 읽기)이 cold·warm 한도 안에 든다는 서술도 없다. | NFR1.233의 target을 performance-design의 측정 절로 옮기고, 기준선 시험과 요청당 기준선 읽기 1회가 warm 300ms 안이라는 점을 한 줄씩 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json 33행 대조(수동) | 33행 모두 OK, target 문서·절은 대체로 실재 | NFR1.233(성능 한도)과 NFR5.232(저장 금지 헤더)는 target 절이 요구 내용을 담지 않아 위 Major·Minor로 보고 |
| 기존 코드 대조 | `sections.ts`·`index.ts`(app-settings), `app.ts`(Origin 검사), `u9-traceability/index.ts`(DETAIL_CACHE_SIZE=20), `eslint.config.js`, `vitest.config.ts`, `main.ts` 열람 | LRU 20 선례, 구역 추가 방식(SECTION_OWNERS), memory 프로젝트의 heapUsed 측정은 설계와 맞음. 읽기 함수 선택과 헤더는 불일치 |

### Summary

설계는 구획·캐시·부분 실패·ADR-001/003과 일관되고 구현 코드도 들어 있지 않다. 다만 손상 복구를 GET에서 하지 않는 결정은 기존 `readParsedSection`이 읽기 중에 이름을 바꾸는 동작과 충돌하므로 쓸 읽기 함수를 못 박아야 하고, NFR5.232의 `no-store` 헤더가 설계에서 빠져 있다. 나머지는 구현 계획에서 채울 수 있는 경계·등록 세부다.

**Verdict:** READY
