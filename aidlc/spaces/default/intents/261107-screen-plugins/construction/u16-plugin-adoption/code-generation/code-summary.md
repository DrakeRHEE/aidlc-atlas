# 코드 요약 — U16 플러그인 카탈로그·적용 현황

> 계획: 이 폴더의 `code-generation-plan.md` Step 1~12(전부 완료). 방법은 test-after(각 층 구현 → 같은 단위에서 시험).
> 단위 시작 커밋 sha: `3f56501c1dc038ed9c8edf8a108095185c9eb1d9` (`u20-trace-chain`).

## 1. 구현 요지

### 층 1 — 판정 순수 함수 (BR126, 새 파일)

- `src/server/u6-governance/adoption/judge.ts`: FR5.3 6줄 표를 첫 일치로 판정하는 총함수. 던지는 입력이 없고 시계·파일을 읽지 않는다(ESLint 시계 금지 블록을 `adoption/**`로 넓혔다 — 인프라 검토 M1).
  - 1줄: 하니스 줄 자체를 판정할 수 없음 → `unknown` + 이유. 지난 사내 도구 줄의 이유(`no-harness-folder`·`unknown-harness`·`harness-unsupported`)를 그대로 쓰고, **`settings-unreadable`은 AI-DLC 판정에서 이유가 아니다**(판정이 `settings.json`을 읽지 않음). `harness.json`이나 합성 도장 하나라도 읽지 못하면 그 하니스 전체가 `record-unreadable`이고, `stage-graph.json` 실패는 상태를 바꾸지 않는다(C33).
  - 2·3줄: 도장 없음 + 카탈로그에 있음 → `not-applied`, 카탈로그에도 없음 → **칸 없음(null)**.
  - 4~6줄: 도장 있음 + `plugins` 키 없음/파일 없음 → `enabled`, 배열에 있음 → `enabled`, 없음(빈 배열 포함) → `composed-disabled`.
  - 이름은 **정확 일치**(NFKC·소문자 접기는 사내 도구 쪽에만 남김).
  - 버전 축(Q1 A): 카탈로그 항목이 정확히 1개일 때만 `same`/`diff`, 0개이거나 2개 이상이면 `unknown` + `authoredVersion`·`catalogPluginDir`은 null. `source-changed`는 판정하지 않는다(Q2 A).
  - 유형(FR5.4 순서): 매니페스트 기여 키 → 그래프 노드 존재 → `unknown`.
  - `records-disagree`: 그래프 노드의 `enabled`가 `harness.json` 판정과 **양방향**으로 어긋나면 표시하고, 집계에서 프로젝트 × 플러그인당 1회만 센다.
  - `clonesDiffer`(C33): 같은 하니스의 다른 복제본과 합성 도장 이름·버전 집합 또는 `plugins` 선택이 다른지 비교한다(사내 도구의 `pluginsDiffer`를 쓰지 않고 adoption 쪽에서 계산 — `rules/**`는 손대지 않았다).

### 층 2 — 서버 배관·응답 (BR125·BR127, C32·C33·C34)

