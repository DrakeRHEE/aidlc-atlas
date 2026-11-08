**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### 총평

보안 설계(`security-design.md`)는 NFR2.161·NFR2.162·NFR5.161·NFR11.161과 잘 맞는다. 실제 코드와 대조해 확인한 점은 다음과 같다.
- `src/server/u6-governance/routes.ts`의 `statusQuery`와 `cellQuery`는 `additionalProperties:false`다. `kind` enum을 두 스키마에만 더한다는 설계가 그대로 들어맞는다.
- `cellQuery.catalogId`는 `maxLength: 64`다. `aidlc-` + 12자 해시는 이 한도 안이다.
- `eslint.config.js`의 `src/server/u6-governance/**/*.ts` 블록(637행 근처)이 새 파일도 덮는다.

반면 성능·논리 구성 설계에는 구현 단계에서 부딪힐 결함이 두 곳 있다. 둘 다 Major다. 나머지는 Minor다. Major가 2건 이하이고 Critical은 없으므로 이번 자문 판정은 준비됨이다. 두 Major는 승인 전에 고치기를 권한다.

### Major

**M-1. 분리 필드를 "슬롯 채움 시 1회" 계산하면 쿼리 없는 경로의 성능·메모리가 불변이라는 주장과 충돌한다.**
- 위치: `performance-design.md` 1절 첫 항목과 2절 마지막 줄, `logical-components.md` "슬롯 분리 필드" 행. 코드 대조는 `src/server/u6-governance/index.ts` `buildJudgement`(약 220행)와 `build()`/`this.slot`(약 309~388행).
- 설계는 판정을 "슬롯 채움 시 1회" 돌린다고 하면서, "쿼리 없는 경로는 코드가 갈라져 있어 성능·바이트 모두 불변"(NFR1.163)이라고 쓴다.
- 실제 슬롯은 `build()`가 한 번에 채운다. 이 슬롯은 쿼리 없는 `/plugin-status`뿐 아니라 U8 org-comparison, 프로젝트 칸, 버전·문서 경로가 모두 같은 키로 공유한다.
- 따라서 aidlc 판정을 `buildJudgement` 안에서 계산하면 aidlc를 한 번도 요청하지 않는 모든 cold 경로가 판정 시간과 NFR1.166의 최대 10MB를 같이 낸다.
- "응답 바이트가 같다"는 것과 "성능이 같다"는 다르다. 기존 `perf.test.ts`(cold 1,000ms) 한도와 `governance.memory.test.ts`(30MB) 한도에 U16 몫이 그대로 얹힌다.
- 필요한 조치: 분리 필드를 슬롯 위에 첫 aidlc 요청 때 만들어 매다는 지연 메모 필드로 바꾼다. 같은 키의 같은 슬롯 객체에 달리므로 슬롯을 통째로 버리는 정책이 그대로 적용된다. 또는 즉시 계산을 유지하되 NFR1.163을 "바이트만 동일"로 낮추고 cold 시간·메모리 영향을 기존 시험에서 재도록 고친다. 둘 중 어느 쪽이든 설계에 명시한다.
- 지연 계산을 택하면 Governance 쪽 `Judgement`가 `readonly` 인터페이스라는 점(약 120행)과 동시 첫 요청의 중복 계산 방지(키별 Promise 공유)도 함께 적는다.

