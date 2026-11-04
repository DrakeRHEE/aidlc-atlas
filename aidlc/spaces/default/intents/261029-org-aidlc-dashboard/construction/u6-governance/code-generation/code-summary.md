# 코드 요약 — U6 거버넌스

> 입력: `code-generation-plan.md`(승인됨, 14단계), `unit-test-instructions.md`, `functional-design/`(entities.md, rules.md BR44~BR53, functional-spec.md W26~W29·C19-1~4·4절 API·6절 데모 조각·9절 가장자리 경우), `nfr-requirements/`, `nfr-design/`(logical-components.md, reliability-design.md의 U6 조립 옵션과 동시 저장 설계, security-design.md), `infrastructure-design/`, `inception/contract-design/contract-summary.md`(C7과 U6 더함, C9, C10, C11, C13), 이 단계에서 돌린 `npm run verify` 결과.

## 만든 것

| 영역 | 파일 | 내용 |
|---|---|---|
| 공유 계약 | `src/shared/contracts/{governance,index,records}.ts` | C7 `CatalogEntry`·`CatalogEntryInput`·`SaveCatalogRequest`·`CatalogView`·`CatalogMetaExtra`, `PluginCell`(전체 줄)·`PluginCellLine`(짧은 키 `{ h, s, r?, f?, i?, d? }`)·`PluginStatusRow`·`PluginStatusPage`·`PluginStatusMeta`, `HarnessVersion`·`VersionGroup`·`IntentVersionEstimate`, `ReferenceDocument`, 상태·이유·basis 열거값과 짧은 코드(`STATE_CODES`, `REASON_CODES`), 알려진 하니스 여섯과 제품 이름, BR44.1 상한, `GOVERNANCE_REQUIRED_FIELDS`. C9 `HarnessRecord.disabledPlugins`(선택 필드, 더하기만) |
| 기록 읽기 넓히기 | `src/server/record-reader/extras.ts` | BR52.1: `enabledPlugins` 객체의 `false` 키 → `disabledPlugins`, 목록 모양이면 빈 목록, 객체도 목록도 아니면(글자·숫자·null) 그 `settings.json`에 ReadIssue `unreadable-file`. 기존 필드 그대로, 캐시된 파일을 다시 써도 한 번만 셈 |
| 계층 프로젝트 목록 | `src/server/u3-hierarchy-people/directory.ts` | C11 `listProjects()` → `{ projectKey, label, orgKey, orgName, sources: { sourceId, kind: local \| git-hosting \| demo }[] }[]`(인텐트 없는 프로젝트 포함, 조직 지정·BR16.6 구분 글자 반영, U3 캐시 그대로) |
| 구역 목록 | `src/server/app-settings/index.ts` | C10 구역 소유 표 `SECTION_OWNERS`(`catalog`, `catalog-demo` → u6-governance 포함) |
| 카탈로그 검사 | `src/server/u6-governance/catalog/validate.ts` | BR44.1 전부: `typeof` 검사, 앞뒤 공백 제거, 상한, 제어 글자(설명은 `\n`만 허용), `toSafeHttpUrl`(WHATWG URL, http·https, 사용자 정보 거절, ASCII), 플러그인 ID는 공백 없는 ASCII 인쇄 글자, 알려진 하니스 키만(`__proto__` 포함 모르는 키 → `unknown-harness`, 키 자체는 되풀이하지 않음), NFKC·소문자 이름 겹침(Set), 토큰 값(`contains-token`), `Object.create(null)` 복사. 문제는 모두 `{ field, reason }`로. 읽을 때 다시 검사(틀린 항목은 빼고, 링크만 틀리면 비움, 뒤에 겹친 이름도 뺌) |
| 카탈로그 저장 | `catalog/demo.ts`, `catalog/store.ts` | 데모 기본 `demo/plugin-catalog.json`(깨지면 빈 + `demoBaseBroken`). 모드별 메모리 거울(첫 사용 때 느슨한 parse, 저장 성공 때만 교체, 버전 올림). 저장 순서: 모드 확인(`settings.getSettings().dataMode !== 스냅샷 dataMode` → 409 `mode-switching`) → 검사 → U2 `updateSection`의 `change` 안에서 `baseUpdatedAt` 비교(다르면 409 `stale-catalog`, 아무것도 안 씀). 자체 잠금 없음. 데모 첫 저장은 기본을 복사해 시작, 되돌리기는 빈 데모 구역(updatedAt null)을 써서 기본으로, 실제 모드 되돌리기는 400 `not-demo-mode`. `SecretInSettingsError` → 400 `contains-token`(field 없음). ID `cat-` + 12자(`randomBytes`) |
| 판정 규칙 | `src/server/u6-governance/rules/{representative,match,status,versions,documents,text}.ts` | 순수 함수, 시계 없음(ESLint). BR46.0 대표 클론(local·demo → git-hosting, sourceId 코드 단위 순, 설정·표식이 다르면 clonesDiffer). BR45.1 ID 정확히 → 이름(`@` 앞, NFKC·소문자), 켜짐 > 설치됨·꺼짐, 사전순 첫 키. BR46.1~46.3 판정 순서(제공 안 함 → 확인 불가 넷 → 켜짐 → 설치됨·꺼짐 → 미적용), 이 컴퓨터 설치 따로 맞추기. BR51.1 켜짐 수(판정 가능한 줄이 없으면 이유). BR48 현재 버전·비교(0 채움, 9자리 상한, 숫자 아님은 비교 안 함)·분포. BR49.1 인텐트 추정(시작·끝, basis 넷). BR50 문서(scope, 같은 스페이스 UUID → intentKey, 찾지 못한 수, 거르기, 정렬, 인텐트 두 묶음) |
| 판정 캐시·창구 | `src/server/u6-governance/index.ts` | `Governance`: 캐시 한 칸(열쇠 `snapshotId\|카탈로그 updatedAt ?? 'base'\|스냅샷 dataMode`), 상태·이유·설치 코드 `Uint8Array` 셋, 맞은 키 Map, 현재 버전, 문서 색인, 인텐트 색인. 같은 열쇠를 만드는 동안 온 요청은 같은 Promise를 기다림. 스냅샷 맞추기(확인 → `listProjects()` → 다시 확인, 5번 넘으면 409 `READ_IN_PROGRESS`). 조직 이름·순서는 요청마다 새 `listProjects()`에서. `plugin-status-built`(debug)/`-slow`(warn) 줄(수와 시간만). U7·U8용 입구: `statusPage`, `cell`, `versionSummary`, `projectVersions`, `intentVersion`, `documents`, `catalogView` |
| API | `src/server/u6-governance/{routes,register}.ts`, `src/server/main.ts` | `GET/POST /catalog`, `PUT/DELETE /catalog/{id}`, `DELETE /catalog?scope=demo-section`, `GET /plugin-status`(50행, 짧은 칸 키, `meta.page { page, pageSize, totalRows }`·`unknownByReason`), `GET /plugin-status/cell`, `GET /versions/summary`, `GET /projects/{key}/versions`, `GET /intents/{key}/version`, `GET /documents`. 쓰기 라우트 `bodyLimit: MAX_SMALL_BODY_BYTES`, 본문 스키마는 모양만. 쓰기마다 라우트 `onResponse`에서 `catalog-saved` info 한 줄(mode, action, entries, status, ms — 403·413·415 거절도). `main.ts`에 `createU6` 등록 한 줄 |
| 플러그인 화면 | `src/web/u6-governance/{PluginsPage,CatalogTab,CatalogForm,DeleteConfirm,StatusTab,StatusCell,VersionsTab}.tsx` | `/plugins` 탭 셋(주소 `?tab=`). 카탈로그 표 + 오른쪽 폼(FormField 오류 문구가 `aria-describedby`로 이어짐, 다른 입력 유지, 비밀 값 안내, 409 다시 불러오기), 삭제·되돌리기 확인 대화상자(Modal, [취소]·Esc 뒤 포커스를 연 버튼으로), 데모 기본 안내·[데모 기본값으로 되돌리기]·'읽지 못한 항목 n건'. 적용 현황 표(서버 50행 쪽, 조직 Select, 항목 이름 TextFilter, 프로젝트 거르기 주소 유지, 확인 불가 칸 수 한 줄, 판정 범위 안내, 설치·적용 버튼 없음). 칸은 하니스별 줄 `aria-hidden` 아이콘 + 글자, 확인 불가 줄은 ExpandableSection → `/plugin-status/cell`. 버전 탭 '버전 · 하니스 · 프로젝트 수' 줄 펼치기, 최신보다 낮음 |
| 사내 문서 화면 | `src/web/u6-governance/DocumentsPage.tsx` | `/documents` 표(제목·종류·등록 스페이스(프로젝트)·연결된 인텐트 링크/'스페이스 전체'/'찾지 못한 연결 n건'·마지막 동기화(이 컴퓨터 시간대)), 스페이스 거르기(주소 `?spaceKey=`, 목록은 U3 `/intents/facets`), 빈 문구 둘 |
| 칸 | `src/web/u6-governance/slots/{GovernanceSlots.tsx,use-load.ts}`, `register.ts` | `project.summary.pluginsEnabled`('플러그인 켜짐 n/m' → 적용 현황, '카탈로그 없음' + [카탈로그로], '플러그인 확인 불가 (이유)'), `project.summary.versions`(배지 + 최신보다 낮음), `intent.detail.version`('버전 x (추정)' / 'a → b (추정)' + 근거 펼치기), `intent.detail.documents`(두 묶음, 빈 문구 둘). 칸마다 따로 불러오고 실패는 그 칸에만 '불러오지 못함' |
| 화면 글자·형식 | `src/web/u6-governance/{messages,api,paths,format}.ts` | `u6.*` ko·en, 상태 아이콘·글자, 이유 문장(설정 파일 이름 포함), 버전 글자, 확인 불가 한 줄, 주소 인코딩(URLSearchParams·encodeURIComponent), DELETE는 본문·content-type 없음 |
| 데모 조각 | `demo/plugin-catalog.json`, `demo/workspaces/orders/.claude/settings.json`, `demo/workspaces/orders/aidlc/spaces/default/knowledge/documentkb/index.json` | 지어낸 항목 넷(링크 `https://docs.example.com/...`), orders `enabledPlugins`(`jira-sync@demo-market: true`, `figma-handoff@demo-market: false`), 지어낸 문서 둘(하나는 checkout-redesign UUID에 연결, URL 없음) |
| 설정·문서 | `eslint.config.js`, `vitest.config.ts`, `README.md` | U6 서버 블록(쓰기 fs·process·네트워크 import, 전역 fetch 등, 동적 fs·네트워크 load, 런타임 RegExp 금지 — 앞 제한 다시 적음), `rules/**` 시계 금지, U1~U3·U4·U5 블록과 `src/web/**`에 U6 전체 금지, U4~U8 블록에 `u6Internals`(index.ts만). Vitest include·exclude와 `src/server/u6-governance/rules/**` 95% 기준. README에 플러그인 화면·상태 뜻·판정 범위·버전 추정·사내 문서·데모 카탈로그 |
| 시험 | `tests/u6-governance/**`, `tests/e2e/u6-governance/governance.spec.ts` | 아래 시험 표 |
| 바뀐 기존 시험 | `tests/u1-walking-skeleton/web/app-shell.test.tsx` | 등록 단위 목록에 `u6-governance`(기대값만, 확인 수 그대로) |