- `src/shared/contracts/governance.ts`: `PluginState`에 `composed-disabled`(index 5), `STATE_CODES`에 `c`, `UnknownReason`에 `record-unreadable`, `REASON_CODES`에 `ru`를 더했다. **`UNKNOWN_REASONS`는 네 값 그대로** 두고(쿼리 없는 응답의 `unknownByReason` 네 키 유지 — 검토 M2), 다섯 값이 필요한 곳은 새 `ALL_UNKNOWN_REASONS`를 쓴다. `unknownByReason` 타입은 `UnknownReasonCounts`(부분 레코드)로 완화해, 네 키 응답과 다섯 키 aidlc 응답이 같은 모양 타입을 만족한다. C32·C33·C34 모양(AidlcPluginView/Catalog, AidlcAdoption, AidlcAdoptionSummary, 선택 필드 v·a·m·t·g와 셀 선택 필드)과 `AIDLC_PLUGIN_REQUIRED_FIELDS`·`AIDLC_STATUS_REQUIRED_FIELDS`를 더했다. 기존 `GOVERNANCE_REQUIRED_FIELDS`는 불변(새 필드는 모두 선택).
- `src/server/u6-governance/index.ts`: aidlc 판정을 **지연 메모**로 둔다(검토 M-1). 슬롯 키(`snapshotId|catalog updatedAt|mode`)별 Promise 하나를 `aidlcSlot`에 보관하고, 새 슬롯을 만들 때(`build()`) 함께 버린다. 그래서 쿼리 없는 cold 경로는 코드도 비용도 닿지 않는다(NFR1.163, `aidlcBuilds` 계수로 시험). 적재는 상태·버전 마크·유형·이유·근거를 작은 정수 코드 `Uint8Array` 다섯 개 + 버전 문자열 인턴 테이블(`Uint32Array` 색인)로 두고, 열 이름·근거는 문자열 하나씩만 공유한다(NFR1.166).
  - `aidlcStatusPage`·`aidlcCell`·`aidlcAdoption(snapshotId)`가 같은 메모를 읽으므로 세 경로 숫자가 어긋날 수 없다(NFR6.163). `aidlcAdoption`은 기존 재시도 규칙대로 최대 5회 뒤 409 `READ_IN_PROGRESS`.
  - `prepareAidlc()`가 기존 `chooseRepresentatives`·`harnessLines`를 재사용해 하니스 순서와 1줄 이유를 그대로 따른다.
- `src/server/u6-governance/routes.ts`: 새 `GET /aidlc-plugins`(C32 — 폴더·매니페스트 조립, 응답 층 자르기, `readIssues` 50 상한), 두 질의 스키마(`additionalProperties:false`)에 `kind: enum [aidlc]` 추가(다른 값은 400 `INVALID_INPUT`), `/plugin-status`와 `/plugin-status/cell`의 kind 분기. **kind가 없으면 지난 코드 경로와 meta 필드·순서가 그대로**다.
- 열거 소비처(FD 4절): `src/web/u6-governance/format.ts`(`STATE_ICONS`·코드 해독·`unknownSummary`), `index.ts`의 `emptyReasons()`(네 키 유지 + aidlc용 `emptyAidlcReasons()`), `org-comparison.ts`는 `PLUGIN_STATES`를 돌기만 해 값 추가로 끝났다(사내 도구 판정에는 새 값이 나오지 않아 수는 불변).

### 층 3 — 화면 (BR128)

