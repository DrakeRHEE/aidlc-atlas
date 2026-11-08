**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### Major

없음. 인프라 명세·CI 흐름·관측 설계가 팀 현실(로컬 전용, 새 인프라 없음)과 NFR 설계 결정을 실제 코드와 맞게 옮겼다.

### Minor

- **m1. 순수 웹 함수 시험의 include 자리가 불명확하다.**
  - 위치: `infrastructure-design/cicd-pipeline.md` 단계 1(include), `infrastructure-specification.md` 새 파일 행.
  - 근거: `vitest.config.ts`의 server 프로젝트는 단위별로 `web/**/*.test.ts`를 따로 나열하고(u4·u16 등), web 프로젝트는 `web/**/*.test.tsx`만 잡는다. 명세는 server에 `server/**/*.test.ts`, web에 `web/**/*.test.tsx`만 적었다. `gantt-groups.ts`(DOM 없는 순수 파일, 95% 소유)를 `web/*.test.ts`로 쓰면 어느 프로젝트에도 잡히지 않아 PATH_TARGETS 95%가 실패한다.
  - 요구 조치: 순수 함수 시험을 `server/` 폴더 아래 `.test.ts`로 두거나(u11 `gantt-rows.test.ts` 방식) `web/**/*.test.ts` include도 server 프로젝트에 더한다고 명시한다.
- **m2. `vitest-config.test.ts`의 "키 순서 동기화"는 실제와 다르다.**
  - 위치: `cicd-pipeline.md` 단계 1, `nfr-design/logical-components.md`와 같은 문구.
  - 근거: 그 시험의 순서 단언은 `PATH_TARGETS.map(...)`과 비교하는 자기 참조라 새 항목을 더해도 순서 손질이 필요 없다. 바뀌는 것은 `toHaveLength(29)`, 시험 이름("twenty-nine"), 단위별 개수 주석 줄이다.
  - 요구 조치: "개수·이름·주석 줄"로 바로잡는다.
- **m3. `semantic-colors.test.ts`는 값만 바뀌는 것이 아니다.**
  - 위치: `cicd-pipeline.md` 단계 1(`toBe(27)` → `toBe(28)`, "값만").
  - 근거: NFR3.173이 "플러그인 토큰 값이 페이즈·모델 행 값과 모두 다름" 단언 1건을 새로 더하라고 한다. 개수 값 변경 외에 단언이 추가된다.
  - 요구 조치: 개수 값 변경과 새 단언 추가를 구분해 적는다(`toBe(27)`은 37행에서 확인됨).
- **m4. 파일 이름 표기 오류.**
  - 위치: `infrastructure-specification.md` "고치는 파일(요지)"의 `gantt-rows.tsx→ts`.
  - 근거: 실제 파일은 이미 `src/web/u4-decisions-time/timeline/gantt-rows.ts`이고 PATH_TARGETS에도 `.ts`로 등록돼 있다. 확장자 변경을 뜻하는 것으로 읽힌다.
  - 요구 조치: `gantt-rows.ts`로 고친다.
- **m5. 시간 시험 흔들림 대비가 사후 판단에 맡겨져 있다.**
  - 위치: `cicd-pipeline.md` 단계 1의 `gantt-perf` 행과 아래 첫 불릿.
  - 근거: `gantt-perf.test.ts`는 `tests/u11-intent-detail/server/`에 있고 server 프로젝트에서 도는 것이 맞다(`perf` 그룹은 u15·u16·u9 trace-scale 세 곳이며 `fileParallelism: false`). "자리를 바꾸지 않는다"는 서술은 정확하다. 그러나 server 프로젝트는 바쁜 풀 옆에서 돌고, U16이 같은 이유로 trace-scale을 perf로 옮긴 선례가 있다. U17은 그 시험에 200행 케이스를 더해 측정 구간을 늘린다. 명세는 "흔들리면 그때 판단"만 적었다.
  - 요구 조치: 코드 생성 시 로컬 여러 번 측정 결과를 코드 요약에 남기고, CI에서 한 번이라도 흔들리면 한도를 올리지 않고 perf 그룹 이동으로 고친다는 순서를 명시한다.