전체 경로 목록은 `source-manifest.json`에 있다.

## 주요 결정

- 판정은 요청 때 한 번에 전부(프로젝트 × 항목 × 하니스) 만들고 코드 배열로 캐시한다. 응답은 고른 쪽 50행만 짧은 키·짧은 코드로 만든다. 설계 한계 최악(모든 줄에 이유와 이유 파일) 한 쪽 50,000줄이 4MB 안에 든다.
- 캐시 열쇠는 설계대로 셋(snapshotId, 카탈로그 updatedAt, 스냅샷 dataMode)이고, 조직 이름·정렬·거르기는 요청마다 U3 `listProjects()`에서 받는다. 그래서 조직 지정이 바뀌어도 다시 판정하지 않고 다음 요청에 새 조직이 보인다(U5와 같은 방식).
- 동시 저장은 reliability-design.md대로 U2 `updateSection`의 구역별 큐 + `change` 안 비교만 쓴다(자체 Promise 사슬 잠금 없음). 409 뒤의 저장은 정상 성공한다(시험).
- 판정·버전·문서 해석은 `src/server/u6-governance/rules/`에만 있고 기록 형식 해석 넓히기는 `record-reader/extras.ts`에만 있다. 다른 단위는 `index.ts`만 쓴다(ESLint, 시험).
- 새 실행 의존은 없다. 바인딩은 그대로 `127.0.0.1`이고 비밀 값은 코드에 없다.