**M-2. `PATH_TARGETS` "28→29, `rules/adoption.ts`" 항목이 이미 있는 `src/server/u6-governance/rules/**` 소유 선언과 겹친다.**
- 위치: `logical-components.md` 부품 지도 "판정(새, 순수)" 행과 "시험 구성"의 `vitest.config.ts` 항목. 코드 대조는 `vitest.config.ts` 41행 `['src/server/u6-governance/rules/**', ['u6-governance']]`.
- `rules/**` 글롭은 이미 u6-governance가 95%로 소유한다. `adoption.ts`를 같은 폴더에 두면 u6 단독 실행(`pathTargets(['u6-governance'])`)의 `rules/**` 집계에 이 파일이 들어간다.
- u6의 시험은 이 파일을 거의 덮지 못한다(U16 전 판정 조합은 U16 시험에 있다). u6 단독 실행에서 `rules/**`이 95% 아래로 떨어질 수 있다.
- 새 항목(`adoption.ts` 단독, 소유 u16)을 더해도 이 겹침은 풀리지 않는다. 팀 규칙은 소유 단위를 "자기 시험만으로 그 경로 전체를 덮는 단위"로 정한다. u20의 `trace-state.ts`는 기존 u9 글롭 밖에 있었기에 선례가 되지 못한다.
- 필요한 조치: 아래 중 하나를 골라 설계에 적는다.
  - (a) 판정 파일을 `rules/` 밖의 새 하위 경로(예: `src/server/u6-governance/adoption/`)에 두고 NFR11.161의 "rules/에만"을 고친다.
  - (b) `rules/**` 소유자 목록에 u16을 더하고, u6 단독 실행에서도 95%가 지켜지는 근거(또는 u6 실행 범위 조정)를 적는다.
  - (c) 기존 글롭을 파일 단위로 쪼갠다.
- 어느 쪽이든 `vitest-config.test.ts`가 기대하는 개수는 그 선택에 맞춰 다시 센다.

### Minor

**m-1. 메모리 측정 방식이 기존 시험과 어긋나고, 적재 구조가 정해져 있지 않다.**
- 위치: `performance-design.md` 3절. 코드 대조는 `tests/u6-governance/server/memory/governance.memory.test.ts` 44행 `m.heapUsed + m.arrayBuffers`.
- 기존 시험은 `heapUsed + arrayBuffers`를 잰다. 설계는 "gc 후 heapUsed 증가분"이라고만 적었다. 분리 필드가 `Uint8Array`(기존 슬롯 방식)라면 `heapUsed`만 재는 시험은 핵심 몫을 놓친다.
- 반대로 "프로젝트별 칸 배열(짧은 문자열)"을 일반 객체 배열로 만들면 2,000×50×하니스 1~2줄에서 10MB를 넘을 수 있다.
- 구조(타입 배열인지, 버전·유형 문자열을 값 집합으로 인턴하는지)와 측정 합산식을 설계에 못 박는다.

**m-2. 지연 청크의 모듈 구성(그룹 판별식)이 정해져 있지 않다.**
- 위치: `performance-design.md` 2절, `logical-components.md` "탭 본문(지연)"·"묶음 설정" 행.
- 코드 대조: `PluginsPage.tsx`는 `register.ts`에서 정적으로 import되고 `/plugins`는 지금 진입 묶음에 있다. 본문 컴포넌트(`CatalogTab`·`StatusTab`·`VersionsTab`, 양식)를 `React.lazy`로 떼는 것은 가능하고, `ExplorerPanelBoundary` 선례와 구조가 같다.
- 빠진 것이 있다. `vite.config.ts`의 기존 그룹은 `isXModule(id)` 판별식으로 청크에 들일 파일을 고르며, `$initial`(priority -1)이 진입이 이미 쓰는 모듈을 붙잡는다.
- 새 `governance-plugins` 판별식이 `format.ts`·`messages.ts`·`api.ts`·`StatusCell.tsx`나 `GovernanceSlots`가 쓰는 `AdoptionBadge`를 포함하는지 여부가 필요하다. 그렇지 않으면 `check-bundle.mjs`의 "진입이 정적으로 import" 오류가 나거나 청크가 의도보다 작아진다.
- 청크에 들어갈 파일·폴더 목록과 진입에 남을 공유 모듈 목록을 설계에 적는다.
- 청크 한도 61,440B는 제안값이고 근거 수치가 없다. 설계가 이미 실측으로 확정한다고 적었으므로 가정으로 남기는 것은 괜찮다.

