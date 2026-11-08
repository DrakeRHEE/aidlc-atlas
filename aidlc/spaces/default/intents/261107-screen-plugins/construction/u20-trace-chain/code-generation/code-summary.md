# 코드 요약 — U20 추적 사슬 트리

> 계획: `code-generation-plan.md` Step 1~12 전부 완료. 방법: test-after(층 구현 → 같은 단위 안에서 그 층 시험).
> 단위 시작 커밋: `acff71a3c275e55b9698a47981aef29721b36b7e`.

## 무엇을 만들었나

- **층 1 — 판정 순수 함수** (`src/server/u9-traceability/trace-state.ts`, 새 파일·chain 밖):
  `isCodeGenTraceabilityPath(relativePath)` — unit 인자 없이 정확히 `construction/<한 마디>/code-generation/traceability.json` 꼴만 참(문자열 비교만, 정규화·경로 조립 없음; `.`·`..`·빈 마디 거부). `decideTraceState({completed, hasTrace, hasCodeGenTraceability})` — none → not-yet → traced 순서, 어떤 입력에도 던지지 않음(BR123.1, C38, NFR6.201).
- **층 2 — 서버 배관·응답** (BR123.2, NFR6.204):
  - `src/shared/contracts/trace.ts`: `TRACE_STATES` enum + `TraceView.traceState?`·`TraceListRow.traceState?` 선택 필드. `TRACE_REQUIRED_FIELDS`·`TRACE_LIST_REQUIRED_FIELDS` **불변**.
  - `src/server/u9-traceability/index.ts`: 읽기 시점(두 읽기 경로 모두, chain에 files를 넘기기 직전) `hasCodeGenTraceability` 계산. 보관 지점 둘 — `IntentTraceSummary`에 불리언(`EMPTY_SUMMARY` false; reuse 저장소가 이 타입), `CachedChain`에 불리언(LRU). `cached()`·`chainOf()`·`view()` 반환형에 동반(`ChainWithCodeGen`). 목록 행 `traceState`는 `buildList`에서 그 스냅샷의 `toStatusGroup` 판정으로 채움.
  - `src/server/u9-traceability/routes.ts`: C15 조립에서 `completed`를 **응답 시점** 스냅샷 인텐트 상태(`lookupKey` → `toStatusGroup`)로 평가해 `traceState` 항상 채움. C17은 목록 행 그대로.
  - `chain/**`은 한 줄도 바꾸지 않음(아래 확인).
- **층 3 — /trace 마스터-디테일** (BR124):
  - `TraceListPage.tsx`: 줄마다 첫 칸 토글(네이티브 button, `aria-expanded`·펼친 줄에만 `aria-controls`, Enter·Space는 네이티브 의미), 줄 클릭=토글(이동 없음), 한 번에 한 줄(재선택 접힘·다른 줄 교체·쪽 이동 시 접힘). 표 바로 아래 라벨 영역(`u20-trace-detail`, `aria-label`에 인텐트 이름 포함): TraceGauge 3개 + 끊김 수 + "전체 상세 보기" 링크 + 기존 TraceTree(C15 roots + C16 지연, 키보드 그대로). 펼침마다 C15 정확 1회, 재펼침 1회(클라이언트 캐시 없음). C15 실패는 영역 안 오류+다시 시도, 목록 유지. 표면별 not-yet: 비율 열 "아직 추적 전", 끊김 열 비움; 펼침 영역은 대기 문구·끊김 숨김·트리 불변. none 펼침은 기존 "추적 정보 없음" 문구 + 링크.
  - `TraceTab.tsx`: not-yet이면 게이지 자리 대기 문구 + 배지 줄에서 끊김 배지만 제거(다른 배지·트리 불변). 다른 상태 지금 그대로.
  - `TraceSummaryLine.tsx`: not-yet이면 끊김 항 없는 summaryText 변형(`u9.summary.textNotYet`), 링크 유지.
  - `messages.ts`: ko·en — `u9.state.notYet`, `u9.state.notYet.detail`, `u9.summary.textNotYet`, `u9.list.col.toggle`, `u9.list.toggle`, `u9.detail.region`, `u9.detail.link`.
- **설정**: `vitest.config.ts` — server·web include에 `tests/u20-trace-chain/{server,web}`, `PATH_TARGETS`에 `src/server/u9-traceability/trace-state.ts` [u20-trace-chain] (**27 → 28**). `tests/u10-visual-kit/server/vitest-config.test.ts` `toHaveLength(27)` → 28 동기화(값만, NFR9.202·검토 m1).

## 시험

- 새 시험: 단위 26개(`tests/u20-trace-chain/server/` 13 — 판정표 전 조합·적대 경로 17종·던지지 않음·상한/실패 경계, 네 경로 일치·완료 전환 재사용·`readIntentTrace` 수준 201번째 상한 fixture, C38 응답 5건 — + `tests/u20-trace-chain/web/` 13 — 토글·펼침 내용·한 줄 규칙·fetch 정확 1회/재펼침 1회·C16 지연·실패 격리·storage 0·표면별 not-yet 4표면), 끝-끝 5개(`tests/e2e/u20-trace-chain/trace.spec.ts` — 펼침·교체·재선택, 키보드, 링크 이동, 샘플 not-yet 줄, axe 라이트·다크 × {접힘, traced 펼침, not-yet 펼침} 등급 무관 0건).
- 전체 `npm run verify` **통과**: 단위 1,633, 끝-끝 115, 전체 줄 커버리지 96.63%(기준 80%), 경로별 95% 28곳 통과.
- **trace-state.ts 커버리지: 줄 100%** (U20 단독 실행과 전체 실행 모두; 95% 소유 기준 충족).