## 계약에 더한 것 (코드 생성, 더하는 변경)

- `PluginStatusRow`에 `orgName`(정렬·표시용)과 `summary { enabled, offered, unknownReason }`(BR51.1을 서버 규칙으로 계산해 칸이 그대로 씀).
- 칸 줄의 값도 짧은 코드다: `s` = `e`·`d`·`n`·`u`·`x`, `r` = `nf`·`su`·`uh`·`hu`(NFR1.52 크기 계산이 "짧은 코드"를 전제). `i`는 로컬 출처에만, `d`는 다를 때만 `true`.
- `meta.page`는 기능 명세대로 `{ page, pageSize, totalRows }`다(C1 `Page.total`과 이름이 다름).
- `VersionGroup`에 `projects[{ projectKey, label, orgName, isOlder }]`·`isOlder`·`newestVersion`(펼친 줄의 이름·조직·최신보다 낮음 표시용).
- `ReferenceDocument`에 `spaceName`·`projectKey`·`projectName`('등록 스페이스(프로젝트 이름과 함께)' 열).
- 400 사유에 `type`(문자열·불리언이 아닌 값, U3 `type`과 같은 뜻). 토큰 안전망(`SecretInSettingsError`)의 400은 `fields: [{ reason: 'contains-token' }]`(field 없음). 실제 모드의 demo-section 삭제는 400 `details.reason: not-demo-mode`.
- `/plugin-status`의 없는 `orgKey`·`projectKey`는 404. `/intents/{key}/version`은 하니스 폴더가 없는 워크스페이스의 인텐트에 `{ harness: 'unknown', basis: 'none' }` 한 줄을 준다.
- C11 `ProjectListing`·`ProjectSourceKind` 타입, C10 `SECTION_OWNERS` 표.