- `/plugins`가 탭 넷이 되었다: `aidlc`(기본, AI-DLC 플러그인 카드) · `status`(AI-DLC 적용 현황, 시연 선택자 `u6-status-table` 유지) · `internal`(사내 도구 = 옛 카탈로그 양식 + 옛 적용 표, 새 선택자 `u6-internal-status-table`) · `versions`(불변). 옛 `?tab=catalog`는 `internal`로, 모르는 값·없음은 `aidlc`로 간다(`paths.ts`).
- 탭 본문은 새 폴더 `src/web/u6-governance/plugins-tabs/`로 모아 `PluginsTabsBoundary`(U19 `ExplorerPanelBoundary` 방식)의 고정 `import()` 하나로 뗐다. 로딩은 `aria-live` 알림, 청크 실패는 탭 자리에만 머물고 다시 시도 단추를 준다. 공유 모듈(`PluginsPage`·`format`·`messages`·`api`·`StatusCell`·`AdoptionBadge`·`GovernanceSlots`)은 진입에 남았다.
- 새 부품: `src/web/app-shell/visual/AdoptionBadge.tsx`(C37 — 기호 ●◐○?⚠ⓘ + 글자, 색만으로 구분하지 않음), `plugins-tabs/AdoptionCell.tsx`(상태 줄·버전 줄·유형 덧붙임, 칸 없음은 `—`, 펼치면 C33 셀을 물어 근거 문구 표시), `plugins-tabs/AidlcCatalogTab.tsx`(Cloudscape Cards 2~3열, 같은 이름 둘 다, 읽기 문제 상자, 빈 상태 둘), `plugins-tabs/AidlcStatusTab.tsx`, `plugins-tabs/InternalTab.tsx`.
- 설정 화면(`SettingsPage.tsx`): 종류 메뉴에 "플러그인 폴더", 종류별 안내 문구, 오류 세 문구(빈 경로는 보내기 전에 거절, `invalid-path`는 플러그인 폴더에서 "출처 루트 밖…", `not-found`는 기존 문구), 저장 중 로딩, `[취소]`·Esc가 초안을 지우고 `[추가]`로 포커스 복귀.
- 프로젝트 플러그인 칸(`GovernanceSlots.tsx`): `kind=aidlc`로 전환하고 FR9 문구(`적용 n개 · <이름> <버전>` + 플러그인별 `⚠ 버전 다름(저작 x.y.z)` + `꺼짐 n개`, 확인 불가면 "확인 불가"만, 열이 없으면 빈 상태 + 플러그인 화면 링크). 저작 버전 모름인 플러그인은 이름·버전만 보인다(검토 m7).
- 문구는 ko·en 모두 추가(사내 도구 기존 키 불변).

## 2. 시험

| 묶음 | 파일 | 내용 |
|---|---|---|
| server | `tests/u16-plugin-adoption/server/judge.test.ts` | 판정표 6줄 전 조합, 버전 축(0/1/2 항목·같은 폴더 중복), 유형 순서, 근거 키, records-disagree 양방향, 복제본 차이, 경계(기록 필드 없음·pluginSelection 4상태·빈 배열·정확 일치) |
| server | `.../catalog.test.ts` | C32 필드·같은 이름 둘 다·자르기·읽기 문제 50 상한·빈 상태 3종·GET 전용 |
| server | `.../plugin-status-aidlc.test.ts` | kind=aidlc 열·칸 값 전수, installed-*·not-offered 부재, FR9 요약, record-unreadable·records-disagree 집계, 400/404, **쿼리 없음 바이트 동일 캡처 회귀**, 네 키 유지, 지연 메모(쿼리 없음 0회·동시 첫 요청 1회) |
| server | `.../adoption-agreement.test.ts` | 세 경로(C33 페이지·셀·C34) 값 일치, 409, 슬롯 교체 시 재계산, org-comparison 불변, **샘플 플러그인·하니스 파일 SHA-256 요청 전후 동일**, 라우트 GET 전용 |
| perf(홀로) | `.../server/perf/adoption.test.ts` | NFR1.161(200 프로젝트), NFR1.162(2,000×50), NFR1.164(폴더 200) |
| memory | `tests/u6-governance/server/memory/governance.memory.test.ts` | NFR1.166 2,000×50 분리 필드 ≤ 10MB |
| web | `.../web/{plugins-tabs,settings-form,project-cell,tabs-boundary}.test.tsx`, `.../web/format.test.ts` | 탭 넷·옛 URL 매핑, 카드·읽기 문제, 두 축 표·유형·빈 상태·칸 없음·셀 근거, 설정 양식 3오류·포커스, FR9 칸 4경우, 지연 경계 로딩/실패/재시도, 문구 함수 전수 |
| e2e | `tests/e2e/u16-plugin-adoption/adoption.spec.ts` | 샘플 자동 등록, **샘플 7상태 한 번씩**, 사내 도구 탭 옛 값 보존, 설치·합성 버튼 부재, 설정 양식 오류, axe 라이트·다크 × 탭 4 + 설정 오류(등급 무관 0건) |

U16 자체 시험: 파일 10개 · 75개(server 40 + web 32 + perf 3 중 perf 별도 실행), e2e 7개.