- **m6. 추적 파일이 명세가 다루는 NFR을 일부 빠뜨렸다.**
  - 위치: `infrastructure-design/traceability.json` `upstream_ids`.
  - 근거: NFR9.172(PATH_TARGETS 95%, 29→31의 근거), NFR3.171·NFR3.172(axe 3상태·키보드 시험), NFR6.175(monitoring-design이 직접 인용), NFR7.172(시험 이동 표)가 없다. NFR 요구서에는 있고 CI 흐름 표가 실제로 다룬다. 목록의 20개는 모두 상류에 실재하고, N/A 판정(NFR1.171, 1.173, 1.176, 2.172, 6.171, 6.173, 6.174)은 타당하다.
  - 요구 조치: 위 ID를 추가하거나, 뺀 이유를 N/A로 적는다.

### 확인된 사항

- `ci.yml`은 Node 22·24 verify + 별도 audit 작업이고, `verify` 스크립트는 lint, typecheck, demo:audit:check, test, test:e2e, check:bundle 순서다. "워크플로 무수정"과 맞다. e2e는 `testDir: 'tests/e2e'` 재귀 탐색이라 새 폴더가 자동으로 잡힌다.
- `ENTRY_GZIP_LIMIT`은 `678_890 + 30_720 = 709,610`B이며 명세와 같다. 701,877B는 u16 커밋 메시지의 실측과 일치한다. 내가 빌드를 다시 돌려 확인한 것은 아니다.
- `PATH_TARGETS`는 지금 29곳이고 `vitest-config.test.ts`도 `toHaveLength(29)`이다. `semantic-colors.test.ts`의 의미 개수는 27이다. 29→31, 27→28은 맞다.
- `gantt-rows.ts` 소유자는 `[u11-intent-detail]` 그대로이고 새 순수 파일 둘을 U17 소유로 더하는 설계가 team.md의 소유 단위 정의와 맞다.
- `/stages`는 `meta`를 따로 조립하고(`...metaOf`, `checklist`, `hasAudit`) `/events`만 `...timeline.meta`를 펼친다. 귀속을 `Timeline.pluginStages` 자기 필드에 두고 `/stages`에서만 붙이는 결정이 NFR7.171을 지킨다. `/outputs`도 불변이다.
- `demo/workspaces/studio`의 `261103-prd-pilot`에 `prd-doc-generate`, `prd-doc-review` 플러그인 단계가 이미 있고 `demo/plugins/prd-doc`가 있다. 샘플 변경 불필요라는 서술이 맞다.
- 서버 프로세스·`127.0.0.1:4780`·캐시·새 의존 없음·새 지연 청크 없음이 team.md Deployment와 NFR 설계 결정을 정확히 옮겼다.
- 되돌리기(직전 `main` 커밋 체크아웃 + 같은 실행 명령, 캐시는 프로세스 재시작으로 소멸)는 파생 값뿐이라 양방향 안전하다. team.md의 되돌리기 규칙과 같다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | infrastructure-design/cicd-pipeline.md > 단계 1 include | server 프로젝트에 `server/**`, web 프로젝트에 `web/**/*.test.tsx`만 적혀 있어 순수 웹 함수(`gantt-groups.ts`)의 `.test.ts`가 어느 프로젝트에도 잡히지 않을 수 있다 | 순수 함수 시험의 폴더·확장자와 include를 명시한다 | New |
| R-02 | Minor | infrastructure-design/cicd-pipeline.md > 단계 1 vitest-config 동기화 | "키 순서 동기화"가 실제와 다르다. 순서 단언이 자기 참조라 바뀌는 것은 개수·시험 이름·주석 줄이다 | 문구를 실제 변경 대상에 맞춘다 | New |
| R-03 | Minor | infrastructure-design/cicd-pipeline.md > 단계 1 semantic-colors | "값만"이라 적었지만 NFR3.173의 토큰 구별 단언이 새로 추가된다 | 값 변경과 단언 추가를 나눠 적는다 | New |
| R-04 | Minor | infrastructure-design/infrastructure-specification.md > 고치는 파일(요지) | `gantt-rows.tsx→ts` 표기가 틀렸다. 이미 `gantt-rows.ts`다 | `gantt-rows.ts`로 고친다 | New |
| R-05 | Minor | infrastructure-design/cicd-pipeline.md > 단계 아래 첫 불릿 | 200행 추가로 늘어나는 `gantt-perf`(server 프로젝트) 흔들림 대비가 "그때 판단"에 그친다 | 로컬 반복 측정 기록과 흔들릴 때 perf 그룹 이동 순서를 미리 적는다 | New |
| R-06 | Minor | infrastructure-design/traceability.json > upstream_ids | NFR9.172, NFR3.171, NFR3.172, NFR6.175, NFR7.172가 빠졌다 | 추가하거나 제외 이유를 적는다 | New |