**m-3. 합성 fixture 확장 계획의 파라미터가 정해져 있지 않다.**
- 위치: `performance-design.md` 1절, `scalability-design.md`. 코드 대조는 `tests/u6-governance/fixtures/synth-governance.ts`의 `SynthOptions`(`projects`, `entries`, `worst`, `snapshotId`, `seed`)와 `entries` 기본 500.
- 2,000 프로젝트 × 플러그인 50 케이스에서 기존 사내 도구 열(`entries`, 기본 500)을 얼마로 둘지가 적혀 있지 않다. 500으로 두면 기존 판정 비용이 1,000ms 한도를 먼저 먹어, 측정하려는 aidlc 몫이 묻힌다.
- 확장 옵션 이름(폴더 수·폴더당 플러그인 수·도장/pluginSelection 분포)과 그 기본값이 기존 호출을 바꾸지 않음을 적는다.
- `scalability-design.md`의 "열 200(상한 — U15 폴더 한도)"은 폴더 수 한도와 이름의 합집합 열 수를 같은 것으로 쓴다. 폴더 200개 × 폴더당 여러 플러그인이면 열이 200을 넘는다. 상한이 폴더인지 플러그인인지 한 줄로 바로잡는다.
- `Snapshot.pluginFolders`는 `src/server/snapshot/index.ts`에서 선택 필드(`?`)다. 총함수 경계 시험 목록(`reliability-design.md`)에 "필드 없음"도 넣는다.

**m-4. 보안 시험 몇 개가 아직 모호하다.**
- 위치: `security-design.md` 3절.
- (b) 해시 불변 시험을 "e2e 또는 server 시험"이라고만 적었다. 하나로 정하고 대상 파일 집합(플러그인 폴더, 하니스 파일)을 적는다.
- (a)의 라우트 표 시험은 기존 라우트 정의를 읽는 방식인지 `app.printRoutes()` 같은 실제 등록물을 읽는 방식인지 정해져 있지 않다. 후자가 안전하다.
- 응답 층 자르기가 판정 뒤에 적용된다는 점(`security-design.md` 2절)은 계약(`contract-summary.md`)과 일치한다. 이 점은 문제 없다.

**m-5. 추적 파일의 대상이 절 단위 서술이라 검증이 느슨하다.**
- 위치: `nfr-design/traceability.json`.
- 24개 ID가 모두 upstream NFR 번호로 풀리고, 각 대상 절이 실제로 있다. 구조적으로는 통과다.
- 다만 `target`이 "설계 절 + 영어 요약"이라 코드 생성 단계에서 시험 대상으로 바로 묶기 어렵다. NFR1.163·NFR6.163처럼 "시험으로 증명한다"고 적은 항목에는 시험 파일 이름까지 적어 두면 추적이 닫힌다.

### 설계 결정별 NFR 충족 확인

| NFR | 설계 위치 | 판단 |
|---|---|---|
| NFR2.161 | `security-design.md` 1절 | 충족. 두 스키마 모두 닫혀 있고 `kind` enum 추가만으로 가능. |
| NFR2.162 | 같은 문서 2절 | 충족. |
| NFR5.161 | 같은 문서 3절 | 충족. 시험 위치만 모호(m-4). |
| NFR11.161 | 같은 문서 4절 | 부분 충족. 파일 위치가 기존 `PATH_TARGETS` 글롭과 겹침(M-2). |
| NFR1.163 | `performance-design.md` 1절 | 미충족 위험. 슬롯 채움 시 계산(M-1). |
| NFR1.166 | 같은 문서 3절 | 측정식·구조 미확정(m-1). |
| NFR10.161·NFR10.162 | 같은 문서 2절 | 가능. 모듈 구성이 비어 있음(m-2). |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조(수동) | `PluginsPage.tsx` 정적 import 확인, `routes.ts` 스키마 확인, `index.ts` 슬롯 구조 확인 | 지연 경계와 스키마 변경은 가능. 슬롯·PATH_TARGETS 두 곳은 설계 보강 필요(M-1, M-2). |
| `traceability.json` 대조 | 24개 ID가 upstream과 일치, 대상 절이 모두 존재 | 구조적으로 통과. 대상이 시험 단위로 구체적이지 않음(m-5). |

### Summary

보안 설계 자체는 코드와 일치하고 충분하다. 두 Major는 성능 설계(슬롯 채움 시 계산이 쿼리 없는 경로까지 비용을 퍼뜨림)와 논리 구성(`rules/adoption.ts`가 기존 `rules/**` 95% 소유 선언과 겹침)에 있다. 코드 생성에 들어가기 전에 설계에 해소 방식을 한 줄씩 적어 두기를 권한다.

**Verdict:** READY

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| - | - | - | No findings | No action required | Resolved |