### 2.1 기존 시험 이동 — 파일별 전후 단언 수

| 파일 | 전 | 후 | 무엇을 어떻게 (이유) |
|---|---|---|---|
| `tests/u6-governance/web/catalog.test.tsx` | 33 | 33 | 같은 단언, 주소만 `/plugins` → `/plugins?tab=internal`(양식이 사내 도구 탭으로 이동, BR128.4) |
| `tests/u6-governance/web/status.test.tsx` → `internal-status.test.tsx` | 19 | 19 | **내용째 이동**: 사내 도구 값 단언(미적용·설치됨·꺼짐·확인 불가·쪽수·빈 상태·확인 불가 줄) 그대로, 탭 id와 선택자(`u6-internal-status-table`)·빈 상태 링크(`/plugins?tab=internal`)·주소(`?tab=internal&page=2`)만 바뀜 |
| `tests/u6-governance/web/slots.test.tsx` | 19 | 19 | 플러그인 칸 문구를 FR9로 전환(`플러그인 켜짐 1/4` → `적용 1개 · prd-doc 0.1.0 ⚠ 버전 다름(저작 0.2.0) · 꺼짐 1개`), 확인 불가 문구, 빈 상태를 "합성된 플러그인 없음"으로. 링크·실패·지연 단언은 그대로 |
| `tests/u6-governance/web/format.test.ts` | 25 | 26 | 값 교정(`pluginsHref({tab:'aidlc'})`, 기본 탭 `aidlc`) + 옛 `?tab=catalog` → `internal` 매핑 단언 1개 **추가** |
| `tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx` | 23 | 23 | 같은 카드 틀·링크 단언, 플러그인 칸 문구만 FR9 값으로 |
| `tests/u15-plugin-records/web/settings-kind.test.tsx` | 19 | 19 | "종류 목록은 그대로(플러그인 폴더는 U16)" 단언이 낡아, 같은 수의 단언으로 "메뉴에 플러그인 폴더가 있다"로 바꿈 |
| `tests/e2e/u6-governance/governance.spec.ts` | 52 | 52 | 탭 진입 값(카드 3장·탭 4), 양식 테스트 주소, 사내 도구 표 선택자(`u6-internal-status-table`)로 내용째 이동, 프로젝트 칸 FR9 문구(orders·insights), axe 화면 목록 |
| `tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` | 12 | 13 | 가짜 매니페스트에 `governance-plugins` 청크 추가 + 그 경로 줄 단언 1개 **추가**(기존 단언 불변) |
| `tests/u10-visual-kit/server/vitest-config.test.ts` | 49 | 49 | 경로별 기준 수 28 → 29(값만) |
| `tests/u6-governance/server/lint-boundaries.test.ts` | 13 | 14 | `adoption/`의 시계 금지 확인 단언 1개 **추가** |
| `tests/u6-governance/server/memory/governance.memory.test.ts` | 5 | 9 | NFR1.166 케이스 **추가**(기존 30MB 케이스 불변) |
| `tests/u6-governance/web/helpers.ts`, `tests/u6-governance/fixtures/synth-governance.ts`, `governance-builder.ts` | 0 | 0 | 가짜·픽스처 확장(단언 없음). `unknownByReason` 네 키 유지, `SynthOptions` 새 파라미터는 기본값 "없음"이라 기존 호출 불변 |

단언 수가 줄어든 파일은 없다.

계수 규칙: 표의 수는 `expect(`가 **단언으로 실행되는 횟수**(헬퍼 안에서 매개변수로 돌려 쓰는 `expect`는 호출 지점 1회로 셈)다. 검토자의 기계적 `expect(` 문자열 계수와 두 파일에서 절댓값이 다르다(internal-status 19 대 20, check-bundle-charts 12→13 대 14→15) — 증감은 양쪽이 같고, 줄어든 파일은 없다(검토 m-4).

### 2.2 캡처 회귀 위치