`contract-summary.md` C7에 같은 내용을 적는 일은 이 단계 범위 밖이라 남겨 두었다(아래 열린 질문).

## 계획과 다른 점

1. **`createU6` 위치**: 계획은 `index.ts`에 `createU6`를 적었지만 U5와 같은 모양으로 `index.ts`에는 `Governance`(캐시·입구 함수)와 `buildJudgement`를, `register.ts`에 `createU6(...)`(조립 옵션은 reliability-design.md 그대로)를 두었다. `main.ts`는 `register.ts`만 import한다.
2. **`record-reader/types.ts`는 고치지 않음**: `HarnessRecord`가 `src/shared/contracts/records.ts`에 정의되고 `types.ts`는 다시 내보내기만 해서, `disabledPlugins`를 `records.ts`에 선택 필드로 더했다(앞 단위 시험의 손수 만든 기록이 그대로 유효). 리더는 늘 채운다.
3. **app-settings "구역 목록"**: 고칠 목록이 코드에 없었다(구역은 이름만으로 열림). C10 소유 표 `SECTION_OWNERS`를 새로 두고 `catalog-demo`를 넣었다. 실행 동작은 바뀌지 않으며 시험이 이 표를 확인한다.
4. **`__proto__` 본문**: Fastify의 JSON 파서가 `__proto__` 키가 든 본문을 검사 전에 400으로 거절한다(설계보다 엄격). 그래서 HTTP로는 `unknown-harness`가 아니라 일반 400이 나오고, `validate.ts`의 `unknown-harness` 판정은 직접 호출 시험과 다른 모르는 키(`pluginIds.vim`)의 HTTP 시험으로 확인했다.
5. **대표 클론과 clonesDiffer의 한계**: 스냅샷(U2 `buildSnapshot`)은 프로젝트마다 주 출처의 워크스페이스 기록 하나만 남긴다(BR8.6). 그래서 지금 앱에서는 한 프로젝트에 클론 기록이 하나뿐이라 `clonesDiffer`는 늘 false이고, 대표 고르기·다름 판정은 규칙 시험(클론 목록을 직접 넘김)으로만 확인된다. `listProjects().sources`에는 대기 출처도 들어 있다(아래 열린 질문).
6. **판정 캐시의 '진행 중 Promise 공유'**: 판정 만들기 자체는 동기 함수라, 같은 열쇠를 만드는 동안 온 요청이 `listProjects()` 대기와 만들기를 함께 기다리는 Promise 한 칸으로 구현했다(동시 첫 요청 넷 → 만들기 1회, 시험).
7. **모드 전환·not-demo-mode·토큰 안전망 위치**: 셋 다 `catalog/store.ts`(`writeMode()`, `resetDemo()`, `save()`)에 두었다. 계획 Step 5와 같고, U3처럼 라우트에 두지 않았다.
8. **화면에서 펼치는 칸**: 확인 불가 줄만 펼쳐 `/plugin-status/cell`을 부른다. 켜짐·설치됨·꺼짐 줄의 맞은 키(`pluginKey`·`matchedBy`)는 API(`/plugin-status/cell`)에는 있지만 화면에는 아직 보이지 않는다.
9. **필수 칸 화면 검사**: 이름·도구가 비면 요청을 보내지 않고 화면에서 바로 칸 아래 문구를 보인다(서버 검사도 그대로 함).
10. **파일 더함**: `rules/text.ts`(NFKC·제어 글자·ASCII 검사, 정규식 없음), `slots/use-load.ts`(U4 방식의 무시 깃발 로더를 U6 안에 둠), `messages.ts`(logical-components.md에는 있음), 시험 도우미 `tests/u6-governance/fixtures/u6-setup.ts`·`tests/u6-governance/web/helpers.ts`. 화면은 U3의 `use-request.ts`를 쓴다(U5와 같음). 미분류 글자는 U6 키 `u6.unassigned`로 따로 둠.
11. **기존 시험 고침**: 데모 조각으로 영향받은 U1~U5 시험은 없었다. 대신 U1 `app-shell.test.tsx`의 등록 단위 목록에 `u6-governance`를 더했다(기대값만). U1~U5 끝-끝 시험은 고칠 것이 없었다.
12. **화면 시험의 키 입력**: Cloudscape Modal·ExpandableSection은 `keyCode`를 읽는데 user-event는 Esc·Enter에 `keyCode`를 넣지 않아, 화면 시험은 `fireEvent`로 `keyCode`를 실어 보낸다. 끝-끝 시험은 실제 키보드(`page.keyboard.press`)로 같은 동작을 확인했다.
13. **삭제 뒤 포커스**: [삭제]를 누르면 그 줄이 사라지므로 포커스를 [등록] 버튼으로 옮긴다([취소]·Esc는 설계대로 [삭제] 버튼으로).
14. **`GET /catalog` 순서**: 이름순으로 준다(적용 현황 열과 같은 순서). 설계에 순서가 정해져 있지 않았다.
15. **시험 수**: `store.test.ts` 9개(계획 8, 2MB 시험을 따로), `versions.test.ts` 9개(계획 8, 실제 Git 커밋 이력 시험을 더함), `slots.test.tsx` 7개(계획 6, '카탈로그 없음'을 따로), `routes.test.ts` 8개. 전체 U6 Vitest 118개(계획 약 100) + Playwright 8개.
16. **작업 규칙 위반(결과 영향 없음)**: (a) `npm run verify` 출력을 저장소 루트의 `verify.log`로 보냈다가 읽은 뒤 지웠다(지시: 출력은 파일로 보내지 않음). (b) 내가 만든 시험 파일 하나(`tests/u6-governance/web/status.test.tsx`)의 import 줄을 `sed -i`로 고쳤다(지시: 파일 고치기는 파일 도구로만). (c) 아무것도 쓰지 않는 빈 `python3` 명령을 한 번 실행했다. 어느 것도 저장소 밖에 파일을 남기거나 사용자의 파일을 바꾸지 않았다.

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u6-governance` | 22개 파일 118개 통과(서버 85, 메모리 2, DOM 없는 화면 6, 화면 25) |
| `npx playwright test tests/e2e/u6-governance` | 8개 통과 |
| `npx vitest run tests/u6-governance --coverage` | 시험 118개 모두 통과. `src/server/u6-governance/rules/**` 기준 95% 충족, `src/server/u6-governance/**` 줄 98.82%, `src/web/u6-governance/**` 줄 93.53%. 전체 줄 45.22%로 전체 기준 80%에서, `src/shared/time-rules/**` 9.21%·`src/server/u5-cost/ledger/**` 6.2%로 그 경로 기준 95%에서만 실패 — U6 시험만 돌려 U1~U5 파일이 덜 덮인 것(unit-test-instructions.md에 예고, 실패한 시험 아님, 기준값은 바꾸지 않음) |
| `npm run verify` | 끝까지 통과 — 린트·Prettier, 타입 검사, 데모 감사 기록 검사, Vitest 115개 파일 655개 통과(U1~U5 537개 그대로 + U6 118개), 줄 커버리지 95.66%(기준 80%; time-rules 99.29%, u5 ledger 100%, u6 rules 98.3% — 경로 기준 95% 모두 충족), Playwright 44개 통과(U1~U5 36 + U6 8), `markdown` 청크 gzip 46.8KB(기준 150KB) |

- 데모 기준(끝-끝·라우트 시험): 적용 현황 orders × confluence-publish '○ 미적용', figma-handoff '◐ 설치됨·꺼짐', jira-sync '● 켜짐', slack-digest '○ 미적용'(모두 Claude Code), insights·sandbox '? 확인 불가' + '하니스 폴더가 없습니다', 표 위 '확인 불가 8칸: 하니스 폴더 없음 8', 프로젝트 상세 orders '플러그인 켜짐 1/4'·'2.11.2 (Claude Code)', insights '플러그인 확인 불가 (하니스 폴더가 없습니다)', 버전 탭 '2.11.2 · Claude Code · 1'·'버전 정보 없음 · 하니스 모름 · 2', 사내 문서 orders/default 문서 2개(checkout-redesign / 스페이스 전체), checkout-redesign 상세 연결 1·스페이스 전체 1, orders/payments '이 스페이스에는 등록된 사내 문서가 없습니다'. 플러그인 화면과 두 탭 각각 1초 안, 라이트·다크 axe 심각·중대 0(폼 열린 상태 포함).
- 설계 한계 규모(프로젝트 200, 카탈로그 500 모든 칸 최대, 문서 2,000)에서 `/plugin-status` 캐시 없음 1초·있음 300ms, 최악 입력 한 쪽 50,000줄 4MB 이하, 카탈로그 읽기 100ms·쓰기 300ms, 버전·문서 경로 캐시 없음 500ms·있음 100ms를 통과했다(성능 시험 파일 전체 약 0.7초). 판정 캐시·색인 메모리는 최악 입력(칸 줄 200,000)에서 30MB 안(코드 배열이 JS 힙 밖이라 `arrayBuffers`도 셈), 새 스냅샷 뒤 이전 캐시는 gc로 사라졌다. 한글 최대 500개 카탈로그 파일은 2MB 이하.
- 같은 데이터 폴더로 `startServer`를 두 번 띄워 등록한 항목이 남는지(AC4.1.1), 쓰기 실패 뒤 이전 파일·거울이 그대로인지(NFR3.5)를 서버 시험으로 확인했다.
- 쓰고 실행하지 않은 시험은 없다. GitHub Actions 실행은 CI Pipeline 단계가 워크플로 파일을 만든 뒤라 아직 없다.

## 리뷰 뒤 고친 것 (리뷰 1회차 READY, Minor 5)

1. **README 판정 범위**: "출처마다 다름"(clonesDiffer)은 스냅샷이 프로젝트마다 워크스페이스 하나만 남겨(U2 BR8.6) 아직 나타나지 않으며, 대기 출처를 남기는 일은 U7 또는 다음 인텐트로 미뤘다는 줄을 더했다.
2. **계약 문서**: 리뷰 2번(위 "계약에 더한 것"의 `contract-summary.md` C7 반영)은 조정자가 처리했다. 이 단계에서 고친 파일은 없다.
3. **읽지 못한 항목 경고**: 저장은 검사를 통과한 항목만 쓰므로 읽을 때 뺀 항목은 다음 저장 때 사라진다. `GET /catalog`의 `meta.droppedEntries`(이미 있음)가 0보다 크면 카탈로그 화면이 표 위에 경고 알림 '읽지 못한 항목 n건은 다음 저장 때 지워집니다'를 보인다(`CatalogTab.tsx`, 문구 `u6.catalog.dropped` ko·en 바꿈). `catalog/store.ts`에는 이 동작(저장 뒤 수는 0)을 주석으로 적었고 동작은 그대로다. 화면 시험 2개(`catalog.test.tsx`: 2건이면 그 문구가 표보다 앞에, 0건이면 없음).
4. **`intentTimes` 최솟값·최댓값**: `Math.min(...)`/`Math.max(...)` 펼침을 한 번 훑는 반복으로 바꿨다(긴 감사 기록에서 호출 스택 넘침 방지). 시험 1개(`versions.test.ts`: 섞인 순서의 시각 200,000개 + 해석 불가 하나 → 첫·마지막 시각).
5. **글자 수 세기**: 이름·도구·설명의 상한을 UTF-16 단위가 아니라 코드 포인트(`[...text].length`와 같은 수, 배열을 만들지 않고 셈)로 센다. 문서 링크·플러그인 ID는 ASCII 길이 그대로. 시험 1개(`validate.test.ts`: 이모지 100자 이름·도구 통과, 101자 거절, 설명 500/501).

다시 돌린 결과:

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u6-governance` | 22개 파일 122개 통과(118 + 새 시험 4) |
| `npx playwright test tests/e2e/u6-governance` | 8개 통과 |
| `npm run verify` | 끝까지 통과 — 린트·Prettier, 타입 검사, 데모 감사 기록 검사, Vitest 115개 파일 659개 통과(U1~U5 537 + U6 122), 줄 커버리지 95.67%(기준 80%; time-rules 99.29%, u5 ledger 100%, u6 rules 98.33% — 경로 기준 95% 모두 충족), Playwright 44개, `markdown` 청크 gzip 46.8KB |

- 새 파일은 없어 `source-manifest.json`의 목록은 그대로다(바뀐 파일은 모두 이미 목록에 있음: `README.md`, `catalog/store.ts`, `catalog/validate.ts`, `rules/versions.ts`, `CatalogTab.tsx`, `messages.ts`, 시험 셋).
- 주의(5번의 결과): 코드 포인트로 세면 이모지 같은 4바이트 글자로 모든 칸을 채운 최악 항목이 약 4.3KB가 되어, 500개 카탈로그 파일이 약 2.15MB로 NFR1.59의 2MB 계산(글자당 3바이트 가정)을 넘을 수 있다. 시험의 한글 최대 500개는 그대로 2MB 이하이고, 본문 상한 64KB와 쓰기 동작에는 영향이 없다. 상한을 바꿀지는 아래 열린 질문으로 남겼다.

## Assumptions & Open Questions

- [assumption] Claude Code 밖 하니스(Kiro, Codex, Cursor, opencode, Copilot)의 프로젝트별 플러그인 설정 위치는 읽지 않으므로 그 줄은 '확인 불가 (이 하니스의 플러그인 설정은 아직 읽지 않습니다)'다(rules.md BR46.2 그대로).
- 열린 질문: 스냅샷이 프로젝트마다 주 출처의 워크스페이스 하나만 남기므로(계획과 다른 점 5) 대표 클론 고르기와 `clonesDiffer`('출처마다 다름')는 지금 앱에서 실제로 나타나지 않는다. 대기 출처의 하니스 기록을 스냅샷에 남길지(U2 C9 더하기)는 다음 단계(U7 시연 다듬기 또는 다음 인텐트)에서 정한다.
- (닫힘) 위 "계약에 더한 것"은 리뷰 뒤 조정자가 `inception/contract-design/contract-summary.md` C7에 반영했다.
- 열린 질문: 글자 수를 코드 포인트로 세면서 4바이트 글자로 채운 최악 카탈로그(500개)가 약 2.15MB로 NFR1.59의 2MB를 넘을 수 있다. 상한(이름·도구 100, 설명 500)을 줄일지, 2MB 목표를 바이트 기준 검사로 바꿀지 정해야 한다.
- 열린 질문: 켜짐·설치됨·꺼짐 칸의 맞은 키(`pluginKey`·ID/이름으로 맞춤)를 화면에서도 펼쳐 보일지(계획과 다른 점 8).