## 기존 시험 이동 표 (값만 — 파일별 단언 수 전후, 이유)

| 파일 | 단언 수 전→후 | 바꾼 것 | 이유 |
|---|---|---|---|
| `tests/u9-traceability/server/routes.test.ts` | 48 → 48 | 정확 일치 단언 2곳(C15 keys, C17 none 행 keys)을 "필수 필드 전부·순서 유지 + 선택 `traceState` 허용"(`filter(k => k !== 'traceState')`)으로 교체 | BR123.2·검토 M2 — 서버가 traceState를 항상 채우므로 정확 일치가 깨짐. 확인 내용(필수 필드·순서)은 유지 |
| `tests/u9-traceability/web/trace-list.test.tsx` | 21 → 21 | (1) 칸 인덱스 +1(토글 열 추가: AC1.4.1 표 단언, ProgressBar 칸), (2) AC1.4.2 줄 클릭 이동 단언 → 펼침 영역 "전체 상세 보기" 링크 클릭 이동(같은 목적지 `?tab=trace`) | BR124.1·검토 M3 — 줄 클릭은 이제 펼침. 이동 확인은 링크로 유지 |
| `tests/e2e/u9-traceability/trace.spec.ts` | 40 → 40 | AC1.4.2의 `cell().last().click()` 이동 → `u9-list-link` 클릭 이동(같은 목적지) | 같은 이유(줄 클릭=펼침) |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 49 → 49 | `toHaveLength(27)` → 28 | PATH_TARGETS에 trace-state.ts 추가(NFR9.202) |
| 샘플 줄 기대값 | — | 기존 시험 중 `261020-refund-automation` 목록 줄의 비율·끊김 표시를 단언하던 곳은 **없음**(demo-trace-data는 파일 무결성만 단언) — 갱신할 기대값 없음. 새 표시는 U20 e2e가 단언 | FD 4절 확인 결과 |

지난 시험이 확인하던 내용(숫자·API 응답 모양·접근성·키보드·ko 문구)은 전부 유지되거나 U20 시험으로 넓혀졌다. 단언 수는 어느 파일에서도 줄지 않았다.

## chain/ 무변경 확인 (BR123.3, NFR11.201)

- `git diff --stat acff71a3c275e55b9698a47981aef29721b36b7e -- src/server/u9-traceability/chain` → **비어 있음**
- `git status --porcelain`에 `src/server/u9-traceability/chain/` 경로 **없음**
- `git log --oneline acff71a..HEAD -- src/server/u9-traceability/chain` → **0건** (그 사이 chain/을 건드린 다른 커밋 없음)
- `chain/**` PATH_TARGETS 소유 [u9-traceability] 불변. demo/ 무변경(`git status --porcelain demo/` 0건).

## 성능·묶음 실측 (한도·배수 불변)

- **진입 묶음**: 전 704,598B → 후 **704,860B** gzip (순증가 **+262B**, 목표 +1,000B 이하 충족; 한도 709,610B, 여유 4,750B). 문구 키 추가 직후 중간 실측 704,861B(step 0).
- **trace-scale `prebuildMs`** (단독 실행, 측정 방법 불변): 전 **2,840.9ms** → 후 **2,943.3ms** (+3.6%, 잡음 수준; rebuild10Ms 596.9→624.5). 판정 추가의 회귀 없음.
- 전체 부하 1차 실행에서 trace-scale 2건이 흔들림(prebuild 11,921ms/5,000ms, rebuild 2,201ms/1,000ms) — 단독·전체 재실행 모두 통과(재실행 prebuild 4,011.4ms). U19 때도 기록된 전체 부하 경합 패턴. 한도는 올리지 않았고, CI에서 반복되면 team.md 안정화 규칙(측정 격리 등)으로 별도 fix-forward 커밋 대상.

## 어긋남(Deviations)

- 없음 — 계획 Step 1~12 그대로. 계획 밖 추가 2건(둘 다 설계 문서 명시 범위 안): (1) 쪽(페이지) 이동 시 펼침을 접음 — 영역이 보이지 않는 줄을 가리키지 않도록(화면 상태 규칙 유지), (2) `isCodeGenTraceabilityPath`가 unit 마디의 `.`·`..`도 거부(보안 설계의 적대 입력 목록 확장, 방어적).

## PATH_TARGETS 근거

- `trace-state.ts`는 U20 자신의 시험만으로 전체(100%)를 덮는 신규 파일 — 소유 단위 규칙 충족. index.ts 배관은 기존 캐시 구조의 필드 추가라 전체 80%로 덮음(설계 가정 그대로).

## 검토 반영 (코드 검토 READY, Minor 3 — 기록)

- Minor 1(토글 버튼 포커스 링): axe 통과·키보드 동작 시험은 있으나 Cloudscape 포커스 토큰이 아닌 순수 button이다 — U21(다듬기)에서 `Button variant="icon"` 교체 후보로 기록.
- Minor 2(`useExpandedTrace`의 exhaustive-deps 해제): 의도·시험은 있음 — 이후 수정 시 의존 추가를 조심(주석 유지).
- Minor 3(긴 목록에서 펼침 영역이 화면 밖일 수 있음): 펼침 직후 영역 스크롤/포커스 이동을 U21 후속 개선 후보로 기록.