- 고정 응답: `tests/u16-plugin-adoption/fixtures/queryless-plugin-status.json`(830 바이트, `.prettierignore`에 등록해 형식 변환을 막았다).
- 비교: `tests/u16-plugin-adoption/server/plugin-status-aidlc.test.ts` → "U16 the queryless answer is unchanged" 묶음의 첫 시험(바이트 동일), 같은 묶음에 네 키 유지·지연 메모 0회 시험(NFR1.163 증명, 검토 m-5의 같은 파일 요구 충족).
- 다시 캡처하는 길: `node --experimental-strip-types tests/u16-plugin-adoption/fixtures/capture-queryless.ts`(의도된 응답 변경 때만).

## 3. 한도 실측

| 항목 | 전 | 후 | 한도 |
|---|---|---|---|
| 진입 묶음(gzip, 3파일) | 704,860B | **701,877B** (−2,983B) | 709,610B(불변) |
| `governance-plugins` 청크 경로(gzip, 3파일) | — | **15,460B** | 61,440B(설계 제안값 그대로 확정) |
| 커버리지(전체 줄) | — | **96.71%** | 80% |
| 경로별 95% | 28곳 | **29곳**(`src/server/u6-governance/adoption/judge.ts` [u16-plugin-adoption]) | 95% |

- 청크 한도 근거: 설계가 제안한 61,440B를 분리 직후 실측(15,426B → 최종 15,460B, 한도의 약 1/4)으로 확정했다. 진입은 기존 화면 코드가 청크로 빠져 줄었다.
- `PATH_TARGETS` 29 근거: `judge.ts`는 `rules/**` 글롭 밖의 새 파일이라 u6 단독 집계가 불변이고, U16 단독 실행에서 이 파일만으로 **줄 100%**를 덮는다(소유 단위 조건 충족).

## 4. 예비 측정 (Step 2, NFR1.162 재협의 경로)

확장 픽스처(2,000 프로젝트 × 플러그인 열 50, 사내 도구 `entries` 50, 도장 비율 0.3, pluginSelection 4상태 섞기)로 구현 초반에 쿼리 없는 경로를 재어 여유를 확인했다.

- 예비(판정 전, 쿼리 없음): **cold 236ms · warm 4ms · 페이지 173,851B** (한도 cold 1,000ms · warm 300ms · 4MB)
- 최종 perf 시험(aidlc 경로): 2,000×50 cold **327ms**, 200 프로젝트 cold **171ms**, 폴더 200 완료 **46ms** — 모두 한도 아래여서 멈추거나 재협의할 일이 없었다.
- 메모리(NFR1.166): 2,000×50 분리 필드 증가분이 10MB 한도 아래(측정은 `heapUsed + arrayBuffers`, gc 후 3회 중 최소값).

## 5. 샘플 데이터

- `demo/`와 샘플 작업공간은 **무변경**: `git status`·`git diff -- demo/` 모두 비어 있음(NFR4.161, U15가 7상태 완비). 끝-끝 시험이 그 7상태를 읽기만 한다.
- 시험 데이터는 모두 지어낸 이름·버전(`demo-*`, `example.com`). 실제 사내 데이터는 어떤 형태로도 넣지 않았다(project.md Forbidden).

## 6. 삭제·이동한 파일

- 이동(내용 유지, 가져오기 경로만 수정): `src/web/u6-governance/CatalogTab.tsx` → `plugins-tabs/InternalCatalogSection.tsx`, `StatusTab.tsx` → `plugins-tabs/InternalStatusTable.tsx`(선택자 `u6-status-table` → `u6-internal-status-table`, 제목 키·탭 주소만 변경), `VersionsTab.tsx`·`CatalogForm.tsx`·`DeleteConfirm.tsx` → `plugins-tabs/`.
- 이동(시험): `tests/u6-governance/web/status.test.tsx` → `internal-status.test.tsx`.
- 지운 파일 없음(새 파일만 추가).

