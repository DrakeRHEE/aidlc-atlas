## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/server/u3-hierarchy-people/people/mapping-store.ts:214-216, 270 (`loadDemoMapping`, `demo()`) | 데모 매핑표 파일을 읽다가 ENOENT가 아닌 오류(EACCES, EISDIR 등)가 나면 그대로 던진다. 게다가 `this.demoBase ??=`가 거부된 Promise를 계속 들고 있어서, 파일을 고쳐도 서버를 다시 켤 때까지 데모 모드의 `/people`, `/people/mapping`, `/search`가 계속 500이 된다. NFR6.25(깨진 데모 표는 빈 표 + `demoMappingBroken`)와 어긋난다. 파일 크기 상한도 없다. | ENOENT 외 읽기 오류도 `{ 빈 표, broken: true }`로 처리하고, 실패한 Promise는 캐시하지 않는다(실패 시 `demoBase`를 비운다). 읽기 전에 크기 상한(예: 1 MB)을 확인한다. 이 경로를 시험 하나로 고정한다. | New |
| R-02 | Minor | src/server/u3-hierarchy-people/routes.ts:372 (`PUT /org-assignments`) | `/people/mapping`은 U2 비밀값 검사 오류(`SecretInSettingsError`)를 400 `contains-token`으로 바꾸는데, 조직 지정은 그렇지 않다. 조직 이름에 토큰 값이 들어 있으면 입력 오류인데도 일반 500이 된다. | 조직 지정 저장에서도 같은 오류를 400 `{ field: 'orgName', reason: 'contains-token' }`으로 바꾼다. 시험을 더한다. | New |
| R-03 | Minor | src/server/http/app.ts:138 (500 로그) | 알 수 없는 500 오류는 이름만 남기므로(`{ name: 'TypeError' }`) 로컬 개발·시연 중 원인(코드 위치)을 로그로 찾을 수 없다. 기록 값이 메시지에 섞일 수 있다는 이유는 이해되지만 스택의 파일·줄 정보까지 버릴 필요는 없다. 공용 훅 변경이라 U1·U2 오류 진단도 약해졌다. | 메시지는 계속 빼되, 스택에서 파일 경로·줄 번호 프레임만 남기거나 `err.code`를 함께 기록한다. 기록 값이 새지 않는지 `privacy-log.test.ts`로 계속 확인한다. | New |
| R-04 | Minor | src/server/u3-hierarchy-people/routes.ts:293 (`GET /people`의 `attributions`), src/web/u3-hierarchy-people/PeoplePage.tsx:427 (`groupOf`) | `attributions`(클론 전체, 작성자 목록·근거 문장 포함)가 쪽 나눔 없이 매 요청에 실린다. 설계 한계(클론 2,000)에서는 응답이 커진다. 또 묶기 제안에 든 사람이 현재 쪽에 없으면 화면이 사람 이름 대신 `personId`를 보여 준다. | 응답에서 화면이 쓰는 필드(personId, displayName)만 남기거나 쪽 나눔을 적용한다. 묶기 제안 항목에는 서버가 표시 이름을 함께 준다. 현재 성능 시험이 이 크기를 덮는지 확인한다. | New |
| R-05 | Minor | src/web/u3-hierarchy-people/PeoplePage.tsx:370-385 (`save`) | 저장 중(`saving`)에도 [묶기], [봇으로 표시], [봇 아님], [연결] 버튼이 비활성화되지 않는다. 더블 클릭하면 같은 `baseUpdatedAt`으로 두 번 보내져 두 번째가 409로 거부되고, 첫 저장이 성공했는데도 "충돌" 경고가 뜬다. | `saving` 동안 저장을 일으키는 버튼을 비활성화하거나 진행 중이면 `save`를 무시한다. | New |
| R-06 | Minor | tests/u1-walking-skeleton/server/{routes,http}.test.ts, tests/u2-ingestion/server/{routes,perf}.test.ts (수정된 U1·U2 시험) | 저장소에 커밋이 하나도 없어(`git status`가 전부 untracked) 수정된 U1·U2 시험의 단언이 줄지 않았다는 코드 요약의 주장을 diff로 확인할 수 없었다. 읽어 본 범위에서는 바뀐 단언이 의도(키 상한 4096, 로그 `err: { name }`)와 일치하고 약해진 곳은 없었다. | 병합 전에 첫 커밋 기준선을 만들어 두거나, 바뀐 단언 목록을 코드 요약에 적어 이후 단위에서 검증할 수 있게 한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm run verify` (오케스트레이터 실행, 재실행 안 함) | PASS: Vitest 327개, 줄 커버리지 93.68%, Playwright 21개 | 임계값 `lines: 80`은 `vitest.config.ts`에서 그대로다. 제외 목록에도 U3 소스가 빠지지 않았다. |
| 정적 읽기: 서버 `routes.ts`, `cache.ts`, `assignments.ts`, `mapping-store.ts`, `resolve.ts`, `build.ts`, `query.ts`, `repos-json.ts`, `http/app.ts`, `log.ts`, `app-settings` | Critical·Major 없음 | 아래 요약 참고 |
| `normalizeRemote` 직접 호출 | 확인 | 소유자 같음·다름(`mixed-orgs`), 소유자 없는 주소 건너뜀, scp 형식 정규화가 설계와 맞다. |

확인한 항목: 로그에는 개수만 남고 요청 줄은 경로 틀만 쓴다(`privacy-log.test.ts`가 이름·이메일·cloneId·프로젝트 키 부재를 단언). 400 본문은 `field`/`reason`만 담고 값을 되풀이하지 않는다. React가 출력을 이스케이프하며 `dangerouslySetInnerHTML`·입력으로 만든 RegExp는 없다. PUT/DELETE는 전역 Origin 훅 뒤에 있다. 본문 상한은 매핑 2 MB, 그 밖에 64 KB다. repos.json은 1 MB/1,000개/256 KB 상한과 안전한 이름 검사를 하며 Git을 실행하지 않는다. 사람 연결 순서(매핑표 → 첫 작성자 → 미확인), 파일 수·이메일 순 선택, 봇 처리, 근거 문장이 BR18.1-18.5와 맞는다. 조직 지정은 `updateSection` 한 번으로 해당 프로젝트 줄만 바꾸므로 동시 지정이 유실되지 않는다. 캐시는 await 없이 스냅샷·거울을 잡아 빌드하므로 옛 값이 새 버전에 들어가지 않는다. 모드 전환 중 409와 `stale-mapping` 409가 구현돼 있다.

### Summary

Critical·Major 결함은 찾지 못했다. 정확성·개인정보·동시성 핵심 경로는 설계와 계약대로 구현되고 시험이 실제로 주장을 검증한다. 남은 것은 데모 매핑표 읽기 실패의 영구 캐시, 조직 지정의 비밀값 오류 500, 진단 정보가 줄어든 500 로그 등 Minor 항목이다.