## 7. 계획에서 벗어난 것

1. **쿼리 없는 `/plugin-status`의 `unknownByReason` 타입 완화**: 네 키를 유지하려면 `Record<UnknownReason, number>`가 다섯 키를 요구해 깨진다. `UnknownReasonCounts`(부분 레코드)를 새로 두고 소비처의 `?? 0` 읽기를 그대로 살렸다. 응답 바이트는 불변(캡처 회귀로 고정).
2. **적용 현황 칸의 "켜짐(선택 없음=전부)" 괄호 문구**: C33의 짧은 칸 줄에는 근거 필드가 없어, 표에서는 "켜짐 <버전>"으로 적고 어느 기록이 켰는지는 **칸을 펼친 근거 줄**(interaction-spec의 근거 툴팁 자리)에 보인다. 계약(C33)을 늘리지 않기 위한 선택이고, 시안 4.2의 괄호 표기만 자리를 옮긴 것이다.
3. **`clonesDiffer`를 adoption 쪽에서 계산**: `rules/representative.ts`에 필드를 더하면 `rules/**`(u6 소유 95%)에 u6 시험이 덮지 않는 줄이 생긴다. 그래서 C33 정의(합성 도장·`plugins` 선택 비교)를 `adoption/judge.ts`에서 계산했다.
4. **U9 규모 시험을 `perf` 그룹으로 이동**(`vitest.config.ts`): `tests/u9-traceability/server/trace-scale.test.ts`가 실제 파일 20,800개를 읽는 시간 시험인데, 시험 묶음이 커진 뒤 server 풀과 나란히 돌면 5초 한도를 넘겼다(전체 실행 6.9s / 단독 4.2s). team.md 안정화 규칙대로 **한도는 그대로 두고** U15·U16 시간 시험과 같은 `perf` 그룹(모든 프로젝트 뒤 단독 실행)으로 옮겼다. 단독 실행에서 4.2s로 통과한다.
5. **`.prettierignore`에 캡처 파일 1줄 추가**: 바이트 동일 비교 대상이 Prettier로 다시 포맷되면 회귀가 성립하지 않는다.

## 8. 코드 검토 반영 (advisory, Major 0 · Minor 5)

- **m-2 반영(코드 수정)**: `index.ts`의 `aidlcOf`가 **거절된 약속을 슬롯에 남기지 않는다** — 같은 슬롯 키 동안 첫 실패가 되풀이되지 않게 `promise.catch`에서 그 슬롯만 비운다(다른 키로 이미 교체된 경우는 건드리지 않음). 회귀 시험 1개 추가(`plugin-status-aidlc.test.ts` — 준비 불가 입력으로 거절시킨 뒤 같은 키로 다시 물어 성공, 슬롯이 비었음 확인). 이 파일 15개 통과.
- **m-4 반영(문서)**: 위 2.1절에 계수 규칙 한 줄.
- **m-1(요청자 판단 필요)**: 적용 현황 표 칸의 "켜짐(선택 없음=전부)" 괄호 문구를 **칸을 펼친 근거 줄**로 옮긴 것은 상호작용 명세 107행·시안 4.2의 칸 문구와 다르다(인수 기준에는 그 괄호가 없어 위반은 아님). C33의 짧은 칸 줄에 근거 필드가 없어 계약을 늘리지 않으려 택한 자리 이동이며, **체크포인트 승인에서 요청자에게 알린다**.
- **m-3(조치 없음)**: `governance-plugins` 청크 한도 61,440B는 실측 15,460B의 약 4배 — 설계 제안값 그대로 두고(한도 임의 조정 금지), 다음 단위에서 조일지 판단한다.
- **m-5(확인)**: U9 `trace-scale.test.ts`의 perf 그룹 이동은 한도·단언 불변이며, 전체 `npm run verify`가 경로별 95% **29곳 전부** 통과했으므로 U9 경로의 커버리지도 유지된다.
